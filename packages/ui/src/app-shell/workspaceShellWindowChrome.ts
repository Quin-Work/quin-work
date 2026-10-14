interface WorkspaceShellWindowChromeOptions {
  isMacDesktop?: boolean;
  isWindowsDesktop?: boolean;
  isLinuxDesktop?: boolean;
  /** 平台是否支持原生圆角窗口（决定标题栏是否自绘圆角）。 */
  /** 平台原生圆角查询结果：未就绪时为 null（与调用点一致）。 */
  supportsNativeRoundedCorners?: boolean | null;
  /** Windows 窗口是否处于最大化：决定标题栏圆角与拖拽区。 */
  isWindowsMaximized?: boolean;
  macOSMajorVersion?: number | null;
}

type WorkspaceShellPlatformRadiusOptions = Pick<
  WorkspaceShellWindowChromeOptions,
  "isMacDesktop" | "isWindowsDesktop" | "isLinuxDesktop" | "macOSMajorVersion"
>;

export function resolveWorkspaceShellPanelRadiusPx({
  isMacDesktop,
  isWindowsDesktop,
  macOSMajorVersion,
}: WorkspaceShellPlatformRadiusOptions): number {
  if (isWindowsDesktop) return 8;
  // 忽略 macOS 版本会让 Sequoia 的内层 12px 圆角与原生窗口小圆角不协调。
  // 旧系统和未知版本用 6px，明确识别 Tahoe 26+ 才用 12px。
  if (isMacDesktop) return (macOSMajorVersion ?? 0) >= 26 ? 12 : 6;
  return 12;
}

export function resolveWorkspaceShellResizeHandleInsetPx(
  options: WorkspaceShellPlatformRadiusOptions,
): number {
  return resolveWorkspaceShellPanelRadiusPx(options) + 4;
}

/**
 * 半径 → Tailwind 类名。
 *
 * Tailwind 只认**字面量**类名，`rounded-[${px}px]` 这种拼出来的字符串不会进产物，
 * 所以取值表必须像这样写死；表里没有的半径回落到 8px（Windows 基准）。
 */
const PANEL_RADIUS_CLASS_BY_PX: Record<number, string> = {
  5: "rounded-[5px]",
  6: "rounded-[6px]",
  8: "rounded-[8px]",
  12: "rounded-xl",
};

export function resolveWorkspaceShellPanelRadiusClass(radiusPx: number): string {
  return PANEL_RADIUS_CLASS_BY_PX[radiusPx] ?? "rounded-[8px]";
}

/**
 * 工作区/设置页外壳的圆角与边框。
 *
 * 为什么不再是"各平台一套写法"：层级现在靠**同一张圆角卡**区分——内容表面、右侧浮层面板、
 * 设置页外壳都取 `resolveWorkspaceShellPanelRadiusPx` 的同一个值（Windows 8px，与系统窗口圆角同量级），
 * 于是"面板圆角比主窗口小一圈"这种差异不会再出现。Windows 10 没有原生圆角时也只是内层卡片自己收圆角，
 * 不再伪造窗口外形（窗口外形本来就由系统画）。
 */
export function resolveWorkspaceShellWindowChromeClass(
  options: WorkspaceShellWindowChromeOptions,
): string {
  const radiusClass = resolveWorkspaceShellPanelRadiusClass(
    resolveWorkspaceShellPanelRadiusPx(options),
  );
  return `${radiusClass} border border-border`;
}
