import type { BrowserWindow } from "electron";

/**
 * 桌宠窗口的「置顶守护」。
 *
 * 背景：只在构造时传 `alwaysOnTop: true` 并不够。Windows 上窗口一旦被隐藏/重建，
 * 或遇到同等 topmost 的窗口（最大化 IDE、资源管理器全屏预览等），
 * 置顶标志会被顶下去且不会自动恢复。这里统一做三件事：
 *   1. 声明最高层级（macOS / Windows 用 `screen-saver`；Windows 忽略 level 参数但布尔值生效）；
 *   2. 在 show / focus（以及主宠物窗口的 blur）时 `moveTop()` 把 Z 序提到最前（不抢焦点）；
 *   3. 低频定时重申一次，兜住系统或其它 topmost 窗口的抢占。
 */

/** 守护重申间隔：3 秒足够及时，又不会造成可见的 Z 序抖动或额外 IPC。 */
export const PET_TOPMOST_GUARD_INTERVAL_MS = 3000;

/**
 * 置顶层级。
 * - macOS：`screen-saver` 高于全屏应用，不会被普通窗口和全屏 Space 盖住；
 * - Windows：该参数被忽略，但传入明确值可确保 `SetWindowPos(HWND_TOPMOST)` 每次都被调用；
 * - Linux：同样忽略层级，由窗口管理器决定。
 */
export const PET_TOPMOST_LEVEL = "screen-saver" as const;

/**
 * 置顶守护只依赖 BrowserWindow 的这一小部分能力。
 * 收窄类型是为了让逻辑（尤其定时器清理）能在不加载 Electron 的测试里用假窗口验证。
 */
export type PetTopmostWindow = Pick<
  BrowserWindow,
  "isDestroyed" | "isVisible" | "setAlwaysOnTop" | "setVisibleOnAllWorkspaces" | "moveTop" | "on" | "once" | "off"
>;

export interface DesktopPetTopmostGuardOptions {
  /** 平台判断入口，默认 `process.platform`；测试可显式传入。 */
  platform?: NodeJS.Platform;
  /** 失败只记日志，不把异常抛回主进程事件循环。 */
  logger?: { warn: (...args: unknown[]) => void };
  /**
   * 返回 true 时跳过 `moveTop()`（例如宠物拖拽中）。
   * 仅跳过 Z 序调整，仍会重申 alwaysOnTop：拖拽是渲染层 IPC 驱动的 setPosition，
   * 不像系统模态拖拽那样会被 SetWindowPos 打断，保持 topmost 反而能避免拖到一半被别的窗口盖住。
   */
  shouldSkipMoveTop?: () => boolean;
  /**
   * 失焦时是否重申置顶。只有主宠物窗口需要：菜单窗口失焦即关闭，
   * 在它关闭前的 150ms 里抢到最前只会造成视觉闪动。
   */
  reassertOnBlur?: boolean;
  /** 定时器间隔覆盖，仅测试用。 */
  intervalMs?: number;
}

export interface DesktopPetTopmostGuard {
  /** 立即重申层级并（按需）提到最前。 */
  reinforce(): void;
  /** 解除事件监听与定时器；窗口关闭时会自动调用，重复调用安全。 */
  dispose(): void;
}

/**
 * 给窗口安装置顶守护。
 *
 * 生命周期：守护自己监听窗口的 `closed` 事件并在销毁时 `clearInterval`，
 * 因此调用方只要按期 `destroy()`（或用户关窗）就不会留下泄漏的定时器。
 */
export function installDesktopPetTopmostGuard(
  win: PetTopmostWindow,
  options: DesktopPetTopmostGuardOptions = {},
): DesktopPetTopmostGuard {
  const platform = options.platform ?? process.platform;
  let disposed = false;
  let timer: ReturnType<typeof setInterval> | null = null;

  /** 统一兜住窗口已销毁和 Electron 调用异常，避免守护把主进程带崩。 */
  const safe = (label: string, action: () => void) => {
    if (disposed || win.isDestroyed()) return;
    try {
      action();
    } catch (error) {
      options.logger?.warn(`[desktop-pet] topmost ${label} failed`, error);
    }
  };

  /** macOS 才需要在全部 Space（含全屏应用）可见；Windows / Linux 没有等价语义。
   *  只在安装时设置一次：重复调用会触发 Space 重新关联，反而可能造成切换抖动。 */
  const applyWorkspaceVisibility = () => {
    if (platform !== "darwin") return;
    safe("setVisibleOnAllWorkspaces", () =>
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true }),
    );
  };

  const reinforce = () => {
    // 每次都显式传 level：Windows 上即使参数被忽略，这次调用也会重新设置 WS_EX_TOPMOST。
    safe("setAlwaysOnTop", () => win.setAlwaysOnTop(true, PET_TOPMOST_LEVEL));
    if (options.shouldSkipMoveTop?.() === true) return;
    // moveTop 不改变焦点，前台窗口仍是用户正在操作的那个。
    safe("moveTop", () => win.moveTop());
  };

  const onShow = () => reinforce();
  const onFocus = () => reinforce();
  const onBlur = () => {
    if (options.reassertOnBlur === true) reinforce();
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    // 窗口销毁后监听器本身会随对象回收，这里显式摘除是为了 dispose 早于 closed 的场景。
    if (win.isDestroyed()) return;
    win.off("show", onShow);
    win.off("focus", onFocus);
    win.off("blur", onBlur);
    win.off("closed", dispose);
  };

  win.on("show", onShow);
  win.on("focus", onFocus);
  win.on("blur", onBlur);
  win.once("closed", dispose);

  // 创建即声明一次，覆盖窗口初始 show 之前的时间窗。
  applyWorkspaceVisibility();
  reinforce();

  timer = setInterval(() => {
    if (win.isDestroyed()) {
      dispose();
      return;
    }
    // 隐藏窗口不折腾 Z 序：重新 show 时 show 监听器会立即重申，
    // 这样气泡/菜单长期隐藏时守护几乎零开销。
    if (!win.isVisible()) return;
    reinforce();
  }, options.intervalMs ?? PET_TOPMOST_GUARD_INTERVAL_MS);
  // 定时器不应单独撑住事件循环，应用退出时不因它延迟。
  timer.unref?.();

  return { reinforce, dispose };
}
