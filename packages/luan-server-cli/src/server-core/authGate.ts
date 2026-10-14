import type { Context, MiddlewareHandler } from "hono";
import { getConnInfo } from "@hono/node-server/conninfo";
import { createServiceLogger } from "@luan/services/node";
import {
  FORWARDED_FOR_HEADER,
  allowsBearerSharedToken,
  buildSharedTokenCookie,
  isTokenProtectedPath,
  readSharedToken,
  resolveClientAddress,
  type AuthThrottle,
  type TrustedProxyConfig,
} from "@luan/services";
import type { AccountAuthService, AccountUser } from "@luan/services/node";
import type { ServerAdminCredential } from "./adminCredential.js";
import { readSessionToken } from "./authRoutes.js";

const log = createServiceLogger("server-core");

/**
 * 凭据事件（FR-4.6「审计」）。
 *
 * 这里只定义**事件形态与发射点**；持久化、不可篡改、JSONL/CEF 导出属 FR-4.7。
 */
export interface CoreAuthEvent {
  at: number;
  pathname: string;
  reason: "granted" | "rejected" | "rate_limited";
  /** 来源地址；反代场景下是代理地址，见 `accounts/authThrottle.ts` 的已知边界。 */
  source: string;
}

export function logCoreAuthEvent(event: CoreAuthEvent): void {
  // 只记事件的形状与来源，绝不记凭据本身（AGENTS.md）。
  const message = `auth ${event.reason} source=${event.source} path=${event.pathname}`;
  if (event.reason === "granted") log.debug(message);
  else log.warn(message);
}

/**
 * 审计里的主体口径。
 *
 * 三种身份各有明确含义，**不要合并成「已认证/未认证」**：共享凭据是服务器级破窗路径
 * （FR-4.1），它的行为不该与某个具体账号混在一起；未认证的调用方在分享读端点上完全合法
 * （持码即访问），记成 `anonymous` 才不影响「谁发布的」这类检索。
 */
export function describeCoreCaller(identity: CoreCallerIdentity): string {
  return auditActorForCaller(
    identity.kind === "shared-root"
      ? { isRoot: true }
      : identity.kind === "account"
        ? { isRoot: false, userId: identity.user.userId }
        : { isRoot: false },
  );
}

/**
 * 审计主体串的**单一实现**：团队路由自己解析主体（`resolveActor` 已经算过一次），
 * 而闸门侧走的是 `CoreCallerIdentity`——两条路的产物必须是同一套取值，
 * 否则同一份审计里会出现「root」与「shared-root」两种写法，聚合直接失真。
 */
export function auditActorForCaller(input: { isRoot: boolean; userId?: string | undefined }): string {
  if (input.isRoot) return "shared-root";
  return input.userId?.trim() || "anonymous";
}

/**
 * 限流键与审计里的来源地址。
 *
 * FR-4.5：绝不直接用 socket 对端地址——那在反代后会把所有请求归到一个键上，
 * 限流退化成全局。改为经 `resolveClientAddress` 走信任边界：
 * 未声明信任时它**就是**对端地址（行为不变），声明后才采信 `X-Forwarded-For`。
 */
export function resolveAuthSource(context: Context, trust: TrustedProxyConfig | undefined): string {
  let remoteAddress: string | undefined;
  try {
    remoteAddress = getConnInfo(context).remote.address;
  } catch {
    // 非 Node adapter（或测试里直接调 app.fetch）时拿不到连接信息。
    remoteAddress = undefined;
  }

  const forwardedFor = context.req.header(FORWARDED_FOR_HEADER);
  return resolveClientAddress({ forwardedFor, remoteAddress, trust }) ?? "unknown";
}

/**
 * 校验凭据：`?token=` 命中即下发 cookie，之后靠 cookie 维持。
 *
 * 传送方式（受保护前缀、cookie 名、解析与编码）已收敛到 `@luan/services` 的
 * `sharedToken.ts`——两套 server 曾各维护一份，是 FR-12 点名的漂移源。
 * 这里保留的只有「本 server 怎么校验这个值」（sha256 比对）。
 */
export function hasValidCoreToken(context: Context, credential: ServerAdminCredential): boolean {
  const pathname = new URL(context.req.url).pathname;
  const reading = readSharedToken({
    // Bearer 只在分享写端点上放行（客户端契约要求）；`/api/*` 与 `/ws` 维持 query/cookie。
    authorizationHeader: allowsBearerSharedToken(pathname)
      ? context.req.header("authorization")
      : undefined,
    cookieHeader: context.req.header("cookie"),
    requestUrl: context.req.url,
  });
  if (!reading || !credential.verify(reading.token)) return false;
  // 只有从 query 来的才下发 cookie：命中 cookie / bearer 时重复下发是多余的 Set-Cookie，
  // 而 bearer 是调用方每次显式携带的凭据，它不需要也无法从 cookie 里获得续期。
  if (reading.source === "query") context.header("Set-Cookie", buildSharedTokenCookie(reading.token));
  return true;
}


export interface CoreAuthGateOptions {
  accountAuth?: AccountAuthService | undefined;
  adminCredential: ServerAdminCredential;
  onAuthEvent: (event: CoreAuthEvent) => void;
  throttle: AuthThrottle;
  trust: TrustedProxyConfig | undefined;
}

/**
 * 调用者身份。
 *
 * 闸门此前只回答「是否放行」（一个布尔），于是**认证与授权被压成了同一件事**：
 * `/ws` 这类业务通道拿到的是「过了闸门」，无从知道调用者是谁，也就无法按团队/角色
 * 过滤可见范围（FR-4.4 的缺口就在这里）。
 */
export type CoreCallerIdentity =
  | { kind: "shared-root" }
  | { kind: "account"; user: AccountUser }
  | { kind: "none" };

/**
 * 解析调用者身份。**判定顺序即语义**：共享凭据是破窗路径，与账号并存时按 root 处理。
 *
 * 与改动前的行为逐字等价（原来就是 `hasValidCoreToken(...) || hasAccountSession(...)`，
 * 且 `hasValidCoreToken` 的 Set-Cookie 副作用同样只发生一次），差别只是把「是谁」返回出来。
 */
export function resolveCoreCallerIdentity(
  context: Context,
  options: { accountAuth?: AccountAuthService | undefined; adminCredential?: ServerAdminCredential | undefined },
): CoreCallerIdentity {
  // 未配置共享凭据时就没有破窗路径，直接看账号会话。
  if (options.adminCredential && hasValidCoreToken(context, options.adminCredential)) {
    return { kind: "shared-root" };
  }
  const accountAuth = options.accountAuth;
  if (accountAuth) {
    const token = readSessionToken(context);
    if (token !== undefined) {
      const resolved = accountAuth.resolveSession(token);
      if (resolved) return { kind: "account", user: resolved.user };
    }
  }
  return { kind: "none" };
}

/**
 * 共享凭据闸门（FR-4.1 / FR-4.6 / FR-4.2 的交汇点）。
 *
 * 放行条件：**共享凭据或有效账号会话，任一满足**。前者是破窗路径，后者是用户身份
 * （理由见 `authRoutes.ts` 的说明）。限流按 FR-4.5 解析出的来源计数。
 */
export function createCoreAuthGate(options: CoreAuthGateOptions): MiddlewareHandler {
  const { adminCredential, onAuthEvent, throttle, trust } = options;

  return async (context, next) => {
    const pathname = new URL(context.req.url).pathname;
    if (!isTokenProtectedPath(pathname)) {
      await next();
      return;
    }

    // FR-4.6：按来源地址限流。冷却期内直接 429，连凭据比较都不做，
    // 不给攻击者用校验耗时做侧信道的窗口，也省掉每次比对的成本。
    const source = resolveAuthSource(context, trust);
    const retryAfterMs = throttle.retryAfterMs(source);
    if (retryAfterMs > 0) {
      const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
      onAuthEvent({ at: Date.now(), pathname, reason: "rate_limited", source });
      context.header("Retry-After", String(retryAfterSeconds));
      return context.json({ error: "Too Many Requests" }, 429);
    }

    if (resolveCoreCallerIdentity(context, { accountAuth: options.accountAuth, adminCredential }).kind !== "none") {
      throttle.recordSuccess(source);
      onAuthEvent({ at: Date.now(), pathname, reason: "granted", source });
      await next();
      return;
    }

    throttle.recordFailure(source);
    onAuthEvent({ at: Date.now(), pathname, reason: "rejected", source });
    return context.json({ error: "Unauthorized" }, 401);
  };
}
