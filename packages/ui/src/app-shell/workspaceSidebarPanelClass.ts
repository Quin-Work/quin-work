/**
 * 左栏外壳的形态判定（PRD FR-8.6 / DESIGN.md「移动远控保持单列 + 抽屉」）。
 *
 * 为什么把这段从 `WorkspaceShellLayout` 里抽出来：那是 2 000+ 行的布局组件，
 * 把"窄窗口时左栏变成浮层抽屉"的三条类名规则埋在里面，只能靠人眼看一次——
 * 抽成纯函数之后，"桌面仍然是原来那一列""窄窗口打开时盖在正文上""窄窗口关闭时不占宽度"
 * 三条都能被用例钉住。
 *
 * 三条刻意的取舍：
 * - **不新增可见性状态**：抽屉开合用按钮本来就是同一个动作（头部那颗切换），
 *   多一个 `isDrawerOpen` 只会出现"抽屉开着但头部按钮显示已关闭"这种自相矛盾；
 * - **窄窗口才 `fixed`**：脱离流布局是"不占宽度"的关键，桌面绝不能这样（会打散分栏拖拽）；
 * - **`start-0` + `rtl:translate-x-full`**：RTL 下从右侧滑入，方向不会反（用物理方向类名会在 RTL 下漏出屏幕外）。
 */

export interface WorkspaceSidebarPanelClassInput {
  readonly isMobileViewport: boolean;
  readonly isSidebarPanelVisible: boolean;
}

const DESKTOP_BASE_CLASS =
  "w-[var(--workspace-sidebar-panel-width)] max-w-[50%] flex-none overflow-hidden duration-200 ease-out transition-[width,opacity] data-[workspace-sidebar-resizing=true]:transition-opacity";

const MOBILE_BASE_CLASS =
  "fixed inset-y-0 start-0 z-50 w-[min(86vw,360px)] max-w-none rounded-e-2xl border-e border-border bg-background shadow-md transition-transform";

/** 左栏面板的类名（桌面：一列；窄窗口：浮层抽屉）。 */
export function resolveWorkspaceSidebarPanelClass({
  isMobileViewport,
  isSidebarPanelVisible,
}: WorkspaceSidebarPanelClassInput): string {
  if (!isMobileViewport) {
    return `${DESKTOP_BASE_CLASS} ${
      isSidebarPanelVisible ? "opacity-100" : "pointer-events-none opacity-0"
    }`;
  }
  return `${MOBILE_BASE_CLASS} ${
    isSidebarPanelVisible
      ? "translate-x-0"
      : "pointer-events-none -translate-x-full opacity-0 rtl:translate-x-full"
  }`;
}

/** 窄窗口下拖拽把手不该渲染：触摸设备上没有用，而且它会占掉一列宽度。 */
export function shouldRenderSidebarResizeHandle({
  isMobileViewport,
  isSidebarVisible,
}: {
  readonly isMobileViewport: boolean;
  readonly isSidebarVisible: boolean;
}): boolean {
  return isSidebarVisible && !isMobileViewport;
}

/** 遮罩只在"窄窗口 + 抽屉打开"时出现：点它关闭抽屉。 */
export function shouldRenderSidebarScrim({
  isMobileViewport,
  isSidebarPanelVisible,
}: WorkspaceSidebarPanelClassInput): boolean {
  return isMobileViewport && isSidebarPanelVisible;
}
