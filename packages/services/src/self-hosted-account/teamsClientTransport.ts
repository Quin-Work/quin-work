/**
 * 团队接口的传输层（PRD-Quin-Work.md FR-5.1 / FR-5.2 的客户端一半）。
 *
 * 三条不变量，与同目录的 `selfHostedAccountClient` 同口径：
 *   1. **永不抛**：调用点在渲染流程里，抛出会把"点了一下按钮"变成界面崩溃；
 *   2. **错误文案不含令牌、也不含完整地址**：失败结果是要直接显示给用户的，
 *      而 `fetch` 抛出的原始 message 里恰恰可能带着整个 URL（含查询串）。
 *      所以这里**不转发** `error.message`，只按分类给一句话——这是刻意的信息损失；
 *   3. **业务结果与链路问题分开**：401 / 403 / 404 / 409 是服务端的判定（重试无用，
 *      要么换凭据、要么换角色、要么改状态），网络失败与超时才是"链路不通，稍后再试"。
 */

/** 注入的 HTTP 端口（测试用假实现；真实调用传 `globalThis.fetch`）。 */
export interface TeamsFetchResponse {
  readonly json: () => Promise<unknown>;
  readonly status: number;
}

export interface TeamsFetchInit {
  readonly body?: string;
  readonly headers?: Record<string, string>;
  readonly method?: string;
  readonly signal?: AbortSignal;
}

export type TeamsFetch = (url: string, init?: TeamsFetchInit) => Promise<TeamsFetchResponse>;

export interface TeamsTransportConfig {
  readonly baseUrl?: string | undefined;
  readonly token?: string | undefined;
}

export type TeamFailureReason =
  /** 没配 `baseUrl` / `token`：请求**根本没发出去**。 */
  | "unconfigured"
  /** 401：没登录，或会话令牌已失效。 */
  | "unauthorized"
  /** 403：已登录但角色不够（也用于兑换绑定到别人邮箱的邀请）。 */
  | "forbidden"
  /** 404：不存在，**或**无权访问——服务端刻意不区分。 */
  | "notFound"
  /** 409：当前状态不允许（已是成员、owner 角色未移交、同名冲突）。 */
  | "conflict"
  /** 400：请求内容不合规（角色取值、必填字段、邀请码不可用）。 */
  | "invalid"
  /** fetch 抛了：链路问题。 */
  | "network"
  /** 超时：同样是链路问题，但说法不同（用户该等或查地址，而不是查网络）。 */
  | "timeout"
  /** 2xx 但响应体形状不认识：实例版本可能不匹配。 */
  | "malformed"
  /** 其它状态码。 */
  | "unexpected";

export interface TeamFailure {
  readonly ok: false;
  /** 可以直接显示给用户的一句话；不含令牌、不含完整地址。 */
  readonly error: string;
  readonly reason: TeamFailureReason;
  /** 服务端状态码；`unconfigured` / `network` / `timeout` / `malformed` 时为 `undefined`。 */
  readonly status?: number;
}

export type TeamResult<T> = ({ readonly ok: true } & T) | TeamFailure;
/** 无回传内容的动作（加成员、移除、撤销邀请……）的成功结果。 */
export type TeamActionOutcome = { readonly ok: true } | TeamFailure;

export const TEAMS_FETCH_TIMEOUT_MS = 8_000;

export const TEAMS_UNCONFIGURED_ERROR =
  "还没连接自托管实例：先在设置的「自托管权益」里填写服务地址与访问令牌。";

const DEFAULT_FAILURE_MESSAGES: Record<TeamFailureReason, string> = {
  conflict: "当前状态不允许这次变更（例如对方已经是成员，或所有权还没移交）。",
  forbidden: "这个团队里你的角色不允许做这件事。",
  invalid: "实例拒绝了这次请求的内容。",
  malformed: "实例返回了无法识别的响应。",
  network: "连不上自托管实例：请检查网络与实例地址。",
  notFound: "目标不存在，或者你的账号看不到它。",
  timeout: "自托管实例没有及时响应：请确认地址可达后重试。",
  unauthorized: "实例拒绝了这次请求：登录可能已过期，请重新连接实例。",
  unconfigured: TEAMS_UNCONFIGURED_ERROR,
  unexpected: "实例返回了意外的状态码。",
};

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/u, "");
}

/**
 * 查询串。手写而不是 `URLSearchParams`：这是个纯字符串拼接，且**顺序稳定**——
 * 测试要能对完整 URL 做等值断言，`URLSearchParams` 的编码规则（空格 → `+`）
 * 与服务端 `context.req.query` 的解读也要对得上，这里都是普通 ASCII 键值。
 */
function querySuffix(query: Record<string, string> | undefined): string {
  if (!query) return "";
  const entries = Object.entries(query);
  if (entries.length === 0) return "";
  return `?${entries.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&")}`;
}

function teamFailure(
  reason: TeamFailureReason,
  messages?: Partial<Record<TeamFailureReason, string>>,
  status?: number,
): TeamFailure {
  return {
    error: messages?.[reason] ?? DEFAULT_FAILURE_MESSAGES[reason],
    ok: false,
    reason,
    ...(status === undefined ? {} : { status }),
  };
}

function statusToReason(status: number): TeamFailureReason | undefined {
  switch (status) {
    case 400:
      return "invalid";
    case 401:
      return "unauthorized";
    case 403:
      return "forbidden";
    case 404:
      return "notFound";
    case 409:
      return "conflict";
    default:
      return undefined;
  }
}

export interface TeamRequestInput<T> {
  readonly config: TeamsTransportConfig | undefined;
  readonly fetch: TeamsFetch;
  readonly method: "DELETE" | "GET" | "POST";
  /** `/api/...` 开头的路径；基址来自 `config.baseUrl`。 */
  readonly path: string;
  /** 查询串（不带 `?`）；只有需要显式索取归档视图的端点会用到。 */
  readonly query?: Record<string, string> | undefined;
  readonly body?: unknown;
  /** 单个端点对某个失败分类的专门说法（覆盖默认文案）。 */
  readonly messages?: Partial<Record<TeamFailureReason, string>> | undefined;
  /** 2xx 响应体的解析；返回 `undefined` 即判 `malformed`。 */
  readonly read: (body: unknown) => T | undefined;
}

/**
 * 发一次请求并分类结果。**所有**端点都经这里，因此"鉴权头怎么写""哪个状态码算哪类失败"
 * 只有一处，测试也只需要钉这一处。
 */
export async function requestTeamEndpoint<T>(input: TeamRequestInput<T>): Promise<TeamResult<T>> {
  const baseUrl = input.config?.baseUrl?.trim() ?? "";
  const token = input.config?.token?.trim() ?? "";
  // 未配置时**不发请求**：拿一个空地址去 fetch 只会得到一条无意义的网络错误，
  // 而且会把"还没连接实例"说成"连不上实例"。
  if (baseUrl === "" || token === "") return teamFailure("unconfigured", input.messages);

  const hasBody = input.body !== undefined;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TEAMS_FETCH_TIMEOUT_MS);
  let response: TeamsFetchResponse;
  try {
    response = await input.fetch(
      `${trimTrailingSlash(baseUrl)}${input.path}${querySuffix(input.query)}`,
      {
        ...(hasBody ? { body: JSON.stringify(input.body) } : {}),
        headers: {
          accept: "application/json",
          authorization: `Bearer ${token}`,
          ...(hasBody ? { "content-type": "application/json" } : {}),
        },
        method: input.method,
        signal: controller.signal,
      },
    );
  } catch {
    // 刻意丢弃原始错误：它可能把完整 URL（含令牌所在的查询串）带进用户能看到的文案里。
    return teamFailure(controller.signal.aborted ? "timeout" : "network", input.messages);
  } finally {
    clearTimeout(timer);
  }

  const reason = statusToReason(response.status);
  if (reason) return teamFailure(reason, input.messages, response.status);
  if (response.status < 200 || response.status >= 300) {
    return teamFailure("unexpected", input.messages, response.status);
  }

  const body: unknown = await response.json().catch(() => undefined);
  let parsed: T | undefined;
  try {
    parsed = input.read(body);
  } catch {
    parsed = undefined;
  }
  if (parsed === undefined) return teamFailure("malformed", input.messages);
  return Object.assign({ ok: true } as const, parsed);
}

/** 成功但无内容的动作（服务端回 `{ ok: true }`）只要状态码对就算成功。 */
export const acceptEmptyBody = (): Record<string, never> => ({});
