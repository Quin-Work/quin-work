import type { UserInfo } from "@quin/shared";
import { parseOAuthState, resolveSafeAppReturnTo } from "./oauthStateCodec.js";
import {
  createBrowserSessionLoginFetch,
  readSsoStatus,
  type SessionLoginClient,
  type SessionLoginFetch,
} from "./sessionLogin.js";
import {
  WEB_QUIN_AUTH_CONFIG,
  buildLogoutUrl,
  buildSessionUrl,
  buildSsoStartUrl,
  rememberReturnTarget,
  sanitizeWebReturnTarget,
  takeReturnTarget,
  webAuthEndpointUrl,
  type ReturnTargetStorage,
  type WebQuinAuthConfig,
} from "./webQuinAuth.js";

/**
 * Web 端登录（PRD-Quin-Work.md FR-4.15）。
 *
 * 这里**不再有浏览器侧换令牌那一段**：会话由自托管实例在 OIDC 回调里建立，浏览器拿到的
 * 是一个 `HttpOnly` 会话 cookie（`SameSite=Lax`）。这条链路上有两个必须记住的事实：
 *
 *   1. **跨域重定向只能整页跳转**：`/api/auth/oidc/start` 会 302 到 IdP，用 fetch 跟过去会被
 *      CORS 挡住，症状是"点了登录没反应，控制台一条跨域错误"；
 *   2. **cookie 不会跟着跨 origin 跳回来**：回调必须回到实例自己的 origin（服务端再按
 *      `next` 把我们送回来），所以 dev 下跨 origin 的整页跳转只能算"尽力而为"。
 */

export interface WebAuthCallbackResult {
  userInfo: UserInfo;
  appReturnTo: string | null;
}

/** 登录入口的两种姿势：`account` 走实例登录页，`sso` 直接进企业身份提供方。 */
export type WebAuthLoginMode = "account" | "auto" | "sso";

export interface WebAuthLoginOptions {
  appReturnTo?: string;
  mode?: WebAuthLoginMode;
}

interface WebAuthServiceRuntime {
  assign(url: string): void;
  getCurrentHref(): string;
  getCurrentOrigin(): string;
}

interface WebAuthServiceDependencies {
  config?: WebQuinAuthConfig;
  fetch?: SessionLoginFetch;
  runtime?: WebAuthServiceRuntime;
  /** 记住"登录后回到哪一页"的存储；缺省用 sessionStorage，注入是为了可测与隐私模式降级。 */
  storage?: ReturnTargetStorage;
}

interface WebSessionPayload {
  user?: {
    displayName?: unknown;
    userId?: unknown;
    username?: unknown;
  };
}

function createDefaultRuntime(): WebAuthServiceRuntime {
  return {
    assign: (url) => {
      window.location.assign(url);
    },
    getCurrentHref: () => window.location.href,
    getCurrentOrigin: () => window.location.origin,
  };
}

/** `/api/auth/session` 的形状 → `UserInfo`；缺字段返回 null，绝不编造一个"User"。 */
function toUserInfo(payload: WebSessionPayload): UserInfo | null {
  const user = payload.user;
  if (!user) return null;
  const { displayName, userId, username } = user;
  if (typeof userId !== "string" || typeof username !== "string") return null;
  return {
    displayName: typeof displayName === "string" && displayName.trim() ? displayName : username,
    id: userId,
    username,
  };
}

export class WebAuthService {
  private readonly config: WebQuinAuthConfig;
  private readonly client: SessionLoginClient;
  private readonly runtime: WebAuthServiceRuntime;
  private readonly storage: ReturnTargetStorage | undefined;

  constructor(dependencies: WebAuthServiceDependencies = {}) {
    this.config = dependencies.config ?? WEB_QUIN_AUTH_CONFIG;
    this.client = {
      baseUrl: this.config.baseUrl,
      fetch: dependencies.fetch ?? createBrowserSessionLoginFetch(),
    };
    this.runtime = dependencies.runtime ?? createDefaultRuntime();
    this.storage = dependencies.storage;
  }

  /**
   * 发起登录：先记住"回来要去哪"，再整页跳到实例。
   *
   * 先记后跳不能颠倒：跳走那一刻页面就没了，任何"等回来再记"的写法都会丢返回位置。
   */
  async startLogin(options: WebAuthLoginOptions = {}): Promise<void> {
    const mode = options.mode ?? "auto";
    const target = sanitizeWebReturnTarget(options.appReturnTo ?? this.runtime.getCurrentHref(), {
      ...(this.config.devOrigin && this.config.allowDevReturnToRedirect
        ? { allowDevOrigin: this.config.devOrigin }
        : {}),
      currentOrigin: this.runtime.getCurrentOrigin(),
    });
    rememberReturnTarget(target, this.storage);

    const useSso =
      mode === "sso" || (mode === "auto" && (await readSsoStatus(this.client)).enabled);
    this.runtime.assign(
      useSso ? buildSsoStartUrl(this.config, target) : webAuthEndpointUrl(this.config, "/"),
    );
  }

  /**
   * 回调页：会话已经由实例建好，这里只**核实**它，然后回到用户原本要去的页面。
   *
   * 不再解析 code/state 去换令牌——`state` 只剩"我原来想打开哪个分享"这一层信息。
   */
  async handleCallback(url: string): Promise<WebAuthCallbackResult | null> {
    const parsed = new URL(url);
    const idpError = parsed.searchParams.get("error");
    if (idpError) {
      throw new Error(`OAuth login failed: ${idpError}`);
    }

    const statePayload = parseOAuthState(parsed.searchParams.get("state") ?? "");
    const userInfo = await this.readSession();
    if (!userInfo) {
      // 回调到了、但实例没有会话：多数是部署没启用账号体系，或 cookie 被跨 origin 拦下了。
      throw new Error("Sign-in did not establish a session on this instance");
    }

    return {
      userInfo,
      appReturnTo:
        takeReturnTarget(this.storage) ??
        resolveSafeAppReturnTo(statePayload?.app_return_to, {
          currentOrigin: this.runtime.getCurrentOrigin(),
        }) ??
        null,
    };
  }

  /** 当前浏览器是否已持有实例会话；拿不到答案一律当作"没有"，不把 401 混成网络故障。 */
  async restoreCachedSession(): Promise<UserInfo | null> {
    return await this.readSession();
  }

  /**
   * 会话是 `HttpOnly` cookie，脚本里拿不到，也**不该**拿得到。
   *
   * 分享页因此改用同源 cookie 认证（`fetch` 默认带 `same-origin` 凭据）；保留这个方法是为了
   * 让调用点不必关心凭据形态——它的返回值 `null` 就是"没有可用的 bearer 令牌"。
   */
  getQuinJwtToken(): string | null {
    return null;
  }

  async logout(): Promise<void> {
    try {
      await this.client.fetch(buildLogoutUrl(this.config), { method: "POST" });
    } catch {
      // 退出登录失败不该把页面卡住：下次请求仍会按会话状态重新判定。
    }
  }

  private async readSession(): Promise<UserInfo | null> {
    try {
      const response = await this.client.fetch(buildSessionUrl(this.config), {});
      if (response.status !== 200) return null;
      return toUserInfo((await response.json()) as WebSessionPayload);
    } catch {
      return null;
    }
  }
}

export function createWebAuthService(): WebAuthService {
  return new WebAuthService();
}
