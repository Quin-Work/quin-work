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
  PET_MENU_WIDTH,
  PET_POPUP_MAX_HEIGHT,
  PET_POPUP_MAX_WIDTH,
  PET_POPUP_MIN_HEIGHT,
  PET_POPUP_MIN_WIDTH,
  PET_TASK_ID_MAX_CHARS,
  type DesktopPetActionResult,
  type DesktopPetAvailability,
  type DesktopPetState,
  type DesktopPetTaskPopupState,
} from "@quin/shared";
import {
  PET_VISIBLE_ENVELOPE,
  clampWindowPosition,
  resolveAnchoredPanelPosition,
  resolvePetLayout,
  resolveVisibleRect,
  resolveWindowSize,
  type PetLayout,
} from "./desktopPetGeometry.js";
import {
  createHitTestController,
  type HitTestController,
} from "./desktopPetHitTest.js";
import { createDesktopPetMenuWindow } from "./desktopPetMenuWindow.js";
import { createDesktopPetStore } from "./desktopPetStore.js";
import { createDesktopPetTaskPopupWindow } from "./desktopPetTaskPopupWindow.js";
import {
  applyDesktopPetWindowShape,
  createDesktopPetWindow,
} from "./desktopPetWindow.js";
import { validateTaskPopupAnswer } from "./taskPopupAnswerValidation.js";
import {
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
  logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
  /** 打开/聚焦主窗口；未提供时使用临时兜底实现。 */
  openMainWindow?: () => void;
  /** 持久化「停用宠物」偏好；Task 11 前为可选，未提供时只影响当前会话。 */
  setEnabledPreference?: (enabled: boolean) => void;
  /** 返回主应用窗口（不含桌宠/气泡/菜单）；任务桥 IPC 据此校验来源。 */
  getMainWindows: () => BrowserWindow[];
  /** 启用态/会话可用性变化时通知主窗口刷新设置快照；可选，缺失时只影响当前进程。 */
  onStateChanged?: () => void;
}

/** 菜单/气泡与宠物可见区域之间的间距（屏幕像素）。 */
const PET_MENU_GAP = 8;
/** 气泡创建时的默认尺寸；真实尺寸由渲染层 ResizeObserver 上报后调整。 */
const POPUP_INITIAL_WIDTH = 356;
const POPUP_INITIAL_HEIGHT = 64;
/** 主窗口显隐轮询间隔：主窗口打开/最小化时气泡需要在 500ms 内跟随隐藏。 */
const POPUP_POLL_INTERVAL_MS = 500;
/** 交互动作 requestId 长度上限；只用于防异常输入，不影响正常请求。 */
const POPUP_REQUEST_ID_MAX_CHARS = 256;
/** 交互结果提示文案上限。 */
const POPUP_RESULT_MESSAGE_MAX_CHARS = 200;
/** 动画名只允许小写字母、数字与连字符，避免拼接热区路径时出现目录穿越。 */
const HITMAP_ANIMATION_PATTERN = /^[a-z0-9-]{1,64}$/u;
/** 帧号上限：远大于任何素材帧数，同时挡住异常输入。 */
const MAX_FRAME_INDEX = 10_000;

let runtime: DesktopPetRuntime | null = null;
// 当前存活的桌宠窗口引用；供主进程窗口筛选时排除桌宠窗口。
let activePetWindow: BrowserWindow | null = null;
// 当前存活的右键菜单窗口；同样不参与主窗口筛选。
let activeMenuWindow: BrowserWindow | null = null;
// 当前存活的任务气泡窗口；同样不参与主窗口筛选。
let activeTaskPopupWindow: BrowserWindow | null = null;

/** 获取当前桌宠运行时；未注册时为 null。 */
export function getDesktopPetRuntime(): DesktopPetRuntime | null {
  return runtime;
}

/** 获取当前桌宠窗口；未创建或已销毁时为 null。 */
export function getDesktopPetWindow(): BrowserWindow | null {
  return activePetWindow;
}

/** 获取当前桌宠右键菜单窗口；未打开或已销毁时为 null。 */
export function getDesktopPetMenuWindow(): BrowserWindow | null {
  return activeMenuWindow;
}

/** 获取当前任务气泡窗口；未创建或已销毁时为 null。 */
export function getDesktopPetTaskPopupWindow(): BrowserWindow | null {
  return activeTaskPopupWindow;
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
  let menuWindow: BrowserWindow | null = null;
  let popupWindow: BrowserWindow | null = null;
  let hitTestController: HitTestController | null = null;
  // 窗口代际：destroy() 的 closed 事件可能异步到达，防止旧窗口的回调清掉新窗口引用。
  let petGeneration = 0;
  let menuGeneration = 0;
  let popupGeneration = 0;
  // 气泡页面是否已加载完成；未完成前发送状态会丢失。
  let popupReady = false;
  let enabled = deps.initialEnabled;
  // 透明/穿透能力探测（最小实现）：
  // - Wayland 下 Electron 的透明窗口与 setIgnoreMouseEvents 逐像素穿透不可靠，
  //   按规格本次会话停用（不创建窗口，不写偏好）；
  // - X11 假设合成器可用，真机验收。
  // 非 Linux 平台恒支持。
  const supported = process.platform !== "linux" || !process.env.WAYLAND_DISPLAY;
  // 「隐藏直到重启」只影响当前会话，不写入设置。
  let sessionHidden = false;
  // 本会话因崩溃/素材错误/窗口异常关闭或平台能力不足而停用：不写偏好，重启应用后恢复。
  let sessionDisabled = !supported;
  // 拖拽起始时指针相对窗口原点的偏移，避免窗口跳到指针左上角。
  let dragOffset: { x: number; y: number } | null = null;
  let dragging = false;
  // 当前显示器对应的宠物布局；显示器变化时重新解析并钳制窗口。
  let currentLayout: PetLayout = resolvePetLayout(screen.getPrimaryDisplay().workArea.height);
  // 任务聚合状态：跨窗口合并后作为宠物 task 动画的唯一事实来源。
  const taskBridgeState = createTaskBridgeState();
  // 状态代际：每次广播递增，供气泡/渲染页丢弃过期事件。
  let stateGeneration = 0;
  // 渲染层上报代际的水位：页面每次（重新）加载后从 0 重新计数，因此重建/重载时归零。
  let lastRendererGeneration = 0;
  // 已监听 destroyed 的发送方；清理函数用于 dispose 时解除订阅。
  const watchedSenders = new Map<number, () => void>();

  /** 热区素材根目录：开发态读 renderer/public，生产态读 Vite 产物。 */
  const resolveAssetsDir = () =>
    app.isPackaged
      ? join(import.meta.dirname, "../renderer/desktop-pet")
      : join(import.meta.dirname, "../../src/renderer/public/desktop-pet");

  // ---- 任务气泡窗口 ----

  /** 向气泡窗口推送任务事实；页面未加载完成时跳过，did-finish-load 会补发。 */
  const emitPopup = () => {
    const popup = popupWindow;
    if (!popup || popup.isDestroyed() || !popupReady) return;
    const state: DesktopPetTaskPopupState = { tasks: taskBridgeState.tasks };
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

  /** 气泡显示条件：有任务、宠物存在、菜单未打开、无可见主窗口。 */
  const shouldShowPopup = (): boolean => {
    if (!enabled || sessionHidden) return false;
    if (!petWindow || petWindow.isDestroyed()) return false;
    if (menuWindow && !menuWindow.isDestroyed()) return false;
    if (taskBridgeState.tasks.length === 0) return false;
    return !isMainWindowVisible();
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
    popupGeneration += 1;
    if (popup && !popup.isDestroyed()) popup.destroy();
  };

  /** 合并快照后统一发布：宠物动画状态、气泡任务事实与显隐一起更新。 */
  const publishTaskState = () => {
    emitState();
    emitPopup();
    refreshPopupVisibility();
  };

  const closeMenu = () => {
    const menu = menuWindow;
    const hadMenu = Boolean(menu);
    menuWindow = null;
    activeMenuWindow = null;
    menuGeneration += 1;
    if (menu && !menu.isDestroyed()) menu.destroy();
    // 菜单关闭后气泡可能有资格重新出现（打开菜单时被隐藏）。
    if (hadMenu) refreshPopupVisibility();
  };

  let redrawTimer: ReturnType<typeof setInterval> | null = null;

  const destroy = () => {
    const win = petWindow;
    petWindow = null;
    activePetWindow = null;
    petGeneration += 1;
    dragOffset = null;
    dragging = false;
    if (redrawTimer) {
      clearInterval(redrawTimer);
      redrawTimer = null;
    }
    hitTestController?.dispose();
    hitTestController = null;
    // 气泡没有独立宿主，宠物销毁时必须一并销毁，避免留下无锚点的浮窗。
    destroyPopup();
    closeMenu();
    if (win && !win.isDestroyed()) win.destroy();
  };

  /**
   * 本次会话停用：销毁宠物/气泡/菜单三窗口并广播状态，绝不写入偏好。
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
   * 渲染页只消费 taskRunningCount / taskCompletionToken；baseMode 由 Task 11 接管。
   */
  const emitState = () => {
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    const state: DesktopPetState = {
      generation: ++stateGeneration,
      baseMode: "idle",
      taskRunningCount: runningCount(taskBridgeState.tasks),
      taskCompletionToken: taskBridgeState.completionToken,
      // 引导完成态以磁盘存储为唯一事实来源；重载页面后不会重复播放 intro。
      introCompleted: store.get().introCompleted,
    };
    win.webContents.send(DesktopPetChannels.State, state);
  };

  /**
   * 显示器移除或分辨率变化后：按窗口所在显示器重新解析布局，
   * 更新窗口尺寸，并把可见包络钳制回工作区。
   */
  const refreshLayoutForDisplay = () => {
    const display = screen.getPrimaryDisplay();
    const targetDisplay =
      petWindow && !petWindow.isDestroyed()
        ? screen.getDisplayMatching(petWindow.getBounds())
        : display;
    currentLayout = resolvePetLayout(targetDisplay.workArea.height);
    if (!petWindow || petWindow.isDestroyed()) return;
    const size = resolveWindowSize(targetDisplay.workArea.height);
    const bounds = petWindow.getBounds();
    const next = clampWindowPosition(
      { ...bounds, ...size },
      targetDisplay.workArea,
      currentLayout,
      PET_VISIBLE_ENVELOPE,
    );
    petWindow.setBounds({ ...next, ...size });
    // 布局变化后重新裁剪窗口形状，保持可见包络外的透明区域不参与合成。
    applyDesktopPetWindowShape(
      petWindow,
      currentLayout,
      PET_VISIBLE_ENVELOPE,
      deps.logger,
    );
    // 宠物布局随显示器变化后，气泡需要重新贴靠新的可见区域。
    positionPopup();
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

  const create = () => {
    if (!enabled || sessionDisabled || sessionHidden || petWindow) return;
    // 新页面从 generation 0 重新计时；不清零会让新页面的上报被旧水位拒绝。
    lastRendererGeneration = 0;
    const bounds = store.get().bounds;
    // 持久化边界记录了上次所在显示器：按该显示器解析布局并定位；
    // 显示器已移除时回退主显示器。窗口尺寸由 createDesktopPetWindow 按 layout 计算。
    const display =
      bounds?.displayId !== undefined
        ? screen.getAllDisplays().find((item) => item.id === bounds.displayId) ??
          screen.getPrimaryDisplay()
        : screen.getPrimaryDisplay();
    currentLayout = resolvePetLayout(display.workArea.height);
    const generation = ++petGeneration;
    const win = createDesktopPetWindow({
      preloadPath: deps.preloadPath,
      iconPath: deps.iconPath,
      envelope: PET_VISIBLE_ENVELOPE,
      layout: currentLayout,
      initialBounds: bounds,
      logger: deps.logger,
      onClosed: () => {
        // 旧窗口的 closed 可能晚于新窗口创建到达，代际不一致时直接忽略。
        if (petGeneration !== generation) return;
        // 主动 destroy 会先推进 petGeneration 并清空引用，能走到这里的都是异常关闭：
        // 渲染进程崩溃、加载失败或系统强制关窗，统一按「本次会话停用」处理。
        hitTestController?.dispose();
        hitTestController = null;
        dragOffset = null;
        dragging = false;
        // 宠物关闭时一并清理右键菜单，避免留下没有宿主的孤儿窗口。
        closeMenu();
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
    });

    // 透明窗口在 WebP 动画切换时可能残留上一帧的少量像素（尤其低 alpha 粒子），
    // 表现为宠物周围的小暗块。定时强制重绘可清除 DWM 合成残影。
    if (redrawTimer) clearInterval(redrawTimer);
    redrawTimer = setInterval(() => {
      if (win.isDestroyed() || !win.isVisible()) return;
      win.webContents.invalidate();
    }, 300);

    // 热区控制器跟随窗口生命周期重建；getLayout 每帧读取最新布局。
    hitTestController = createHitTestController({
      getWindow: () => petWindow,
      getLayout: () => currentLayout,
      assetsDir: resolveAssetsDir(),
      logger: deps.logger,
    });

    win.on("moved", () => {
      if (!win || win.isDestroyed()) return;
      // 拖拽期间窗口会被高频 setPosition：中间位置没有持久化价值，
      // 且逐帧同步写盘会阻塞主进程；结束拖拽时统一钳制并持久化。
      if (dragging) return;
      persistBounds(win);
      // 宠物被系统或其他逻辑移动后，气泡跟随锚点。
      positionPopup();
    });

    // 宠物创建/重建后按现有任务与主窗口状态恢复气泡。
    refreshPopupVisibility();
  };

  // ---- 渲染层 IPC ----

  /** 渲染层上报当前动画/帧号，供热区轮询查逐帧命中矩形。 */
  const onFrameHitTest = (event: IpcMainEvent, payload: unknown) => {
    const win = petWindow;
    if (!win || win.isDestroyed() || event.sender !== win.webContents) return;
    if (!payload || typeof payload !== "object") return;
    const { animation, frameIndex } = payload as {
      animation?: unknown;
      frameIndex?: unknown;
    };
    if (typeof animation !== "string" || !HITMAP_ANIMATION_PATTERN.test(animation)) return;
    if (
      typeof frameIndex !== "number" ||
      !Number.isInteger(frameIndex) ||
      frameIndex < 0 ||
      frameIndex > MAX_FRAME_INDEX
    ) {
      return;
    }
    hitTestController?.updateFrame(animation, frameIndex);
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
      return;
    }

    if (phase === "end") {
      dragOffset = null;
      dragging = false;
      hitTestController?.setDragging(false);
      if (petWindow && !petWindow.isDestroyed()) {
        const bounds = petWindow.getBounds();
        const display = screen.getDisplayMatching(bounds);
        // 跨屏拖拽后按新显示器重新解析布局；尺寸变化时同步缩放窗口。
        const nextLayout = resolvePetLayout(display.workArea.height);
        const layoutChanged = nextLayout.windowSize !== currentLayout.windowSize;
        currentLayout = nextLayout;
        if (layoutChanged) {
          const size = resolveWindowSize(display.workArea.height);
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
        // 布局可能变化（缩放/边距），重新裁剪窗口形状。
        applyDesktopPetWindowShape(
          petWindow,
          currentLayout,
          PET_VISIBLE_ENVELOPE,
          deps.logger,
        );
      }
      // moved 事件在拖拽期间被跳过，这里补一次钳制与持久化（使用最新布局）。
      clampAndPersist();
      // 拖拽结束后气泡重新贴靠宠物可见区域。
      positionPopup();
      return;
    }
  };

  /** 右键打开菜单：按宠物可见区域（而非整个透明窗口）定位。 */
  const onOpenMenu = (event: IpcMainEvent) => {
    const win = petWindow;
    if (!win || win.isDestroyed() || event.sender !== win.webContents) return;
    // 重复右键时关闭旧菜单，按最新位置重建。
    closeMenu();
    const visible = resolveVisibleRect(
      win.getBounds(),
      currentLayout,
      PET_VISIBLE_ENVELOPE,
    );
    const display = screen.getDisplayMatching(visible);
    const position = resolveAnchoredPanelPosition(
      visible,
      { width: PET_MENU_WIDTH, height: PET_MENU_HEIGHT },
      display.workArea,
      PET_MENU_GAP,
    );
    const generation = ++menuGeneration;
    const created = createDesktopPetMenuWindow({
      preloadPath: deps.preloadPath,
      parent: win,
      position,
      logger: deps.logger,
      onClosed: () => {
        // 同上：旧菜单窗口的关闭回调不能影响刚重建的新菜单。
        if (menuGeneration !== generation) return;
        menuWindow = null;
        activeMenuWindow = null;
        // 菜单关闭（blur / Esc）后恢复气泡显隐判断。
        refreshPopupVisibility();
      },
    });
    menuWindow = created;
    activeMenuWindow = created;
    // 菜单打开期间气泡让位，避免两个浮层重叠。
    refreshPopupVisibility();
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
        win !== menuWindow &&
        win !== popupWindow,
    );
    target?.show();
    target?.focus();
  };

  /** 菜单项动作：仅接受当前菜单窗口发来的合法动作。 */
  const onMenuAction = (event: IpcMainEvent, action: unknown) => {
    const menu = menuWindow;
    if (!menu || menu.isDestroyed() || event.sender !== menu.webContents) return;
    if (
      action !== "open" &&
      action !== "hide" &&
      action !== "disable" &&
      action !== "dismiss"
    ) {
      return;
    }
    // 所有动作都先关闭菜单，避免菜单残留在已销毁的宠物旁边。
    closeMenu();

    if (action === "open") {
      openMainWindow();
      return;
    }

    if (action === "hide") {
      // 仅本会话隐藏，不改设置；下次启动仍按 desktopPetEnabled 显示。
      sessionHidden = true;
      destroy();
      deps.onStateChanged?.();
      return;
    }

    if (action === "disable") {
      // 持久化偏好（调用方会同步回 setEnabled(false)）；这里立即销毁窗口保证响应。
      deps.setEnabledPreference?.(false);
      enabled = false;
      sessionHidden = false;
      destroy();
      deps.onStateChanged?.();
    }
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
    deps.logger.info("[desktop-pet] walk started");
  };

  const onWalkEnded = (event: IpcMainEvent, payload: unknown) => {
    if (!isFromPetWindow(event) || !acceptRendererGeneration(payload)) return;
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

  const onSleepEnded = (event: IpcMainInvokeEvent, payload: unknown): boolean =>
    isFromPetWindow(event) && acceptRendererGeneration(payload);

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

  /** 气泡/菜单跟随主窗口主题；主进程只保存最近一次主窗口同步的值。 */
  let currentPetTheme: "light" | "dark" = "dark";
  const onSyncTheme = (event: IpcMainEvent, theme: unknown) => {
    if (!isMainSender(event) || (theme !== "light" && theme !== "dark")) return;
    currentPetTheme = theme;
    for (const win of [menuWindow, popupWindow]) {
      if (win && !win.isDestroyed()) {
        win.webContents.send(DesktopPetChannels.ThemeChanged, theme);
      }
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
  ipcMain.on(DesktopPetChannels.MenuAction, onMenuAction);
  ipcMain.on(DesktopPetChannels.CompleteIntro, onCompleteIntro);
  ipcMain.on(DesktopPetChannels.IntroStarted, onIntroStarted);
  ipcMain.on(DesktopPetChannels.WalkStarted, onWalkStarted);
  ipcMain.on(DesktopPetChannels.WalkEnded, onWalkEnded);
  ipcMain.on(DesktopPetChannels.AssetError, onAssetError);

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
    const win = petWindow;
    if (!win || win.isDestroyed()) return;
    // 旧页面的 generation 水位作废；新页面从 0 重新计数。
    lastRendererGeneration = 0;
    stateGeneration += 1;
    win.reload();
  };
  const onPowerSuspend = () => reloadAfterPowerEvent("suspend");
  const onPowerResume = () => reloadAfterPowerEvent("resume");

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
        // 一次性销毁宠物、气泡与菜单三个窗口。
        destroy();
      }
      deps.onStateChanged?.();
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
      screen.removeListener("display-removed", refreshLayoutForDisplay);
      screen.removeListener("display-metrics-changed", refreshLayoutForDisplay);
      ipcMain.removeListener(DesktopPetChannels.FrameHitTest, onFrameHitTest);
      ipcMain.removeListener(DesktopPetChannels.Drag, onDrag);
      ipcMain.removeListener(DesktopPetChannels.OpenMenu, onOpenMenu);
      ipcMain.removeListener(DesktopPetChannels.MenuAction, onMenuAction);
      ipcMain.removeListener(DesktopPetChannels.CompleteIntro, onCompleteIntro);
      ipcMain.removeListener(DesktopPetChannels.IntroStarted, onIntroStarted);
      ipcMain.removeListener(DesktopPetChannels.WalkStarted, onWalkStarted);
      ipcMain.removeListener(DesktopPetChannels.WalkEnded, onWalkEnded);
      ipcMain.removeListener(DesktopPetChannels.AssetError, onAssetError);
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
      destroy();
      runtime = null;
    },
  };
  runtime = instance;
  // 退出应用（托盘退出 / Cmd+Q）时主动销毁桌宠窗口：
  // 窗口 close 事件会 preventDefault 阻止关闭，而 destroy 不触发 close，可安全退出。
  app.on("before-quit", onBeforeQuit);
  screen.on("display-removed", refreshLayoutForDisplay);
  screen.on("display-metrics-changed", refreshLayoutForDisplay);
  powerMonitor.on("suspend", onPowerSuspend);
  powerMonitor.on("resume", onPowerResume);
  create();
  return instance;
}
