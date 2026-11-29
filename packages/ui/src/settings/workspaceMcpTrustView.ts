import type { QuinMcpServer } from "@quin/shared";

/**
 * 工作区 MCP 声明的信任视图。
 *
 * `untrusted` 是明确状态而不是「未知」：服务端根本没去连接，原因是没有批准当前声明摘要。
 * 手机远控页（Web remote control）只能展示，不能代为批准——信任写入是桌面侧行为，
 * 手机上的按钮点了必然失败，反而让用户以为是连接问题。因此这里把「状态 → 文案」与
 * 「是否可以做出决定」拆成两件事：文案两边一致，决定权只有桌面侧有。
 */
export type WorkspaceMcpTrustState = "trusted" | "untrusted" | "not_declared";

export interface WorkspaceMcpTrustView {
  readonly state: WorkspaceMcpTrustState;
  /** 行内状态文案；未声明工作区信任（用户/插件 MCP）时为 undefined。 */
  readonly copyId?:
    | "settings.mcp.trust.trusted"
    | "settings.mcp.trust.pending"
    | "settings.mcp.trust.pendingRemote";
  /** 是否渲染「信任 / 拒绝 / 撤销」入口。手机远控页恒为 false。 */
  readonly canDecide: boolean;
}

const NOT_DECLARED: WorkspaceMcpTrustView = Object.freeze({
  state: "not_declared",
  canDecide: false,
});

export function resolveWorkspaceMcpTrustView(
  server: Pick<QuinMcpServer, "scope" | "workspaceTrust">,
  options: { isWebRemoteControl?: boolean } = {},
): WorkspaceMcpTrustView {
  const workspaceTrust = server.scope === "workspace" ? server.workspaceTrust : undefined;
  if (!workspaceTrust) return NOT_DECLARED;
  const canDecide = options.isWebRemoteControl !== true;
  if (workspaceTrust.trusted === true)
    return { state: "trusted", copyId: "settings.mcp.trust.trusted", canDecide };
  return {
    state: "untrusted",
    // 手机上没有授权入口，文案必须说明去哪里批准，否则「待信任」会被当成连接故障。
    copyId: canDecide ? "settings.mcp.trust.pending" : "settings.mcp.trust.pendingRemote",
    canDecide,
  };
}
