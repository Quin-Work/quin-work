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
 */

export type PluginHookTrustState = "trusted" | "untrusted" | "unknown";

export interface PluginHookTrustView {
  /** 有 hook 声明时才需要考虑授权——没有 hook 的插件不该出现任何授权入口。 */
  readonly hasHooks: boolean;
  readonly state: PluginHookTrustState;
  /** 界面该显示的动作；`none` 表示不给按钮（没 hook、或状态未知）。 */
  readonly action: "authorize" | "revoke" | "none";
}

export function resolvePluginHookTrustView(plugin: {
  hookDetails?: readonly unknown[] | undefined;
  hookTrusted?: boolean | undefined;
}): PluginHookTrustView {
  const hasHooks = (plugin.hookDetails?.length ?? 0) > 0;
  if (!hasHooks) return { action: "none", hasHooks: false, state: "unknown" };
  if (plugin.hookTrusted === true) return { action: "revoke", hasHooks: true, state: "trusted" };
  if (plugin.hookTrusted === false) {
    return { action: "authorize", hasHooks: true, state: "untrusted" };
  }
  return { action: "none", hasHooks: true, state: "unknown" };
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
