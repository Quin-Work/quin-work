/* eslint-disable max-lines -- 桌宠运行时：窗口生命周期、热区、拖拽、菜单与任务桥共享窗口代际、布局与启停状态，集中维护才能避免状态所有权分裂。 */
import {
  app,
  BrowserWindow,
  ipcMain,
  powerMonitor,
  screen,
  webContents,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
} from "electron";
import { join } from "node:path";
import {
  DesktopPetChannels,
  PET_MENU_HEIGHT,
  PET_MENU_MAX_HEIGHT,
  PET_MENU_MAX_WIDTH,
  PET_MENU_MIN_HEIGHT,
  PET_MENU_MIN_WIDTH,
  PET_MENU_WIDTH,
  PET_POPUP_MAX_HEIGHT,
  PET_POPUP_MAX_WIDTH,
  PET_POPUP_MIN_HEIGHT,
  PET_POPUP_MIN_WIDTH,
  PET_TASK_ID_MAX_CHARS,
  isDesktopPetMenuAction,
  isDesktopPetTheme,
  normalizeDesktopPetTheme,
  type DesktopPetActionResult,
  type DesktopPetAvailability,
  type DesktopPetMenuAction,
  type DesktopPetMenuOpenedPayload,
  type DesktopPetPopupTail,
  type DesktopPetState,
  type DesktopPetTaskPopupState,
  type DesktopPetThemeSkin,
} from "@quin/shared";
import {
  isPetDndActive,
  togglePetDnd,
} from "./desktopPetDnd.js";
import {
  PET_VISIBLE_ENVELOPE,
  clampWindowPosition,
  normalizePetSizeFactor,
  resolveAnchoredPanelPosition,
  resolveDefaultWindowPosition,
  resolvePetLayout,
  resolveVisibleRect,
  resolveWindowSize,
  type PetLayout,
} from "./desktopPetGeometry.js";
import {
  createHitTestController,
  type HitTestController,
} from "./desktopPetHitTest.js";
import {
  createIdleTracker,
  evaluateIdle,
  markIdleActivity,
  trackCursorActivity,
  type IdleAction,
  type IdleTrackerState,
} from "./desktopPetIdle.js";
import { resolveLookUpdate, type LookCell } from "./desktopPetLook.js";
import {
  createTrailingThrottle,
  type TrailingThrottle,
} from "./desktopPetThrottle.js";
import {
  PET_WALK_FRAME_MS,
  computeWalkStep,
  resolveWalkStepPx,
  type WalkDirection,
} from "./desktopPetWalk.js";
import { createDesktopPetStore } from "./desktopPetStore.js";
import { createDesktopPetTaskPopupWindow } from "./desktopPetTaskPopupWindow.js";
import {
  resolveNextCompletionExpiry,
  selectPopupTasks,
} from "./desktopPetPopupCompletion.js";
import { POPUP_FOLLOW_INTERVAL_MS, shouldFollowPopup } from "./desktopPetPopupFollow.js";
import {
  NO_POPUP_TAIL,
  POPUP_TAIL_MIN_INSET,
  isSamePopupTail,
  resolvePopupTailPlacement,
} from "./desktopPetPopupTail.js";
import {
  applyDesktopPetWindowRegions,
  applyDesktopPetWindowShape,
  createDesktopPetWindow,
} from "./desktopPetWindow.js";
import { createDesktopPetMenuWindow } from "./desktopPetMenuWindow.js";
import { validateTaskPopupAnswer } from "./taskPopupAnswerValidation.js";
import {
  attentionCount,
  createTaskBridgeState,
  dismissTask,
  mergeTaskSnapshot,
  removeTaskSender,
  resolveTaskSender,
  runningCount,
} from "./desktopPetTaskBridge.js";

/** 桌宠运行时对外接口；Task 11 会在此扩展完整生命周期。 */
export interface DesktopPetRuntime {
  /** 显示/隐藏桌宠（对应设置页开关）。 */
  setEnabled(enabled: boolean): void;
  /** 调整悬浮宠物大小倍率（2/3~4/3，非法值归一）；节流后重排窗口、形状与锚定浮层。 */
  setSizeFactor(sizeFactor: number): void;
  /** 允许/禁止宠物空闲时四处走动；关闭时立即停下当前走动并通知渲染层回 idle。 */
  setWalkEnabled(enabled: boolean): void;
  /** 销毁窗口并解除单例引用。 */
  dispose(): void;
  /** 当前桌宠能力与启停状态；设置页/主窗口据此决定是否显示入口。 */
  getAvailability(): DesktopPetAvailability;
  /** 合并主窗口上报的任务快照，并向宠物窗口广播最新状态。 */
  handleTaskSnapshot(senderWebContentsId: number, tasks: readonly unknown[]): void;
  /** 把主窗口回传的交互动作结果转发给气泡窗口。 */
  handleTaskActionResult(result: unknown): void;
}

export interface DesktopPetRegistrationDeps {
  preloadPath: string;
  iconPath: string;
  initialEnabled: boolean;
  /** 初始大小倍率（来自设置 desktopPetScale）；缺省按默认 1。 */
  initialSizeFactor?: number;
  /** 初始是否允许四处走动（来自设置 desktopPetWalkEnabled）；缺省 true。 */
  initialWalkEnabled?: boolean;
  logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
  /** 打开/聚焦主窗口；未提供时使用临时兜底实现。 */
  openMainWindow?: () => void;
  /** 持久化「停用宠物」偏好；Task 11 前为可选，未提供时只影响当前会话。 */
  setEnabledPreference?: (enabled: boolean) => void;
  /** 返回主应用窗口（不含桌宠/气泡/菜单）；任务桥 IPC 据此校验来源。 */
  getMainWindows: () => BrowserWindow[];
  /** 启用态/会话可用性变化时通知主窗口刷新设置快照；可选，缺失时只影响当前进程。 */
  onStateChanged?: () => void;
  /** 打开主窗口设置页并定位到指定分区；未提供时「设置…」退化为打开主窗口。 */
  openSettingsSection?: (section: string) => void;
}

/** 气泡与宠物可见区域之间的间距（屏幕像素）。 */
const PET_MENU_GAP = 8;
/** 拖动滑块时主进程侧的尾随节流窗口：连续倍率更新只真正重排最后一次。 */
const SIZE_FACTOR_THROTTLE_MS = 120;
/** 窗口尺寸差小于该阈值视为未变化，跳过 setBounds/setShape 的完整重排。 */
const WINDOW_SIZE_TOLERANCE_PX = 2;
/** 气泡创建时的默认尺寸；真实尺寸由渲染层 ResizeObserver 上报后调整。 */
const POPUP_INITIAL_WIDTH = 356;
const POPUP_INITIAL_HEIGHT = 64;
/** 气泡窗口四周的透明阴影槽宽度；与渲染层 WINDOW_SHADOW_MARGIN 保持一致。 */
const POPUP_SHADOW_MARGIN = 8;
/** 主窗口显隐轮询间隔：主窗口打开/最小化时气泡需要在 500ms 内跟随隐藏。 */
const POPUP_POLL_INTERVAL_MS = 500;
/** 交互动作 requestId 长度上限；只用于防异常输入，不影响正常请求。 */
const POPUP_REQUEST_ID_MAX_CHARS = 256;
/** 交互结果提示文案上限。 */
const POPUP_RESULT_MESSAGE_MAX_CHARS = 200;
/** 菜单失焦后延迟关闭的窗口期：给「点击菜单项」的点击事件留出派发时间。 */
const MENU_BLUR_CLOSE_MS = 150;

let runtime: DesktopPetRuntime | null = null;
// 当前存活的桌宠窗口引用；供主进程窗口筛选时排除桌宠窗口。
let activePetWindow: BrowserWindow | null = null;
// 当前存活的任务气泡窗口；同样不参与主窗口筛选。
let activeTaskPopupWindow: BrowserWindow | null = null;
// 当前存活的右键菜单窗口；常驻可见但关闭态透明且穿透。
let activeMenuWindow: BrowserWindow | null = null;

/** 获取当前桌宠运行时；未注册时为 null。 */
export function getDesktopPetRuntime(): DesktopPetRuntime | null {
  return runtime;
}

/** 获取当前桌宠窗口；未创建或已销毁时为 null。 */
export function getDesktopPetWindow(): BrowserWindow | null {
  return activePetWindow;
}

/** 获取当前任务气泡窗口；未创建或已销毁时为 null。 */
export function getDesktopPetTaskPopupWindow(): BrowserWindow | null {
  return activeTaskPopupWindow;
}

/** 获取当前右键菜单窗口；未创建或已销毁时为 null（常驻窗口关闭态仍返回实例）。 */
export function getDesktopPetMenuWindow(): BrowserWindow | null {
  return activeMenuWindow;
}

/** 判断屏幕坐标是否落在矩形内（菜单失焦与贴边判定共用）。 */
function containsPoint(
  rect: { x: number; y: number; width: number; height: number },
  point: { x: number; y: number },
): boolean {
  return (
    point.x >= rect.x &&
    point.x < rect.x + rect.width &&
    point.y >= rect.y &&
    point.y < rect.y + rect.height
  );
}

/** 校验 IPC 传来的屏幕坐标；非有限数字一律拒绝。 */
function toPoint(value: unknown): { x: number; y: number } | null {
  if (!value || typeof value !== "object") return null;
  const point = value as { x?: unknown; y?: unknown };
  if (
    typeof point.x !== "number" ||
    typeof point.y !== "number" ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y)
  ) {
    return null;
  }
  return { x: point.x, y: point.y };
}

/**
 * 注册桌宠运行时：窗口创建/销毁、热区穿透、拖拽、右键菜单与位置持久化。
 * 任务气泡、任务桥与完整状态生命周期由 Task 8/9/11 接入。
 */
export function registerDesktopPet(deps: DesktopPetRegistrationDeps): DesktopPetRuntime {
  if (runtime) return runtime;
  // 位置持久化复用 Task 4 的存储实现。
  const store = createDesktopPetStore(join(app.getPath("home"), ".quin", "v2", "desktop-pet.json"));
  let petWindow: BrowserWindow | null = null;
  // 气泡跟随主窗口主题；主进程只保存最近一次主窗口同步的皮肤名。
  let currentPetTheme: DesktopPetThemeSkin = "zai-dark";
  let popupWindow: BrowserWindow | null = null;
  let hitTestController: HitTestController | null = null;
  // 上一次下发的视线档位键（如 "9-3" / "none"）；null 表示尚未下发过。
  // 只在档位变化时发 IPC：热区轮询 16ms 一次，逐次下发会制造 IPC 洪水。
  let lastLookKey: string | null = null;
  // 上一次下发的视线格（与 lastLookKey 对应），用于页面加载完成后补发一次。
  let lastLookCell: LookCell | null = null;
  // 窗口代际：destroy() 的 closed 事件可能异步到达，防止旧窗口的回调清掉新窗口引用。
  let petGeneration = 0;
  let popupGeneration = 0;
  let menuGeneration = 0;
  // 气泡页面是否已加载完成；未完成前发送状态会丢失。
  let popupReady = false;
  // 气泡最近一次下发的尾巴几何；拖拽期间只在方向/偏移变化时重新广播。
  let currentPopupTail: DesktopPetPopupTail = NO_POPUP_TAIL;
  // 拖拽跟随的上一次重定位时刻；0 表示本次拖拽尚未跟随过。
  let lastPopupFollowAt = 0;
  // 完成态保持到期定时器：到期后重新发布任务事实，让气泡按常规逻辑收起。
  let completionHoldTimer: ReturnType<typeof setTimeout> | null = null;
  // ---- 菜单窗口状态（常驻可见，关闭态仅透明 + 穿透） ----
  let menuWindow: BrowserWindow | null = null;
  // 首帧是否已绘制（ready-to-show 或兜底超时）且窗口已移到屏幕外。
  let menuReady = false;
  // 逻辑打开态：true 时 opacity=1、接收鼠标；false 时 opacity=0、穿透。
  let menuOpen = false;
  // 右键早于首帧时会挂起，ready 后自动续开。
  let menuPendingOpen = false;
  // 渲染层上报的实际窗口尺寸（含 12px 透明槽）；未上报前沿用共享常量。
  let menuSize = { width: PET_MENU_WIDTH, height: PET_MENU_HEIGHT };
  // 失焦延迟关闭定时器。
  let menuBlurTimer: ReturnType<typeof setTimeout> | null = null;
  // 平台不支持 setOpacity（如 Linux）时，关闭态改用「移出屏幕」代替透明。
  let menuOpacityUnsupported = false;
  let enabled = deps.initialEnabled;
  // 用户可调的宠物大小倍率；初始化即归一，避免设置文件里的脏值进入布局计算。
  let currentSizeFactor = normalizePetSizeFactor(deps.initialSizeFactor);
  // 是否允许空闲走动（设置 desktopPetWalkEnabled，缺省开启）；关闭时拒绝走动请求。
  let walkEnabled = deps.initialWalkEnabled ?? true;
  // 倍率更新的尾随节流器；注册时创建，销毁窗口时清理待执行回调。
  let sizeFactorThrottle: TrailingThrottle<number> | null = null;
  // 透明/穿透能力探测（最小实现）：
  // - Wayland 下 Electron 的透明窗口与 setIgnoreMouseEvents 逐像素穿透不可靠，
  //   按规格本次会话停用（不创建窗口，不写偏好）；
  // - X11 假设合成器可用，真机验收。
  // 非 Linux 平台恒支持。
  const supported = process.platform !== "linux" || !process.env.WAYLAND_DISPLAY;
  // 「隐藏直到重启」只影响当前会话，不写入设置。
  let sessionHidden = false;
  // 勿扰截止时间戳；0 表示未开启。到期或再次点击「结束勿扰」后清零。
  let dndUntil = 0;
  // 勿扰自然到期时需要主动广播一次状态；定时器随开关/销毁重置。
  let dndExpiryTimer: ReturnType<typeof setTimeout> | null = null;
  // 本会话因崩溃/素材错误/窗口异常关闭或平台能力不足而停用：不写偏好，重启应用后恢复。
  let sessionDisabled = !supported;
  // 拖拽起始时指针相对窗口原点的偏移，避免窗口跳到指针左上角。
  let dragOffset: { x: number; y: number } | null = null;
  let dragging = false;
  // 走动平移定时器；非空表示窗口正在按 30fps 平移。
  let walkTimer: ReturnType<typeof setInterval> | null = null;
  // 跟踪器最近一次的屏幕光标位置；null 表示尚未采样过（首帧不算活动）。
  let lastCursorPoint: { x: number; y: number } | null = null;
  // 系统级空闲跟踪器：窗口创建时重置，避免继承上一只宠物的空闲时长。
  let idleTracker: IdleTrackerState = createIdleTracker(Date.now());
  // 走动中的方向：触边反向时同步更新并通知渲染层。
  let walkDirection: WalkDirection = "right";
  // 浮动 x 累加值：逐帧从 getBounds() 取整会丢步，导致实际速度比设定值慢。
  let walkX = 0;
  // 当前显示器对应的宠物布局；显示器变化或大小倍率调整时重新解析并钳制窗口。
  let currentLayout: PetLayout = resolvePetLayout(
    screen.getPrimaryDisplay().workArea.height,
    currentSizeFactor,
  );
  // 任务聚合状态：跨窗口合并后作为宠物 task 动画的唯一事实来源。
  const taskBridgeState = createTaskBridgeState();
  // 状态代际：每次广播递增，供气泡/渲染页丢弃过期事件。
  let stateGeneration = 0;
  // 渲染层上报代际的水位：页面每次（重新）加载后从 0 重新计数，因此重建/重载时归零。
  let lastRendererGeneration = 0;
  // 已监听 destroyed 的发送方；清理函数用于 dispose 时解除订阅。
  const watchedSenders = new Map<number, () => void>();

  /** 桌宠素材根目录：开发态读 renderer/public，生产态读 Vite 产物。 */
  const resolveAssetsDir = () =>
    app.isPackaged
      ? join(import.meta.dirname, "../renderer/desktop-pet")
      : join(import.meta.dirname, "../../src/renderer/public/desktop-pet");

  // ---- 任务气泡窗口 ----

  /** 向气泡窗口推送任务事实；页面未加载完成时跳过，did-finish-load 会补发。 */
  const emitPopup = () => {
    const popup = popupWindow;
    if (!popup || popup.isDestroyed() || !popupReady) return;
    // completed 只在完成后的保持窗口内下发：显示 1.5s 对勾后自然从气泡列表消失，
    // 期间出现的新 attention 任务排序更靠前，气泡会立即切到它。
    const state: DesktopPetTaskPopupState = {
      tasks: selectPopupTasks(
        taskBridgeState.tasks,
        taskBridgeState.completedAt,
        Date.now(),
      ),
      tail: currentPopupTail,
    };
    popup.webContents.send(DesktopPetChannels.TaskPopupState, state);
  };

  /** 主窗口（任一）可见且未最小化时，气泡必须让位。 */
  const isMainWindowVisible = (): boolean => {
    const popup = popupWindow;
    return deps.getMainWindows().some(
      (win) =>
        !win.isDestroyed() &&
        win !== popup &&
        win.isVisible() &&
        !win.isMinimized(),
    );
  };

  /** 气泡显示条件：有需要展示的任务、宠物存在、未开启勿扰、无可见主窗口、右键菜单未打开。 */
  const shouldShowPopup = (): boolean => {
    if (!enabled || sessionHidden) return false;
    if (menuOpen) return false;
    if (isPetDndActive(dndUntil, Date.now())) return false;
    if (!petWindow || petWindow.isDestroyed()) return false;
    // 超过完成保持窗口的 completed 任务不再撑起气泡；其余状态照常展示。
    if (
      selectPopupTasks(taskBridgeState.tasks, taskBridgeState.completedAt, Date.now())
        .length === 0
    ) {
      return false;
    }
    return !isMainWindowVisible();
  };

  /** 重算并广播尾巴几何；方向与纵向偏移都未变化时不重复推送。 */
  const updatePopupTail = (
    visible: { x: number; y: number; width: number; height: number },
    panel: { x: number; y: number; width: number; height: number },
  ) => {
    const next = resolvePopupTailPlacement(
      visible,
      panel,
      PET_MENU_GAP,
      POPUP_SHADOW_MARGIN,
      POPUP_TAIL_MIN_INSET,
    );
    if (isSamePopupTail(next, currentPopupTail)) return;
    currentPopupTail = next;
    emitPopup();
  };

  /**
   * 按宠物可见区域（不是整个透明窗口）定位气泡：
   * 优先右侧 8px，放不下换左侧，垂直居中并钳制在工作区内。
   * 尺寸取窗口实际 bounds，保证 ResizeObserver 调整后仍紧贴宠物。
   */
  const positionPopup = () => {
    const popup = popupWindow;
    const pet = petWindow;
    if (!popup || popup.isDestroyed() || !pet || pet.isDestroyed()) return;
    const visible = resolveVisibleRect(
      pet.getBounds(),
      currentLayout,
      PET_VISIBLE_ENVELOPE,
    );
    const display = screen.getDisplayMatching(visible);
    const bounds = popup.getBounds();
    const target = resolveAnchoredPanelPosition(
      visible,
      { width: bounds.width, height: bounds.height },
      display.workArea,
      PET_MENU_GAP,
    );
    popup.setPosition(target.x, target.y, false);
    // 用目标矩形（而不是 setPosition 后立即 getBounds）计算尾巴，避免平台异步落位读到旧坐标。
    updatePopupTail(visible, {
      x: target.x,
      y: target.y,
      width: bounds.width,
      height: bounds.height,
    });
  };

  /**
   * 拖拽 move 阶段的实时跟随：气泡可见时才计算，按 40ms 左右节流重定位。
   * 不可见/未就绪时直接返回，不做任何几何计算。
   */
  const followPopupDuringDrag = () => {
    const popup = popupWindow;
    if (!popup || popup.isDestroyed() || !popup.isVisible() || !popupReady) return;
    const now = Date.now();
    if (!shouldFollowPopup(now, lastPopupFollowAt, POPUP_FOLLOW_INTERVAL_MS)) return;
    lastPopupFollowAt = now;
    positionPopup();
  };

  /** 懒创建气泡窗口；创建后保持隐藏，等页面加载完成再按显隐策略展示。 */
  const ensurePopupWindow = (): BrowserWindow | null => {
    if (popupWindow && !popupWindow.isDestroyed()) return popupWindow;
    const pet = petWindow;
    if (!pet || pet.isDestroyed()) return null;
    const visible = resolveVisibleRect(
      pet.getBounds(),
      currentLayout,
      PET_VISIBLE_ENVELOPE,
    );
    const display = screen.getDisplayMatching(visible);
    const size = {
      width: Math.min(POPUP_INITIAL_WIDTH, PET_POPUP_MAX_WIDTH),
      height: Math.min(POPUP_INITIAL_HEIGHT, PET_POPUP_MAX_HEIGHT),
    };
    const position = resolveAnchoredPanelPosition(
      visible,
      size,
      display.workArea,
      PET_MENU_GAP,
    );
    const generation = ++popupGeneration;
    popupReady = false;
    const popup = createDesktopPetTaskPopupWindow({
      preloadPath: deps.preloadPath,
      position: { ...position, ...size },
      logger: deps.logger,
      onClosed: () => {
        // 旧窗口的 closed 可能晚于新窗口创建到达，代际不一致时直接忽略。
        if (popupGeneration !== generation) return;
        popupWindow = null;
        activeTaskPopupWindow = null;
        popupReady = false;
      },
    });
    popupWindow = popup;
    activeTaskPopupWindow = popup;
    popup.webContents.on("did-finish-load", () => {
      if (popupGeneration !== generation) return;
      popupReady = true;
      // 快照可能早于气泡页订阅到达，加载完成后补发最新任务事实。
      emitPopup();
      refreshPopupVisibility();
    });
    return popup;
  };

  /** 重算气泡显隐；需要显示时先定位再 showInactive，避免首帧闪烁或抢焦点。 */
  const refreshPopupVisibility = () => {
    const popup = popupWindow;
    if (!shouldShowPopup()) {
      if (popup && !popup.isDestroyed() && popup.isVisible()) popup.hide();
      return;
    }
    if (!ensurePopupWindow()) return;
    positionPopup();
    const current = popupWindow;
    // 页面加载完成前不展示，避免透明空窗口先闪现。
    if (current && popupReady && !current.isDestroyed() && !current.isVisible()) {
      current.showInactive();
    }
  };

  const destroyPopup = () => {
    const popup = popupWindow;
    popupWindow = null;
    activeTaskPopupWindow = null;
    popupReady = false;
    // 下一只气泡重新定位时会重算尾巴；这里先清掉旧几何，避免复用到已销毁窗口的偏移。
    currentPopupTail = NO_POPUP_TAIL;
    lastPopupFollowAt = 0;
    popupGeneration += 1;
    if (popup && !popup.isDestroyed()) popup.destroy();
  };

  const clearCompletionHoldTimer = () => {
    if (completionHoldTimer !== null) {
      clearTimeout(completionHoldTimer);
      completionHoldTimer = null;
    }
  };

  /** 安排完成保持到期刷新：到期后重发任务事实，气泡按常规显隐逻辑收起。 */
  const scheduleCompletionHoldExpiry = () => {
    clearCompletionHoldTimer();
    const now = Date.now();
    const expiresAt = resolveNextCompletionExpiry(
      taskBridgeState.tasks,
      taskBridgeState.completedAt,
      now,
    );
    if (expiresAt === null) return;
    completionHoldTimer = setTimeout(() => {
      completionHoldTimer = null;
      publishTaskState();
    }, Math.max(0, expiresAt - now));
  };

  /** 合并快照后统一发布：宠物动画状态、气泡任务事实与显隐一起更新。 */
  const publishTaskState = () => {
    emitState();
    emitPopup();
    refreshPopupVisibility();
    scheduleCompletionHoldExpiry();
  };

  // ---- 走动平移 ----

  /** 停掉平移定时器；是否落盘由调用方决定（walkEnded 需要持久化，销毁前也已单独处理）。 */
  const clearWalkTimer = () => {
    if (walkTimer === null) return;
    clearInterval(walkTimer);
    walkTimer = null;
  };

  /** 结束走动：停表 → 钳制回工作区并持久化 → 气泡重新贴靠宠物。 */
  const stopWalk = () => {
    if (walkTimer === null) return;
    clearWalkTimer();
    clampAndPersist();
    positionPopup();
  };

  /**
   * 开始走动：按约 30fps 平移窗口。
   * 只在当前显示器工作区内移动，触边反向并通知渲染层切换行走行；
   * 走动期间不重排窗口尺寸/形状（尺寸未变），只 setPosition。
   */
  const startWalk = (direction: WalkDirection) => {
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    // 设置关闭走动时双保险：正常入口已在 WalkStarted 处拒绝，这里防竞态。
    if (!walkEnabled) return;
    // 拖拽优先级更高：拖拽中不启动平移，避免两套 setPosition 互相覆盖。
    if (dragging || dragOffset) return;
    clearWalkTimer();
    walkDirection = direction;
    walkX = win.getBounds().x;
    walkTimer = setInterval(() => {
      const current = petWindow;
      if (!current || current.isDestroyed()) {
        clearWalkTimer();
        return;
      }
      // 走动期间勿扰生效或用户关闭走动：立即收口并落盘，与菜单的行为保持一致。
      if (!enabled || !walkEnabled || isPetDndActive(dndUntil, Date.now())) {
        stopWalk();
        return;
      }
      const bounds = current.getBounds();
      // 走动不跨屏：每帧都按窗口当前所在显示器的工作区计算。
      const display = screen.getDisplayMatching(bounds);
      const step = computeWalkStep({
        bounds: { ...bounds, x: walkX },
        workArea: display.workArea,
        layout: currentLayout,
        direction: walkDirection,
        stepPx: resolveWalkStepPx(currentLayout),
      });
      // 工作区比宠物还窄：保持静止，等走动自然结束，避免反复贴边抖动。
      if (step.blocked) return;
      walkX = step.x;
      const nextX = Math.round(step.x);
      if (nextX !== bounds.x) current.setPosition(nextX, bounds.y, false);
      if (step.direction !== walkDirection) {
        walkDirection = step.direction;
        current.webContents.send(DesktopPetChannels.WalkDirectionChanged, {
          direction: walkDirection,
        });
      }
    }, PET_WALK_FRAME_MS);
  };

  /** 通知渲染层本次走动被拒绝或中途终止：渲染层立即回到站立 idle。 */
  const emitWalkRejected = () => {
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    win.webContents.send(DesktopPetChannels.WalkRejected);
  };

  // ---- 系统级空闲 ----

  /** 记录一次系统级活动：光标移动、任一窗口聚焦、宠物页点击都会调用。 */
  const noteActivity = () => {
    idleTracker = markIdleActivity(idleTracker, Date.now());
  };

  /** 走动方向：宠物窗口中心在显示器工作区左半则向左，否则向右。 */
  const resolveIdleWalkDirection = (bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  }): WalkDirection => {
    const display = screen.getDisplayMatching(bounds);
    const centerX = bounds.x + bounds.width / 2;
    const workArea = display.workArea;
    return centerX < workArea.x + workArea.width / 2 ? "left" : "right";
  };

  /** 向宠物页下发空闲触发；walk 附带方向，sleep 只带动作。 */
  const emitIdleTrigger = (action: IdleAction) => {
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    if (action === "walk") {
      win.webContents.send(DesktopPetChannels.IdleTrigger, {
        action,
        direction: resolveIdleWalkDirection(win.getBounds()),
      });
      return;
    }
    win.webContents.send(DesktopPetChannels.IdleTrigger, { action });
  };

  /**
   * 16ms 轮询帧：先把光标位移换算成系统级活动，再评估空闲阈值。
   * 触发后基线已在 evaluateIdle 内推进，同一段空闲不会每帧重复请求；
   * 勿扰与关闭走动仍在此处拦截，状态机侧还有一层入口门控。
   */
  const handleIdleTick = (cursor: { x: number; y: number }) => {
    const tracked = trackCursorActivity(lastCursorPoint, cursor);
    lastCursorPoint = tracked.anchor;
    if (tracked.active) noteActivity();
    // 系统空闲秒数同时覆盖键盘输入：只打字、不动鼠标时也算活动。
    if (powerMonitor.getSystemIdleTime() < 1) noteActivity();
    // 有任务运行或等待用户处理时不判定空闲：状态机本就拒绝走动/睡眠，
    // 这里提前保住基线，避免触发后被拒绝、却把跟踪器锁进「已入睡」状态。
    if (
      runningCount(taskBridgeState.tasks) > 0 ||
      attentionCount(taskBridgeState.tasks) > 0
    ) {
      noteActivity();
      return;
    }
    const evaluation = evaluateIdle(idleTracker, Date.now());
    idleTracker = evaluation.state;
    if (!evaluation.action) return;
    if (!petWindow || petWindow.isDestroyed()) return;
    if (isPetDndActive(dndUntil, Date.now())) return;
    if (evaluation.action === "walk" && !walkEnabled) return;
    emitIdleTrigger(evaluation.action);
  };

  let redrawTimer: ReturnType<typeof setInterval> | null = null;

  const destroy = () => {
    const win = petWindow;
    // 完成态定时器不再有窗口可刷新，销毁时一并清理。
    clearCompletionHoldTimer();
    // 走动中被停用/隐藏/切换：先停表并把最终位置落盘，再销毁窗口。
    if (walkTimer !== null) {
      clearWalkTimer();
      if (win && !win.isDestroyed()) clampAndPersist();
    }
    petWindow = null;
    activePetWindow = null;
    petGeneration += 1;
    dragOffset = null;
    dragging = false;
    // 清理尚未执行的倍率更新；待应用值同步到内存，重新创建窗口时沿用最新大小。
    const pendingSizeFactor = sizeFactorThrottle?.cancel();
    if (pendingSizeFactor !== null && pendingSizeFactor !== undefined) {
      currentSizeFactor = pendingSizeFactor;
    }
    if (redrawTimer) {
      clearInterval(redrawTimer);
      redrawTimer = null;
    }
    hitTestController?.dispose();
    hitTestController = null;
    // 气泡没有独立宿主，宠物销毁时必须一并销毁，避免留下无锚点的浮窗。
    destroyPopup();
    // 菜单同样依附宠物锚点，宠物销毁时一并回收。
    destroyMenu();
    if (win && !win.isDestroyed()) win.destroy();
  };

  /**
   * 本次会话停用：销毁宠物/气泡两窗口并广播状态，绝不写入偏好。
   * 触发场景：渲染进程崩溃、页面加载失败、素材错误、宠物窗口异常关闭。
   * 重启应用后会重新按 desktopPetEnabled 偏好决定是否显示。
   */
  const failSession = (reason: string) => {
    if (sessionDisabled) return;
    deps.logger.warn("[desktop-pet] 本次会话停用", reason);
    sessionDisabled = true;
    destroy();
    deps.onStateChanged?.();
  };

  /**
   * 向宠物窗口广播最新状态事实。
   * 渲染页消费任务计数、完成/错误边沿与勿扰；baseMode 由 Task 11 接管。
   */
  const emitState = () => {
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    const state: DesktopPetState = {
      generation: ++stateGeneration,
      baseMode: "idle",
      taskRunningCount: runningCount(taskBridgeState.tasks),
      taskCompletionToken: taskBridgeState.completionToken,
      // attention 与 error 独立下发：渲染层用 attention 进入 waiting、用错误边沿播放 failed。
      attentionCount: attentionCount(taskBridgeState.tasks),
      taskErrorToken: taskBridgeState.errorToken,
      // 引导完成态以磁盘存储为唯一事实来源；重载页面后不会重复播放 intro。
      introCompleted: store.get().introCompleted,
      // 勿扰状态随同一条广播下发，渲染层无需新增 IPC。
      dndActive: isPetDndActive(dndUntil, Date.now()),
    };
    win.webContents.send(DesktopPetChannels.State, state);
  };

  /** 清除勿扰到期定时器；切换开关、销毁运行时都不应留下迟到的回调。 */
  const clearDndExpiry = () => {
    if (dndExpiryTimer !== null) {
      clearTimeout(dndExpiryTimer);
      dndExpiryTimer = null;
    }
  };

  /**
   * 勿扰自然到期：清空截止时间并立即广播，让宠物恢复走动/睡眠、
   * 气泡按原有策略重新显隐；提前结束时由调用方清掉定时器即可。
   */
  const scheduleDndExpiry = () => {
    clearDndExpiry();
    const remaining = dndUntil - Date.now();
    if (remaining <= 0) return;
    dndExpiryTimer = setTimeout(() => {
      dndExpiryTimer = null;
      dndUntil = 0;
      // 勿扰结束后视为一次新活动：重新开始计 10/60 分钟，而不是立刻走动/入睡。
      noteActivity();
      emitState();
      refreshPopupVisibility();
    }, remaining);
  };

  /**
   * 页面（重新）加载完成后补发最近一次视线档位：
   * 首次轮询早于渲染页订阅时，档位变化事件可能丢失；补发一次保证加载后立即对齐。
   */
  const emitLook = () => {
    const win = petWindow;
    if (!win || win.isDestroyed() || lastLookKey === null) return;
    win.webContents.send(DesktopPetChannels.LookDirection, lastLookCell);
  };

  /**
   * 按当前图集行重算窗口裁剪。
   *
   * 控制器存在时由它按「当前行所有帧热区并集 + 外扩」计算；尚未收到渲染层帧
   * （控制器刚建立或热区表缺失）时回退静态包络，绝不抛错。
   */
  const refreshPetShape = () => {
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    if (hitTestController && hitTestController.refreshShape()) return;
    applyDesktopPetWindowShape(win, currentLayout, PET_VISIBLE_ENVELOPE, deps.logger);
  };

  /**
   * 显示器移除、分辨率变化或用户调整大小倍率后：按窗口所在显示器重新解析布局，
   * 更新窗口尺寸，并把可见包络钳制回工作区。
   */
  const refreshLayoutForDisplay = (): boolean => {
    const display = screen.getPrimaryDisplay();
    const targetDisplay =
      petWindow && !petWindow.isDestroyed()
        ? screen.getDisplayMatching(petWindow.getBounds())
        : display;
    currentLayout = resolvePetLayout(targetDisplay.workArea.height, currentSizeFactor);
    if (!petWindow || petWindow.isDestroyed()) return false;
    const size = resolveWindowSize(targetDisplay.workArea.height, currentSizeFactor);
    const bounds = petWindow.getBounds();
    const next = clampWindowPosition(
      { ...bounds, ...size },
      targetDisplay.workArea,
      currentLayout,
      PET_VISIBLE_ENVELOPE,
    );
    // 尺寸差小于 2px 视为未变化：滑块连续微调常常算回同一像素尺寸，
    // 此时跳过 setBounds/setShape 的完整重排，避免透明窗口反复重合成。
    const sizeChanged =
      Math.abs(bounds.width - size.width) >= WINDOW_SIZE_TOLERANCE_PX ||
      Math.abs(bounds.height - size.height) >= WINDOW_SIZE_TOLERANCE_PX;
    const positionChanged = next.x !== bounds.x || next.y !== bounds.y;
    if (!sizeChanged && !positionChanged) {
      // 几何完全不变：只刷新气泡锚点，不再触碰窗口。
      positionPopup();
      return false;
    }
    petWindow.setBounds({ ...next, ...size });
    // 尺寸未变时窗口形状也不会变，省掉一次 setShape。
    if (sizeChanged) {
      // 按当前图集行重算：不同行的包络不同，不能退回静态包络。
      refreshPetShape();
    }
    // 宠物布局随显示器变化后，气泡需要重新贴靠新的可见区域。
    positionPopup();
    return true;
  };

  const persistBounds = (win: BrowserWindow, displayId?: number) => {
    try {
      const bounds = win.getBounds();
      const display = displayId === undefined ? screen.getDisplayMatching(bounds) : null;
      store.patch({
        bounds: { displayId: displayId ?? display?.id ?? screen.getPrimaryDisplay().id, ...bounds },
      });
    } catch (error) {
      // 写盘失败只记日志，不能把异常抛回主进程事件循环。
      deps.logger.warn("[desktop-pet] persist bounds failed", error);
    }
  };

  /** 把窗口钳制回所在显示器工作区，并持久化钳制后的最终位置。 */
  const clampAndPersist = () => {
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    const bounds = win.getBounds();
    const display = screen.getDisplayMatching(bounds);
    const next = clampWindowPosition(
      bounds,
      display.workArea,
      currentLayout,
      PET_VISIBLE_ENVELOPE,
    );
    if (next.x !== bounds.x || next.y !== bounds.y) {
      win.setPosition(next.x, next.y);
    }
    persistBounds(win, display.id);
  };

  /**
   * 应用最新倍率：重排窗口、形状与锚定浮层。
   * 几何未变化（同一像素尺寸）时 refreshLayoutForDisplay 会跳过 setBounds/setShape，
   * 这里也跳过落盘，避免滑块微调制造无意义的磁盘写入。
   */
  const applySizeFactor = (factor: number) => {
    // 相同倍率不重排：设置页防抖提交可能重复下发同一值。
    if (factor === currentSizeFactor) return;
    // 走动中调整大小：先结束走动并落盘，避免尺寸重排与平移计时器互相覆盖。
    stopWalk();
    currentSizeFactor = factor;
    // 按窗口所在显示器重算布局、窗口尺寸与位置，并重新 applyShape。
    const geometryChanged = refreshLayoutForDisplay();
    if (geometryChanged) {
      // 重排后位置可能被钳制，持久化最终 bounds，重启后沿用。
      clampAndPersist();
    }
  };

  // 拖动滑块时设置页先做 200ms 防抖，主进程再用 120ms 尾随节流合并，
  // 连续调整只对最后一次真正重排；窗口销毁时由 destroy 清理待执行回调。
  sizeFactorThrottle = createTrailingThrottle<number>(
    SIZE_FACTOR_THROTTLE_MS,
    applySizeFactor,
  );

  // ---- 右键菜单窗口（常驻可见，不使用 show/hide）----

  const clearMenuBlurTimer = () => {
    if (menuBlurTimer !== null) {
      clearTimeout(menuBlurTimer);
      menuBlurTimer = null;
    }
  };

  /** opacity 在少数平台可能不可用；失败只记日志，保持其余链路可用。 */
  const safeSetMenuOpacity = (opacity: number) => {
    const menu = menuWindow;
    if (!menu || menu.isDestroyed()) return;
    try {
      menu.setOpacity(opacity);
    } catch (error) {
      menuOpacityUnsupported = true;
      deps.logger.warn("[desktop-pet] menu setOpacity failed", error);
    }
  };

  /** 关闭态停车位：无窗口管理器透明度能力时把窗口移出屏幕（仍保持 visible）。 */
  const parkMenuOffscreen = () => {
    const menu = menuWindow;
    if (!menu || menu.isDestroyed()) return;
    const workArea = screen.getPrimaryDisplay().workArea;
    try {
      menu.setBounds({
        x: workArea.x - menuSize.width - 100,
        y: workArea.y,
        width: menuSize.width,
        height: menuSize.height,
      });
    } catch (error) {
      deps.logger.warn("[desktop-pet] menu park failed", error);
    }
  };

  /** 按宠物可见包络计算菜单 bounds：右侧优先、左侧次之、否则贴工作区右缘。 */
  const resolveMenuBounds = (): {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null => {
    const pet = petWindow;
    if (!pet || pet.isDestroyed()) return null;
    const visible = resolveVisibleRect(
      pet.getBounds(),
      currentLayout,
      PET_VISIBLE_ENVELOPE,
    );
    const display = screen.getDisplayMatching(visible);
    const position = resolveAnchoredPanelPosition(
      visible,
      menuSize,
      display.workArea,
      PET_MENU_GAP,
    );
    return { ...position, ...menuSize };
  };

  /** 打开时同步勿扰文案与主题；尺寸由渲染层 ResizeObserver 另行上报。 */
  const emitMenuOpened = () => {
    const menu = menuWindow;
    if (!menu || menu.isDestroyed()) return;
    const payload: DesktopPetMenuOpenedPayload = {
      dndActive: isPetDndActive(dndUntil, Date.now()),
    };
    menu.webContents.send(DesktopPetChannels.MenuOpened, payload);
    menu.webContents.send(DesktopPetChannels.ThemeChanged, currentPetTheme);
  };

  /**
   * 关闭菜单：只做「透明 + 穿透」，绝不 hide。
   * 窗口保持 visible，Chromium 持续合成，下次打开不存在首帧空窗。
   */
  const dismissMenu = () => {
    clearMenuBlurTimer();
    menuPendingOpen = false;
    if (!menuOpen) return;
    menuOpen = false;
    safeSetMenuOpacity(0);
    const menu = menuWindow;
    if (menu && !menu.isDestroyed()) {
      menu.setIgnoreMouseEvents(true);
      // 不支持透明度的平台用屏幕外停车位保证不可见；仍不 hide，渲染不中断。
      if (process.platform === "linux" || menuOpacityUnsupported) {
        parkMenuOffscreen();
      }
      // 释放键盘焦点，避免隐藏的菜单继续接收按键。
      try {
        menu.blur();
      } catch (error) {
        deps.logger.warn("[desktop-pet] menu blur failed", error);
      }
    }
    refreshPopupVisibility();
  };

  /** 失焦后延迟核对指针：仍在菜单或宠物可见区时不关闭，否则关闭。 */
  const scheduleMenuBlurCheck = () => {
    if (!menuOpen) return;
    clearMenuBlurTimer();
    menuBlurTimer = setTimeout(() => {
      menuBlurTimer = null;
      if (!menuOpen) return;
      const menu = menuWindow;
      if (!menu || menu.isDestroyed()) return;
      const cursor = screen.getCursorScreenPoint();
      if (containsPoint(menu.getBounds(), cursor)) return;
      const pet = petWindow;
      if (
        pet &&
        !pet.isDestroyed() &&
        containsPoint(
          resolveVisibleRect(pet.getBounds(), currentLayout, PET_VISIBLE_ENVELOPE),
          cursor,
        )
      ) {
        return;
      }
      dismissMenu();
    }, MENU_BLUR_CLOSE_MS);
  };

  /** 销毁菜单窗口（仅宠物销毁/崩溃/运行时 dispose 时调用）。 */
  const destroyMenu = () => {
    clearMenuBlurTimer();
    const menu = menuWindow;
    menuWindow = null;
    activeMenuWindow = null;
    menuGeneration += 1;
    menuReady = false;
    menuOpen = false;
    menuPendingOpen = false;
    menuOpacityUnsupported = false;
    if (menu && !menu.isDestroyed()) menu.destroy();
  };

  /** 懒创建并预热的常驻菜单窗口；创建后始终保持 visible。 */
  const ensureMenuWindow = (): BrowserWindow | null => {
    if (menuWindow && !menuWindow.isDestroyed()) return menuWindow;
    const pet = petWindow;
    if (!pet || pet.isDestroyed()) return null;
    const generation = ++menuGeneration;
    menuReady = false;
    menuOpen = false;
    menuPendingOpen = false;
    // 每次重建都回到初始尺寸，渲染层随后会立即上报真实高度。
    menuSize = { width: PET_MENU_WIDTH, height: PET_MENU_HEIGHT };
    menuOpacityUnsupported = false;
    const workArea = screen.getPrimaryDisplay().workArea;
    const menu = createDesktopPetMenuWindow({
      preloadPath: deps.preloadPath,
      // 初始位置只是占位；首帧后窗口会自己移到工作区左侧屏幕外。
      position: { x: workArea.x + workArea.width - PET_MENU_WIDTH, y: workArea.y },
      logger: deps.logger,
      isOpen: () => menuOpen,
      onReady: () => {
        if (menuGeneration !== generation) return;
        menuReady = true;
        // 右键早于首帧：绘制完成后自动续开，用户不必再点一次。
        if (menuPendingOpen) openMenuNow();
      },
      onBlur: () => {
        if (menuGeneration !== generation) return;
        scheduleMenuBlurCheck();
      },
      onClosed: () => {
        if (menuGeneration !== generation) return;
        menuWindow = null;
        activeMenuWindow = null;
        menuReady = false;
        menuOpen = false;
        menuPendingOpen = false;
        clearMenuBlurTimer();
        refreshPopupVisibility();
      },
    });
    menuWindow = menu;
    activeMenuWindow = menu;
    return menu;
  };

  /**
   * 打开菜单：定位 → 接收鼠标 → 恢复不透明 → 刷新内容。
   * 窗口已在可见状态，因此不存在「show 后等首帧」的空白期。
   */
  const openMenuNow = () => {
    const menu = ensureMenuWindow();
    if (!menu) return;
    if (!menuReady) {
      menuPendingOpen = true;
      return;
    }
    const bounds = resolveMenuBounds();
    if (!bounds) return;
    clearMenuBlurTimer();
    menuPendingOpen = false;
    // 先定位再显形：同一事件循环内完成，合成器不会先画到旧位置。
    menu.setBounds(bounds);
    menu.setIgnoreMouseEvents(false);
    safeSetMenuOpacity(1);
    menuOpen = true;
    // Esc 与失焦关闭都依赖键盘焦点。窗口是常驻可见的，这里的 show() 不会重建帧、
    // 不会引起闪烁，等价于「激活并聚焦」；单靠 focus() 在 Windows 前台锁下常被系统忽略，
    // 表现为菜单永远拿不到焦点、点别处也不会触发 blur（菜单关不掉）。
    try {
      menu.show();
      menu.focus();
    } catch (error) {
      deps.logger.warn("[desktop-pet] menu focus failed", error);
    }
    emitMenuOpened();
    refreshPopupVisibility();
  };

  const create = () => {
    if (!enabled || sessionDisabled || sessionHidden || petWindow) return;
    // 新页面从 generation 0 重新计时；不清零会让新页面的上报被旧水位拒绝。
    lastRendererGeneration = 0;
    // 空闲判定重新计时：新窗口视为一次全新启动，首帧也不参与光标位移比较。
    idleTracker = createIdleTracker(Date.now());
    lastCursorPoint = null;
    const bounds = store.get().bounds;
    // 持久化边界记录了上次所在显示器：按该显示器解析布局并定位；
    // 显示器已移除时回退主显示器。窗口尺寸由 createDesktopPetWindow 按 layout 计算。
    const display =
      bounds?.displayId !== undefined
        ? screen.getAllDisplays().find((item) => item.id === bounds.displayId) ??
          screen.getPrimaryDisplay()
        : screen.getPrimaryDisplay();
    currentLayout = resolvePetLayout(display.workArea.height, currentSizeFactor);
    const generation = ++petGeneration;
    const win = createDesktopPetWindow({
      preloadPath: deps.preloadPath,
      iconPath: deps.iconPath,
      envelope: PET_VISIBLE_ENVELOPE,
      layout: currentLayout,
      initialBounds: bounds,
      logger: deps.logger,
      // 拖拽期间只跳过 moveTop，避免 Z 序调整与高频 setPosition 相互干扰；
      // alwaysOnTop 仍持续重申，保证拖到一半不会被其它窗口盖住。
      shouldSkipMoveTop: () => dragging,
      onClosed: () => {
        // 旧窗口的 closed 可能晚于新窗口创建到达，代际不一致时直接忽略。
        if (petGeneration !== generation) return;
        // 主动 destroy 会先推进 petGeneration 并清空引用，能走到这里的都是异常关闭：
        // 渲染进程崩溃、加载失败或系统强制关窗，统一按「本次会话停用」处理。
        hitTestController?.dispose();
        hitTestController = null;
        dragOffset = null;
        dragging = false;
        petWindow = null;
        activePetWindow = null;
        failSession("pet window closed");
      },
    });
    petWindow = win;
    activePetWindow = win;

    // 页面加载完成后再补发一次状态：快照可能早于渲染页订阅到达。
    win.webContents.on("did-finish-load", () => {
      if (petGeneration !== generation) return;
      emitState();
      emitLook();
    });

    // 透明窗口在 WebP 动画切换时可能残留上一帧的少量像素（尤其低 alpha 粒子），
    // 表现为宠物周围的小暗块。定时强制重绘可清除 DWM 合成残影。
    if (redrawTimer) clearInterval(redrawTimer);
    redrawTimer = setInterval(() => {
      if (win.isDestroyed() || !win.isVisible()) return;
      win.webContents.invalidate();
    }, 300);

    // 热区控制器跟随窗口生命周期重建；getLayout 每帧读取最新布局。
    // 新窗口的渲染页从「未下发」开始，首次轮询必须把当前档位补发一次。
    lastLookKey = null;
    lastLookCell = null;
    hitTestController = createHitTestController({
      getWindow: () => petWindow,
      getLayout: () => currentLayout,
      // 图集热区表由构建脚本产出，随 atlas 目录一起分发。
      hitboxesPath: join(resolveAssetsDir(), "atlas", "atlas-hitboxes.json"),
      logger: deps.logger,
      // 复用同一 16ms 轮询做系统级空闲判定：光标位移超过 2px 即视为活动。
      onTick: handleIdleTick,
      // 16ms 轮询顺带换算视线；仅档位变化时下发，死区/窗口外下发 null。
      // offset 是屏幕像素，按当前 petScale 换算回源像素后再判 30/800 阈值。
      onCursorMoved: (offset) => {
        const update = resolveLookUpdate(lastLookKey, offset, currentLayout.petScale);
        if (!update.changed) return;
        // 窗口可能尚未创建或已销毁：发送前必须判空，避免访问失效的 webContents。
        const current = petWindow;
        if (!current || current.isDestroyed()) return;
        lastLookKey = update.key;
        lastLookCell = update.cell;
        current.webContents.send(DesktopPetChannels.LookDirection, update.cell);
      },
      // 渲染层上报的行变化（行内换列不触发）时按该行所有帧热区并集裁剪窗口。
      onRowChanged: (_row, shape) => {
        const current = petWindow;
        if (!current || current.isDestroyed()) return;
        applyDesktopPetWindowRegions(current, shape, deps.logger);
      },
    });

    win.on("moved", () => {
      if (!win || win.isDestroyed()) return;
      // 拖拽期间窗口会被高频 setPosition：中间位置没有持久化价值，
      // 且逐帧同步写盘会阻塞主进程；结束拖拽时统一钳制并持久化。
      if (dragging) return;
      // 走动平移同理：每帧落盘既浪费又卡顿，walkEnded 时统一钳制并持久化。
      if (walkTimer !== null) return;
      persistBounds(win);
      // 宠物被系统或其他逻辑移动后，气泡跟随锚点。
      positionPopup();
    });

    // 宠物创建/重建后按现有任务与主窗口状态恢复气泡。
    refreshPopupVisibility();
    // 预创建菜单窗口：首帧加载与屏幕外停靠全部提前到启动阶段，
    // 首次右键立即呈现完整菜单，不再有加载空窗。
    try {
      ensureMenuWindow();
    } catch (error) {
      deps.logger.warn("[desktop-pet] prewarm menu failed", error);
    }
  };

  // ---- 渲染层 IPC ----

  /** 渲染层上报当前图集单元（行/列），供热区轮询按单元格查表。 */
  const onFrameHitTest = (event: IpcMainEvent, payload: unknown) => {
    const win = petWindow;
    if (!win || win.isDestroyed() || event.sender !== win.webContents) return;
    if (!payload || typeof payload !== "object") return;
    const { row, col } = payload as { row?: unknown; col?: unknown };
    if (
      typeof row !== "number" ||
      typeof col !== "number" ||
      !Number.isInteger(row) ||
      !Number.isInteger(col) ||
      row < 0 ||
      col < 0
    ) {
      // 查表未命中会回退兜底包络，因此这里只挡住非法数字，不做上界限制。
      return;
    }
    hitTestController?.updateCell(row, col);
  };

  /**
   * 拖拽三阶段：
   * - start：记录指针相对窗口的偏移并强制关闭穿透；
   * - move：按最新指针位置移动窗口（渲染层已用 rAF 节流）；
   * - end：恢复热区轮询，把窗口钳制回显示器工作区并持久化。
   */
  const onDrag = (event: IpcMainEvent, payload: unknown) => {
    const win = petWindow;
    if (!win || win.isDestroyed() || event.sender !== win.webContents) return;
    if (!payload || typeof payload !== "object") return;
    const { phase, point } = payload as { phase?: unknown; point?: unknown };

    if (phase === "start") {
      const cursor = toPoint(point);
      if (!cursor) return;
      const bounds = win.getBounds();
      dragOffset = { x: cursor.x - bounds.x, y: cursor.y - bounds.y };
      dragging = true;
      // 新一轮拖拽重新计节流基线：第一次 move 立即跟随，起步不迟滞。
      lastPopupFollowAt = 0;
      hitTestController?.setDragging(true);
      return;
    }

    if (phase === "move") {
      const cursor = toPoint(point);
      if (!cursor || !dragOffset) return;
      win.setPosition(
        Math.round(cursor.x - dragOffset.x),
        Math.round(cursor.y - dragOffset.y),
      );
      // 拖拽期间气泡跟随宠物移动；气泡不可见时该函数直接返回，零开销。
      followPopupDuringDrag();
      return;
    }

    if (phase === "end") {
      dragOffset = null;
      dragging = false;
      lastPopupFollowAt = 0;
      hitTestController?.setDragging(false);
      if (petWindow && !petWindow.isDestroyed()) {
        const bounds = petWindow.getBounds();
        const display = screen.getDisplayMatching(bounds);
        // 跨屏拖拽后按新显示器重新解析布局；尺寸变化时同步缩放窗口。
        const nextLayout = resolvePetLayout(display.workArea.height, currentSizeFactor);
        const layoutChanged = nextLayout.windowSize !== currentLayout.windowSize;
        currentLayout = nextLayout;
        if (layoutChanged) {
          const size = resolveWindowSize(display.workArea.height, currentSizeFactor);
          const clamped = clampWindowPosition(
            { ...bounds, ...size },
            display.workArea,
            currentLayout,
            PET_VISIBLE_ENVELOPE,
          );
          petWindow.setBounds({
            x: clamped.x,
            y: clamped.y,
            width: size.width,
            height: size.height,
          });
        }
        // 布局可能变化（缩放/边距），按当前行重新裁剪窗口形状。
        refreshPetShape();
      }
      // moved 事件在拖拽期间被跳过，这里补一次钳制与持久化（使用最新布局）。
      clampAndPersist();
      // 拖拽结束后气泡重新贴靠宠物可见区域。
      positionPopup();
      return;
    }
  };

  /** 打开主窗口：优先走调用方注入的实现，否则复用当前存活的非桌宠窗口。 */
  const openMainWindow = () => {
    if (deps.openMainWindow) {
      deps.openMainWindow();
      return;
    }
    // 临时兜底（Task 11 会由调用方统一提供 openMainWindow）：
    // 复用当前存活的非桌宠窗口；没有主窗口时不做任何事。
    const target = BrowserWindow.getAllWindows().find(
      (win) =>
        !win.isDestroyed() &&
        win !== petWindow &&
        win !== popupWindow &&
        win !== menuWindow,
    );
    target?.show();
    target?.focus();
  };

  /** 回到默认位置：清空持久化位置，按主屏工作区右下角落位并写回新的 bounds。 */
  const resetPetPosition = () => {
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    // 写入失败只记日志，不阻塞本次落位。
    try {
      store.patch({ bounds: undefined });
    } catch (error) {
      deps.logger.warn("[desktop-pet] clear bounds failed", error);
    }
    const display = screen.getPrimaryDisplay();
    currentLayout = resolvePetLayout(display.workArea.height, currentSizeFactor);
    const size = resolveWindowSize(display.workArea.height, currentSizeFactor);
    const position = resolveDefaultWindowPosition(
      display.workArea,
      currentLayout,
      PET_VISIBLE_ENVELOPE,
    );
    win.setBounds({ x: position.x, y: position.y, width: size.width, height: size.height });
    refreshPetShape();
    persistBounds(win, display.id);
    positionPopup();
  };

  /** 切换勿扰：生效时顺延一小时，再次点击提前结束；两态都立即广播。 */
  const toggleDnd = () => {
    dndUntil = togglePetDnd(dndUntil, Date.now());
    if (dndUntil === 0) {
      clearDndExpiry();
      // 手动结束勿扰同样视为一次新活动，避免立刻走动/入睡。
      noteActivity();
    } else {
      scheduleDndExpiry();
    }
    // 勿扰生效时立即停下走动并持久化最终位置。
    if (isPetDndActive(dndUntil, Date.now())) stopWalk();
    emitState();
    refreshPopupVisibility();
  };

  /**
   * 右键打开自绘菜单：复用常驻窗口（不重建、不 hide），只做定位与透明切换。
   * 菜单已打开时再次右键只重新定位并刷新勿扰文案，不重复展示。
   */
  const onOpenMenu = (event: IpcMainEvent) => {
    const win = petWindow;
    if (!win || win.isDestroyed() || event.sender !== win.webContents) return;
    openMenuNow();
  };

  /** 只接受当前菜单窗口的 IPC；窗口已销毁时一律拒绝。 */
  const isMenuSender = (event: IpcMainEvent): boolean => {
    const menu = menuWindow;
    return Boolean(menu && !menu.isDestroyed() && event.sender === menu.webContents);
  };

  /** 菜单页 Esc，以及宠物页左键点击（左键点宠物等价于点到菜单外部）都走这里收起。 */
  const onDismissMenu = (event: IpcMainEvent) => {
    const pet = petWindow;
    const fromPet = Boolean(pet && !pet.isDestroyed() && event.sender === pet.webContents);
    if (!isMenuSender(event) && !fromPet) return;
    dismissMenu();
  };

  /** 菜单项点击：先关闭菜单，再执行白名单动作。 */
  const onMenuAction = (event: IpcMainEvent, action: unknown) => {
    if (!isMenuSender(event) || !isDesktopPetMenuAction(action)) return;
    dismissMenu();
    switch (action as DesktopPetMenuAction) {
      case "open":
        openMainWindow();
        return;
      case "hide":
        // 仅本会话隐藏，不改设置；下次启动仍按 desktopPetEnabled 显示。
        sessionHidden = true;
        destroy();
        deps.onStateChanged?.();
        return;
      case "reset-position":
        resetPetPosition();
        return;
      case "dnd":
        toggleDnd();
        return;
      case "settings":
        // 优先定位到设置页的「桌面宠物」分区；调用方未提供时退化为打开主窗口。
        if (deps.openSettingsSection) {
          deps.openSettingsSection("desktopPet");
        } else {
          openMainWindow();
        }
        return;
      case "disable":
        // 持久化偏好（调用方会同步回 setEnabled(false)）；这里立即销毁窗口保证响应。
        deps.setEnabledPreference?.(false);
        enabled = false;
        sessionHidden = false;
        destroy();
        deps.onStateChanged?.();
        return;
    }
  };

  /**
   * 菜单内容尺寸上报：记录真实高度；打开态立即按新尺寸重排窗口与锚点，
   * 关闭态只记录，等下次打开时使用，避免透明窗口无谓重合成。
   */
  const onMenuResize = (event: IpcMainEvent, payload: unknown) => {
    if (!isMenuSender(event)) return;
    if (!payload || typeof payload !== "object") return;
    const { width, height } = payload as { width?: unknown; height?: unknown };
    if (
      typeof width !== "number" ||
      !Number.isInteger(width) ||
      width < PET_MENU_MIN_WIDTH ||
      width > PET_MENU_MAX_WIDTH ||
      typeof height !== "number" ||
      !Number.isInteger(height) ||
      height < PET_MENU_MIN_HEIGHT ||
      height > PET_MENU_MAX_HEIGHT
    ) {
      return;
    }
    menuSize = { width, height };
    if (!menuOpen) return;
    const menu = menuWindow;
    const bounds = resolveMenuBounds();
    if (!menu || menu.isDestroyed() || !bounds) return;
    menu.setBounds(bounds);
  };

  // ---- 宠物页生命周期 IPC ----

  /** 只接受当前存活宠物窗口发来的请求；窗口已销毁时一律拒绝。 */
  const isFromPetWindow = (
    event: IpcMainEvent | IpcMainInvokeEvent,
  ): boolean => {
    const win = petWindow;
    return Boolean(win && !win.isDestroyed() && event.sender === win.webContents);
  };

  /**
   * 渲染层 generation 单调递增：接受 >= 水位并推进水位，拒绝过期上报。
   * 页面重载/窗口重建时水位归零，否则新页面从 1 开始的代际会被旧水位拒绝。
   */
  const acceptRendererGeneration = (payload: unknown): boolean => {
    const generation = (payload as { generation?: unknown } | null)?.generation;
    if (
      typeof generation !== "number" ||
      !Number.isInteger(generation) ||
      generation < 0
    ) {
      return false;
    }
    if (generation < lastRendererGeneration) return false;
    lastRendererGeneration = generation;
    return true;
  };

  /** 引导完成：落盘后第二次启动直接进入 idle，不再重播开箱动画。 */
  const onCompleteIntro = (event: IpcMainEvent, payload: unknown) => {
    if (!isFromPetWindow(event) || !acceptRendererGeneration(payload)) return;
    const skipped = (payload as { skipped?: unknown })?.skipped === true;
    try {
      store.patch({ introCompleted: true });
    } catch (error) {
      // 写盘失败只记日志：本次会话仍可继续，下次启动会重播 intro。
      deps.logger.warn("[desktop-pet] save introCompleted failed", error);
    }
    deps.logger.info("[desktop-pet] intro complete", { skipped });
  };

  const onIntroStarted = (event: IpcMainEvent, payload: unknown) => {
    if (!isFromPetWindow(event) || !acceptRendererGeneration(payload)) return;
    deps.logger.info("[desktop-pet] intro started");
  };

  const onWalkStarted = (event: IpcMainEvent, payload: unknown) => {
    if (!isFromPetWindow(event) || !acceptRendererGeneration(payload)) return;
    // 用户关闭「允许宠物四处走动」：不启动平移，直接回发拒绝让渲染层回到站立。
    if (!walkEnabled) {
      emitWalkRejected();
      deps.logger.info("[desktop-pet] walk rejected (disabled)");
      return;
    }
    // 向后兼容：旧渲染页不带 direction 时按向右处理。
    const direction: WalkDirection =
      (payload as { direction?: unknown })?.direction === "left" ? "left" : "right";
    startWalk(direction);
    deps.logger.info("[desktop-pet] walk started", { direction });
  };

  const onWalkEnded = (event: IpcMainEvent, payload: unknown) => {
    if (!isFromPetWindow(event) || !acceptRendererGeneration(payload)) return;
    // 停表并把最终位置钳制回工作区后持久化。
    stopWalk();
    deps.logger.info("[desktop-pet] walk ended");
  };

  /** 非宠物页请求返回「未完成」，既不泄露存储内容也不会驱动任何状态。 */
  const onGetBootState = (event: IpcMainInvokeEvent) => ({
    introCompleted: isFromPetWindow(event) ? store.get().introCompleted : false,
  });

  /** 睡眠阶段上报：校验来源与代际，phase 只接受 start/loop/end。 */
  const onSleepPhase = (event: IpcMainInvokeEvent, payload: unknown): boolean => {
    if (!isFromPetWindow(event) || !acceptRendererGeneration(payload)) return false;
    const phase = (payload as { phase?: unknown })?.phase;
    return phase === "start" || phase === "loop" || phase === "end";
  };

  const onSleepEnded = (event: IpcMainInvokeEvent, payload: unknown): boolean => {
    const ok = isFromPetWindow(event) && acceptRendererGeneration(payload);
    // 醒来后重新计时：避免睡眠期间累积的空闲时长导致下一轮立即再入睡。
    if (ok) noteActivity();
    return ok;
  };

  /** 宠物页点击/交互上报：只接受当前宠物窗口，重置系统级空闲基线。 */
  const onReportActivity = (event: IpcMainEvent) => {
    if (!isFromPetWindow(event)) return;
    noteActivity();
  };

  /** 素材加载失败无法自愈：按本次会话停用处理，不写偏好。 */
  const onAssetError = (event: IpcMainEvent) => {
    if (!isFromPetWindow(event)) return;
    failSession("asset error");
  };

  // ---- 任务桥（主窗口 → 主进程 → 宠物/气泡渲染页）----

  /**
   * 监听任务发送方窗口销毁：主窗口关闭/销毁后移除对应 webContents.id 的桶并重算聚合任务，
   * 避免已关闭窗口的任务继续驱动宠物动画与气泡。监听器在 dispose 时统一解除。
   */
  const watchSenderWindow = (senderId: number) => {
    if (watchedSenders.has(senderId)) return;
    const contents = webContents.fromId(senderId);
    if (!contents || contents.isDestroyed()) return;
    const onDestroyed = () => {
      watchedSenders.delete(senderId);
      if (removeTaskSender(taskBridgeState, senderId)) {
        // 重新合并并广播：宠物任务动画与气泡随任务消失而收口。
        publishTaskState();
      }
    };
    contents.once("destroyed", onDestroyed);
    watchedSenders.set(senderId, () => contents.removeListener("destroyed", onDestroyed));
  };

  /** 合并某个主窗口上报的任务快照；清洗与排序在任务桥内完成。 */
  const handleTaskSnapshot = (senderWebContentsId: number, tasks: readonly unknown[]) => {
    if (!Array.isArray(tasks)) return;
    mergeTaskSnapshot(taskBridgeState, senderWebContentsId, tasks);
    watchSenderWindow(senderWebContentsId);
    publishTaskState();
  };

  /** 校验并收敛主窗口回传的动作结果，只保留契约字段。 */
  const normalizeActionResult = (result: unknown): DesktopPetActionResult | null => {
    if (!result || typeof result !== "object") return null;
    const { requestId, status, message } = result as {
      requestId?: unknown;
      status?: unknown;
      message?: unknown;
    };
    if (
      typeof requestId !== "string" ||
      requestId.length === 0 ||
      requestId.length > POPUP_REQUEST_ID_MAX_CHARS
    ) {
      return null;
    }
    if (status !== "success" && status !== "handled" && status !== "failed") return null;
    if (message !== undefined && typeof message !== "string") return null;
    return {
      requestId,
      status,
      ...(message
        ? { message: message.slice(0, POPUP_RESULT_MESSAGE_MAX_CHARS) }
        : {}),
    };
  };

  /** 向气泡页发送结果回执；窗口未就绪时只记录不含答案的摘要。 */
  const sendPopupResult = (result: DesktopPetActionResult) => {
    const popup = popupWindow;
    if (!popup || popup.isDestroyed() || !popupReady) {
      deps.logger.info("[desktop-pet] task action result dropped (popup unavailable)", {
        requestId: result.requestId,
        status: result.status,
      });
      return;
    }
    popup.webContents.send(DesktopPetChannels.TaskPopupActionResult, result);
  };

  /** 主窗口完成 resolveInteraction 后，把结果转发给气泡窗口。 */
  const handleTaskActionResult = (result: unknown) => {
    const normalized = normalizeActionResult(result);
    if (!normalized) {
      deps.logger.warn("[desktop-pet] invalid task action result");
      return;
    }
    sendPopupResult(normalized);
  };

  /**
   * 任务桥 IPC 只接受主应用窗口：宠物/气泡窗口即使拿到通道名，也不能伪造任务事实。
   * 快照逐条清洗在 mergeTaskSnapshot 内完成，这里只做来源与形状校验。
   */
  const isMainSender = (event: IpcMainEvent): boolean =>
    deps.getMainWindows().some(
      (win) => !win.isDestroyed() && win !== popupWindow && win.webContents === event.sender,
    );

  /** 气泡窗口回调：event.sender 必须是当前气泡窗口。 */
  const isPopupSender = (event: IpcMainEvent): boolean => {
    const popup = popupWindow;
    return Boolean(popup && !popup.isDestroyed() && popup.webContents === event.sender);
  };

  /** 气泡跟随主窗口主题；主进程只保存最近一次主窗口同步的皮肤名。 */
  const onSyncTheme = (event: IpcMainEvent, theme: unknown) => {
    if (!isMainSender(event) || !isDesktopPetTheme(theme)) return;
    // 旧版只发 light/dark，这里统一归一为皮肤名，气泡无需再兼容。
    const skin = normalizeDesktopPetTheme(theme);
    currentPetTheme = skin;
    const popup = popupWindow;
    if (popup && !popup.isDestroyed()) {
      popup.webContents.send(DesktopPetChannels.ThemeChanged, skin);
    }
  };
  const onGetTheme = () => currentPetTheme;

  const onSyncTaskSnapshot = (event: IpcMainEvent, tasks: unknown) => {
    if (!isMainSender(event) || !Array.isArray(tasks)) return;
    handleTaskSnapshot(event.sender.id, tasks);
  };

  const onTaskActionResult = (event: IpcMainEvent, result: unknown) => {
    if (!isMainSender(event)) return;
    handleTaskActionResult(result);
  };

  /** 气泡 ResizeObserver 上报：校验尺寸范围后同步窗口并重新定位。 */
  const onTaskPopupResize = (event: IpcMainEvent, payload: unknown) => {
    const popup = popupWindow;
    if (!popup || popup.isDestroyed() || !isPopupSender(event)) return;
    if (!payload || typeof payload !== "object") return;
    const { width, height } = payload as { width?: unknown; height?: unknown };
    if (
      typeof width !== "number" ||
      !Number.isInteger(width) ||
      width < PET_POPUP_MIN_WIDTH ||
      width > PET_POPUP_MAX_WIDTH ||
      typeof height !== "number" ||
      !Number.isInteger(height) ||
      height < PET_POPUP_MIN_HEIGHT ||
      height > PET_POPUP_MAX_HEIGHT
    ) {
      return;
    }
    const bounds = popup.getBounds();
    if (bounds.width !== width || bounds.height !== height) {
      popup.setContentSize(width, height);
    }
    positionPopup();
  };

  /** 气泡关闭：指定 threadId 关闭单条，缺省关闭全部。 */
  const onTaskPopupDismiss = (event: IpcMainEvent, threadId: unknown) => {
    if (!isPopupSender(event)) return;
    if (threadId === undefined || threadId === null) {
      // 先取出 threadId 列表：dismissTask 会同步修改 tasks。
      const threadIds = taskBridgeState.tasks.map((task) => task.threadId);
      for (const id of threadIds) {
        dismissTask(taskBridgeState, id);
      }
    } else if (
      typeof threadId === "string" &&
      threadId.length > 0 &&
      threadId.length <= PET_TASK_ID_MAX_CHARS
    ) {
      dismissTask(taskBridgeState, threadId);
    } else {
      return;
    }
    publishTaskState();
  };

  /** 气泡「打开主窗口」：交给调用方恢复/聚焦主窗口。 */
  const onTaskPopupOpenMain = (event: IpcMainEvent) => {
    if (!isPopupSender(event)) return;
    openMainWindow();
    // 主窗口可能同步变为可见；立即重算一次，轮询作为兜底。
    refreshPopupVisibility();
  };

  /**
   * 气泡交互动作：
   * 校验形状与当前交互是否仍然有效 → 按 threadId 找到上报窗口 → 转发 TaskAction。
   * 找不到上报窗口时直接回执 failed，避免气泡一直停在“提交中”。
   */
  const onTaskPopupAction = (event: IpcMainEvent, value: unknown) => {
    if (!isPopupSender(event)) return;
    if (!value || typeof value !== "object") return;
    const action = value as Record<string, unknown>;
    const { requestId, threadId, interactionId, kind, answer } = action;
    if (
      typeof requestId !== "string" ||
      requestId.length === 0 ||
      requestId.length > POPUP_REQUEST_ID_MAX_CHARS
    ) {
      return;
    }
    const sendFailure = (message: string) => {
      sendPopupResult({ requestId, status: "failed", message });
    };
    if (
      typeof threadId !== "string" ||
      threadId.length === 0 ||
      threadId.length > PET_TASK_ID_MAX_CHARS ||
      typeof interactionId !== "string" ||
      interactionId.length === 0 ||
      interactionId.length > PET_TASK_ID_MAX_CHARS ||
      (kind !== "permission" && kind !== "userInput")
    ) {
      sendFailure("请求格式无效");
      return;
    }
    // 只接受仍然存在的同一条交互，防止过期卡片覆盖新状态。
    const task = taskBridgeState.tasks.find((candidate) => candidate.threadId === threadId);
    const interaction = task?.interaction;
    if (
      !task ||
      !interaction ||
      interaction.interactionId !== interactionId ||
      interaction.kind !== kind
    ) {
      sendFailure("请求已失效，请重试");
      return;
    }
    // 转发前做形状/白名单/长度校验：伪造 optionId、超长答案一律拒绝。
    if (!validateTaskPopupAnswer(interaction, answer)) {
      sendFailure("请求已失效，请重试");
      return;
    }
    // 同一 threadId 可能被多个窗口上报；必须路由到最近一次上报该任务的窗口，
    // 与任务桥「后上报覆盖」的合并语义保持一致。
    const senderId = resolveTaskSender(taskBridgeState, threadId);
    const target = senderId === undefined ? null : webContents.fromId(senderId);
    if (!target || target.isDestroyed()) {
      sendFailure("任务已断开，请打开主窗口重试");
      return;
    }
    target.send(DesktopPetChannels.TaskAction, {
      requestId,
      threadId,
      interactionId,
      kind,
      answer,
    });
  };

  ipcMain.on(DesktopPetChannels.FrameHitTest, onFrameHitTest);
  ipcMain.on(DesktopPetChannels.Drag, onDrag);
  ipcMain.on(DesktopPetChannels.OpenMenu, onOpenMenu);
  ipcMain.on(DesktopPetChannels.DismissMenu, onDismissMenu);
  ipcMain.on(DesktopPetChannels.MenuAction, onMenuAction);
  ipcMain.on(DesktopPetChannels.MenuResize, onMenuResize);
  ipcMain.on(DesktopPetChannels.CompleteIntro, onCompleteIntro);
  ipcMain.on(DesktopPetChannels.IntroStarted, onIntroStarted);
  ipcMain.on(DesktopPetChannels.WalkStarted, onWalkStarted);
  ipcMain.on(DesktopPetChannels.WalkEnded, onWalkEnded);
  ipcMain.on(DesktopPetChannels.AssetError, onAssetError);
  ipcMain.on(DesktopPetChannels.ReportActivity, onReportActivity);

  const onRequestRedraw = (event: IpcMainEvent) => {
    if (!isFromPetWindow(event)) return;
    const win = petWindow;
    if (win && !win.isDestroyed()) win.webContents.invalidate();
  };
  ipcMain.on(DesktopPetChannels.RequestRedraw, onRequestRedraw);
  ipcMain.handle(DesktopPetChannels.GetBootState, onGetBootState);
  ipcMain.handle(DesktopPetChannels.SleepPhase, onSleepPhase);
  ipcMain.handle(DesktopPetChannels.SleepEnded, onSleepEnded);
  ipcMain.on(DesktopPetChannels.SyncTaskSnapshot, onSyncTaskSnapshot);
  ipcMain.on(DesktopPetChannels.TaskActionResult, onTaskActionResult);
  ipcMain.on(DesktopPetChannels.SyncTheme, onSyncTheme);
  ipcMain.handle(DesktopPetChannels.GetTheme, onGetTheme);
  ipcMain.on(DesktopPetChannels.TaskPopupResize, onTaskPopupResize);
  ipcMain.on(DesktopPetChannels.TaskPopupDismiss, onTaskPopupDismiss);
  ipcMain.on(DesktopPetChannels.TaskPopupOpenMain, onTaskPopupOpenMain);
  ipcMain.on(DesktopPetChannels.TaskPopupAction, onTaskPopupAction);

  // 主窗口可能在气泡显示期间被打开/最小化；React 侧没有可靠的显隐事件，用轮询兜底。
  const popupPollTimer = setInterval(() => {
    // 无任务且无气泡时无需做任何事，避免空转。
    if (!popupWindow && taskBridgeState.tasks.length === 0) return;
    refreshPopupVisibility();
  }, POPUP_POLL_INTERVAL_MS);

  /**
   * 电源事件后重载宠物页：重载会中断 intro/walk/任务的计时与动画，
   * 页面重新读取 introCompleted，已看过开箱时直接回到 idle。
   */
  const reloadAfterPowerEvent = (reason: "suspend" | "resume") => {
    deps.logger.info(`[desktop-pet] system ${reason}`);
    // 休眠/恢复期间光标与墙钟都不可靠：重载后按一次新活动重新计时。
    noteActivity();
    lastCursorPoint = null;
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    // 重载会中断渲染状态机：先停表并落盘，避免无动画的窗口继续平移。
    stopWalk();
    // 旧页面的 generation 水位作废；新页面从 0 重新计数。
    lastRendererGeneration = 0;
    stateGeneration += 1;
    win.reload();
  };
  const onPowerSuspend = () => reloadAfterPowerEvent("suspend");
  const onPowerResume = () => reloadAfterPowerEvent("resume");

  /**
   * 显示器移除 / 分辨率变化：宠物布局与气泡锚点可能整体失效，按最新工作区重排。
   */
  const onDisplayLayoutChanged = () => {
    // 工作区可能已经变化：先收起走动（含最终位置落盘），再按新布局重排。
    stopWalk();
    // 菜单锚点依赖宠物可见包络与工作区；布局变化时先关闭，下次右键按新布局重算。
    dismissMenu();
    refreshLayoutForDisplay();
  };

  // 任一窗口获得焦点都代表用户在使用电脑：计入系统级活动。
  const onBrowserWindowFocus = () => noteActivity();

  // 先声明后赋值：before-quit 处理器在定义时还需引用尚未初始化的运行时。
  let instance: DesktopPetRuntime;
  const onBeforeQuit = (event: Electron.Event) => {
    // 用户在退出确认框点了「取消」（或其他监听器 preventDefault）时不销毁桌宠。
    if (event.defaultPrevented) return;
    instance.dispose();
  };
  instance = {
    setEnabled(next) {
      enabled = next;
      if (next) {
        // 用户显式重新开启时覆盖本会话的「停用/隐藏直到重启」；
        // 平台能力不足（Wayland）时保持 sessionDisabled，绝不创建窗口。
        if (supported) {
          sessionDisabled = false;
          sessionHidden = false;
        }
        create();
      } else {
        // 一次性销毁宠物与气泡两个窗口。
        destroy();
      }
      deps.onStateChanged?.();
    },
    setSizeFactor(next) {
      const normalized = normalizePetSizeFactor(next);
      // 尾随节流合并连续调用：拖动滑块期间只有最后一次会触发完整重排。
      // sizeFactorThrottle 在注册时创建；destroy 只清理定时器而不置空，
      // 保证停用后再次调整大小仍能更新内存中的倍率。
      sizeFactorThrottle?.schedule(normalized);
    },
    setWalkEnabled(next) {
      if (walkEnabled === next) return;
      walkEnabled = next;
      if (next) return;
      // 关闭走动：正在平移时先停表并落盘，再通知渲染层动画回到站立。
      if (walkTimer !== null) stopWalk();
      emitWalkRejected();
    },
    getAvailability() {
      // supported=false 表示当前平台无法可靠提供透明/穿透（本次为 Wayland）；
      // sessionDisabled 表示本次会话因异常或平台能力而停用。
      return {
        supported,
        enabled,
        sessionDisabled,
      };
    },
    handleTaskSnapshot,
    handleTaskActionResult,
    dispose() {
      // 幂等：重复调用安全，先摘除监听器避免退出流程重复触发。
      app.removeListener("before-quit", onBeforeQuit);
      app.removeListener("browser-window-focus", onBrowserWindowFocus);
      screen.removeListener("display-removed", onDisplayLayoutChanged);
      screen.removeListener("display-metrics-changed", onDisplayLayoutChanged);
      ipcMain.removeListener(DesktopPetChannels.FrameHitTest, onFrameHitTest);
      ipcMain.removeListener(DesktopPetChannels.Drag, onDrag);
      ipcMain.removeListener(DesktopPetChannels.OpenMenu, onOpenMenu);
      ipcMain.removeListener(DesktopPetChannels.DismissMenu, onDismissMenu);
      ipcMain.removeListener(DesktopPetChannels.MenuAction, onMenuAction);
      ipcMain.removeListener(DesktopPetChannels.MenuResize, onMenuResize);
      ipcMain.removeListener(DesktopPetChannels.CompleteIntro, onCompleteIntro);
      ipcMain.removeListener(DesktopPetChannels.IntroStarted, onIntroStarted);
      ipcMain.removeListener(DesktopPetChannels.WalkStarted, onWalkStarted);
      ipcMain.removeListener(DesktopPetChannels.WalkEnded, onWalkEnded);
      ipcMain.removeListener(DesktopPetChannels.AssetError, onAssetError);
      ipcMain.removeListener(DesktopPetChannels.ReportActivity, onReportActivity);
      ipcMain.removeListener(DesktopPetChannels.RequestRedraw, onRequestRedraw);
      ipcMain.removeHandler(DesktopPetChannels.GetBootState);
      ipcMain.removeHandler(DesktopPetChannels.SleepPhase);
      ipcMain.removeHandler(DesktopPetChannels.SleepEnded);
      ipcMain.removeListener(DesktopPetChannels.SyncTaskSnapshot, onSyncTaskSnapshot);
      ipcMain.removeListener(DesktopPetChannels.TaskActionResult, onTaskActionResult);
      ipcMain.removeListener(DesktopPetChannels.SyncTheme, onSyncTheme);
      ipcMain.removeHandler(DesktopPetChannels.GetTheme);
      ipcMain.removeListener(DesktopPetChannels.TaskPopupResize, onTaskPopupResize);
      ipcMain.removeListener(DesktopPetChannels.TaskPopupDismiss, onTaskPopupDismiss);
      ipcMain.removeListener(DesktopPetChannels.TaskPopupOpenMain, onTaskPopupOpenMain);
      ipcMain.removeListener(DesktopPetChannels.TaskPopupAction, onTaskPopupAction);
      powerMonitor.removeListener("suspend", onPowerSuspend);
      powerMonitor.removeListener("resume", onPowerResume);
      for (const cleanup of watchedSenders.values()) cleanup();
      watchedSenders.clear();
      clearInterval(popupPollTimer);
      clearDndExpiry();
      destroy();
      runtime = null;
    },
  };
  runtime = instance;
  // 退出应用（托盘退出 / Cmd+Q）时主动销毁桌宠窗口：
  // 窗口 close 事件会 preventDefault 阻止关闭，而 destroy 不触发 close，可安全退出。
  app.on("before-quit", onBeforeQuit);
  app.on("browser-window-focus", onBrowserWindowFocus);
  screen.on("display-removed", onDisplayLayoutChanged);
  screen.on("display-metrics-changed", onDisplayLayoutChanged);
  powerMonitor.on("suspend", onPowerSuspend);
  powerMonitor.on("resume", onPowerResume);
  create();
  return instance;
}
