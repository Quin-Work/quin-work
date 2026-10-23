/**
 * 顶部标题栏布局常量与纯函数。
 *
 * 设计基准（docs/ui/top-chrome-qoder-parity-plan.md）：
 * - 标题栏固定 40px，横跨整窗；
 * - macOS 左侧为系统交通灯，留 88px 安全区且不渲染菜单；
 * - Windows/Linux 左侧从 16px 起排，右侧渲染 3 个 32px 自绘窗口按钮（间距 8，右内边距 14）；
 * - 窄窗口（< 900px）把四项菜单收成一个 ☰。
 */

export const TITLE_BAR_HEIGHT_PX = 40;

/** macOS 原生交通灯安全区：与 Qoder 参考稿一致。 */
export const MAC_TRAFFIC_LIGHT_SAFE_INSET_PX = 88;

/** Windows/Linux 标题栏左内边距。 */
export const TITLE_BAR_LEFT_PADDING_PX = 16;

/** 图标按钮尺寸与间距。 */
export const TITLE_BAR_ICON_BUTTON_SIZE_PX = 24;
export const TITLE_BAR_ICON_GAP_PX = 8;

/** 窗口按钮：3 × 32 + 2 × 8 = 112。 */
export const WINDOW_CONTROL_BUTTON_SIZE_PX = 32;
export const WINDOW_CONTROL_GAP_PX = 8;
export const WINDOW_CONTROLS_RIGHT_INSET_PX = 14;
export const WINDOW_CONTROLS_WIDTH_PX =
  WINDOW_CONTROL_BUTTON_SIZE_PX * 3 + WINDOW_CONTROL_GAP_PX * 2;

/** 菜单文字收起为 ☰ 的阈值。 */
export const TITLE_BAR_MENU_COLLAPSE_WIDTH_PX = 900;

export interface TitleBarPlatformOptions {
  isMacDesktop?: boolean;
  isWindowsDesktop?: boolean;
  isLinuxDesktop?: boolean;
}

/** 标题栏是否属于自绘桌面壳（Web / 手机远控为 false）。 */
export function shouldRenderTitleBar(options: TitleBarPlatformOptions): boolean {
  return Boolean(
    options.isMacDesktop || options.isWindowsDesktop || options.isLinuxDesktop,
  );
}

/**
 * 左侧起始内边距：macOS 让出交通灯安全区，其余平台从 16px 开始。
 */
export function resolveTitleBarLeftInsetPx(
  options: TitleBarPlatformOptions,
): number {
  return options.isMacDesktop
    ? MAC_TRAFFIC_LIGHT_SAFE_INSET_PX
    : TITLE_BAR_LEFT_PADDING_PX;
}

/**
 * 是否渲染「文件 / 编辑 / 视图 / 帮助」菜单。
 *
 * macOS 使用系统菜单栏，标题栏内不重复渲染。
 */
export function shouldRenderTitleBarMenu(
  options: TitleBarPlatformOptions,
): boolean {
  return Boolean(options.isWindowsDesktop || options.isLinuxDesktop);
}

/**
 * 是否渲染自绘窗口按钮（macOS 使用系统交通灯）。
 */
export function shouldRenderWindowControls(
  options: TitleBarPlatformOptions,
): boolean {
  return Boolean(options.isWindowsDesktop || options.isLinuxDesktop);
}

/**
 * 菜单是否收起为 ☰：仅在渲染菜单的平台、且内容区宽度不足时成立。
 */
export function shouldCollapseTitleBarMenu(
  options: TitleBarPlatformOptions & { contentWidthPx: number },
): boolean {
  if (!shouldRenderTitleBarMenu(options)) {
    return false;
  }
  return options.contentWidthPx < TITLE_BAR_MENU_COLLAPSE_WIDTH_PX;
}
