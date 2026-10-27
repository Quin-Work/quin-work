export const MIN_PREVIEW_PANE_HEAVY_CONTENT_VISIBLE_INLINE_SIZE_PX = 96;

export type OpenTabLauncherItemId =
  | "files"
  | "selection-side-conversation"
  | "review"
  | "canvas"
  | "terminal"
  | "browser"
  | "developer-tools";

export function resolveOpenTabLauncherItemIds({
  developerToolsEnabled,
  hasReviewTab,
  canOpenFileManager = true,
  canOpenSelectionSideConversation = false,
  canOpenCanvas = true,
  supportsEmbeddedBrowser = true,
}: {
  developerToolsEnabled: boolean;
  hasReviewTab: boolean;
  canOpenFileManager?: boolean;
  canOpenSelectionSideConversation?: boolean;
  canOpenCanvas?: boolean;
  supportsEmbeddedBrowser?: boolean;
}): OpenTabLauncherItemId[] {
  // 对齐上游 ZCode：文件是**一个**入口（打开文件管理器），不按文件类型拆项。
  const itemIds: OpenTabLauncherItemId[] = [];

  if (canOpenFileManager) {
    itemIds.push("files");
  }

  if (supportsEmbeddedBrowser) {
    itemIds.push("browser");
  }

  itemIds.push("terminal");

  if (!hasReviewTab) {
    itemIds.push("review");
  }

  // Quin 额外保留画布 / 选中内容对话 / 开发者工具入口。
  if (canOpenCanvas) {
    itemIds.push("canvas");
  }

  if (canOpenSelectionSideConversation) {
    itemIds.push("selection-side-conversation");
  }

  if (developerToolsEnabled) {
    itemIds.push("developer-tools");
  }

  return itemIds;
}

export function shouldOfferSelectionSideConversation({
  activeTaskId,
  isMobileTextInputViewport,
  mobileOverlay,
}: {
  activeTaskId: string | null;
  isMobileTextInputViewport: boolean;
  mobileOverlay: boolean;
}): boolean {
  return Boolean(activeTaskId && !mobileOverlay && !isMobileTextInputViewport);
}

/**
 * 面板的尺寸约束。
 *
 * `maxSize` 平时是 65%（面板不该盖住整块对话区）；**全屏时放开到 100%**——
 * 库的 `resize()` 会被 maxSize 夹住，65% 的上限正是"点了全屏却没铺满"的原因。
 * 手机远控的浮层（mobileOverlay）不走可拖拽面板：整幅 100% 叠在会话上。
 */
export function resolveAnimatedSidePanePanelLayout(
  options: { isFullscreen?: boolean; mobileOverlay?: boolean } = {},
) {
  if (options.mobileOverlay === true) {
    return {
      collapsedSize: "0px",
      defaultSize: "100%",
      maxSize: "100%",
      minSize: "0px",
      useResizablePanel: false,
    };
  }

  return {
    collapsedSize: "0px",
    defaultSize: "0px",
    maxSize: options.isFullscreen === true ? "100%" : "65%",
    minSize: "240px",
    useResizablePanel: true,
  };
}

export function shouldRenderPreviewPaneHeavyContent({
  isActiveTab,
  isMediaPreview = false,
  isMobileOverlay = false,
  isResizeSettling = false,
  isSidePaneVisible,
  minVisibleInlineSizePx = MIN_PREVIEW_PANE_HEAVY_CONTENT_VISIBLE_INLINE_SIZE_PX,
  visibleInlineSizePx,
}: {
  isActiveTab: boolean;
  isMediaPreview?: boolean;
  isMobileOverlay?: boolean;
  isResizeSettling?: boolean;
  isSidePaneVisible: boolean;
  minVisibleInlineSizePx?: number;
  visibleInlineSizePx: number | null;
}) {
  if (!isSidePaneVisible || !isActiveTab) {
    return false;
  }

  if (isMobileOverlay) {
    // Bugfix: 手机远控右侧栏用 transform 抽屉滑入，首次测量时可能还在视口外。
    // transform 动画结束不会触发 ResizeObserver，不能用桌面窄条优化延迟真实预览。
    return true;
  }

  if (isResizeSettling) {
    // 原生 video/audio 进入 HTML fullscreen 时会触发 resize；如果此时卸载
    // 媒体节点，浏览器会因 fullscreen 元素消失而立即退出全屏。
    return isMediaPreview;
  }

  if (visibleInlineSizePx === null) {
    return true;
  }

  return visibleInlineSizePx >= minVisibleInlineSizePx;
}
