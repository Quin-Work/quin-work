/** 相对编辑器外壳（非滚动内容）的工具栏坐标。 */
export interface MarkdownSelectionAnchor {
  /** 工具栏上/下边缘坐标，配合 placement 决定 translate。 */
  readonly top: number;
  readonly left: number;
  /** 上方空间不足时翻到选区下方。 */
  readonly placement?: "above" | "below";
}

/** 工具栏实测尺寸（由渲染侧传入，用于贴边钳位）。 */
export interface MarkdownToolbarSize {
  readonly width: number;
  readonly height: number;
}

/** 工具栏尺寸未知时的兜底高度：预留 8px 间距后等效于旧的 44px 顶部边距。 */
const FALLBACK_TOOLBAR_HEIGHT = 36;
/** 工具栏与编辑器外壳边缘的最小距离。 */
const HOST_EDGE_MARGIN = 8;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

/**
 * 从 DOM Range 计算工具栏坐标。
 *
 * 坐标基准是编辑器外壳 `host`（不随正文滚动的定位容器），因此滚动编辑器时
 * Range 与 host 的 viewport 坐标同步变化，工具栏会跟随选区移动。
 * 传入实测 `toolbar` 尺寸后，用 host 的宽高把 top/left 钳制在容器内；
 * 工具栏以 `translate(-50%, -100%)` 定位，因此水平方向上按半宽留边。
 * Range 不可测量（宽高均为 0）时返回 null，避免在无布局环境里显示到 (0,0)。
 */
export function computeToolbarAnchor(
  range: Range,
  root: HTMLElement,
  host: HTMLElement,
  toolbar?: MarkdownToolbarSize | null,
): MarkdownSelectionAnchor | null {
  if (range.collapsed) return null;
  if (!root.contains(range.commonAncestorContainer)) return null;
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;

  const hostRect = host.getBoundingClientRect();
  // 首次渲染还没测量到宽度时用保守估计，避免靠近右边缘时先越界再跳回来。
  const toolbarWidth = toolbar?.width && toolbar.width > 0 ? toolbar.width : 320;
  const toolbarHeight = Math.max(
    FALLBACK_TOOLBAR_HEIGHT,
    toolbar?.height ?? FALLBACK_TOOLBAR_HEIGHT,
  );

  const minLeft = HOST_EDGE_MARGIN + toolbarWidth / 2;
  const maxLeft = Math.max(minLeft, hostRect.width - HOST_EDGE_MARGIN - toolbarWidth / 2);
  const left = clamp(
    rect.left - hostRect.left + rect.width / 2,
    minLeft,
    maxLeft,
  );

  // 上方空间不足时翻到选区下方，并保证整个工具条都在容器内。
  const aboveEdge = rect.top - hostRect.top - HOST_EDGE_MARGIN;
  const belowEdge = rect.bottom - hostRect.top + HOST_EDGE_MARGIN;
  const canPlaceAbove = aboveEdge - toolbarHeight >= HOST_EDGE_MARGIN;
  const placement: "above" | "below" = canPlaceAbove ? "above" : "below";
  const top = canPlaceAbove
    ? aboveEdge
    : clamp(
        belowEdge,
        HOST_EDGE_MARGIN,
        Math.max(HOST_EDGE_MARGIN, hostRect.height - toolbarHeight - HOST_EDGE_MARGIN),
      );

  return { top, left, placement };
}

/** 读取浏览器当前选区并换算成工具栏坐标；选区为空或不在编辑器内时返回 null。 */
export function resolveSelectionAnchor(
  root: HTMLElement,
  host: HTMLElement,
  toolbar?: MarkdownToolbarSize | null,
): MarkdownSelectionAnchor | null {
  if (typeof window === "undefined") return null;
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  return computeToolbarAnchor(range, root, host, toolbar);
}
