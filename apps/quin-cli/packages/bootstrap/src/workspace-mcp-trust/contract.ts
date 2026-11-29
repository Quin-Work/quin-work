import type { McpPort, McpServerConfig } from "@quin/contracts";
import type { WorkspaceMcpTrustReview } from "@quin/shared";

export type { WorkspaceMcpTrustReview } from "@quin/shared";

/**
 * 准入变化通知：待审核数量、集合摘要与 workspace identity。
 *
 * 只用于刷新会话提示——它不是授权凭据，授权记录仍是唯一执行授权来源。
 */
export interface WorkspaceMcpAdmissionUpdatedPayload {
  pendingCount: number;
  bundleDigest: string;
  workspaceIdentity: string;
}

/**
 * guard 在 McpPort 之上追加的会话内刷新入口。
 *
 * Quin 的 `McpPort` 契约没有这个可选方法（上游把它加在 contracts 里），
 * 迁移范围内不动 contracts，因此在 bootstrap 侧声明成结构化子类型；
 * 网关之外拿到的是原始 port，调用方必须按可选成员处理。
 */
export interface WorkspaceMcpTrustGuardedPort extends McpPort {
  /**
   * 串行重读工作区声明并发布待审核变化。
   *
   * `reannounce=true` 时即使内容未变也重发一次（会话重建/恢复后提示需要重建）；
   * 首次无待审核项默认不发事件。
   */
  refreshWorkspaceTrustAdmission?(reannounce?: boolean): Promise<void>;
}

export interface WorkspaceMcpTrustContract {
  /** 只读当前声明及持久授权；不连接 MCP。 */
  inspect(): Promise<Record<string, WorkspaceMcpTrustReview>>;
  /** 重读当前声明；精确摘要不符则拒绝。持久写成功后返回，不启用、不连接。 */
  decide(serverName: string, declarationDigest: string, trusted: boolean): Promise<void>;
  /** 连接准入时重验；配置移除、变更、损坏或撤销后拒绝新连接。 */
  allows(serverName: string, config: McpServerConfig): Promise<boolean>;
  /** 同一目标复用此 gate；signal 失效只阻止后续操作，不关闭共享 raw port。 */
  guard(port: McpPort, signal?: AbortSignal): WorkspaceMcpTrustGuardedPort;
}
