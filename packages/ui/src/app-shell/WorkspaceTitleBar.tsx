import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { TID_WORKSPACE_TITLE_BAR, type UpdateStatePayload } from "@quin/shared";
import { ArrowLeftIcon, ArrowRightIcon, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { DesktopWindowControls } from "@/DesktopWindowControls.js";
import { UpdateStatusButton } from "@/UpdateStatusButton.js";
import { TitleBarMenuBar } from "@/app-shell/TitleBarMenuBar.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import {
  resolveTitleBarLeftInsetPx,
  shouldCollapseTitleBarMenu,
  shouldRenderTitleBarMenu,
  shouldRenderWindowControls,
} from "@/app-shell/titleBarLayout.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * Electron 的拖拽区只认 `-webkit-app-region`：Tailwind 的 `[app-region:no-drag]`
 * 写的是标准属性，部分 Chromium/Electron 组合下不足以从 drag 区里挖出可点击区域，
 * 表现为「点按钮变成拖窗口」。标题栏内所有交互元素都显式补一份内联样式。
 */
const TITLE_BAR_INTERACTION_STYLE = { WebkitAppRegion: "no-drag" } as CSSProperties;

export interface WorkspaceTitleBarProps {
  isMacDesktop?: boolean;
  isWindowsDesktop?: boolean;
  isLinuxDesktop?: boolean;
  isSidebarVisible: boolean;
  onToggleSidebar: () => void;
  toggleSidebarShortcutLabel?: string;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  goBackShortcutLabel?: string;
  goForwardShortcutLabel?: string;
  updateReadyVersion?: string | null;
  updateState?: UpdateStatePayload | null;
}

/**
 * 40px 全宽标题栏（Qoder 基准，方案 B）。
 *
 * - 整条可拖拽窗口；所有按钮 `[app-region:no-drag]`；
 * - macOS：左侧让出交通灯安全区，不渲染菜单与自绘窗口按钮；
 * - Windows/Linux：菜单「文件 编辑 视图 帮助」+ 右侧 32px 自绘窗口按钮；
 * - 侧栏收起后标题栏不变形，切换按钮原位可用。
 *
 * 右侧内容区（WorkspaceHeader / 会话 / 输入框）完全不受本组件影响。
 */
export const WorkspaceTitleBar = memo(function WorkspaceTitleBarComponent({
  isMacDesktop = false,
  isWindowsDesktop = false,
  isLinuxDesktop = false,
  isSidebarVisible,
  onToggleSidebar,
  toggleSidebarShortcutLabel,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  goBackShortcutLabel,
  goForwardShortcutLabel,
  updateReadyVersion = null,
  updateState = null,
}: WorkspaceTitleBarProps) {
  const { intl } = useQuinIntl();
  const platform = usePlatform();
  const containerRef = useRef<HTMLElement | null>(null);
  const [contentWidthPx, setContentWidthPx] = useState(Number.POSITIVE_INFINITY);

  // 窄窗口（< 900px）把四项菜单收成一个 ☰；用容器自身宽度判定，
  // 避免把左侧面板宽度算进来造成「越收起越容易触发」的反直觉行为。
  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (typeof width === "number" && width > 0) {
        setContentWidthPx(width);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const SidebarToggleIcon = isSidebarVisible ? PanelLeftClose : PanelLeftOpen;
  const sidebarToggleLabel = intl.formatMessage({
    id: isSidebarVisible ? "workspaceSidebar.hideSidebar" : "workspaceSidebar.showSidebar",
  });
  const backLabel = intl.formatMessage({ id: "taskNav.back" });
  const forwardLabel = intl.formatMessage({ id: "taskNav.forward" });
  const renderMenu = shouldRenderTitleBarMenu({
    isMacDesktop,
    isWindowsDesktop,
    isLinuxDesktop,
  });
  const isMenuCollapsed =
    renderMenu &&
    shouldCollapseTitleBarMenu({
      isMacDesktop,
      isWindowsDesktop,
      isLinuxDesktop,
      contentWidthPx,
    });

  return (
    <header
      ref={containerRef}
      data-testid={TID_WORKSPACE_TITLE_BAR}
      data-title-bar="true"
      style={{ paddingInlineStart: resolveTitleBarLeftInsetPx({ isMacDesktop, isWindowsDesktop, isLinuxDesktop }) }}
      className="relative z-40 flex h-10 shrink-0 select-none items-center gap-2 border-b border-border bg-sidebar pe-3.5 [app-region:drag]"
    >
      <ControlHintTooltip title={sidebarToggleLabel} shortcut={toggleSidebarShortcutLabel} side="bottom">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-foreground-subtle hover:bg-hover hover:text-foreground [app-region:no-drag]"
          style={TITLE_BAR_INTERACTION_STYLE}
          aria-label={sidebarToggleLabel}
          data-testid="title-bar-sidebar-toggle"
          onClick={onToggleSidebar}
        >
          <SidebarToggleIcon className="size-4" />
        </Button>
      </ControlHintTooltip>

      <ControlHintTooltip title={backLabel} shortcut={goBackShortcutLabel} side="bottom">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-foreground-subtle hover:bg-hover hover:text-foreground [app-region:no-drag]"
          style={TITLE_BAR_INTERACTION_STYLE}
          aria-label={backLabel}
          data-testid="title-bar-back"
          disabled={!canGoBack}
          onClick={onGoBack}
        >
          <ArrowLeftIcon className="size-4" />
        </Button>
      </ControlHintTooltip>

      <ControlHintTooltip title={forwardLabel} shortcut={goForwardShortcutLabel} side="bottom">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-foreground-subtle hover:bg-hover hover:text-foreground [app-region:no-drag]"
          style={TITLE_BAR_INTERACTION_STYLE}
          aria-label={forwardLabel}
          data-testid="title-bar-forward"
          disabled={!canGoForward}
          onClick={onGoForward}
        >
          <ArrowRightIcon className="size-4" />
        </Button>
      </ControlHintTooltip>

      {/* 标题栏更新入口：与上游一致放在导航按钮之后；始终显示「更新」文字。
          Quin 不再挂载旧的左上浮层，这里直接接入当前全宽标题栏，沿用同一套 no-drag 与平台外观。 */}
      <div
        className="flex shrink-0 items-center [app-region:no-drag]"
        style={TITLE_BAR_INTERACTION_STYLE}
      >
        <UpdateStatusButton
          platform={platform}
          version={updateReadyVersion}
          updateState={updateState}
          isMacDesktop={isMacDesktop}
          isWindowsDesktop={isWindowsDesktop}
          alwaysShowLabel
        />
      </div>

      {renderMenu ? (
        <TitleBarMenuBar collapsed={isMenuCollapsed} style={TITLE_BAR_INTERACTION_STYLE} />
      ) : null}

      <div className="min-w-2 flex-1" />

      {shouldRenderWindowControls({ isMacDesktop, isWindowsDesktop, isLinuxDesktop }) ? (
        <div style={TITLE_BAR_INTERACTION_STYLE} className="flex items-center">
          <DesktopWindowControls variant="titleBar" />
        </div>
      ) : null}
    </header>
  );
});
