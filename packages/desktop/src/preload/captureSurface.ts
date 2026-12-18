/**
 * 独立截图窗口（capture-surface.html）的 preload：暴露 `window.captureAPI`。
 * 与启动器窗口共用同一组 `quin:screenshot-*` 通道，主进程按窗口 webContents 白名单校验。
 */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import {
  PlatformChannels,
  type ScreenshotCaptureStartPayload,
  type ScreenshotFreezeResult,
  type ScreenshotHistoryEntry,
  type ScreenshotOCRRequest,
  type ScreenshotOcrResult,
  type ScreenshotPinRequest,
  type ScreenshotPinResult,
  type ScreenshotRect,
  type ScreenshotSaveRequest,
  type ScreenshotSaveResult,
  type ScreenshotScrollCaptureStartRequest,
  type ScreenshotScrollFramePayload,
  type ScreenshotScrollStatePayload,
} from "@quin/shared";

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, payload: T) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const invoke = <T>(channel: string, payload?: unknown): Promise<T> =>
  ipcRenderer.invoke(channel, payload) as Promise<T>;

export interface CaptureSurfaceBridge {
  rendererReady: () => Promise<void>;
  freeze: (request: { displayId?: number }) => Promise<ScreenshotFreezeResult>;
  save: (request: ScreenshotSaveRequest) => Promise<ScreenshotSaveResult>;
  saveAs: (request: ScreenshotSaveRequest) => Promise<ScreenshotSaveResult>;
  download: (request: ScreenshotSaveRequest) => Promise<ScreenshotSaveResult>;
  pin: (request: ScreenshotPinRequest) => Promise<ScreenshotPinResult>;
  ocr: (request: ScreenshotOCRRequest) => Promise<ScreenshotOcrResult>;
  cancel: () => Promise<void>;
  /** 区域录屏选区：把框选结果交给主进程并关闭选区窗口。 */
  selectRegion: (request: { selection: ScreenshotRect }) => Promise<void>;
  scrollStart: (
    request: ScreenshotScrollCaptureStartRequest,
  ) => Promise<{ ok: boolean; error?: string }>;
  scrollStop: () => Promise<{ ok: boolean }>;
  onScrollFrame: (callback: (payload: ScreenshotScrollFramePayload) => void) => () => void;
  historyList: () => Promise<ScreenshotHistoryEntry[]>;
  historyPin: (id: string) => Promise<ScreenshotPinResult>;
  historyDelete: (id: string) => Promise<ScreenshotHistoryEntry[]>;
  markOnboardingSeen: () => Promise<void>;
  /** 「复制并回到启动器」：把选区 PNG 带到启动器输入框作为附件。 */
  openLauncherWithScreenshot: (request: { png: Uint8Array }) => Promise<{ ok: boolean; error?: string }>;
  onCaptureStart: (callback: (payload: ScreenshotCaptureStartPayload) => void) => () => void;
  onScrollState: (callback: (payload: ScreenshotScrollStatePayload) => void) => () => void;
  copyText: (text: string) => Promise<void>;
}

const captureAPI: CaptureSurfaceBridge = {
  rendererReady: () => invoke(PlatformChannels.ScreenshotRendererReady),
  freeze: (request) => invoke(PlatformChannels.ScreenshotCaptureFreeze, request),
  save: (request) => invoke(PlatformChannels.ScreenshotSave, request),
  saveAs: (request) => invoke(PlatformChannels.ScreenshotSave, { ...request, saveAs: true }),
  download: (request) => invoke(PlatformChannels.ScreenshotDownload, request),
  pin: (request) => invoke(PlatformChannels.ScreenshotPin, request),
  ocr: (request) => invoke(PlatformChannels.ScreenshotOcr, request),
  cancel: () => invoke(PlatformChannels.ScreenshotCancel),
  selectRegion: (request) => invoke<void>(PlatformChannels.ScreenshotRegionSelected, request),
  scrollStart: (request) => invoke(PlatformChannels.ScreenshotScrollStart, request),
  scrollStop: () => invoke(PlatformChannels.ScreenshotScrollStop),
  onScrollFrame: (callback) => subscribe(PlatformChannels.ScreenshotScrollFrame, callback),
  historyList: () => invoke(PlatformChannels.ScreenshotHistoryList),
  historyPin: (id) => invoke(PlatformChannels.ScreenshotHistoryPin, { id }),
  historyDelete: (id) => invoke(PlatformChannels.ScreenshotHistoryDelete, { id }),
  markOnboardingSeen: () => invoke(PlatformChannels.ScreenshotOnboardingSeen),
  openLauncherWithScreenshot: (request) =>
    invoke(PlatformChannels.ScreenshotOpenLauncher, request),
  onCaptureStart: (callback) => subscribe(PlatformChannels.ScreenshotCaptureStart, callback),
  onScrollState: (callback) => subscribe(PlatformChannels.ScreenshotScrollState, callback),
  copyText: async (text) => {
    await invoke(PlatformChannels.WriteClipboardText, { text });
  },
};

contextBridge.exposeInMainWorld("captureAPI", captureAPI);
