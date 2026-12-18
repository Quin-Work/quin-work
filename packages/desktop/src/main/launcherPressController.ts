/**
 * 启动器热键按压状态机（纯 TypeScript，不依赖 Electron，可用假定时器单测）。
 *
 * 行为对齐设计文档 4.1：
 * - 启动器隐藏时按下：立即 summon（tapAction="none"，松手不收起）；
 * - 启动器已打开时按下：tapAction="dismiss"，400ms 内松手收起；
 * - 按住 ≥400ms 且启动器在屏：进入听写，松手仅停止听写，不收起；
 * - mini 态按下：恢复完整编辑态（restoreComposerIfMini 返回 true 时 tapAction="none"）；
 * - 主窗聚焦且工作面未被遮挡：不唤起，把热键 down/up 转发给主窗工作区。
 */
import { LAUNCHER_PRESS_LONG_MS } from "@quin/shared";

export type LauncherPressPhase = "idle" | "pressing" | "dictating";
export type LauncherPressRoute = "launcher" | "work";
export type LauncherTapAction = "none" | "dismiss";

export interface LauncherPressSnapshot {
  phase: LauncherPressPhase;
  route: LauncherPressRoute | null;
  tapAction: LauncherTapAction;
  hasPendingTimer: boolean;
}

export interface LauncherPressControllerDeps {
  /** 长按判定阈值，缺省 400ms。 */
  longPressMs?: number;
  /** 启动器当前是否在屏（active 且已展示）。 */
  isPresenting: () => boolean;
  /** 主窗聚焦且工作面未被遮挡。 */
  isMainWindowFocusedAndUnobscured: () => boolean;
  /** 把热键 down/up 转发给主窗工作区（仅在 work 路由下调用）。 */
  forwardHotkeyToWork: (type: "down" | "up") => void;
  /** 立即唤起启动器窗口。 */
  summon: () => void;
  /** 启动器已打开时单击松手 → 收起。 */
  dismissFromHotkey: () => void;
  /** 开始听写（向渲染层发 dictation:pressed）。 */
  startDictation: () => void;
  /** 停止听写（向渲染层发 dictation:released）。 */
  stopDictation: () => void;
  /** 处于 mini 包裹态时恢复完整编辑态；返回是否处理了本次按下。 */
  restoreComposerIfMini: () => boolean;
  /** picker（文件/文件夹对话框等）打开时禁止收起。 */
  isPickerOpen: () => boolean;
  setTimer: (callback: () => void, ms: number) => unknown;
  clearTimer: (handle: unknown) => void;
}

export interface LauncherPressController {
  press: () => void;
  release: () => void;
  /** 清掉定时器；若在听写则停止听写。窗口失焦/被外部收起时调用。 */
  cancelPress: () => void;
  snapshot: () => LauncherPressSnapshot;
  dispose: () => void;
}

interface InternalState {
  phase: LauncherPressPhase;
  route: LauncherPressRoute | null;
  tapAction: LauncherTapAction;
  timer: unknown;
}

export function createLauncherPressController(
  deps: LauncherPressControllerDeps,
): LauncherPressController {
  const longPressMs = deps.longPressMs ?? LAUNCHER_PRESS_LONG_MS;
  let state: InternalState = { phase: "idle", route: null, tapAction: "none", timer: null };

  const clearPendingTimer = () => {
    if (state.timer !== null) {
      deps.clearTimer(state.timer);
      state.timer = null;
    }
  };

  const press = () => {
    if (state.phase !== "idle") return;
    let route: LauncherPressRoute;
    let tapAction: LauncherTapAction;

    if (deps.isPresenting()) {
      route = "launcher";
      tapAction = deps.restoreComposerIfMini() ? "none" : "dismiss";
    } else if (deps.isMainWindowFocusedAndUnobscured()) {
      // 主窗口聚焦且可见（空状态 / 任务对话）：右 Alt 作为主窗口的按住语音输入，
      // 把 down/up 转发给工作区；不唤起启动器。
      route = "work";
      deps.forwardHotkeyToWork("down");
      tapAction = "none";
    } else {
      // 焦点不在主窗口 / 主窗口隐藏或最小化到托盘：右 Alt 打开启动器。
      route = "launcher";
      deps.summon();
      tapAction = "none";
    }

    const pressing: InternalState = { phase: "pressing", route, tapAction, timer: null };
    // 只有启动器路由才需要长按听写计时；work 路由不碰启动器状态。
    if (route === "launcher") {
      pressing.timer = deps.setTimer(() => {
        pressing.timer = null;
        if (state !== pressing) return;
        if (!deps.isPresenting()) return;
        deps.startDictation();
        state = { phase: "dictating", route: pressing.route, tapAction: pressing.tapAction, timer: null };
      }, longPressMs);
    }
    state = pressing;
  };

  const cancelPress = () => {
    if (state.phase === "pressing" && state.timer !== null) {
      deps.clearTimer(state.timer);
    }
    if (state.phase === "dictating") {
      deps.stopDictation();
    }
    state = { phase: "idle", route: null, tapAction: "none", timer: null };
  };

  const release = () => {
    const current = state;
    if (current.phase === "idle") return;
    if (current.route === "work") {
      deps.forwardHotkeyToWork("up");
    }
    // 长按判定用「定时器是否仍存在」（timer !== null），不比较时间戳：
    // 定时器触发后再松手 phase 已是 dictating，不应被当成单击收起。
    const isTapDismiss =
      current.phase === "pressing" &&
      current.tapAction === "dismiss" &&
      current.timer !== null &&
      !deps.isPickerOpen();
    cancelPress();
    if (isTapDismiss) deps.dismissFromHotkey();
  };

  const snapshot = (): LauncherPressSnapshot => ({
    phase: state.phase,
    route: state.route,
    tapAction: state.tapAction,
    hasPendingTimer: state.timer !== null,
  });

  const dispose = () => {
    clearPendingTimer();
    state = { phase: "idle", route: null, tapAction: "none", timer: null };
  };

  return { press, release, cancelPress, snapshot, dispose };
}
