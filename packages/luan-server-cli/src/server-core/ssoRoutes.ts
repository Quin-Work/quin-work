/* eslint-disable max-lines -- SSO 的三个端点与握手/验签/开户策略同属一份协议实现，拆开会让"谁决定身份"散落多处。 */
import { randomBytes } from "node:crypto";
import type { Context, Hono } from "hono";
import { AccountsError, type AccountAuthService, type AccountUser } from "@luan/services/node";
import {
  OIDC_CALLBACK_PATH,
  OIDC_START_PATH,
  buildAuthorizeUrl,
  buildTokenAuthHeader,
  buildTokenExchangeBody,
  computeCodeChallenge,
  createOidcLoginFlowStore,
  parseTokenResponse,
  planSsoAccount,
  verifyIdToken,
  type OidcConfig,
  type OidcFetch,
  type OidcJwk,
  type OidcLoginFlowStore,
  type OidcMetadataCache,
} from "@luan/services/sso";
import { CORE_SESSION_COOKIE_NAME } from "./authRoutes.js";
import {
  DESKTOP_AUTH_REDIRECT_URI,
  createDesktopAuthHandoffStore,
  sanitizeDesktopState,
  type DesktopAuthHandoffStore,
} from "./desktopAuthHandoff.js";
import { resolvePublicBaseUrl } from "./shareWire.js";
import { createSsoAuditEmitter, type CoreSsoEvent } from "./ssoAudit.js";
import { resolveSsoNextTarget } from "./ssoNext.js";

/**
 * SSO 登录的三个端点（PRD-Luan-Work.md FR-9.8）。
 *
 * **注册在闸门之前**，与 `/api/auth/login` 同一个理由：浏览器到达这些端点时**没有**凭据，
 * 而它们本身正是用来换凭据的。`/start` 与 `/status` 完全公开，`/callback` 的"凭据"是
 * IdP 的签名（state 一次性 + nonce + 验签，见 `sso/` 那几层）。
 *
 * 三件事在这里被钉死：
 *   1. **回调地址随流程存下来**：换令牌时的 `redirect_uri` 必须与授权时逐字相同
 *      （RFC 6749 §4.1.3）；`localhost` 与 `127.0.0.1` 是两个 origin，反代后面更是如此，
 *      刻推导会让 IdP 回 `invalid_grant`，看起来像"授权码过期"。
 *   2. **验签失败时强制刷一次 JWKS 再重试**（只一次）：IdP 轮换密钥后旧 JWKS 会验不过任何
 *      新令牌，而这与"令牌是伪造的"长得一模一样；同时受 30 秒最小间隔保护，
 *      一串伪造令牌不能把我们变成对 IdP 的请求放大器。
 *   3. **失败一律留审计**：成功那半由 `issueSessionForUser`（login）与 `register`
 *      （member_change）记，这里补的是"没人能登进来"时审计里的那一片空白。
 */

export const OIDC_STATUS_PATH = "/api/auth/oidc/status";

/**
 * 上行请求的超时。
 *
 * **没有超时的上行请求会让登录一直挂着**——用户看到转圈、日志里什么都没有，而这比一个
 * 明确的错误难查得多。10 秒是"IdP 正常时的最坏情况"与"用户还能忍受"之间的取值。
 */
export const OIDC_HTTP_TIMEOUT_MS = 10_000;

/** 用全局 `fetch` 实现 OIDC 的 HTTP 端口（Node 18+ 自带，服务端不需要额外客户端）。 */
export const fetchOidcJson: OidcFetch = async (url, init) => {
  const response = await fetch(url, {
    ...(init.body === undefined ? {} : { body: init.body }),
    headers: init.headers,
    method: init.method,
    signal: AbortSignal.timeout(OIDC_HTTP_TIMEOUT_MS),
  });
  return { json: async () => await response.json(), status: response.status };
};

/** 自动开户时用的口令：随机且**从不外传**（真实登录路径是 SSO 或管理员重置）。 */
function unusablePassword(): string {
  return `${randomBytes(32).toString("base64url")}Aa1!`;
}

export interface SsoRouteOptions {
  readonly accountAuth: AccountAuthService;
  /** OIDC 配置；缺省 = 未启用（`/status` 回 enabled:false，另两个端点 404）。 */
  readonly config?: OidcConfig | undefined;
  /** 令牌交换与元数据请求用的 HTTP；注入便于测试与代理配置。 */
  readonly fetch?: OidcFetch | undefined;
  /** 握手状态；缺省按进程内实现创建（测试可注入时钟与时长）。 */
  readonly flows?: OidcLoginFlowStore | undefined;
  /** 元数据缓存（发现文档 + JWKS）。 */
  readonly metadata?: OidcMetadataCache | undefined;
  /** 桌面端交接码；缺省按进程内实现创建。桌面端的 `?client=desktop` 回调会用到它。 */
  readonly handoff?: DesktopAuthHandoffStore | undefined;
  readonly audit?: { record: (event: CoreSsoEvent) => void } | undefined;
  readonly env?: NodeJS.ProcessEnv | undefined;
  readonly now?: (() => number) | undefined;
  readonly resolveSource: (context: Context) => string;
  readonly sessionTtlMs?: number | undefined;
}

/**
 * 一次登录里"哪里出了错"。
 *
 * 分成四类是因为它们的处置方式不同：`login_rejected` 是我们或 IdP 明确拒绝（可能被重放），
 * `token_exchange_failed` 是网络/配置问题，`id_token_rejected` 是验签或声明问题（安全相关，
 * 最需要看），`account_rejected` 是映射策略拒绝（运维需要去改目录或建号）。
 */
type SsoFailure = Omit<CoreSsoEvent, "at" | "source">;

export function registerSsoRoutes(app: Hono, options: SsoRouteOptions): void {
  const config = options.config;
  const flows = options.flows ?? createOidcLoginFlowStore(options.now ? { now: options.now } : {});
  const audit = createSsoAuditEmitter({ audit: options.audit });
  const env = options.env ?? process.env;

  const fail = (
    context: Context,
    status: 400 | 403 | 404 | 503,
    failure: SsoFailure,
    error: string,
  ): Response => {
    audit.emit({ ...failure, source: options.resolveSource(context) });
    return context.json({ error }, status);
  };

  const redirectUriFor = (context: Context): string =>
    config?.redirectUrl ?? `${resolvePublicBaseUrl(context, env)}${OIDC_CALLBACK_PATH}`;

  app.get(OIDC_STATUS_PATH, (context) =>
    context.json(config ? { enabled: true, issuer: config.issuer } : { enabled: false }),
  );

  /**
   * 发起登录：302 到 IdP。
   *
   * 这里**不设 cookie**：state/nonce/verifier 全在服务端内存里，浏览器侧不需要带任何东西
   * 过去，回调时凭 `state` 找回来即可。少一个 cookie 就少一处能被篡改/回放的状态。
   */
  app.get(OIDC_START_PATH, async (context) => {
    if (!config || !options.metadata) {
      return context.json({ error: "SSO is not enabled" }, 404);
    }
    const discovery = await options.metadata.discovery();
    if (!discovery.ok) {
      return fail(
        context,
        503,
        { reason: "token_exchange_failed", target: "discovery" },
        "Identity provider is unreachable",
      );
    }

    // 回到哪里由**发起方**说了算，但要过校验（见 ssoNext.ts）：这个端点匿名可达。
    const next = resolveSsoNextTarget(context.req.query("next"), {
      publicBaseUrl: resolvePublicBaseUrl(context, env),
    });
    // 桌面端由主进程发起（`?client=desktop`）：回调要把一次性交接码交给深链接，
    // 而不是给浏览器种 cookie——发起这次授权的浏览器不是应用本身。桌面端还会带一个
    // 自己的路由键（多窗口用），我们只原样带回、不解释它。
    const desktop = context.req.query("client") === "desktop";
    const desktopState = desktop ? sanitizeDesktopState(context.req.query("state")) : undefined;
    const flow = flows.begin({
      redirectUri: redirectUriFor(context),
      ...(desktop ? { desktop: true } : {}),
      ...(desktopState === undefined ? {} : { desktopState }),
      ...(next === undefined ? {} : { next }),
    });
    return context.redirect(
      buildAuthorizeUrl({
        authorizationEndpoint: discovery.discovery.authorization_endpoint,
        clientId: config.clientId,
        codeChallenge: computeCodeChallenge(flow.codeVerifier),
        nonce: flow.nonce,
        redirectUri: flow.redirectUri,
        scope: config.scopes,
        state: flow.state,
      }),
      302,
    );
  });

  app.get(OIDC_CALLBACK_PATH, async (context) => {
    if (!config || !options.metadata || !options.fetch) {
      return context.json({ error: "SSO is not enabled" }, 404);
    }
    const url = new URL(context.req.url);

    // IdP 明确说不：这是"用户拒绝授权/参数被拒"，不是故障，单独留一条并把错误码记下来。
    const idpError = url.searchParams.get("error");
    if (idpError) {
      return fail(
        context,
        400,
        { reason: "login_rejected", target: idpError },
        "Identity provider rejected the sign-in",
      );
    }

    const code = url.searchParams.get("code")?.trim();
    const state = url.searchParams.get("state")?.trim();
    if (!code || !state) {
      return fail(
        context,
        400,
        { reason: "login_rejected", target: "missing_code_or_state" },
        "Missing code or state",
      );
    }
    const flow = flows.consume(state);
    if (!flow) {
      // state 未知或已过期：可能是超时，也可能是重放。两者都必须失败，且共用一条审计原因
      // （区分它们需要保留额外的历史状态，而那份状态的用途只有一个）。
      return fail(
        context,
        400,
        { reason: "login_rejected", target: "unknown_state" },
        "Sign-in expired, please try again",
      );
    }

    const discovery = await options.metadata.discovery();
    if (!discovery.ok) {
      return fail(
        context,
        503,
        { reason: "token_exchange_failed", target: "discovery" },
        "Identity provider is unreachable",
      );
    }

    // ---- 令牌交换 ----
    let tokenBody: Record<string, unknown>;
    try {
      const response = await options.fetch(discovery.discovery.token_endpoint, {
        body: buildTokenExchangeBody({
          clientId: config.clientId,
          code,
          codeVerifier: flow.codeVerifier,
          redirectUri: flow.redirectUri,
        }).toString(),
        headers: {
          accept: "application/json",
          "content-type": "application/x-www-form-urlencoded",
          ...(config.clientSecret
            ? { authorization: buildTokenAuthHeader(config.clientId, config.clientSecret) }
            : {}),
        },
        method: "POST",
      });
      if (response.status < 200 || response.status >= 300) {
        return fail(
          context,
          400,
          { reason: "token_exchange_failed", target: `status_${response.status}` },
          "Token exchange failed",
        );
      }
      const parsedJson: unknown = await response.json();
      const parsed = parseTokenResponse(parsedJson);
      if (!parsed.ok) {
        return fail(
          context,
          400,
          { reason: "token_exchange_failed", target: "invalid_response" },
          "Token exchange failed",
        );
      }
      tokenBody = { idToken: parsed.idToken };
    } catch {
      return fail(
        context,
        503,
        { reason: "token_exchange_failed", target: "network" },
        "Identity provider is unreachable",
      );
    }

    // ---- 验签（失败时强制刷一次 JWKS 再重试，只重试一次）----
    const verifyWith = (jwks: readonly OidcJwk[]) =>
      verifyIdToken({
        clientId: config.clientId,
        issuer: config.issuer,
        nonce: flow.nonce,
        ...(options.now ? { now: options.now() } : {}),
        token: tokenBody["idToken"] as string,
        jwks,
      });

    const keys = await options.metadata.jwks();
    if (!keys.ok) {
      return fail(
        context,
        503,
        { reason: "id_token_rejected", target: "jwks_unavailable" },
        "Identity provider is unreachable",
      );
    }
    let verified = verifyWith(keys.keys);
    if (!verified.ok) {
      const refreshed = await options.metadata.jwks({ forceRefresh: true });
      // 只有**真的刷新过**才值得重试：否则同一个令牌会拿到同一份 JWKS、再失败一次。
      if (refreshed.ok && refreshed.refreshed) verified = verifyWith(refreshed.keys);
    }
    if (!verified.ok) {
      return fail(
        context,
        403,
        { reason: "id_token_rejected", target: "verification" },
        "Sign-in token was rejected",
      );
    }

    // ---- 映射到本地账号 ----
    const source = options.resolveSource(context);
    const plan = planSsoAccount({
      autoProvision: config.autoProvision,
      // 用账号层的精确查找（用户名或邮箱、大小写不敏感、规范化只有一处），
      // 而不是扫一遍 `listUsers()` 自己比对——后者会绕过规范化，而且每次登录都是 O(n)。
      findUserByLogin: (login) => options.accountAuth.findUserByLogin(login),
      identity: {
        ...(verified.claims.email === undefined ? {} : { email: verified.claims.email }),
        ...(verified.claims.email_verified === undefined
          ? {}
          : { emailVerified: verified.claims.email_verified }),
        ...(verified.claims.name === undefined ? {} : { name: verified.claims.name }),
        subject: verified.claims.sub,
      },
      issuer: config.issuer,
    });
    if (plan.kind === "reject") {
      return fail(context, 403, { reason: "account_rejected", target: "policy" }, plan.reason);
    }

    let user: AccountUser | undefined;
    if (plan.kind === "link") {
      user = options.accountAuth.getUser(plan.userId);
    } else {
      try {
        user = await options.accountAuth.register({
          email: plan.email,
          password: unusablePassword(),
          role: "member",
          username: plan.username,
          ...(plan.displayName ? { displayName: plan.displayName } : {}),
        });
      } catch (error) {
        // 并发首登会撞唯一索引（两个人同时第一次登录）。此时不是失败：重新按邮箱找一次即可。
        if (error instanceof AccountsError && error.kind === "conflict") {
          user = options.accountAuth.findUserByLogin(plan.email);
        }
        if (!user) {
          return fail(
            context,
            403,
            { reason: "account_rejected", target: "provision_conflict" },
            "Could not provision an account for this identity",
          );
        }
      }
    }
    if (!user) {
      // 计划与实际之间账号被删掉了（管理员并发操作）：失败，但不假装成功。
      return fail(
        context,
        403,
        { reason: "account_rejected", target: "not_found" },
        "Account is unavailable",
      );
    }

    const issued = options.accountAuth.issueSessionForUser({
      clientIp: source,
      reason: "sso",
      source,
      ...(options.sessionTtlMs === undefined ? {} : { ttlMs: options.sessionTtlMs }),
      userAgent: context.req.header("user-agent") ?? "",
      userId: user.userId,
      username: user.username,
    });
    if (!issued) {
      // 账号在映射之后、签发之前被禁用：这里必须失败，`issueSessionForUser` 已记 denied 审计。
      return context.json({ error: "Account is unavailable" }, 403);
    }

    if (flow.desktop) {
      // 桌面端：把**一次性交接码**交给深链接，而不是给浏览器种 cookie。
      // 不种 cookie 是有意的——完成这次授权的浏览器多数不是用户的私有浏览器（可能是
      // 默认浏览器、也可能是共享终端），让它在我们的实例上留下一个 30 天的会话，
      // 等于在用户没看见的地方留下一个可用的身份。
      const handoff = (options.handoff ?? createDesktopAuthHandoffStore()).issue({
        expiresAt: issued.session.expiresAt,
        sessionToken: issued.token,
        user: {
          displayName: user.displayName,
          role: user.role,
          userId: user.userId,
          username: user.username,
        },
      });
      const stateQuery =
        flow.desktopState === undefined ? "" : `&state=${encodeURIComponent(flow.desktopState)}`;
      // `flow=self-hosted` 是给桌面端**认领**这次回调用的标记：官方 provider 的回调走同一个
      // `luan://oauth/callback`，没有标记就只能靠"有没有 provider 参数"去猜，猜错就是把用户的
      // 登录交错了处理方。
      return context.redirect(
        `${DESKTOP_AUTH_REDIRECT_URI}?code=${encodeURIComponent(handoff.code)}${stateQuery}&flow=self-hosted`,
        302,
      );
    }

    context.header(
      "Set-Cookie",
      `${CORE_SESSION_COOKIE_NAME}=${encodeURIComponent(issued.token)}; Path=/; HttpOnly; SameSite=Lax`,
    );
    // 回到发起登录的那一页（校验过的站内地址或同源绝对地址）；没带就回首页。
    return context.redirect(flow.next ?? "/", 302);
  });
}
