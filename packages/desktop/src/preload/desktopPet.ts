import { contextBridge, ipcRenderer } from "electron";
import {
  DesktopPetChannels,
  type DesktopPetActionResult,
  type DesktopPetIdleTrigger,
  type DesktopPetMenuAction,
  type DesktopPetMenuOpenedPayload,
  type DesktopPetState,
  type DesktopPetTaskPopupState,
  type DesktopPetTheme,
  type DesktopPetWalkDirection,
  type DesktopPetWalkDirectionPayload,
} from "@quin/shared";

/** 订阅主进程单向事件，返回取消订阅函数（组件卸载时必须调用）。 */
function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

/**
 * 气泡任务状态可能在 React effect 订阅前由主进程补发（did-finish-load）。
 * preload 在页面脚本之前运行，这里缓存最近一份状态，订阅时立即补投递，
 * 避免气泡首帧因为错过广播而保持空白。
 */
let latestTaskPopupState: DesktopPetTaskPopupState | null = null;
ipcRenderer.on(
  DesktopPetChannels.TaskPopupState,
  (_event: Electron.IpcRendererEvent, state: DesktopPetTaskPopupState) => {
    latestTaskPopupState = state;
  },
);

/**
 * 宠物页状态同样可能在页面脚本订阅前由主进程补发（did-finish-load）。
 * PetStage 需要先 await getBootState() 才能创建状态机并订阅，
 * 这段等待期里到达的状态若只广播一次就会永久丢失；这里缓存最新一份并在订阅时补投。
 */
let latestState: DesktopPetState | null = null;
const stateCallbacks = new Set<(state: DesktopPetState) => void>();
ipcRenderer.on(
  DesktopPetChannels.State,
  (_event: Electron.IpcRendererEvent, state: DesktopPetState) => {
    latestState = state;
    for (const callback of stateCallbacks) callback(state);
  },
);

/**
 * 视线格同样可能早于 React 订阅到达（主进程 50ms 轮询先于页面脚本）。
 * 缓存最近一次档位，订阅时立即补投，避免首帧视线丢失。
 * undefined 表示主进程尚未下发过（区别于 null 的回落到正面）。
 */
type LookCell = { row: number; col: number };
let latestLookCell: LookCell | null | undefined;
const lookCallbacks = new Set<(cell: LookCell | null) => void>();
ipcRenderer.on(
  DesktopPetChannels.LookDirection,
  (_event: Electron.IpcRendererEvent, cell: LookCell | null) => {
    latestLookCell = cell;
    for (const callback of lookCallbacks) callback(cell);
  },
);

/**
 * 菜单「已打开」通知可能早于 React effect 订阅到达（常驻菜单页在启动时加载）。
 * 缓存最近一次载荷，订阅时补投，保证勿扰文案不会停留在初始值。
 */
let latestMenuOpened: DesktopPetMenuOpenedPayload | null = null;
const menuOpenedCallbacks = new Set<(payload: DesktopPetMenuOpenedPayload) => void>();
ipcRenderer.on(
  DesktopPetChannels.MenuOpened,
  (_event: Electron.IpcRendererEvent, payload: DesktopPetMenuOpenedPayload) => {
    latestMenuOpened = payload;
    for (const callback of menuOpenedCallbacks) callback(payload);
  },
);

/**
 * 桌宠渲染页可用的桥接 API。
 * 只暴露桌宠频道，避免复用主窗口 preload 带来不必要的权限面。
 */
const api = {
  // ---- 主进程 → 渲染页广播 ----
  onState: (callback: (state: DesktopPetState) => void) => {
    stateCallbacks.add(callback);
    // 订阅晚于 did-finish-load 补发时，立即回放缓存状态，避免错过任务事实。
    if (latestState) callback(latestState);
    return () => {
      stateCallbacks.delete(callback);
    };
  },
  onTaskPopupState: (callback: (state: DesktopPetTaskPopupState) => void) => {
    if (latestTaskPopupState) callback(latestTaskPopupState);
    return subscribe(DesktopPetChannels.TaskPopupState, callback);
  },
  onTaskPopupActionResult: (callback: (result: DesktopPetActionResult) => void) =>
    subscribe(DesktopPetChannels.TaskPopupActionResult, callback),
  onTaskAction: (callback: (action: unknown) => void) =>
    subscribe(DesktopPetChannels.TaskAction, callback),
  onThemeChanged: (callback: (theme: DesktopPetTheme) => void) =>
    subscribe(DesktopPetChannels.ThemeChanged, callback),
  /** 订阅菜单打开通知（刷新勿扰文案）；常驻页面订阅晚于广播时回放缓存。 */
  onMenuOpened: (callback: (payload: DesktopPetMenuOpenedPayload) => void) => {
    menuOpenedCallbacks.add(callback);
    if (latestMenuOpened) callback(latestMenuOpened);
    return () => {
      menuOpenedCallbacks.delete(callback);
    };
  },
  /** 订阅主进程下发的视线格；null 表示光标处于死区或窗口外。 */
  onLookDirection: (callback: (cell: { row: number; col: number } | null) => void) => {
    lookCallbacks.add(callback);
    // 订阅晚于首轮询时回放缓存档位，保证页面加载后立刻对齐视线。
    if (latestLookCell !== undefined) callback(latestLookCell);
    return () => {
      lookCallbacks.delete(callback);
    };
  },
  /** 订阅走动中的边界反向通知；只有方向变化时才会下发。 */
  onWalkDirectionChanged: (
    callback: (payload: DesktopPetWalkDirectionPayload) => void,
  ) => subscribe(DesktopPetChannels.WalkDirectionChanged, callback),
  /** 订阅「走动被拒绝/终止」通知：渲染层收到后回到站立 idle。 */
  onWalkRejected: (callback: () => void) =>
    subscribe<unknown>(DesktopPetChannels.WalkRejected, () => callback()),
  /** 订阅系统级空闲触发：walk 带方向，sleep 无方向。 */
  onIdleTrigger: (callback: (trigger: DesktopPetIdleTrigger) => void) =>
    subscribe<DesktopPetIdleTrigger>(DesktopPetChannels.IdleTrigger, callback),
  /** 上报一次用户与宠物的交互，主进程据此重置系统级空闲基线。 */
  reportActivity: () => ipcRenderer.send(DesktopPetChannels.ReportActivity),
  getTheme: (): Promise<DesktopPetTheme> =>
    ipcRenderer.invoke(DesktopPetChannels.GetTheme),

  // ---- 渲染页 → 主进程单向上报 ----
  completeIntro: (generation: number, skipped: boolean) =>
    ipcRenderer.send(DesktopPetChannels.CompleteIntro, { generation, skipped }),
  introStarted: (generation: number) =>
    ipcRenderer.send(DesktopPetChannels.IntroStarted, { generation }),
  walkStarted: (generation: number, direction: DesktopPetWalkDirection) =>
    ipcRenderer.send(DesktopPetChannels.WalkStarted, { generation, direction }),
  walkEnded: (generation: number) =>
    ipcRenderer.send(DesktopPetChannels.WalkEnded, { generation }),
  hitTestCell: (row: number, col: number) =>
    ipcRenderer.send(DesktopPetChannels.FrameHitTest, { row, col }),
  requestRedraw: () => ipcRenderer.send(DesktopPetChannels.RequestRedraw),
  drag: (phase: "start" | "move" | "end", point?: { x: number; y: number }) =>
    ipcRenderer.send(DesktopPetChannels.Drag, { phase, point }),
  openMenu: () => ipcRenderer.send(DesktopPetChannels.OpenMenu),
  /** 菜单页 Esc / 内部关闭请求。 */
  dismissMenu: () => ipcRenderer.send(DesktopPetChannels.DismissMenu),
  /** 菜单项点击：只发送白名单动作，校验由主进程兜底。 */
  menuAction: (action: DesktopPetMenuAction) =>
    ipcRenderer.send(DesktopPetChannels.MenuAction, action),
  /** 菜单卡片 ResizeObserver 上报（含 12px 透明槽）。 */
  menuResize: (width: number, height: number) =>
    ipcRenderer.send(DesktopPetChannels.MenuResize, { width, height }),
  taskPopupResize: (width: number, height: number) =>
    ipcRenderer.send(DesktopPetChannels.TaskPopupResize, { width, height }),
  taskPopupDismiss: (threadId?: string) =>
    ipcRenderer.send(DesktopPetChannels.TaskPopupDismiss, threadId),
  taskPopupOpenMain: () => ipcRenderer.send(DesktopPetChannels.TaskPopupOpenMain),
  taskPopupAction: (action: unknown) =>
    ipcRenderer.send(DesktopPetChannels.TaskPopupAction, action),
  assetError: () => ipcRenderer.send(DesktopPetChannels.AssetError),

  // ---- 请求-响应 ----
  getBootState: (): Promise<{ introCompleted: boolean }> =>
    ipcRenderer.invoke(DesktopPetChannels.GetBootState),
  sleepPhase: (generation: number, phase: "start" | "loop" | "end"): Promise<boolean> =>
    ipcRenderer.invoke(DesktopPetChannels.SleepPhase, { generation, phase }),
  sleepEnded: (generation: number): Promise<boolean> =>
    ipcRenderer.invoke(DesktopPetChannels.SleepEnded, { generation }),
};

contextBridge.exposeInMainWorld("desktopPet", api);
export type DesktopPetBridge = typeof api;
