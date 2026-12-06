/**
 * site 命令端点对外契约。
 *
 * 部署脚本（`site-deploy` skill）不持有部署服务凭证：它把请求发到 agent 内的本地端点，
 * 端点按 session token 认出会话，只放行 SITE_COMMAND_ROUTES，再由端点补上凭证转发到自建部署服务。
 * 凭证只在本进程内存里用于这一次转发，不缓存、不落盘、不进该 session 以外的 env、不进日志。
 * 这样即使 session token 泄漏，也只能在 agent 存活期间调用放行的接口，拿不到服务凭证。
 */
import type { ExecutionPort, Logger } from "@quin/contracts";

/** 放行的路径前缀与它所属的插件。只有这里列出的接口能借到部署服务身份。 */
export const SITE_COMMAND_ROUTES: readonly { prefix: string; pluginId: string }[] = [
  { prefix: "/api/v1/sites", pluginId: "quin-site" },
];

/** 端点自己产生的错误类型（invalid / auth / network / unconfigured），经响应头告诉调用方。 */
export const SITE_ENDPOINT_ERROR_HEADER = "X-Quin-Site-Endpoint-Error";

/** 发起命令的会话所在的 workspace。 */
export interface SiteCommandWorkspace {
  workspacePath: string;
  workspaceIdentity?: string;
}

/** 端点为某个 session 观察到的事实。 */
export interface SiteCommandSessionObserver {
  /** 收到 `POST /api/v1/sites/{siteId}/deployments` 时调用，早于转发，不看结果。 */
  onSiteDeploymentRequested(): void;
}

export interface SiteCommandEndpointOptions {
  /**
   * 自建部署服务的基址（`http(s)://host[:port][/base]`）。
   * 未配置时端点照常监听，但转发一律以 `unconfigured` 拒绝并给出明确文案——
   * 这样插件得到的是「未部署服务」而不是一个含糊的连接失败。
   */
  resolveSiteBaseOrigin(): string | undefined;
  /** 自建部署服务的凭证；有值时以 `Authorization: Bearer` 转发，没有则不带。 */
  resolveSiteToken?(): string | undefined;
  appVersion?: string;
  /** 走 agent 的网络配置（代理、CA）；请求体按流转发。 */
  fetch: typeof globalThis.fetch;
  logger?: Pick<Logger, "debug" | "info" | "warn">;
  platform?: NodeJS.Platform;
}

export interface SiteCommandEndpoint {
  /**
   * 该 session 的 Bash/tool 子进程要带的 env；首次调用时才开始监听，同一 session 返回同一 token。
   * workspace 和 observer 记在 session 上。close 之后返回空对象。
   */
  envForSession(
    sessionId: string,
    workspace: SiteCommandWorkspace,
    observer?: SiteCommandSessionObserver,
  ): Promise<Record<string, string>>;
  /** 作废全部 token、断开连接并删除 socket 目录；可重复调用。 */
  close(): Promise<void>;
}

export interface SiteCommandEndpointContract {
  /** 创建端点，不立即监听。一个 agent 进程一个，跨 session 共用。 */
  createSiteCommandEndpoint(options: SiteCommandEndpointOptions): SiteCommandEndpoint;
  /**
   * 包装 session 的执行端口：前台和后台命令的 env overlay 补上端点地址与 token。
   * 只改 env overlay，执行端口的其余能力按存在性透传；`base: "empty"` 的请求不注入。
   * resolveEnv 失败时照常执行（插件会按「未配置服务」报错）。
   */
  withSiteCommandEnv(
    port: ExecutionPort,
    resolveEnv: () => Promise<Record<string, string>>,
    logger?: Pick<Logger, "warn">,
  ): ExecutionPort;
}
