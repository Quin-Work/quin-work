import type { Layout } from "react-resizable-panels";

/**
 * 右侧面板"全屏"（面板扩到最大、会话列保留下限）的布局策略。
 *
 * 为什么需要这一层：body 面板组（会话列 + 右侧面板）的尺寸**由 react-resizable-panels 持有**，
 * 而全屏只是壳层的一瞬间状态。库会在容器尺寸变化、面板约束变化、面板折叠时重新校验布局，
 * 把越界的目标夹回 `minSize/maxSize`；只在下拉状态翻转时写一次尺寸，
 * 任何一次重校验都会让全屏"自己失效"——表现就是"点了全屏却只到 65%"，或者左右两栏互相抢宽度。
 *
 * 因此这里不记录"上一次做了什么"，而是把几种目标态写成纯函数：每次都由调用方按**当前状态**求目标布局，
 * 与库里的实际布局比较，不一致才写回（幂等，不会自激）。
 */

export const WORKSPACE_BODY_CONVERSATION_PANEL_ID = "conversation-column";
export const WORKSPACE_BODY_SIDE_PANE_PANEL_ID = "browser";

/** 会话列平时的最小宽度（百分比）。低于这个比例时聊天区会挤到内容互相重叠，所以它是下限而不是装饰。 */
export const WORKSPACE_CONVERSATION_DEFAULT_MIN_PERCENT = 35;
/** 右侧面板平时能占到的最大比例：再宽就会把会话列压到下限以下。 */
export const WORKSPACE_SIDE_PANE_DEFAULT_MAX_PERCENT = 65;

export const WORKSPACE_CONVERSATION_DEFAULT_MIN_SIZE = `${WORKSPACE_CONVERSATION_DEFAULT_MIN_PERCENT}%`;
/**
 * 窄窗口单列时的会话列宽度：必须是 0（面板整幅占用）。
 * 桌面全屏**不用**这个值——见 `resolveFullscreenWorkspaceBodyLayout`。
 */
export const WORKSPACE_CONVERSATION_SINGLE_COLUMN_MIN_SIZE = "0%";

export const WORKSPACE_BODY_DEFAULT_CONVERSATION_SIZE = 52;
export const WORKSPACE_BODY_DEFAULT_SIDE_PANE_SIZE = 48;

/** 布局比较容差：库内部按三位小数取整，浮点比较必须带容差。 */
export const WORKSPACE_BODY_LAYOUT_TOLERANCE = 0.5;

/**
 * 连续修正次数上限。
 *
 * 目标布局与当前约束不兼容时（例如面板的 `minSize` 已经吃满整个组），
 * `setLayout` 会被库夹回其它值，"写→变→再写"就会变成每帧自激。
 * 连续修正到上限仍未收敛时保留现场并停止重试，把判断权交回用户。
 */
export const WORKSPACE_BODY_LAYOUT_MAX_REPAIR_ATTEMPTS = 5;

export interface WorkspaceBodySideBySideLayout {
  readonly conversation: number;
  readonly side: number;
}

/**
 * 会话列的最小宽度约束。
 * - **窄窗口单列**（面板整幅占用）必须放开到 0，否则库会把 `0/100` 夹回 `35/65`；
 * - 其它情况（含桌面全屏）维持 35%：聊天区挤到下限以下就没法读了，
 *   全屏的目标布局也正好落在这一条下限上（见 `resolveFullscreenWorkspaceBodyLayout`）。
 */
export function resolveConversationColumnMinSize(options: { isFullBleed?: boolean } = {}): string {
  return options.isFullBleed === true
    ? WORKSPACE_CONVERSATION_SINGLE_COLUMN_MIN_SIZE
    : WORKSPACE_CONVERSATION_DEFAULT_MIN_SIZE;
}

/**
 * 窄窗口下的"单列"：打开右侧面板时面板整幅占用（PRD FR-8.6）。
 *
 * 窄窗口还按 52/48 分栏的话，会话区只剩一百多像素——那不是布局，是没法看。
 * **桌面全屏不在这里**：它保留下会话列下限（理由见 `resolveFullscreenWorkspaceBodyLayout`）。
 */
export function resolveSidePaneFullBleed(options: {
  readonly isMobileViewport: boolean;
  readonly isSidePaneVisible: boolean;
}): boolean {
  return options.isMobileViewport && options.isSidePaneVisible;
}

export function readWorkspaceBodyLayout(layout: Layout): WorkspaceBodySideBySideLayout | null {
  const conversation = layout[WORKSPACE_BODY_CONVERSATION_PANEL_ID];
  const side = layout[WORKSPACE_BODY_SIDE_PANE_PANEL_ID];
  if (typeof conversation !== "number" || typeof side !== "number") {
    return null;
  }
  if (!Number.isFinite(conversation) || !Number.isFinite(side)) {
    return null;
  }
  return { conversation, side };
}

export function isWorkspaceBodyLayoutAt(
  layout: Layout,
  target: WorkspaceBodySideBySideLayout,
  tolerance = WORKSPACE_BODY_LAYOUT_TOLERANCE,
): boolean {
  const current = readWorkspaceBodyLayout(layout);
  if (!current) {
    return false;
  }
  return (
    Math.abs(current.conversation - target.conversation) <= tolerance &&
    Math.abs(current.side - target.side) <= tolerance
  );
}

/**
 * 桌面全屏目标态：右侧面板扩到最大，但**会话列保留下限**（35%）。
 *
 * 为什么不再折到 0：会话列一折，聊天记录和输入框一起消失——用户既看不到上下文，
 * 也没法在浏览器/审查面板旁边继续对话（"全屏"应该让面板更大，而不是把另一半删掉）。
 * 目标是"会话列下限 / 面板上限"，与 `resolveConversationColumnMinSize` 的下限一致，
 * 所以库不会把它当越界值夹回来。
 */
export function resolveFullscreenWorkspaceBodyLayout(): WorkspaceBodySideBySideLayout {
  return {
    conversation: WORKSPACE_CONVERSATION_DEFAULT_MIN_PERCENT,
    side: WORKSPACE_SIDE_PANE_DEFAULT_MAX_PERCENT,
  };
}

/** 窄窗口单列目标态：面板整幅占用，会话列折到 0（它本来就不够宽，分栏没有意义）。 */
export function resolveSingleColumnWorkspaceBodyLayout(): WorkspaceBodySideBySideLayout {
  return { conversation: 0, side: 100 };
}

/** 面板关掉时的目标态：会话列吃满（面板收起到 0，不留"看不见的死区"）。 */
export function resolveConversationOnlyWorkspaceBodyLayout(): WorkspaceBodySideBySideLayout {
  return { conversation: 100, side: 0 };
}

export function resolveSideBySideWorkspaceBodyLayout(
  layout: WorkspaceBodySideBySideLayout = {
    conversation: WORKSPACE_BODY_DEFAULT_CONVERSATION_SIZE,
    side: WORKSPACE_BODY_DEFAULT_SIDE_PANE_SIZE,
  },
): WorkspaceBodySideBySideLayout {
  return { conversation: layout.conversation, side: layout.side };
}

/**
 * "并排态"是否值得记住。
 *
 * 两道过滤：
 * - `0/100`（全屏）与 `100/0`（面板收起）都不是并排宽度；
 * - **被约束夹回来的边界值也不记**：退出全屏的那一帧，库会先按"会话列 ≥ 35% / 面板 ≤ 65%"
 *   把 `0/100` 夹成 `35/65`，如果把它当成用户调的宽度记下来，用户原来的分栏就被静默吃掉了。
 */
export function isRememberableSideBySideLayout(
  layout: Layout,
  tolerance = WORKSPACE_BODY_LAYOUT_TOLERANCE,
): boolean {
  const current = readWorkspaceBodyLayout(layout);
  if (!current) {
    return false;
  }
  if (
    current.conversation <= tolerance ||
    current.side <= tolerance ||
    current.conversation >= 100 - tolerance ||
    current.side >= 100 - tolerance
  ) {
    return false;
  }
  return !(
    Math.abs(current.conversation - WORKSPACE_CONVERSATION_DEFAULT_MIN_PERCENT) <= tolerance ||
    Math.abs(current.side - WORKSPACE_SIDE_PANE_DEFAULT_MAX_PERCENT) <= tolerance
  );
}

/**
 * 布局收敛点：返回需要写入的布局，已经符合目标态时返回 `null`（幂等，调用方可以放心重复调用）。
 *
 * 四类需要修正的情况：
 * 1. 窄窗口单列（`isFullBleed`）却没有让面板吃满——会话列还占着宽度。
 * 2. 桌面全屏中，会话列被做成了 0（旧行为）或被库夹成别的值——拉回"会话列下限 / 面板上限"。
 * 3. 面板已经关掉（或还没打开），却还占着宽度——右侧会剩一块没有内容的死区。
 * 4. 非全屏却把会话列压成了 0——聊天区整块消失（旧版本会把这种"全屏残留布局"持久化下来）。
 */
export function resolveWorkspaceBodyLayoutRepair(options: {
  isFullscreen: boolean;
  isFullBleed: boolean;
  isSidePaneVisible: boolean;
  layout: Layout;
  sideBySide?: WorkspaceBodySideBySideLayout;
}): WorkspaceBodySideBySideLayout | null {
  const { isFullscreen, isFullBleed, isSidePaneVisible, layout } = options;
  const current = readWorkspaceBodyLayout(layout);
  if (!current) {
    return null;
  }

  if (isFullBleed) {
    const target = resolveSingleColumnWorkspaceBodyLayout();
    return isWorkspaceBodyLayoutAt(layout, target) ? null : target;
  }

  if (isFullscreen) {
    const target = resolveFullscreenWorkspaceBodyLayout();
    return isWorkspaceBodyLayoutAt(layout, target) ? null : target;
  }

  if (!isSidePaneVisible) {
    const target = resolveConversationOnlyWorkspaceBodyLayout();
    return isWorkspaceBodyLayoutAt(layout, target) ? null : target;
  }

  if (current.conversation > WORKSPACE_BODY_LAYOUT_TOLERANCE) {
    return null;
  }

  return resolveSideBySideWorkspaceBodyLayout(options.sideBySide);
}
