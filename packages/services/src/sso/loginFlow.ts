/**
 * OIDC 登录握手的本地状态：state、nonce 与 PKCE verifier。
 *
 * 三个值各有唯一职责，**不能合并**：
 *   - `state`  —— 回调与发起是同一段流程（CSRF / 会话固定）。一次性使用，用过即删。
 *   - `nonce`  —— 回来的 id_token 就是为**这次**登录签发的（重放保护）。缺它的话，
 *                 一个被截获的、还没过期的 id_token 可以被直接塞进回调换到会话。
 *   - `codeVerifier` —— PKCE 的私密部分，只在本机存在，换令牌时才发出去。
 *
 * 存储刻意做成**进程内、一次性、有上限**：
 *   - 进程内：这是几分钟寿命的握手状态，落盘等于把"能被重放的凭据"写进磁盘；
 *   - 一次性：`consume` 里先删后校验（顺序见实现），成功与失败都不再留；
 *   - 有上限：`/start` 是一个**匿名**端点，没有上限的话一个循环重定向或爬虫就能把内存吃满。
 */

import { randomBytes } from "node:crypto";
import { createCodeVerifier } from "./pkce.js";

/** 握手状态的有效期。授权页面停留、二次验证、密码重置都在这个窗口里完成；10 分钟是常见取值。 */
export const OIDC_LOGIN_FLOW_TTL_MS = 10 * 60 * 1000;
/** 同时挂起的握手数上限：超过后淘汰最早的（正常用户不会同时开几百个登录页）。 */
export const OIDC_LOGIN_FLOW_MAX_PENDING = 256;

export interface OidcLoginFlow {
  readonly codeVerifier: string;
  readonly createdAt: number;
  /**
   * 这次握手是不是为**桌面端**发起的（`?client=desktop`）。
   *
   * 存下来的理由与 `next` 相同：回调时无法从请求里看出"是谁在等结果"，而这个区别决定了
   * 回调是给浏览器种 cookie 还是把一次性交接码交给 `quin://` 深链接。
   */
  readonly desktop?: boolean;
  /** 桌面端自己的路由键，回调时原样带回（校验见 `server-core/desktopAuthHandoff.ts`）。 */
  readonly desktopState?: string;
  /**
   * 登录成功后要回到的站内地址（校验过，见 `server-core/ssoNext.ts`）。
   *
   * 存下来的理由与 `redirectUri` 相同：**发起**与**回调**是两个请求，用户去 IdP 转了一圈
   * 回来时，我们没有别的地方还记得"他本来要打开哪一页"。缺失时回首页。
   */
  readonly next?: string;
  readonly nonce: string;
  /**
   * 授权请求里用的回调地址。
   *
   * 存下来是**正确性要求**：RFC 6749 §4.1.3 要求换令牌时的 `redirect_uri` 与授权时**逐字相同**，
   * 而回调可能落在另一个主机名上（`localhost` 与 `127.0.0.1` 是两个不同的 origin，
   * 反代后面更是如此），届时刻推导出来的地址与授权时不一致，IdP 会回 `invalid_grant`
   * ——看起来像"授权码过期"，实际是地址对不上。
   */
  readonly redirectUri: string;
  readonly state: string;
}

export interface OidcLoginFlowStore {
  /** 发起一次登录：生成并记住这些值，返回它们供拼授权 URL。 */
  begin(input: {
    readonly redirectUri: string;
    readonly next?: string;
    readonly desktop?: boolean;
  /** 桌面端自己的路由键，回调时原样带回（校验见 `server-core/desktopAuthHandoff.ts`）。 */
  readonly desktopState?: string;
  }): OidcLoginFlow;
  /** 按 state 取回并**立刻删除**；过期或未知返回 `undefined`。 */
  consume(state: string): OidcLoginFlow | undefined;
  /** 当前挂起数（仅用于测试与诊断）。 */
  pending(): number;
}

export interface OidcLoginFlowStoreOptions {
  /** 注入时钟，让"过期即失效"可测。 */
  readonly now?: (() => number) | undefined;
  readonly ttlMs?: number | undefined;
  readonly maxPending?: number | undefined;
}

export function createOidcLoginFlowStore(
  options: OidcLoginFlowStoreOptions = {},
): OidcLoginFlowStore {
  const now = options.now ?? Date.now;
  const ttlMs = options.ttlMs ?? OIDC_LOGIN_FLOW_TTL_MS;
  const maxPending = options.maxPending ?? OIDC_LOGIN_FLOW_MAX_PENDING;
  /** 插入顺序即淘汰顺序（Map 保证），不需要额外的时间排序结构。 */
  const flows = new Map<string, OidcLoginFlow>();

  const prune = (at: number): void => {
    for (const [state, flow] of flows) {
      if (at - flow.createdAt >= ttlMs) flows.delete(state);
    }
  };

  return {
    begin(input) {
      const createdAt = now();
      prune(createdAt);
      while (flows.size >= maxPending) {
        // 淘汰最早的：被淘汰的登录会让用户看到一次"登录已过期"，这是有上限时正确的取舍。
        const oldest = flows.keys().next();
        if (oldest.done === true) break;
        flows.delete(oldest.value);
      }
      const flow: OidcLoginFlow = {
        codeVerifier: createCodeVerifier(),
        createdAt,
        ...(input.desktop === true ? { desktop: true } : {}),
        ...(input.desktopState === undefined ? {} : { desktopState: input.desktopState }),
        ...(input.next === undefined ? {} : { next: input.next }),
        nonce: randomBytes(16).toString("base64url"),
        redirectUri: input.redirectUri,
        state: randomBytes(32).toString("base64url"),
      };
      flows.set(flow.state, flow);
      return flow;
    },

    consume(state) {
      const at = now();
      prune(at);
      const flow = flows.get(state);
      // 先删再看：即使后面发现已过期，这个 state 也不能再被使用第二次。
      flows.delete(state);
      if (!flow) return undefined;
      return at - flow.createdAt >= ttlMs ? undefined : flow;
    },

    pending: () => flows.size,
  };
}
