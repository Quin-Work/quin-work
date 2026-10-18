import { contextBridge, ipcRenderer } from "electron";
import {
  DesktopPetChannels,
  type DesktopPetActionResult,
  type DesktopPetState,
  type DesktopPetTaskPopupState,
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
  onThemeChanged: (callback: (theme: "light" | "dark") => void) =>
    subscribe(DesktopPetChannels.ThemeChanged, callback),
  getTheme: (): Promise<"light" | "dark"> =>
    ipcRenderer.invoke(DesktopPetChannels.GetTheme),

  // ---- 渲染页 → 主进程单向上报 ----
  completeIntro: (generation: number, skipped: boolean) =>
    ipcRenderer.send(DesktopPetChannels.CompleteIntro, { generation, skipped }),
  introStarted: (generation: number) =>
    ipcRenderer.send(DesktopPetChannels.IntroStarted, { generation }),
  walkStarted: (generation: number) =>
    ipcRenderer.send(DesktopPetChannels.WalkStarted, { generation }),
  walkEnded: (generation: number) =>
    ipcRenderer.send(DesktopPetChannels.WalkEnded, { generation }),
  hitTestFrame: (animation: string, frameIndex: number) =>
    ipcRenderer.send(DesktopPetChannels.FrameHitTest, { animation, frameIndex }),
  requestRedraw: () => ipcRenderer.send(DesktopPetChannels.RequestRedraw),
  drag: (phase: "start" | "move" | "end", point?: { x: number; y: number }) =>
    ipcRenderer.send(DesktopPetChannels.Drag, { phase, point }),
  openMenu: () => ipcRenderer.send(DesktopPetChannels.OpenMenu),
  menuAction: (action: "open" | "hide" | "disable" | "dismiss") =>
    ipcRenderer.send(DesktopPetChannels.MenuAction, action),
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
