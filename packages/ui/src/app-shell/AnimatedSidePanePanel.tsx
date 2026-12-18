/* eslint-disable max-lines -- Side pane 当前集中承载 tabs、browser/git/code-viewer 内容；完整拆分需按 pane 功能边界继续推进。 */
import { ServiceProvider } from "@/hooks/useServices.js";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import type { PanelImperativeHandle } from "react-resizable-panels";
import type { IServiceAccessor } from "@quin/services";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  horizontalListSortingStrategy,
  SortableContext,
} from "@dnd-kit/sortable";
import type {
  BrowserViewScreenshotSurfacePreparePayload,
  GitChangeSourceId,
} from "@quin/shared";
import { PreviewPane } from "@/PreviewPane.js";
import { AttachmentPreviewSidePane } from "@/attachment-preview/index.js";
import { WorkspaceFileTree } from "@/WorkspaceFileTree.js";
import { SidePaneTerminalPane } from "@/SidePaneTerminalPane.js";
import { useIsOfficeMode } from "@/hooks/useInterfaceMode.js";
import { WorkspaceSidePaneToggleButton } from "@/WorkspaceSidePaneToggleButton.js";
import { BrowserUseSidePaneContent } from "@/browser-use/BrowserUseSidePaneContent.js";
import { BrowserSitePermissionsPage } from "@/browser-use/BrowserSitePermissionsPage.js";
import { findScreenshotSurfaceTabForRender } from "@/browser-use/useBrowserScreenshotSurfaceRequest.js";
import { HumanBrowserView } from "@/browser-use/HumanBrowserView.js";
import { ScopedErrorBoundary } from "@/ErrorBoundary.js";
import {
  GitPane,
  GitRepositoryReviewPane,
  GitSessionReviewPane,
} from "@/GitPane.js";
import { TreemappingPane } from "@/TreemappingPane.js";
import { WhiteboardPane } from "@/WhiteboardPane.js";
import { ModelTrajectoryPane } from "@/ModelTrajectoryPane.js";
import { DeveloperToolsPane } from "@/DeveloperToolsPane.js";
import { cn } from "@/components/lib/utils.js";
import { CanvasDocumentPicker } from "@/app-shell/canvas/CanvasDocumentPicker.js";
import { resolveCanvasEntryLabel } from "@/app-shell/canvas/canvasNaming.js";
import { BoardCanvasHost } from "@/board/BoardCanvasHost.js";
import { useAppThemeMode } from "@/board/useAppThemeMode.js";
import { useBoardCanvasPersistence } from "@/board/useBoardCanvasPersistence.js";
import { useCanvasSelection } from "@/app-shell/canvas/useCanvasDocuments.js";
import { canvasWorkspaceLabelFromPath } from "@/app-shell/canvas/canvasId.js";
import { useCanvasArtifactItems } from "@/app-shell/canvas/useCanvasArtifactItems.js";
import { useToolArtifactCanvasItems } from "@/app-shell/canvas/useToolArtifactCanvasItems.js";
import type { CanvasSidePaneTab } from "@/lib/workspaceSidePane.js";
import { Button } from "@/components/ui/button.js";
import { NewTabLauncher } from "@/new-tab-launcher/index.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { ResizableHandle, ResizablePanel } from "@/components/ui/resizable.js";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs.js";
import {
  SIDE_PANE_FULL_VIEW_CONVERSATION_TAB_VALUE,
  SidePaneFullViewConversationTab,
  SidePaneFullViewToggleButton,
  type SidePaneFullViewSurface,
} from "@/side-pane-full-view/index.js";
import { SidePaneTabOverview } from "@/app-shell/SidePaneTabOverview.js";
import { SubagentSessionSidePane } from "@/app-shell/SubagentSessionSidePane.js";
import { SubagentDirectorySidePane } from "@/app-shell/SubagentDirectorySidePane.js";
import { SelectionSideChatPane } from "@/app-shell/SelectionSideChatPane.js";
import { BackgroundBashOutputSidePane } from "@/app-shell/BackgroundBashOutputSidePane.js";
import { PlanDetailSidePane } from "@/app-shell/PlanDetailSidePane.js";
import {
  PluginUiLauncherItems,
  PluginUiSidePane,
  useOpenPluginUi,
  usePluginUiPaneTarget,
} from "@/plugin-ui/index.js";
import {
  ExtensionLauncherSection,
  ExtensionLogsPane,
  ExtensionViewPane,
} from "@/extension-slots/index.js";
import { WorkflowRunSidePane } from "@/app-shell/WorkflowRunSidePane.js";
import { WorkflowRunDirectorySidePane } from "@/app-shell/WorkflowRunDirectorySidePane.js";
import { WorkflowActorSessionSidePane } from "@/app-shell/WorkflowActorSessionSidePane.js";
import { WorkflowWorkspaceSidePane } from "@/app-shell/WorkflowWorkspaceSidePane.js";
import { WorkflowArtifactSidePane } from "@/app-shell/WorkflowArtifactSidePane.js";
import {
  getSidePaneTabTitle,
  SidePaneTabDragOverlay,
  SortableSidePaneTabTrigger,
} from "@/app-shell/SidePaneTabTrigger.js";
import {
  resolveSidePaneTabsOverflow,
  SIDE_PANE_DEFAULT_EXPANDED_RATIO,
} from "@/app-shell/sidePaneLayout.js";
import {
  resolveAnimatedSidePanePanelLayout,
  resolveOpenTabLauncherItemIds,
  shouldOfferSelectionSideConversation,
  shouldRenderPreviewPaneHeavyContent,
  type OpenTabLauncherItemId,
} from "@/app-shell/animatedSidePanePanelModel.js";
import type {
  BrowserNavigationRequest,
  RecentClosedSidePaneTab,
} from "@/hooks/useAppPanels.js";
import { useDeveloperToolsVisibility } from "@/hooks/useDeveloperToolsVisibility.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useIsMobileTextInputViewport } from "@/lib/mobileTextInput.js";
import { logger } from "@/logger.js";
import { formatTaskRelativeTime } from "@/lib/taskListItemPresentation.js";
import {
  shouldMountSidePaneContent,
  shouldMountBrowserTabGuest,
  type BrowserSidePaneTab,
  type BrowserUseSidePaneTab,
  type BrowserSidePaneMetadata,
  type OpenScopedSubagentSideTabRequest,
  type OpenScopedWorkflowActorSessionSideTabRequest,
  type OpenScopedWorkflowWorkspaceSideTabRequest,
  type OpenScopedWorkflowArtifactSideTabRequest,
  type OpenScopedWorkflowRunSideTabRequest,
  type OpenBackgroundBashSideTabRequest,
  type WorkspaceSidePaneState,
} from "@/lib/workspaceSidePane.js";
import { inferMediaPreview, type CodeViewerSource } from "@/lib/codeViewer.js";
import type { MessageFileLinkTarget } from "@/components/ai-elements/message.js";
import { getVisibleSidePaneTabs } from "@/lib/workspaceSidePane.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useServices } from "@/hooks/useServices.js";
import {
  BugIcon,
  FileDiffIcon,
  FolderOpenIcon,
  GlobeIcon,
  MessageSquareTextIcon,
  PlusIcon,
  SquareTerminalIcon,
  type LucideIcon,
  LayoutGridIcon,
} from "lucide-react";

const SIDE_PANE_CONTENT_WIDTH_LOCK_DURATION_MS = 200;
const PREVIEW_PANE_RESIZE_SETTLE_DELAY_MS = 220;
type TabsScrollMaskEdges = {
  left: boolean;
  right: boolean;
};
const OPEN_TAB_LAUNCHER_BUTTON_CLASS =
  "side-pane-open-tab-button flex h-12 min-w-0 items-center gap-3 rounded-xl bg-surface px-3 text-ui-base font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

type OpenTabLauncherItem = {
  id: OpenTabLauncherItemId;
  label: string;
  description: string;
  icon: LucideIcon;
  onOpen: () => void;
};
const EMPTY_SIDE_PANE_TABS: WorkspaceSidePaneState["tabs"] = [];

/**
 * 画布 tab 的内容：把会话产物喂给画布（FR-15.10）。
 *
 * 单独成一个组件是为了让 hook 有稳定的调用点——`AnimatedSidePanePanel` 是按 tab 类型
 * 分支渲染的，hook 不能写在分支里。产物为空时画布显示自己的空状态。
 */
const CanvasSidePaneContent = memo(function CanvasSidePaneContent({
  enabled,
  onOpenCodeViewer,
  tab,
  workspaceIdentity,
  workspacePath,
}: {
  enabled: boolean;
  /** 打开文件（既有 code-viewer）：画布上的文件卡片要它才可点（FR-20.11）。 */
  onOpenCodeViewer?:
    | ((target: {
        readonly kind: "file" | "pdf" | "pptx";
        readonly path: string;
      }) => void)
    | undefined;
  tab: CanvasSidePaneTab;
  workspaceIdentity?: string;
  workspacePath: string;
}) {
  // 工具产物走清单服务（另一个进程写盘，只能问）；workflow 产物走会话投影。
  const toolArtifacts = useToolArtifactCanvasItems({
    enabled,
    ...(onOpenCodeViewer === undefined ? {} : { onOpenFile: onOpenCodeViewer }),
    workspaceIdentity,
    workspacePath,
  });
  const items = useCanvasArtifactItems(tab.scopeKey, toolArtifacts.items);
  // 画板跟应用主题走：直接看 `<html>` 上的 dark class（`useTheme()` 是各组件各自的局部状态，
  // 别处（设置页）改主题不会让它更新，而画板的颜色是画在 canvas 上的）。
  const appTheme = useAppThemeMode();
  // 画板快照写进 Host 画布文档（SPEC 第四节）：产物与笔画同生共死。
  const { canvasService } = useServices();
  const canvasSelection = useCanvasSelection({
    ...(canvasService === undefined ? {} : { canvasService }),
    scopeKey: tab.scopeKey,
    ...(workspacePath === undefined ? {} : { workspacePath }),
  });
  const boardPersistence = useBoardCanvasPersistence({
    canvasId: canvasSelection.activeCanvasId,
    workspaceLabel:
      workspacePath === undefined
        ? undefined
        : canvasWorkspaceLabelFromPath(workspacePath),
  });
  // 导出文件名要用的画布名：走同一条显示规则（画布名可能是工作区绝对路径或原始 id，不能直接进文件名）。
  const activeCanvasDoc = canvasSelection.documents.documents.find(
    (entry) => entry.id === canvasSelection.activeCanvasId,
  );
  const boardCanvasName =
    activeCanvasDoc === undefined
      ? undefined
      : resolveCanvasEntryLabel(activeCanvasDoc);
  // 多画布切换器与应用明暗由这一层传下去：画板宿主不认识"画布文档"与全局主题，只负责把它们摆到顶栏。
  // **画板是唯一引擎**（2026-09：旧画布已删，双引擎开关随之退休）。
  return (
    <BoardCanvasHost
      appTheme={appTheme}
      {...(boardCanvasName === undefined
        ? {}
        : { canvasName: boardCanvasName })}
      canvasPicker={
        <CanvasDocumentPicker
          activeCanvasId={canvasSelection.activeCanvasId}
          documents={canvasSelection.documents}
          onSelect={canvasSelection.selectCanvas}
        />
      }
      items={items}
      persistence={boardPersistence}
      scopeKey={tab.scopeKey}
      {...(workspaceIdentity === undefined ? {} : { workspaceIdentity })}
      {...(workspacePath === undefined ? {} : { workspacePath })}
    />
  );
});

const EMPTY_TABS_SCROLL_MASK_EDGES: TabsScrollMaskEdges = {
  left: false,
  right: false,
};

function SuspendedBrowserSidePaneContent({
  tab,
}: {
  tab: BrowserSidePaneTab | BrowserUseSidePaneTab;
}) {
  const platform = usePlatform();
  const tabId = tab.type === "browser-use" ? tab.tabId : tab.id;
  const generation = tab.residencyGeneration ?? 0;

  useEffect(() => {
    if (tab.residency !== "suspended") return;
    // React effect 在旧 UnifiedBrowserView 提交 unmount 后运行；此时回 ack，main 才能安全
    // 关闭对应 guest WebContents，避免 suspend 被 render-process-gone 当成 crash 立即重建。
    // info 级打点：挂起换壳会先卸载 <webview>，若卸载瞬间
    // CDP 仍 attached 即打开主进程 UAF 窗口；这条日志把换壳时刻与 UnifiedBrowserView 的
    // 卸载打点对齐，用于归因 guest destroyed 的销毁者。
    logger.info("[browser-use] tab 换挂起壳，suspend ready ack", {
      generation,
      tabId,
    });
    void platform
      .browserViewSuspendReady?.({ tabId, generation })
      .catch((error) => {
        logger.debug("[browser-use] suspend ready ack 失败", {
          error: error instanceof Error ? error.message : String(error),
          generation,
          tabId,
        });
      });
  }, [generation, platform, tab.residency, tabId]);

  return (
    <TabsContent
      value={tab.id}
      forceMount
      data-browser-tab-residency="suspended"
      className="relative z-10 h-full min-h-0 bg-background data-[state=inactive]:hidden"
    />
  );
}

function readViewportInlineIntersectionSize(element: HTMLElement | null) {
  if (!element || typeof window === "undefined") {
    return null;
  }

  const viewportWidth =
    window.innerWidth || document.documentElement.clientWidth || 0;
  if (viewportWidth <= 0) {
    return null;
  }

  const rect = element.getBoundingClientRect();
  const visibleLeft = Math.max(0, rect.left);
  const visibleRight = Math.min(viewportWidth, rect.right);
  return Math.max(0, Math.round(visibleRight - visibleLeft));
}

function useViewportInlineIntersectionSize<TElement extends HTMLElement>(
  elementRef: RefObject<TElement | null>,
  enabled: boolean,
) {
  const [visibleInlineSizePx, setVisibleInlineSizePx] = useState<number | null>(
    null,
  );

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      setVisibleInlineSizePx(null);
      return;
    }

    const element = elementRef.current;
    if (!element) {
      setVisibleInlineSizePx(null);
      return;
    }

    let frameId: number | null = null;
    const update = () => {
      frameId = null;
      const next = readViewportInlineIntersectionSize(element);
      setVisibleInlineSizePx((current) => (current === next ? current : next));
    };
    const scheduleUpdate = () => {
      if (frameId !== null) {
        return;
      }

      if (typeof window.requestAnimationFrame !== "function") {
        update();
        return;
      }

      frameId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("scroll", scheduleUpdate, {
      capture: true,
      passive: true,
    });

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(scheduleUpdate);
    resizeObserver?.observe(element);

    return () => {
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("scroll", scheduleUpdate, { capture: true });
      resizeObserver?.disconnect();
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [elementRef, enabled]);

  return visibleInlineSizePx;
}

function useWindowResizeSettling(enabled: boolean) {
  const [isResizeSettling, setIsResizeSettling] = useState(false);
  const resizeSettleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      setIsResizeSettling(false);
      return;
    }

    const finishSettling = () => {
      resizeSettleTimerRef.current = null;
      setIsResizeSettling(false);
    };

    const markSettling = () => {
      // 窗口 resize 期间，大文件 PreviewPane 的千行 Shadow DOM 会在每帧参与
      // React commit + Layout。这里只把 resize 视为短暂的不稳定阶段，等尺寸停止抖动后再恢复重内容。
      setIsResizeSettling((current) => (current ? current : true));
      if (resizeSettleTimerRef.current !== null) {
        window.clearTimeout(resizeSettleTimerRef.current);
      }
      resizeSettleTimerRef.current = window.setTimeout(
        finishSettling,
        PREVIEW_PANE_RESIZE_SETTLE_DELAY_MS,
      );
    };

    window.addEventListener("resize", markSettling, { passive: true });
    window.visualViewport?.addEventListener("resize", markSettling, {
      passive: true,
    });

    return () => {
      window.removeEventListener("resize", markSettling);
      window.visualViewport?.removeEventListener("resize", markSettling);
      if (resizeSettleTimerRef.current !== null) {
        window.clearTimeout(resizeSettleTimerRef.current);
        resizeSettleTimerRef.current = null;
      }
    };
  }, [enabled]);

  return isResizeSettling;
}

export function AnimatedSidePanePanel({
  services,
  isDesktop,
  isWindowsDesktop,
  isVisible,
  sidePaneState,
  recentClosedSidePaneTabs,
  isBrowserOpen,
  supportsEmbeddedBrowser = true,
  workspaceAbsPath,
  taskCwd,
  workspaceIdentity,
  workspaceRemoteSessionId,
  activeTaskId,
  sidePaneOwnerId,
  gitState,
  activeGitSourceId,
  panelRef,
  panelElementRef,
  browserNavigationRequest,
  browserRestoreUrls,
  screenshotSurfaceRequest: screenshotSurfaceRequestProp = null,
  screenshotSurfaceTabId = null,
  fileChangeFindActiveIndex,
  fileChangeFindNavigationRequestId,
  fileChangeFindQuery,
  onFileChangeFindMatchCountChange,
  onCloseCodeViewer,
  onCloseGit,
  onActivateTab,
  onReorderTab,
  onCloseTab,
  onCloseOtherTabs,
  onCloseAllTabs,
  onReopenClosedTab,
  onOpenNewTab,
  onOpenBrowserTab,
  onOpenBrowserPermissionSettings,
  onOpenWhiteboard: _onOpenWhiteboard,
  onOpenCanvas,
  onOpenFileManager,
  onOpenDeveloperTools,
  onOpenTerminalTab,
  onOpenReviewTab,
  onOpenSelectionSideConversation,
  onRevealGitFileInTree,
  onOpenBrowserUrl,
  onOpenCodeViewer,
  onCodeViewerFocusRequestApplied,
  onOpenFileLink,
  onOpenPluginMarket,
  onOpenSubagentSession,
  onOpenWorkflowActorSession,
  onOpenWorkflowWorkspace,
  onOpenWorkflowArtifact,
  onOpenWorkflowRun,
  onOpenBackgroundBash,
  onRefreshGit,
  onBrowserNavigationRequestHandled,
  onBrowserUrlChange,
  onBrowserPageMetadataChange,
  onSelectGitSource,
  frameClassName = "rounded-xl border border-border",
  captionControlsStyle,
  isFullscreen = false,
  onCloseSidePane,
  toggleSidePaneShortcutLabel,
  fullViewToggle,
  fullView = null,
  fullViewSlotRef,
  mobileOverlay = false,
  mobileStacked = false,
}: {
  services: IServiceAccessor;
  frameClassName?: string;
  captionControlsStyle?: CSSProperties;
  /** 右侧面板是否处于全屏（撑满除左侧导航外的区域）。 */
  isFullscreen?: boolean;
  onCloseSidePane?: () => void;
  toggleSidePaneShortcutLabel?: string;
  /** 桌面端「进入 / 退出完整视图」按钮；缺省不渲染（Web、手机远控）。 */
  fullViewToggle?: {
    active: boolean;
    onToggle: () => void;
    shortcutLabel?: string;
  };
  /** 完整视图生效时的 tab 栏状态（spec：docs/ui/side-pane-full-view.md）。 */
  fullView?: {
    surface: SidePaneFullViewSurface;
    conversationTitle: string;
    /** 侧栏收起时为左上角浮层按钮组留出的左侧留白（与 WorkspaceHeader 同一规则）。 */
    leadingInsetClassName?: string | false;
    onSelectSurface: (surface: SidePaneFullViewSurface) => void;
  } | null;
  /** 面板内容区（tab 栏下方），完整视图的对话宿主按它定位。 */
  fullViewSlotRef?: (element: HTMLDivElement | null) => void;
  isDesktop?: boolean;
  isWindowsDesktop?: boolean;
  isVisible: boolean;
  sidePaneState: WorkspaceSidePaneState | null;
  recentClosedSidePaneTabs: RecentClosedSidePaneTab[];
  isBrowserOpen: boolean;
  supportsEmbeddedBrowser?: boolean;
  workspaceAbsPath: string;
  /** 当前任务的 cwd；worktree 任务不是 workspace 目录（docs/git/worktree.md §3.7）。 */
  taskCwd?: string;
  workspaceIdentity?: string;
  workspaceRemoteSessionId?: string;
  activeTaskId: string | null;
  sidePaneOwnerId: string | null;
  gitState: ReturnType<
    typeof import("@/hooks/useGitRepository.js").useGitRepository
  >;
  activeGitSourceId: GitChangeSourceId;
  panelRef: RefObject<PanelImperativeHandle | null>;
  panelElementRef: RefObject<HTMLDivElement | null>;
  browserNavigationRequest: BrowserNavigationRequest | null;
  browserRestoreUrls: Record<string, string>;
  screenshotSurfaceRequest?: BrowserViewScreenshotSurfacePreparePayload | null;
  screenshotSurfaceTabId?: string | null;
  fileChangeFindActiveIndex: number;
  fileChangeFindNavigationRequestId: number;
  fileChangeFindQuery: string;
  onFileChangeFindMatchCountChange: (count: number) => void;
  onCloseCodeViewer: () => void;
  onCloseGit: () => void;
  onActivateTab: (tabId: string) => void;
  /** "插件"分组打开面板 tab；缺省不渲染分组（web / 无宿主）。 */
  onReorderTab: (activeTabId: string, overTabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onCloseOtherTabs: (tabId: string) => void;
  onCloseAllTabs: () => void;
  onReopenClosedTab: (tabId: string) => void;
  /** 「+」菜单的起始页入口：新建一个 new-tab 标签（搜索 + 工具 + 最近访问）。 */
  onOpenNewTab: () => void;
  onOpenBrowserTab: () => void;
  onOpenBrowserPermissionSettings?: (origin: string) => void;
  onOpenWhiteboard: () => void;
  onOpenCanvas: () => void;
  /** 打开文件管理器（对齐上游：一个「文件」入口，不按文件类型拆项）。 */
  onOpenFileManager?: () => void;
  onOpenDeveloperTools: () => void;
  onOpenTerminalTab: () => void;
  onOpenReviewTab: () => void;
  onOpenSelectionSideConversation: () => void;
  onRevealGitFileInTree?: (path: string) => void;
  onOpenBrowserUrl: (url: string) => void;
  onOpenCodeViewer: (source: CodeViewerSource) => void;
  onCodeViewerFocusRequestApplied: (tabId: string, requestId: string) => void;
  onOpenFileLink?: (target: MessageFileLinkTarget) => void;
  /** 起始页「应用插件」区的「查看全部插件」：打开插件市场。 */
  onOpenPluginMarket?: () => void;
  onOpenBackgroundBash?: (request: OpenBackgroundBashSideTabRequest) => void;
  onOpenSubagentSession: (request: OpenScopedSubagentSideTabRequest) => void;
  /** run 详情页里点 ask 节点 → 打开那个 actor 实例的 transcript tab。 */
  onOpenWorkflowActorSession?: (
    request: OpenScopedWorkflowActorSessionSideTabRequest,
  ) => void;
  /** run 详情页里点脚本行 → 打开该 run 的脚本 transcript tab，落到那一站。 */
  onOpenWorkflowWorkspace?: (
    request: OpenScopedWorkflowWorkspaceSideTabRequest,
  ) => void;
  /** run 详情页里点一张产物卡 → 打开那个产物的全尺寸查看 tab。 */
  onOpenWorkflowArtifact?: (
    request: OpenScopedWorkflowArtifactSideTabRequest,
  ) => void;
  /** run 目录页里点一行 → 打开那个 run 的详情页 tab（目录 → 详情是这一页存在的理由）。 */
  onOpenWorkflowRun?: (request: OpenScopedWorkflowRunSideTabRequest) => void;
  onRefreshGit: () => void;
  onBrowserNavigationRequestHandled: (requestId: string) => void;
  onBrowserUrlChange: (tabId: string, url: string) => void;
  onBrowserPageMetadataChange: (
    tabId: string,
    metadata: BrowserSidePaneMetadata,
  ) => void;
  onSelectGitSource: (value: GitChangeSourceId) => void;
  mobileOverlay?: boolean;
  mobileStacked?: boolean;
}) {
  const onOpenPluginUi = useOpenPluginUi();
  const { intl, locale } = useQuinIntl();
  const isOfficeMode = useIsOfficeMode();
  const developerToolsEnabled = useDeveloperToolsVisibility();
  const isMobileTextInputViewport = useIsMobileTextInputViewport();
  const isDragCollapsible = !isVisible;
  const isResizeDisabled = !isVisible;
  const workspaceKey = workspaceIdentity?.trim() || workspaceAbsPath;
  const tabs = sidePaneState?.tabs ?? EMPTY_SIDE_PANE_TABS;
  const screenshotSurfaceRequest = screenshotSurfaceRequestProp;
  const isScreenshotSurfaceActive = Boolean(screenshotSurfaceRequest);
  const screenshotSurfaceTab = screenshotSurfaceTabId
    ? tabs.find((tab) => tab.id === screenshotSurfaceTabId)
    : screenshotSurfaceRequest
      ? findScreenshotSurfaceTabForRender(tabs, screenshotSurfaceRequest)
      : undefined;
  // 插件 UI tab 跟随 pane 的有效会话；没有 pane 上下文时回退对话归属。
  const pluginUiTarget = usePluginUiPaneTarget({
    workspacePath: workspaceAbsPath,
    workspaceIdentity,
    remoteSessionId: workspaceRemoteSessionId ?? undefined,
    sessionId: sidePaneOwnerId,
  });
  const pluginUiWorkspaceKey =
    pluginUiTarget.workspaceIdentity?.trim() || pluginUiTarget.workspacePath;
  const visibleTabs = useMemo(
    () =>
      getVisibleSidePaneTabs(tabs, {
        workspaceKey,
        ownerTaskId: sidePaneOwnerId,
        // 审计面板已移除：持久化回来的旧审计 tab 不再出现在标签栏，也不再占用 activeTab。
      }).filter((tab) => tab.type !== "audit"),
    [
      sidePaneOwnerId,
      tabs,
      workspaceKey,
      pluginUiTarget.sessionId,
      pluginUiWorkspaceKey,
    ],
  );
  const activeTabId = sidePaneState?.activeTabId ?? "";
  const visibleActiveTabId = visibleTabs.some((tab) => tab.id === activeTabId)
    ? activeTabId
    : (visibleTabs.at(-1)?.id ?? "");
  // 完整视图切到对话 tab 时，面板内容全部视为未选中：对话宿主覆盖内容区，webview / 终端不再自认可见。
  const contentActiveTabId =
    fullView?.surface === "conversation" ? "" : visibleActiveTabId;
  // 浏览器里点开的本地非 HTML 文件交给宿主的文件打开链路（与消息里的文件链接同一条通路）。
  const openBrowserLocalFile = onOpenFileLink
    ? (path: string) => onOpenFileLink({ path, label: path.split(/[\\/]/).pop() || path })
    : undefined;
  // 面板 tab trigger 在 pointerdown 上阻止了默认行为，Radix 收不到 mousedown，不会走 onValueChange；
  // 所有激活面板 tab 的入口都必须经过这里，才能把完整视图切回面板 surface。
  const activateSidePaneTab = (tabId: string) => {
    fullView?.onSelectSurface("side-pane");
    onActivateTab(tabId);
  };
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const tabsScrollViewportRef = useRef<HTMLDivElement | null>(null);
  const tabsScrollContentRef = useRef<HTMLDivElement | null>(null);
  const [lockedContentWidthPx, setLockedContentWidthPx] = useState<
    number | null
  >(null);
  const shouldMountContent = shouldMountSidePaneContent(isVisible, tabs);
  const [hasRenderedSidePane, setHasRenderedSidePane] =
    useState(shouldMountContent);
  const [isTabsOverflowing, setIsTabsOverflowing] = useState(false);
  const [tabsScrollMaskEdges, setTabsScrollMaskEdges] =
    useState<TabsScrollMaskEdges>({
      left: false,
      right: false,
    });
  const [draggingTabId, setDraggingTabId] = useState<string | null>(null);
  const sidePaneVisibleInlineSizePx = useViewportInlineIntersectionSize(
    panelElementRef,
    hasRenderedSidePane,
  );
  const isWindowResizeSettling = useWindowResizeSettling(hasRenderedSidePane);
  const widthUnlockTimerRef = useRef<number | null>(null);
  const previousIsVisibleRef = useRef(isVisible);
  const panelLayout = resolveAnimatedSidePanePanelLayout({
    isFullscreen,
    mobileOverlay,
  });
  const hasReviewTab = visibleTabs.some((tab) => tab.type === "git");
  const canOpenSelectionSideConversation = shouldOfferSelectionSideConversation(
    {
      activeTaskId,
      isMobileTextInputViewport,
      mobileOverlay,
    },
  );
  const tabDragSensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 4,
      },
    }),
  );

  const handleTabDragStart = (event: DragStartEvent) => {
    setDraggingTabId(String(event.active.id));
  };

  const handleTabDragEnd = (event: DragEndEvent) => {
    setDraggingTabId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    onReorderTab(String(active.id), String(over.id));
  };

  const handleTabDragCancel = () => {
    setDraggingTabId(null);
  };

  const readInitialExpandedContentWidthPx = () => {
    const panelElement = panelElementRef.current;
    const panelGroupElement = panelElement?.parentElement;
    const panelGroupWidthPx = Math.round(
      panelGroupElement?.getBoundingClientRect().width ?? 0,
    );

    if (!Number.isFinite(panelGroupWidthPx) || panelGroupWidthPx <= 0) {
      return null;
    }

    return Math.round(panelGroupWidthPx * SIDE_PANE_DEFAULT_EXPANDED_RATIO);
  };

  useEffect(() => {
    if (shouldMountContent) {
      // side pane 收起动画原本依赖外层 panel 的 opacity/flex-grow 过渡，
      // 但这里之前把内容写成 `isVisible && sidePaneState ? ... : null`，
      // 一收起就会先把 Tabs/Git/Browser 整块卸载，动画还没走完内容就没了。
      // 改成首次打开后保持挂载，后续收起只隐藏不卸载，这样动画和内部状态都能一起保留。
      setHasRenderedSidePane(true);
    }
  }, [shouldMountContent]);

  useEffect(() => {
    const previousIsVisible = previousIsVisibleRef.current;
    previousIsVisibleRef.current = isVisible;

    if (widthUnlockTimerRef.current !== null) {
      window.clearTimeout(widthUnlockTimerRef.current);
      widthUnlockTimerRef.current = null;
    }

    if (previousIsVisible && !isVisible) {
      const currentPanelWidthPx = Math.round(
        panelElementRef.current?.getBoundingClientRect().width ?? 0,
      );
      // side pane 收起时内容层会跟着外层 panel 一起参与过渡，
      // 这里在收起前锁住当前像素宽度，避免内部 Tabs/Git/Browser 先重新排版后再淡出。
      setLockedContentWidthPx(
        currentPanelWidthPx > 0 ? currentPanelWidthPx : null,
      );
      return;
    }

    if (!previousIsVisible && isVisible) {
      // 首次展开没有“上一次收起前宽度”可复用，内容会先以 0 宽度参与布局再被撑开。
      // 这里用 PanelGroup 的真实像素宽度换算默认展开宽度，先给内容层一个接近最终态的锁宽；
      // 等 200ms 过渡结束后再移除固定宽度，恢复成普通自适应布局。
      setLockedContentWidthPx(
        (currentWidthPx) =>
          currentWidthPx ?? readInitialExpandedContentWidthPx(),
      );
      widthUnlockTimerRef.current = window.setTimeout(() => {
        setLockedContentWidthPx(null);
        widthUnlockTimerRef.current = null;
      }, SIDE_PANE_CONTENT_WIDTH_LOCK_DURATION_MS);
    }
  }, [isVisible, panelElementRef]);

  useEffect(() => {
    return () => {
      if (widthUnlockTimerRef.current !== null) {
        window.clearTimeout(widthUnlockTimerRef.current);
      }
    };
  }, []);

  const lockedContentStyle: CSSProperties | undefined =
    lockedContentWidthPx !== null
      ? {
          width: `${lockedContentWidthPx}px`,
        }
      : undefined;

  useEffect(() => {
    const viewport = tabsScrollViewportRef.current;
    const content = tabsScrollContentRef.current;

    if (!viewport || !content) {
      setIsTabsOverflowing(false);
      // sidePaneState 为空或内容尚未挂载时 refs 会持续为空。
      // 这里不能每次写入新的 mask 对象，否则 effect 会在空 tabs 阶段反复触发更新。
      setTabsScrollMaskEdges((current) =>
        current.left || current.right ? EMPTY_TABS_SCROLL_MASK_EDGES : current,
      );
      return;
    }

    const updateOverflowState = () => {
      const maxScrollLeft = Math.max(
        0,
        viewport.scrollWidth - viewport.clientWidth,
      );
      const addButton = viewport.parentElement?.querySelector<HTMLElement>(
        "[data-side-pane-add-tab-trigger]",
      );
      const addButtonWidth = addButton?.getBoundingClientRect().width ?? 0;
      // 旧判定直接读取 content.scrollWidth，但 overflow 状态本身会把新增按钮
      // 移进/移出 content 并改变 viewport 宽度，临界区会形成 ResizeObserver 反馈环。
      // 这里统一还原“新增按钮位于 tabs 末尾”的假想布局，只用稳定的最小宽度预算判定。
      const isOverflowing = resolveSidePaneTabsOverflow({
        addButtonInside: Boolean(addButton && content.contains(addButton)),
        addButtonWidth,
        tabCount: visibleTabs.length,
        viewportWidth: viewport.clientWidth,
      });
      // 新增按钮在 tabs 尚可等宽收缩时跟随末尾，只有达到 60px 下限仍溢出后才固定到右侧。
      setIsTabsOverflowing(isOverflowing);
      // tabs 溢出时不能两侧一直显示渐变 mask：滚动到起点/终点也像还能继续滚。
      // 这里把 mask 和实际 scrollLeft 绑定，只提示仍可继续滚动的一侧。
      setTabsScrollMaskEdges((current) => {
        const next = {
          left: isOverflowing && viewport.scrollLeft > 1,
          right: isOverflowing && viewport.scrollLeft < maxScrollLeft - 1,
        };

        if (current.left === next.left && current.right === next.right) {
          return current;
        }

        return next;
      });
    };

    // RAF-based debounce to coalesce resize events
    let rafId: number | null = null;
    let latestCallback = updateOverflowState;
    const debouncedUpdate = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        latestCallback();
      });
    };

    updateOverflowState();
    viewport.addEventListener("scroll", updateOverflowState, {
      passive: true,
    });

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", debouncedUpdate);
      return () => {
        viewport.removeEventListener("scroll", updateOverflowState);
        window.removeEventListener("resize", debouncedUpdate);
        if (rafId !== null) cancelAnimationFrame(rafId);
      };
    }

    const resizeObserver = new ResizeObserver(() => {
      latestCallback = updateOverflowState;
      debouncedUpdate();
    });
    resizeObserver.observe(viewport);
    resizeObserver.observe(content);
    window.addEventListener("resize", debouncedUpdate);

    return () => {
      resizeObserver.disconnect();
      viewport.removeEventListener("scroll", updateOverflowState);
      window.removeEventListener("resize", debouncedUpdate);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [visibleTabs]);

  useEffect(() => {
    const viewport = tabsScrollViewportRef.current;
    const content = tabsScrollContentRef.current;

    if (!visibleActiveTabId || !viewport || !content) {
      return;
    }

    let frameId: number | null = requestAnimationFrame(() => {
      frameId = null;
      const activeTab = Array.from(
        content.querySelectorAll<HTMLElement>("[data-side-pane-tab-id]"),
      ).find((element) => element.dataset.sidePaneTabId === visibleActiveTabId);

      if (!activeTab) {
        return;
      }

      const viewportRect = viewport.getBoundingClientRect();
      const activeTabRect = activeTab.getBoundingClientRect();
      const leftOverflow = activeTabRect.left - viewportRect.left;
      const rightOverflow = activeTabRect.right - viewportRect.right;

      if (leftOverflow < 0) {
        // 从外部激活 tab（例如打开文件或切回旧 Browser）时，
        // active tab 可能已经被横向滚动区域遮住。这里按真实 DOM 宽度滚回可视区，
        // 避免使用固定宽度估算导致长标题 / favicon tab 对不齐。
        viewport.scrollBy({ left: leftOverflow, behavior: "smooth" });
        return;
      }

      if (rightOverflow > 0) {
        viewport.scrollBy({ left: rightOverflow, behavior: "smooth" });
      }
    });

    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [visibleActiveTabId, visibleTabs]);

  const addTabMenu = (
    <DropdownMenu open={isAddMenuOpen} onOpenChange={setIsAddMenuOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-md"
          className="shrink-0"
          data-side-pane-add-trigger
          data-side-pane-add-tab-trigger=""
          // 完整视图下新建标签即回到面板 surface，否则新标签会开在对话 tab 后面看不见。
          onClick={() => fullView?.onSelectSurface("side-pane")}
          aria-label={intl.formatMessage({
            id: "sidePane.addTab",
          })}
        >
          <PlusIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {/* 起始页是搜索/最近访问的唯一入口；其余条目保留为直达快捷方式。 */}
        <DropdownMenuItem
          data-side-pane-add-item="new-tab"
          onSelect={() => {
            onOpenNewTab();
          }}
        >
          <PlusIcon className="size-4" />
          <span>{intl.formatMessage({ id: "sidePane.openTab" })}</span>
        </DropdownMenuItem>
        {canOpenSelectionSideConversation ? (
          <DropdownMenuItem
            data-side-pane-add-item="selection-side-conversation"
            onSelect={onOpenSelectionSideConversation}
          >
            <MessageSquareTextIcon className="size-4" />
            <span>{intl.formatMessage({ id: "sidePane.selectionChat" })}</span>
          </DropdownMenuItem>
        ) : null}
        {!isOfficeMode && !hasReviewTab ? (
          <DropdownMenuItem
            onSelect={() => {
              onOpenReviewTab();
            }}
          >
            <FileDiffIcon className="size-4" />
            <span>{intl.formatMessage({ id: "sidePane.review" })}</span>
          </DropdownMenuItem>
        ) : null}
        {/* 暂时隐藏画板入口，后续可能重新开放 */}
        {/* <DropdownMenuItem
          onSelect={() => {
            onOpenWhiteboard();
          }}
        >
          <PaletteIcon className="size-4" />
          <span>{intl.formatMessage({ id: "whiteboard.title" })}</span>
        </DropdownMenuItem> */}
        {!isOfficeMode ? (
          <DropdownMenuItem
            data-side-pane-add-item="canvas"
            onSelect={() => {
              onOpenCanvas();
            }}
          >
            <LayoutGridIcon className="size-4" />
            <span>{intl.formatMessage({ id: "canvas.title" })}</span>
          </DropdownMenuItem>
        ) : null}
        {!isOfficeMode ? (
          <DropdownMenuItem
            data-side-pane-add-item="terminal"
            onSelect={() => {
              onOpenTerminalTab();
            }}
          >
            <SquareTerminalIcon className="size-4" />
            <span>{intl.formatMessage({ id: "terminal.title" })}</span>
          </DropdownMenuItem>
        ) : null}
        {supportsEmbeddedBrowser ? (
          <DropdownMenuItem
            data-side-pane-add-item="browser"
            onSelect={() => {
              onOpenBrowserTab();
            }}
          >
            <GlobeIcon className="size-4" />
            <span>{intl.formatMessage({ id: "browser.title" })}</span>
          </DropdownMenuItem>
        ) : null}
        {developerToolsEnabled ? (
          <DropdownMenuItem
            data-side-pane-add-item="developer-tools"
            onSelect={() => {
              onOpenDeveloperTools();
            }}
          >
            <BugIcon className="size-4" />
            <span>{intl.formatMessage({ id: "developerTools.title" })}</span>
          </DropdownMenuItem>
        ) : null}
        {/* 插件此前只接入空白页；已有 tab 后必须在加号菜单复用相同候选与打开动作。 */}
        {onOpenPluginUi ? (
          <PluginUiLauncherItems
            variant="menu"
            workspacePath={pluginUiTarget.workspacePath}
            workspaceIdentity={pluginUiTarget.workspaceIdentity}
            remoteSessionId={pluginUiTarget.remoteSessionId ?? undefined}
            sessionId={pluginUiTarget.sessionId}
            paneId={pluginUiTarget.paneId}
            onOpenPluginUi={onOpenPluginUi}
          />
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const openTabLauncherItemById: Record<
    OpenTabLauncherItemId,
    OpenTabLauncherItem
  > = {
    files: {
      id: "files",
      label: intl.formatMessage({ id: "fileManager.title" }),
      description: intl.formatMessage({ id: "fileManager.empty" }),
      icon: FolderOpenIcon,
      onOpen: () => onOpenFileManager?.(),
    },
    "selection-side-conversation": {
      id: "selection-side-conversation",
      label: intl.formatMessage({ id: "sidePane.selectionChat" }),
      description: intl.formatMessage({
        id: "sidePane.launcher.selection-side-conversation",
      }),
      icon: MessageSquareTextIcon,
      onOpen: onOpenSelectionSideConversation,
    },
    review: {
      id: "review",
      label: intl.formatMessage({ id: "sidePane.review" }),
      description: intl.formatMessage({ id: "sidePane.launcher.review" }),
      icon: FileDiffIcon,
      onOpen: onOpenReviewTab,
    },
    canvas: {
      id: "canvas",
      label: intl.formatMessage({ id: "canvas.title" }),
      description: intl.formatMessage({ id: "sidePane.launcher.canvas" }),
      icon: LayoutGridIcon,
      onOpen: onOpenCanvas,
    },
    terminal: {
      id: "terminal",
      label: intl.formatMessage({ id: "terminal.title" }),
      description: intl.formatMessage({ id: "sidePane.launcher.terminal" }),
      icon: SquareTerminalIcon,
      onOpen: onOpenTerminalTab,
    },
    browser: {
      id: "browser",
      label: intl.formatMessage({ id: "browser.title" }),
      description: intl.formatMessage({ id: "sidePane.launcher.browser" }),
      icon: GlobeIcon,
      onOpen: onOpenBrowserTab,
    },
    "developer-tools": {
      id: "developer-tools",
      label: intl.formatMessage({ id: "developerTools.title" }),
      description: intl.formatMessage({
        id: "sidePane.launcher.developer-tools",
      }),
      icon: BugIcon,
      onOpen: onOpenDeveloperTools,
    },
  };
  const openTabLauncherItems: OpenTabLauncherItem[] =
    resolveOpenTabLauncherItemIds({
      canOpenFileManager: Boolean(onOpenFileManager),
      canOpenSelectionSideConversation,
      canOpenCanvas: !isOfficeMode,
      developerToolsEnabled,
      hasReviewTab,
      supportsEmbeddedBrowser,
    })
      .filter(
        (itemId) =>
          !isOfficeMode || (itemId !== "terminal" && itemId !== "review"),
      )
      .map((itemId) => openTabLauncherItemById[itemId]);
  const closeSidePaneButton =
    isVisible && !mobileOverlay && onCloseSidePane ? (
      <div className="flex shrink-0 items-center gap-0.5 [app-region:no-drag]">
        {/* 完整视图 toggle 是面板头部**唯一**的放大入口：旧的全屏按钮与它功能重复，已移除。 */}
        {fullViewToggle ? (
          <SidePaneFullViewToggleButton
            active={fullViewToggle.active}
            onToggle={fullViewToggle.onToggle}
            shortcutLabel={fullViewToggle.shortcutLabel}
          />
        ) : null}
        <WorkspaceSidePaneToggleButton
          isSidePaneOpen
          onToggleSidePane={onCloseSidePane}
          shortcutLabel={toggleSidePaneShortcutLabel}
        />
        {/* 面板自己的最小化/最大化/关闭按钮已移除：窗口控件只由外层标题栏承担，
            面板标题栏不再重复一组窗控，避免与「切换面板」按钮挤在一起。 */}
      </div>
    ) : null;
  // 起始页的主体（搜索 + 工具入口 + 插件 + 扩展）在「空态覆盖层」与「new-tab 标签」两处复用。
  // 空态需要自带面板标题栏；作为标签渲染时标题栏由 tab 条承担，不能再叠一层窗控。
  const openTabLauncherContent = (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {/* 起始页自带搜索 / 工具入口 / 最近访问三段；壳层只提供打开命令与作用域。 */}
      <NewTabLauncher
        key={JSON.stringify([
          workspaceKey,
          workspaceRemoteSessionId,
          sidePaneOwnerId,
        ])}
        tools={openTabLauncherItems}
        workspacePath={workspaceAbsPath}
        workspaceIdentity={workspaceIdentity}
        workspaceKey={workspaceKey}
        remoteSessionId={workspaceRemoteSessionId ?? undefined}
        ownerTaskId={sidePaneOwnerId}
        supportsBrowser={supportsEmbeddedBrowser}
        onOpenBrowserUrl={onOpenBrowserUrl}
        onOpenFile={(path) => {
          if (onOpenFileLink)
            onOpenFileLink({ path, label: path.split(/[\\/]/).pop() || path });
          else
            onOpenCodeViewer({
              type: "file",
              path,
              title: path.split(/[\\/]/).pop() || path,
            });
        }}
      />
      {onOpenPluginUi ? (
        <>
          <div aria-hidden="true" className="my-4 h-px w-24 self-center bg-border" />
          {/* 与上游一致：起始页下方列出推荐的应用插件，并提供「查看全部插件」入口。 */}
          <section className="min-w-0" data-testid="side-pane-ui-recommendations">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
              <h2 className="pl-2 text-ui-lg font-semibold text-foreground">
                {intl.formatMessage({ id: "settings.plugins.store.ui.title" })}
              </h2>
              {onOpenPluginMarket ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-testid="side-pane-plugin-market"
                  onClick={onOpenPluginMarket}
                >
                  {intl.formatMessage({ id: "sidePane.launcher.viewAllPlugins" })}
                </Button>
              ) : null}
            </div>
            <div className="mt-2 grid min-w-0 grid-cols-1 gap-x-8 gap-y-1 @min-[36rem]/launcher:grid-cols-2">
              <PluginUiLauncherItems
                workspacePath={pluginUiTarget.workspacePath}
                workspaceIdentity={pluginUiTarget.workspaceIdentity}
                remoteSessionId={pluginUiTarget.remoteSessionId ?? undefined}
                sessionId={pluginUiTarget.sessionId}
                paneId={pluginUiTarget.paneId}
                onOpenPluginUi={onOpenPluginUi}
              />
            </div>
          </section>
        </>
      ) : null}
      {/* 扩展分区不依赖会话（docs/plugins/extension-host.md §6）；没有要显示的行时不渲染。 */}
      <ExtensionLauncherSection
        workspacePath={pluginUiTarget.workspacePath}
        workspaceIdentity={pluginUiTarget.workspaceIdentity}
      />
    </div>
  );
  const renderOpenTabLauncher = (withCaption: boolean) => (
    <div className="side-pane-open-tab-shell @container/launcher flex h-full min-h-0 flex-col bg-background">
      {/* 完整视图里启动页覆盖在 tab 栏下方，标题栏（含面板按钮）已由 tab 栏承担，不再叠一层。 */}
      {withCaption && !mobileOverlay && !fullView ? (
        <div
          className={cn(
            // 空态也有标题分栏线：和「有标签」时的 TabsList 保持一致，避免面板打开后
            // 顶部一行与内容之间完全没有边界。
            "flex h-12 shrink-0 items-center justify-end border-b border-border bg-background px-2",
            isDesktop && "[app-region:drag]",
          )}
          style={captionControlsStyle}
        >
          {closeSidePaneButton}
        </div>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
        {openTabLauncherContent}
      </div>
    </div>
  );
  /** 空态覆盖层：面板里没有任何可见标签时承接启动页。 */
  const openTabLauncher = renderOpenTabLauncher(true);
  /** 作为 new-tab 标签的内容渲染：标题栏与窗控由 tab 条承担。 */
  const openTabLauncherTab = renderOpenTabLauncher(false);
  const sidePaneTabOverview = (
    <SidePaneTabOverview
      tabs={visibleTabs}
      activeTabId={visibleActiveTabId}
      recentClosedTabs={recentClosedSidePaneTabs}
      labels={{
        title: intl.formatMessage({ id: "sidePane.tabOverview" }),
        searchPlaceholder: intl.formatMessage({
          id: "sidePane.searchTabs",
        }),
        openTabs: intl.formatMessage({ id: "sidePane.openTabs" }),
        recentlyClosedTabs: intl.formatMessage({
          id: "sidePane.recentlyClosedTabs",
        }),
        noResults: intl.formatMessage({ id: "sidePane.noTabsFound" }),
        closeTab: (title) =>
          intl.formatMessage({ id: "sidePane.closeTab" }, { title }),
        relativeTime: (timestamp) => formatTaskRelativeTime(timestamp, intl),
        browserTitle: intl.formatMessage({ id: "browser.title" }),
        reviewTitle: intl.formatMessage({ id: "sidePane.review" }),
        codeViewerTitle: intl.formatMessage({ id: "codeViewer.title" }),
        treemappingTitle: intl.formatMessage({ id: "treemapping.title" }),
        whiteboardTitle: intl.formatMessage({ id: "whiteboard.title" }),
        canvasTitle: intl.formatMessage({ id: "canvas.title" }),
        auditTitle: intl.formatMessage({ id: "audit.title" }),
        modelTrajectoryTitle: intl.formatMessage({
          id: "modelTrajectory.title",
        }),
        developerToolsTitle: intl.formatMessage({
          id: "developerTools.title",
        }),
        browserPermissionsTitle: intl.formatMessage({
          id: "browser.permission.settings",
        }),
        terminalTitle: intl.formatMessage({ id: "terminal.title" }),
        subagentTypeLabel: intl.formatMessage({ id: "sidePane.subagent" }),
        subagentDirectoryTitle: intl.formatMessage({
          id: "sidePane.subagentDirectory",
        }),
        selectionChatTitle: intl.formatMessage({
          id: "sidePane.selectionChat",
        }),
        planTitle: intl.formatMessage({ id: "planTool.panel.planTab" }),
        workflowRunTitle: intl.formatMessage({ id: "sidePane.workflowRun" }),
        workflowDirectoryTitle: intl.formatMessage({
          id: "sidePane.workflowDirectory",
        }),
        workflowActorTitle: intl.formatMessage({
          id: "sidePane.workflowActor",
        }),
        workflowScriptTitle: intl.formatMessage({
          id: "sidePane.workflowScript",
        }),
        workflowArtifactTitle: intl.formatMessage({
          id: "sidePane.workflowArtifact",
        }),
        attachmentPreviewTitle: intl.formatMessage({
          id: "sidePane.attachmentPreview",
        }),
        // 起始页 tab 的标题键与 tab 条保持一致（sidePane.newTab），总览映射表也按这个 id 取。
        newTabTitle: intl.formatMessage({ id: "sidePane.newTab" }),
        workspaceFileTreeTitle: intl.formatMessage({ id: "sidePane.fileTree" }),
        extensionLogsTitle: intl.formatMessage({ id: "extensions.logs.title" }),
        extensionViewTitle: intl.formatMessage({ id: "extensions.view.title" }),
        locale,
      }}
      onActivateTab={onActivateTab}
      onCloseTab={onCloseTab}
      onReopenClosedTab={onReopenClosedTab}
    />
  );
  const draggingTab = draggingTabId
    ? (visibleTabs.find((tab) => tab.id === draggingTabId) ?? null)
    : null;

  const panelContent = (
    <div
      aria-hidden={!isVisible}
      data-workspace-side-frame={mobileOverlay ? undefined : "true"}
      className={cn(
        // 独立外框放在内容层：关闭仍保留 Browser Guest 和 tab 实例，不改变面板持久化边界。
        // 层级：右面板是**浮在画布上的抬升卡**（bg-card），全屏时让出底色给内容本身。
        // 手机远控的浮层抽屉不套窗口 chrome（frameClassName 是桌面窗口圆角用的）。
        "h-full overflow-hidden",
        isFullscreen ? "bg-background" : "bg-card",
        !mobileOverlay && frameClassName,
        mobileStacked && "max-md:rounded-none max-md:border-0",
        mobileOverlay && "min-w-0",
        mobileStacked && "max-md:!w-full",
        // 完整视图：相对外层 PanelGroup 铺满整行，库管理的 panel 宽度保持不变。
        // 修复原因：插件 UI 页面挂在 body 末尾的 fixed 停靠层（无 z-index）里，外框曾用正 z-index
        // 把不透明背景画在它上面，插件 tab 显示为空白。对话列内容都在 z-30 的宿主里，
        // 外框只需 z-0 建立自己的层叠上下文，按 DOM 顺序排在停靠层之下。
        fullView && "absolute inset-0 z-0",
      )}
      style={mobileOverlay || fullView ? undefined : lockedContentStyle}
    >
      <ScopedErrorBoundary
        scope="workspace-side-pane"
        resetKeys={[workspaceKey, visibleActiveTabId]}
        variant="panel"
        className="h-full"
      >
        {/* 完整视图下即使 registry 还没有任何 tab（新 workspace 首次打开面板），也要渲染外框与 tab 栏：
            对话 tab 固定在第一位，空标签集合由启动页承接，面板外框同时提供对话宿主的定位槽。 */}
        {hasRenderedSidePane && (sidePaneState || fullView) ? (
          <>
            {visibleTabs.length === 0 && !fullView ? openTabLauncher : null}
            {/* Bugfix：sidePaneState 是 workspace 级 registry，fork/切换任务后可能只剩其他
                任务的 session-scoped tab。此时 registry 非空但 visibleTabs 为空，旧逻辑会渲染
                value="" 的空 Tabs 而白屏。这里隐藏但保留 TabsContent 挂载，切回父任务时
                辅助对话草稿和引用不会丢失。 */}
            <div
              className={cn(
                "h-full min-h-0",
                visibleTabs.length === 0 &&
                  !screenshotSurfaceRequest &&
                  !fullView &&
                  "hidden",
              )}
            >
              <Tabs
                value={
                  fullView?.surface === "conversation"
                    ? SIDE_PANE_FULL_VIEW_CONVERSATION_TAB_VALUE
                    : visibleActiveTabId
                }
                onValueChange={(value) => {
                  if (
                    fullView &&
                    value === SIDE_PANE_FULL_VIEW_CONVERSATION_TAB_VALUE
                  ) {
                    fullView.onSelectSurface("conversation");
                    return;
                  }
                  activateSidePaneTab(value);
                }}
                className="relative h-full gap-0"
              >
                <TabsList
                  style={mobileOverlay ? undefined : captionControlsStyle}
                  className={cn(
                    // 标题栏背景固定在 background：空态 launcher 与有标签时用同一底色，
                    // 不随面板容器的 card/background 切换而变色。
                    "flex justify-start w-full rounded-none p-0 border-b border-border bg-background shadow-none !h-12 overflow-hidden",
                    fullView?.leadingInsetClassName,
                    // 独立面板将标签栏移至窗口顶部，需补充窗口拖拽区域；标签和按钮仍处理自身交互。
                    isDesktop &&
                      !mobileOverlay &&
                      "[app-region:drag] [&_button]:[app-region:no-drag] [&_[data-side-pane-tab-id]]:[app-region:no-drag]",
                  )}
                >
                  <div className="flex items-center justify-start flex-1 min-w-0">
                    {/* 与 WorkspaceHeader 的 p-2 对齐，避免切换面板后左右操作区跳动。 */}
                    <div className="flex h-full shrink-0 items-center gap-1 p-2">
                      {sidePaneTabOverview}
                    </div>
                    {fullView ? (
                      <div className="flex h-full shrink-0 items-center pr-1">
                        <SidePaneFullViewConversationTab
                          title={fullView.conversationTitle}
                          isActive={fullView.surface === "conversation"}
                        />
                      </div>
                    ) : null}
                    <DndContext
                      sensors={tabDragSensors}
                      collisionDetection={closestCenter}
                      onDragStart={handleTabDragStart}
                      onDragEnd={handleTabDragEnd}
                      onDragCancel={handleTabDragCancel}
                    >
                      <div
                        ref={tabsScrollViewportRef}
                        data-side-pane-tabs-viewport=""
                        className={cn(
                          "min-w-0 flex-1 overflow-x-auto !scrollbar-hide h-12 items-center",
                          tabsScrollMaskEdges.left &&
                            tabsScrollMaskEdges.right &&
                            "[mask-image:linear-gradient(to_right,transparent_0%,black_16px,black_calc(100%-16px),transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_16px,black_calc(100%-16px),transparent_100%)]",
                          tabsScrollMaskEdges.left &&
                            !tabsScrollMaskEdges.right &&
                            "[mask-image:linear-gradient(to_right,transparent_0%,black_16px,black_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_16px,black_100%)]",
                          !tabsScrollMaskEdges.left &&
                            tabsScrollMaskEdges.right &&
                            "[mask-image:linear-gradient(to_right,black_0%,black_calc(100%-16px),transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,black_0%,black_calc(100%-16px),transparent_100%)]",
                        )}
                      >
                        {/* tab strip 固定占满滚动 viewport：每个 tab 先从 156px 等宽收缩到
                            60px，只有最小宽度之和仍超出 viewport 时才产生横向滚动。 */}
                        <div
                          ref={tabsScrollContentRef}
                          data-side-pane-tabs-content=""
                          className="flex w-full gap-1 py-2.5"
                        >
                          <SortableContext
                            items={visibleTabs.map((tab) => tab.id)}
                            strategy={horizontalListSortingStrategy}
                          >
                            {visibleTabs.map((tab) => {
                              const title = getSidePaneTabTitle(
                                tab,
                                intl.formatMessage,
                                locale,
                              );
                              return (
                                <SortableSidePaneTabTrigger
                                  key={tab.id}
                                  tab={tab}
                                  title={title}
                                  closeTabLabel={intl.formatMessage(
                                    { id: "sidePane.closeTab" },
                                    { title },
                                  )}
                                  closeTabMenuLabel={intl.formatMessage({
                                    id: "sidePane.closeCurrentTab",
                                  })}
                                  closeOtherTabsLabel={intl.formatMessage({
                                    id: "sidePane.closeOtherTabs",
                                  })}
                                  closeAllTabsLabel={intl.formatMessage({
                                    id: "sidePane.closeAllTabs",
                                  })}
                                  diffBadgeLabel={intl.formatMessage({
                                    id: "diff.title",
                                  })}
                                  isActive={tab.id === contentActiveTabId}
                                  onActivateTab={onActivateTab}
                                  onCloseTab={onCloseTab}
                                  onCloseOtherTabs={onCloseOtherTabs}
                                  onCloseAllTabs={onCloseAllTabs}
                                  canCloseOtherTabs={visibleTabs.length > 1}
                                />
                              );
                            })}
                          </SortableContext>
                          {!isTabsOverflowing ? addTabMenu : null}
                        </div>
                      </div>
                      <DragOverlay dropAnimation={null}>
                        {draggingTab ? (
                          <SidePaneTabDragOverlay
                            tab={draggingTab}
                            title={getSidePaneTabTitle(
                              draggingTab,
                              intl.formatMessage,
                              locale,
                            )}
                            diffBadgeLabel={intl.formatMessage({
                              id: "diff.title",
                            })}
                          />
                        ) : null}
                      </DragOverlay>
                    </DndContext>

                    <div className="ms-auto flex h-full shrink-0 items-center gap-1 px-2">
                      {isTabsOverflowing ? addTabMenu : null}
                      {closeSidePaneButton}
                    </div>
                  </div>
                  {/* Expand Panel 按钮按要求先注释保留，相关逻辑已删除。
                <div className="flex h-full shrink-0 items-center ps-1.5 pe-2">
                  <ControlHintTooltip title="" side="bottom" align="end">
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="">
                      Expand Panel
                    </Button>
                  </ControlHintTooltip>
                </div>
                */}
                </TabsList>

                <div
                  ref={mobileOverlay ? undefined : fullViewSlotRef}
                  data-side-pane-content-slot=""
                  className={cn(
                    "relative min-h-0 flex-1 isolate",
                    mobileOverlay && "min-w-0",
                  )}
                >
                  {fullView && visibleTabs.length === 0 ? (
                    // 覆盖层只在完整视图的对话 tab 上出现：点启动页里的任一条目都回到面板 surface。
                    <div
                      className="absolute inset-0 z-10"
                      onClickCapture={() =>
                        fullView.onSelectSurface("side-pane")
                      }
                    >
                      {openTabLauncher}
                    </div>
                  ) : null}
                  {tabs.map((tab) => {
                    // 审计面板已移除：持久化恢复的旧审计 tab 直接跳过，
                    // 否则会落到最后的浏览器分支上，渲染成一个空 guest。
                    if (tab.type === "audit") {
                      return null;
                    }
                    if (
                      (tab.type === "browser" || tab.type === "browser-use") &&
                      !shouldMountBrowserTabGuest(tab)
                    ) {
                      return (
                        <SuspendedBrowserSidePaneContent
                          key={tab.id}
                          tab={tab}
                        />
                      );
                    }
                    if (tab.type === "browser-use") {
                      return (
                        <BrowserUseSidePaneContent
                          key={tab.id}
                          tab={tab}
                          onOpenPermissionSettings={
                            onOpenBrowserPermissionSettings
                          }
                          onOpenLocalFile={openBrowserLocalFile}
                          isPanelVisible={isVisible}
                          isSelected={tab.id === contentActiveTabId}
                          isCurrentTask={tab.sessionId === sidePaneOwnerId}
                          screenshotSurfaceRequest={
                            screenshotSurfaceTab?.id === tab.id
                              ? screenshotSurfaceRequest
                              : null
                          }
                          // restoring guest 的完整 history 由 main 在 did-attach 后写入；
                          // renderer 同时消费 initialUrl 会抢先提交导航，使 Chromium 拒绝 restore。
                          initialUrl={
                            tab.residency === "restoring"
                              ? undefined
                              : browserRestoreUrls[tab.id]
                          }
                          workspacePath={workspaceAbsPath}
                          workspaceIdentity={workspaceIdentity}
                          residencyGeneration={tab.residencyGeneration}
                          onUrlChange={(url) => onBrowserUrlChange(tab.id, url)}
                          onPageMetadataChange={(metadata) =>
                            onBrowserPageMetadataChange(tab.id, metadata)
                          }
                        />
                      );
                    }
                    return (
                      <TabsContent
                        key={tab.id}
                        value={tab.id}
                        forceMount
                        className={cn(
                          "relative z-10 h-full min-h-0 bg-background data-[state=inactive]:hidden",
                          mobileOverlay && "min-w-0",
                        )}
                      >
                        {tab.type === "bash-output" ? (
                          <BackgroundBashOutputSidePane
                            tab={tab}
                            visible={isVisible && tab.id === contentActiveTabId}
                            onOpenCodeViewer={onOpenCodeViewer}
                          />
                        ) : tab.type === "subagent-session" ? (
                          <SubagentSessionSidePane
                            tab={tab}
                            focused={isVisible && tab.id === contentActiveTabId}
                            compactForRemoteControl={mobileOverlay}
                            onOpenBrowserUrl={onOpenBrowserUrl}
                            onOpenCodeViewer={onOpenCodeViewer}
                            onOpenFileLink={onOpenFileLink}
                            onOpenSubagentSession={onOpenSubagentSession}
                            onOpenBackgroundBash={onOpenBackgroundBash}
                          />
                        ) : tab.type === "subagent-directory" ? (
                          <SubagentDirectorySidePane
                            tab={tab}
                            onOpenSubagentSession={onOpenSubagentSession}
                          />
                        ) : tab.type === "selection-side-chat" ? (
                          <SelectionSideChatPane
                            tab={tab}
                            focused={isVisible && tab.id === contentActiveTabId}
                            onOpenBrowserUrl={onOpenBrowserUrl}
                            onOpenCodeViewer={onOpenCodeViewer}
                            onOpenFileLink={onOpenFileLink}
                            onUnavailable={onCloseTab}
                          />
                        ) : tab.type === "plugin-ui" ? (
                          <PluginUiSidePane
                            tab={tab}
                            onOpenBrowserUrl={onOpenBrowserUrl}
                            onCloseTab={onCloseTab}
                          />
                        ) : tab.type === "extension-view" ? (
                          // 实例作用域跟随侧栏当前目标（焦点窗格的会话，草稿为预热会话）。
                          <ExtensionViewPane
                            tab={tab}
                            visible={isVisible && tab.id === contentActiveTabId}
                            target={pluginUiTarget}
                            onOpenExternal={onOpenBrowserUrl}
                          />
                        ) : tab.type === "extension-logs" ? (
                          <ExtensionLogsPane
                            visible={isVisible && tab.id === contentActiveTabId}
                          />
                        ) : tab.type === "plan-detail" ? (
                          <PlanDetailSidePane
                            tab={tab}
                            onOpenBrowserUrl={onOpenBrowserUrl}
                            onOpenCodeViewer={onOpenCodeViewer}
                            onOpenFileLink={onOpenFileLink}
                          />
                        ) : tab.type === "workflow-run" ? (
                          <WorkflowRunSidePane
                            tab={tab}
                            {...(onOpenWorkflowActorSession === undefined
                              ? {}
                              : { onOpenWorkflowActorSession })}
                            {...(onOpenWorkflowArtifact === undefined
                              ? {}
                              : { onOpenWorkflowArtifact })}
                            {...(onOpenWorkflowRun === undefined
                              ? {}
                              : { onOpenWorkflowRun })}
                            {...(onOpenWorkflowWorkspace === undefined
                              ? {}
                              : { onOpenWorkflowWorkspace })}
                          />
                        ) : tab.type === "workflow-directory" ? (
                          // 类型分支必须先收窄，回调缺席在**分支内部**处理：把
                          // `&& onOpenWorkflowRun` 写进条件会让这个 tab 类型继续留在后面
                          // 那些分支的联合里（browser 分支于是拿它去读 residency）。
                          onOpenWorkflowRun ? (
                            <WorkflowRunDirectorySidePane
                              tab={tab}
                              onOpenWorkflowRun={onOpenWorkflowRun}
                            />
                          ) : null
                        ) : tab.type === "workflow-actor-session" ? (
                          <WorkflowActorSessionSidePane
                            tab={tab}
                            focused={isVisible && tab.id === contentActiveTabId}
                            onOpenBrowserUrl={onOpenBrowserUrl}
                            onOpenCodeViewer={onOpenCodeViewer}
                            onOpenFileLink={onOpenFileLink}
                          />
                        ) : tab.type === "workflow-workspace" ? (
                          <WorkflowWorkspaceSidePane
                            tab={tab}
                            focused={isVisible && tab.id === contentActiveTabId}
                            onOpenCodeViewer={onOpenCodeViewer}
                          />
                        ) : tab.type === "workflow-artifact" ? (
                          // 「在工作区显示」复用 Git 面板那条文件树 reveal（同一个宿主回调），
                          // 不新造第二条定位路径。
                          <WorkflowArtifactSidePane
                            tab={tab}
                            onOpenBrowserUrl={onOpenBrowserUrl}
                            {...(onRevealGitFileInTree === undefined
                              ? {}
                              : { onRevealFileInTree: onRevealGitFileInTree })}
                          />
                        ) : tab.type === "workspace-file-tree" ? (
                          // 文件浏览搬进面板后直接复用整棵树：props 一项不能漏——
                          // workspaceKey 之外的远程身份、revealPath、临时外部目录都由 tab 携带。
                          <WorkspaceFileTree
                            workspacePath={tab.workspacePath}
                            workspaceName={tab.workspaceName}
                            workspaceIdentity={tab.workspaceIdentity}
                            workspaceRemoteSessionId={
                              tab.workspaceRemoteSessionId
                            }
                            revealPath={tab.revealPath}
                            temporaryExternalDirectory={
                              tab.temporaryExternalDirectory
                            }
                            canOpenLocalFileManager={isDesktop}
                            showBackButton={false}
                            sidePaneHeader
                            onClose={() => onCloseTab(tab.id)}
                            onOpenBrowserUrl={
                              isDesktop ? onOpenBrowserUrl : undefined
                            }
                            onOpenPreview={(source) => {
                              // 文件树可以浏览非当前 workspace 的目录：预览 source 必须带上
                              // 被浏览 workspace 的作用域，PreviewPane 才知道用哪个 host 读文件。
                              onOpenCodeViewer({
                                ...source,
                                workspacePath: tab.workspacePath,
                                workspaceIdentity: tab.workspaceIdentity,
                                workspaceRemoteSessionId:
                                  tab.workspaceRemoteSessionId,
                              });
                            }}
                          />
                        ) : tab.type === "new-tab" ? (
                          openTabLauncherTab
                        ) : tab.type === "attachment-preview" ? (
                          // 附件预览复用文件预览组件，重内容裁剪规则与文件 tab 相同。
                          <AttachmentPreviewSidePane
                            tab={tab}
                            onOpenBrowserUrl={onOpenBrowserUrl}
                            renderHeavyContent={shouldRenderPreviewPaneHeavyContent(
                              {
                                isActiveTab: tab.id === contentActiveTabId,
                                isMediaPreview:
                                  tab.mediaType.startsWith("video/"),
                                isMobileOverlay: mobileOverlay,
                                isResizeSettling: isWindowResizeSettling,
                                isSidePaneVisible: isVisible,
                                visibleInlineSizePx:
                                  sidePaneVisibleInlineSizePx,
                              },
                            )}
                          />
                        ) : tab.type === "code-viewer" ? (
                          <PreviewPane
                            markdownSelectionTarget={{
                              sessionId: activeTaskId,
                              workspaceKey,
                            }}
                            source={tab.source}
                            onClose={onCloseCodeViewer}
                            workspacePath={taskCwd ?? workspaceAbsPath}
                            onOpenBrowserUrl={onOpenBrowserUrl}
                            onOpenCodeViewer={onOpenCodeViewer}
                            // 文件链接定位只执行一次：已执行的请求记在 code-viewer tab 上，预览据此不再滚动。
                            {...(tab.type === "code-viewer"
                              ? {
                                  appliedFocusRequestId:
                                    tab.appliedFocusRequestId,
                                  onFocusRequestApplied: (requestId: string) =>
                                    onCodeViewerFocusRequestApplied(
                                      tab.id,
                                      requestId,
                                    ),
                                }
                              : {})}
                            // inactive/窄条/resize 中的 code preview 不应继续让
                            // @pierre/diffs 的千行 Shadow DOM 参与布局；这里只裁剪 body，保留 tab/source/file state。
                            renderHeavyContent={shouldRenderPreviewPaneHeavyContent(
                              {
                                isActiveTab: tab.id === contentActiveTabId,
                                // video/audio 原生全屏会触发 resize，resize settling
                                // 期间必须保持当前媒体节点挂载，否则浏览器会立即退出全屏。
                                isMediaPreview:
                                  tab.source.type === "media" ||
                                  (tab.source.type === "file" &&
                                    inferMediaPreview(tab.source.path) !==
                                      null),
                                isMobileOverlay: mobileOverlay,
                                isResizeSettling: isWindowResizeSettling,
                                isSidePaneVisible: isVisible,
                                visibleInlineSizePx:
                                  sidePaneVisibleInlineSizePx,
                              },
                            )}
                          />
                        ) : tab.type === "git" && tab.repositorySource ? (
                          <GitRepositoryReviewPane
                            // 再次点击 Changes 是新的 branch 审阅意图，不能沿用上次手动选的 unstaged 来源。
                            key={tab.openedAt}
                            source={tab.repositorySource}
                            sessionId={tab.ownerTaskId ?? activeTaskId}
                            conversationScope={{
                              workspacePath: workspaceAbsPath,
                              workspaceIdentity,
                              remoteSessionId: workspaceRemoteSessionId,
                            }}
                            isDesktop={isDesktop}
                            fileChangeFindActiveIndex={
                              fileChangeFindActiveIndex
                            }
                            fileChangeFindNavigationRequestId={
                              fileChangeFindNavigationRequestId
                            }
                            fileChangeFindQuery={fileChangeFindQuery}
                            onFileChangeFindMatchCountChange={
                              onFileChangeFindMatchCountChange
                            }
                            onClose={onCloseGit}
                          />
                        ) : tab.type === "git" ? (
                          <GitSessionReviewPane
                            // 普通 Git 标签跨会话保留；创建时 owner 不能成为 Last turn 的读取目标，
                            // 否则切到 B 仍显示 A 的 patch。只有显式 Review 才固定会话来源。
                            sessionId={
                              tab.reviewSource?.sessionId ?? activeTaskId
                            }
                            conversationScope={{
                              workspacePath:
                                tab.reviewSource?.workspacePath ??
                                workspaceAbsPath,
                              workspaceIdentity: tab.reviewSource
                                ? tab.reviewSource.workspaceIdentity
                                : workspaceIdentity,
                              remoteSessionId: tab.reviewSource
                                ? tab.reviewSource.workspaceRemoteSessionId
                                : workspaceRemoteSessionId,
                            }}
                            reviewSource={tab.reviewSource}
                            workspacePath={
                              tab.reviewSource?.workspacePath ??
                              taskCwd ??
                              workspaceAbsPath
                            }
                            workspaceIdentity={
                              tab.reviewSource
                                ? tab.reviewSource.workspaceIdentity
                                : workspaceIdentity
                            }
                            workspaceRemoteSessionId={
                              tab.reviewSource
                                ? tab.reviewSource.workspaceRemoteSessionId
                                : workspaceRemoteSessionId
                            }
                            gitState={gitState}
                            isDesktop={isDesktop}
                            selectedSourceId={activeGitSourceId}
                            fileChangeFindActiveIndex={
                              fileChangeFindActiveIndex
                            }
                            fileChangeFindNavigationRequestId={
                              fileChangeFindNavigationRequestId
                            }
                            fileChangeFindQuery={fileChangeFindQuery}
                            onFileChangeFindMatchCountChange={
                              onFileChangeFindMatchCountChange
                            }
                            onSelectSource={onSelectGitSource}
                            onClose={onCloseGit}
                            onRefresh={onRefreshGit}
                            onRevealFileInTree={onRevealGitFileInTree}
                          />
                        ) : tab.type === "treemapping" ? (
                          <TreemappingPane
                            activeTaskId={activeTaskId}
                            workspacePath={workspaceAbsPath}
                            workspaceIdentity={workspaceIdentity}
                            source={tab.source ?? { kind: "current" }}
                          />
                        ) : tab.type === "whiteboard" ? (
                          <WhiteboardPane
                            workspacePath={workspaceAbsPath}
                            workspaceIdentity={workspaceIdentity}
                            boardId={tab.boardId}
                          />
                        ) : tab.type === "model-trajectory" ? (
                          <ModelTrajectoryPane
                            taskId={tab.taskId}
                            title={tab.title}
                            workspacePath={workspaceAbsPath}
                            workspaceIdentity={workspaceIdentity}
                            onClose={() => onCloseTab(tab.id)}
                          />
                        ) : tab.type === "developer-tools" ? (
                          <ServiceProvider services={services}>
                            <DeveloperToolsPane
                              workspacePath={workspaceAbsPath}
                              workspaceIdentity={workspaceIdentity}
                              taskId={activeTaskId}
                              enabled={
                                isVisible && tab.id === contentActiveTabId
                              }
                            />
                          </ServiceProvider>
                        ) : tab.type === "canvas" ? (
                          // 画布要读工具产物（清单服务 + 附件读链路），两者都要 services；
                          // 这里不给 Provider 的话，画布只能看到 workflow 产物。
                          <ServiceProvider services={services}>
                            <CanvasSidePaneContent
                              enabled={
                                isVisible && tab.id === contentActiveTabId
                              }
                              {...(onOpenCodeViewer === undefined
                                ? {}
                                : {
                                    onOpenCodeViewer: (target: {
                                      readonly kind: "file" | "pdf" | "pptx";
                                      readonly path: string;
                                    }) =>
                                      onOpenCodeViewer({
                                        path: target.path,
                                        title: target.path,
                                        type:
                                          target.kind === "pdf"
                                            ? "pdf"
                                            : target.kind,
                                      }),
                                  })}
                              tab={tab}
                              {...(workspaceIdentity
                                ? { workspaceIdentity }
                                : {})}
                              workspacePath={workspaceAbsPath}
                            />
                          </ServiceProvider>
                        ) : tab.type === "terminal" ? (
                          <SidePaneTerminalPane
                            services={services}
                            sessionId={tab.id}
                            workspaceKey={workspaceKey}
                            cwd={tab.cwd ?? taskCwd ?? workspaceAbsPath}
                            isVisible={
                              isVisible && tab.id === contentActiveTabId
                            }
                            isWindowsDesktop={isWindowsDesktop}
                            onOpenBrowserUrl={onOpenBrowserUrl}
                          />
                        ) : tab.type === "browser-permissions" ? (
                          <BrowserSitePermissionsPage
                            origin={tab.origin}
                            isVisible={
                              isVisible && tab.id === contentActiveTabId
                            }
                          />
                        ) : (
                          <HumanBrowserView
                            browserKey={tab.id}
                            onOpenPermissionSettings={
                              onOpenBrowserPermissionSettings
                            }
                            onOpenLocalFile={openBrowserLocalFile}
                            agentOpened={tab.agentOpened}
                            deferEmptyGuest
                            isResidencyRestore={tab.residency === "restoring"}
                            isVisible={
                              isVisible &&
                              isBrowserOpen &&
                              tab.id === contentActiveTabId
                            }
                            isSelected={tab.id === contentActiveTabId}
                            isCurrentTask={tab.ownerTaskId === sidePaneOwnerId}
                            // restoring 只挂载不会提交 document 的 bootstrap URL，
                            // 由 main 独占 pageState/URL 恢复事务。
                            initialUrl={
                              tab.residency === "restoring"
                                ? undefined
                                : (browserRestoreUrls[tab.id] ?? tab.initialUrl)
                            }
                            faviconUrl={tab.faviconUrl}
                            workspacePath={workspaceAbsPath}
                            workspaceIdentity={workspaceIdentity}
                            // 切换 workspace 的那次 commit 里 props 已是新 workspace，tabs 仍是旧的；
                            // 读当前 workspace 会以错误 scope attach，触发 workspace-mismatch。
                            workspaceKey={tab.workspaceKey ?? workspaceKey}
                            remoteSessionId={
                              tab.remoteSessionId ?? workspaceRemoteSessionId
                            }
                            residencyGeneration={tab.residencyGeneration}
                            sessionId={tab.ownerTaskId ?? "unscoped"}
                            onUrlChange={(url) =>
                              onBrowserUrlChange(tab.id, url)
                            }
                            onPageMetadataChange={(metadata) =>
                              onBrowserPageMetadataChange(tab.id, metadata)
                            }
                            navigationRequest={
                              browserNavigationRequest?.targetTabId === tab.id
                                ? {
                                    id: browserNavigationRequest.id,
                                    url: browserNavigationRequest.url,
                                  }
                                : null
                            }
                            onNavigationRequestHandled={
                              onBrowserNavigationRequestHandled
                            }
                          />
                        )}
                      </TabsContent>
                    );
                  })}
                </div>
              </Tabs>
            </div>
          </>
        ) : hasRenderedSidePane ? (
          openTabLauncher
        ) : null}
      </ScopedErrorBoundary>
    </div>
  );

  if (!panelLayout.useResizablePanel) {
    return (
      <>
        {/* Bugfix: 手机远控侧栏是覆盖聊天区的抽屉，不在 ResizablePanelGroup 的布局上下文里。
            如果继续渲染 ResizablePanel，外层 auto 宽度会把子级 100% 宽度链路解析成 0px，
            diff / preview 内容就会挂载但不可见；这里改用普通满宽容器承接内容。 */}
        <div
          ref={panelElementRef}
          aria-hidden={!isVisible}
          className={cn(
            "h-full w-full min-w-0 border-s border-border bg-background transition-opacity duration-200 ease-out",
            isVisible || isScreenshotSurfaceActive
              ? "opacity-100"
              : "pointer-events-none opacity-0",
          )}
        >
          {panelContent}
        </div>
      </>
    );
  }

  return (
    <>
      {isVisible && !fullView ? (
        <ResizableHandle
          data-workspace-side-pane-resize-handle="true"
          className={cn(
            // 分隔线本体就是这条 1px 元素：和左侧面板的 border-e 同宽同色（bg-border）。
            // 之前用「8px 元素 + 负外边距 + 伪元素画线」，DOM 里始终是 8px 宽，
            // 基础样式里的 hover 背景会把整块 8px 染色——这才是"怎么调都像 4px"的根因。
            "bg-border",
            "aria-[orientation=vertical]:w-px",
            "aria-[orientation=vertical]:h-full",
            "aria-[orientation=vertical]:my-0",
            "aria-[orientation=vertical]:translate-x-0",
            // 禁掉基础样式的 hover 染色：hover 反馈改由下面的 2px 覆盖线承担，
            // 否则 1px 元素会先被整块染色，宽度和颜色的反馈都不可控。
            "hover:bg-border",
            "data-[separator=hover]:bg-border",
            "data-[separator=active]:bg-border",
            "focus-visible:bg-border",
            // 命中区：向两侧各扩 8px，只做指针命中，不参与视觉与布局。
            "before:absolute before:inset-y-0 before:-inset-x-2 before:content-['']",
            // hover / 拖动 / 键盘聚焦时叠一条 2px 线（居中，不改变 1px 元素的布局宽度）。
            "after:pointer-events-none after:absolute after:left-1/2 after:top-0 after:h-full after:w-0.5 after:-translate-x-1/2 after:translate-y-0 after:rounded-none after:bg-border-hover after:opacity-0 after:transition-opacity after:content-['']",
            "hover:after:opacity-100 data-[separator=hover]:after:opacity-100 data-[separator=active]:after:opacity-100 focus-visible:after:opacity-100",
            "aria-[orientation=vertical]:[mask-image:none] aria-[orientation=vertical]:[-webkit-mask-image:none]",
            mobileStacked && "max-md:hidden",
          )}
        />
      ) : null}
      <ResizablePanel
        id="browser"
        panelRef={panelRef}
        elementRef={panelElementRef}
        defaultSize={panelLayout.defaultSize}
        minSize={panelLayout.minSize}
        maxSize={panelLayout.maxSize}
        collapsedSize={panelLayout.collapsedSize}
        // 右侧面板常驻声明成 collapsible 时，拖到最小宽度会被库判定为 collapse。
        // 这里改成只在显式关闭时允许折叠，避免用户只是想拖到最小宽度时面板自动收起。
        collapsible={isDragCollapsible}
        // preview/side pane 收起时没有 ResizableHandle，但库仍会暴露 collapsed panel 边缘拖拽区。
        // 收起后禁用面板 resize target，避免用户绕过显式开关从右侧边缘拖出面板。
        disabled={isResizeDisabled}
        className={cn(
          "!overflow-hidden transition-opacity duration-200 ease-out",
          // 面板不再做圆角浮层：四周不留 8px 间隙，直接与会话区贴合，
          // 分界交给内容层的 border-s（frameClassName）。全屏时同样无留白。
          mobileOverlay &&
            "max-md:!h-full max-md:!w-full max-md:!min-w-0 max-md:!max-w-none max-md:!flex-1 max-md:!basis-auto max-md:border-l",
          mobileStacked &&
            !mobileOverlay &&
            "max-md:!h-[min(45dvh,24rem)] max-md:!w-full max-md:!min-w-0 max-md:!max-w-none max-md:!flex-none max-md:!basis-auto max-md:border-l-0 max-md:border-t",
          // 截图期间 panel 仍保持 opacity=1，避免 opacity=0 让 Chromium 丢弃 guest
          // compositor surface；实际 browser surface 已 fixed 到窗口内的低透明合成层，不会露出 tab 栏。
          isVisible || isScreenshotSurfaceActive
            ? "opacity-100"
            : "pointer-events-none opacity-0",
        )}
      >
        {panelContent}
      </ResizablePanel>
    </>
  );
}
