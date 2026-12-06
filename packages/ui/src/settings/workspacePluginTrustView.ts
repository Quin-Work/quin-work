import type { QuinPluginInfo } from "@quin/shared";

/**
 * 项目目录插件信任的界面投影。
 *
 * 与 MCP 信任（`workspaceMcpTrustView`）同一口径：手机远控页（Web remote control）只
 * 能看到状态，不能代为决定。理由相同——信任写入决定的是「这份项目声明里的 Hook / MCP /
 * 技能 / 命令 / Agent 之后会运行」，属于桌面侧（本机用户）的行为授权；手机上点「信任」
 * 等于让远端替桌面用户批准一段将被执行的代码，这是权限提升，不是便利性问题。
 *
 * 因此这里把「状态 → 文案」与「是否可以做出决定」拆成两件事：状态文案两边一致，
 * 决定权只有本机桌面侧有。远端不是「写失败」而是「不给写入口」。
 */
export type WorkspacePluginTrustState = "trusted" | "pending" | "not_declared";

export interface WorkspacePluginTrustView {
  readonly state: WorkspacePluginTrustState;
  /** 行内状态文案；用户安装的插件没有项目声明时为 undefined。 */
  readonly copyId?:
    | "settings.plugins.workspaceTrust.pending"
    | "settings.plugins.workspaceTrust.pendingRemote";
  /** 是否渲染「信任 / 撤销 / 全部信任」入口。手机远控页恒为 false。 */
  readonly canDecide: boolean;
}

const NOT_DECLARED: WorkspacePluginTrustView = Object.freeze({
  state: "not_declared",
  canDecide: false,
});

/** 信任决定权：只有本机桌面侧有；手机远控页一律只读（与 MCP 信任同一判定位置）。 */
export function resolveWorkspacePluginTrustCanDecide(
  options: { isWebRemoteControl?: boolean } = {},
): boolean {
  return options.isWebRemoteControl !== true;
}

export function resolveWorkspacePluginTrustView(
  plugin: Pick<QuinPluginInfo, "workspaceTrust">,
  options: { isWebRemoteControl?: boolean } = {},
): WorkspacePluginTrustView {
  const workspaceTrust = plugin.workspaceTrust;
  if (!workspaceTrust) return NOT_DECLARED;
  const canDecide = resolveWorkspacePluginTrustCanDecide(options);
  if (workspaceTrust.state === "trusted") {
    return { state: "trusted", canDecide };
  }
  return {
    state: "pending",
    // 手机上没有授权入口，文案必须说明去哪里批准，否则「待信任」会被当成加载故障。
    copyId: canDecide
      ? "settings.plugins.workspaceTrust.pending"
      : "settings.plugins.workspaceTrust.pendingRemote",
    canDecide,
  };
}
