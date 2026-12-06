/**
 * 插件 hook 授权态在界面上的投影（PRD-Quin-Work.md FR-6.12）。
 *
 * 为什么单独成模块：这一段是"界面要不要给用户按钮、给哪个按钮"的判断，而它的错误形态
 * 是**静默的**——多余一个按钮让用户以为能授权，或者少一个按钮让 hook 永远跑不起来
 * 而无人知道原因。所以判定抽出来做成纯函数并单测，组件只负责渲染文案。
 *
 * 三态：
 * - `trusted`：已授权（`hookTrusted === true`）；
 * - `untrusted`：有 hook 且明确不是授权态（`hookTrusted === false`）——这是唯一需要
 *   用户做决定的状态；
 * - `unknown`：没有 hook，或装配方没做这项判定（老 agent / 直接构造的数据）。
 *   **未知不给按钮**：把"我们不知道"渲染成"未授权，点这里授权"会引导用户去处理一个
 *   可能根本不存在的问题。
 *
 * 决定权（`canDecide`）与状态文案分开表达，与项目目录插件信任
 * （`workspacePluginTrustView`）同一口径：手机远控页（Web remote control）只能看到状态，
 * 不能代为决定。理由相同——插件 hook 授权解锁的是「插件声明的命令会在本机被触发时执行」，
 * 属于桌面侧（本机用户）的行为授权；手机上点「授权」等于让远端替桌面用户批准一段将被
 * 执行的命令，这是权限提升。RPC 层已按 `workspace_hook_trust_remote_read_only` 拒绝写入，
 * 这里让 UI 与 RPC 同口径：远端不是「写失败」而是「不给写入口」。
 */

export type PluginHookTrustState = "trusted" | "untrusted" | "unknown";

export interface PluginHookTrustView {
  /** 有 hook 声明时才需要考虑授权——没有 hook 的插件不该出现任何授权入口。 */
  readonly hasHooks: boolean;
  readonly state: PluginHookTrustState;
  /** 界面该显示的动作；`none` 表示不给按钮（没 hook、状态未知、或远端只读）。 */
  readonly action: "authorize" | "revoke" | "none";
  /** 是否渲染「授权 / 撤销」入口。手机远控页恒为 false。 */
  readonly canDecide: boolean;
  /**
   * 行内状态文案；有按钮可点、或无需说明时为 undefined。
   * 远端只读时必须有文案：否则用户只看到「没有按钮」，分不清是已授权还是写不了。
   */
  readonly copyId?:
    | "settings.hooks.plugin.trustRequired"
    | "settings.hooks.plugin.trustRequiredRemote"
    | "settings.hooks.plugin.trustedRemote";
}

/** 信任决定权：只有本机桌面侧有；手机远控页一律只读（与 MCP / 项目插件信任同一判定位置）。 */
export function resolvePluginHookTrustCanDecide(
  options: { isWebRemoteControl?: boolean } = {},
): boolean {
  return options.isWebRemoteControl !== true;
}

export function resolvePluginHookTrustView(
  plugin: {
    hookDetails?: readonly unknown[] | undefined;
    hookTrusted?: boolean | undefined;
  },
  options: { isWebRemoteControl?: boolean } = {},
): PluginHookTrustView {
  const hasHooks = (plugin.hookDetails?.length ?? 0) > 0;
  if (!hasHooks) {
    return { action: "none", canDecide: false, hasHooks: false, state: "unknown" };
  }
  const canDecide = resolvePluginHookTrustCanDecide(options);
  if (plugin.hookTrusted === true) {
    // 远端没有撤销入口，状态文案必须说明当前是「已授权」，否则用户无法判断 hook 会不会跑。
    return canDecide
      ? { action: "revoke", canDecide, hasHooks: true, state: "trusted" }
      : {
          action: "none",
          canDecide,
          copyId: "settings.hooks.plugin.trustedRemote",
          hasHooks: true,
          state: "trusted",
        };
  }
  if (plugin.hookTrusted === false) {
    return {
      action: canDecide ? "authorize" : "none",
      canDecide,
      // 手机上没有授权入口，文案必须说清「去桌面端授权」，否则会被当成加载故障。
      copyId: canDecide
        ? "settings.hooks.plugin.trustRequired"
        : "settings.hooks.plugin.trustRequiredRemote",
      hasHooks: true,
      state: "untrusted",
    };
  }
  return { action: "none", canDecide, hasHooks: true, state: "unknown" };
}

/**
 * 界面上的"未授权"提示是否该出现。与 {@link resolvePluginHookTrustView} 的 `untrusted`
 * 同源，单独导出是因为提示与按钮的**触发条件可能不同**：提示要在用户没注意到时也给信号，
 * 而按钮还受"正在写入"之类的瞬时状态影响。
 */
export function pluginHookTrustNeedsAttention(plugin: {
  hookDetails?: readonly unknown[] | undefined;
  hookTrusted?: boolean | undefined;
}): boolean {
  return resolvePluginHookTrustView(plugin).state === "untrusted";
}

/** 切换后的乐观值：授权 → true，撤销 → false（服务面只接受这两个方向）。 */
export function nextHookTrustValue(action: "authorize" | "revoke"): boolean | undefined {
  if (action === "authorize") return true;
  if (action === "revoke") return false;
  return undefined;
}

/**
 * 写入被拒绝时，共享 error 里存放的 i18n message id。
 *
 * RPC 层对远端只读返回 `{ accepted: false, reasonCode }` 而不是抛错，调用方若只等
 * `await` 结束就会走成功路径——用户看到「点了没反应」。所以 store 必须按 reasonCode
 * 落一条错误；这里把 reasonCode 映射成**可读文案的键**而不是原始枚举字面量，
 * 避免把内部 id 渲染到界面上（与 `workspaceHookTrustState` 的 reasonCode 映射同一思路）。
 */
const PLUGIN_HOOK_TRUST_REASON_CODE_MESSAGE_IDS: Record<string, string> = {
  workspace_hook_trust_remote_read_only: "settings.hooks.plugin.trustFailedRemote",
};

const PLUGIN_HOOK_TRUST_REASON_CODE_FALLBACK_ID = "settings.hooks.plugin.trustFailed";

export function resolvePluginHookTrustFailureMessageId(reasonCode: string | undefined): string {
  if (!reasonCode) return PLUGIN_HOOK_TRUST_REASON_CODE_FALLBACK_ID;
  return (
    PLUGIN_HOOK_TRUST_REASON_CODE_MESSAGE_IDS[reasonCode] ??
    PLUGIN_HOOK_TRUST_REASON_CODE_FALLBACK_ID
  );
}

/**
 * 共享 error 可能是两类内容：底层异常的自然语言，或本模块写入的 i18n message id
 * （{@link resolvePluginHookTrustFailureMessageId} 的返回值）。
 *
 * 判据用 `settings.` 前缀而不是查表：reasonCode 映射会继续增加，但「store 写入的是
 * message id」这一条是稳定的，且 message id 始终以 `settings.` 开头——底层异常文本
 * 不会（错误文案不以配置键命名空间开头）。缺键时 `formatMessage` 会回退成 id 本身
 * 并留痕，不会白屏。
 */
export function isPluginHookTrustErrorMessageId(error: string): boolean {
  return error.startsWith("settings.");
}
