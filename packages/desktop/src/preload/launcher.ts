/**
 * 桌面启动器窗口的 preload（contextIsolation + 独立文件）。
 *
 * 只暴露 `window.launcherAPI`：启动器命令 + 内嵌拖拽截图共用的截图通道。
 * 通道常量一律取自 @quin/shared 的 PlatformChannels，不在这里写裸字符串。
 */
import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from "electron";
import {
  PlatformChannels,
  type LauncherAttachPayload,
  type LauncherDictationPayload,
  type LauncherListSlashCommandsPayload,
  type LauncherListSlashCommandsResult,
  type LauncherRelocatePayload,
  type LauncherRuntimeState,
  type LauncherSubmitTaskPayload,
  type LauncherSubmitTaskResult,
  type LauncherSummonPayload,
  type LauncherToastPayload,
  type LauncherTranscribeVoicePayload,
  type LauncherTranscribeVoiceResult,
  type LauncherWillHidePayload,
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

export interface LauncherCaptureAPI {
  rendererReady: () => Promise<void>;
  freeze: (request: { displayId?: number }) => Promise<ScreenshotFreezeResult>;
  save: (request: ScreenshotSaveRequest) => Promise<ScreenshotSaveResult>;
  saveAs: (request: ScreenshotSaveRequest) => Promise<ScreenshotSaveResult>;
  download: (request: ScreenshotSaveRequest) => Promise<ScreenshotSaveResult>;
  pin: (request: ScreenshotPinRequest) => Promise<ScreenshotPinResult>;
  ocr: (request: ScreenshotOCRRequest) => Promise<ScreenshotOcrResult>;
  cancel: () => Promise<void>;
  selectRegion: (request: { selection: ScreenshotRect }) => Promise<void>;
  scrollStart: (
    request: ScreenshotScrollCaptureStartRequest,
  ) => Promise<{ ok: boolean; error?: string }>;
  scrollStop: () => Promise<{ ok: boolean }>;
  onScrollFrame: (callback: (payload: ScreenshotScrollFramePayload) => void) => () => void;
  historyList: () => Promise<ScreenshotHistoryEntry[]>;
  historyPin: (id: string) => Promise<ScreenshotPinResult>;
  historyDelete: (id: string) => Promise<ScreenshotHistoryEntry[]>;
  openLauncherWithScreenshot?: (request: { png: Uint8Array }) => Promise<{ ok: boolean; error?: string }>;
  copyText: (text: string) => Promise<void>;
  /** 打开系统文件选择框挑选附件（复用平台通道）。 */
  pickFiles: () => Promise<string[]>;
  onCaptureStart: (callback: (payload: ScreenshotCaptureStartPayload) => void) => () => void;
  onScrollState: (callback: (payload: ScreenshotScrollStatePayload) => void) => () => void;
}

export interface LauncherBridge {
  rendererReady: () => Promise<void>;
  hide: (generation: number) => Promise<void>;
  relocateReady: () => Promise<void>;
  getState: () => Promise<LauncherRuntimeState>;
  submitTask: (payload: LauncherSubmitTaskPayload) => Promise<LauncherSubmitTaskResult>;
  listSlashCommands: (
    payload: LauncherListSlashCommandsPayload,
  ) => Promise<LauncherListSlashCommandsResult>;
  transcribeVoice: (
    payload: LauncherTranscribeVoicePayload,
  ) => Promise<LauncherTranscribeVoiceResult>;
  openTask: (target: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  markOnboardingSeen: () => Promise<void>;
  onSummon: (callback: (payload: LauncherSummonPayload) => void) => () => void;
  onWillHide: (callback: (payload: LauncherWillHidePayload) => void) => () => void;
  onRelocate: (callback: (payload: LauncherRelocatePayload) => void) => () => void;
  onResummon: (callback: () => void) => () => void;
  onToast: (callback: (payload: LauncherToastPayload) => void) => () => void;
  onDictation: (callback: (payload: LauncherDictationPayload) => void) => () => void;
  /** 独立截图「复制并回到启动器」时由主进程回填的附件。 */
  onAttach: (callback: (payload: LauncherAttachPayload) => void) => () => void;
  /** Renderer 拿到的 Web File → 真实本地路径（Electron 32+ 需经 preload 的 webUtils）。 */
  pathForFile: (file: File) => string | null;
  /** 启动器窗口内拖拽截图与独立截图共用同一套截图通道。 */
  capture: LauncherCaptureAPI;
}

const capture: LauncherCaptureAPI = {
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
  onCaptureStart: (callback) =>
    subscribe(PlatformChannels.ScreenshotCaptureStart, callback),
  onScrollState: (callback) => subscribe(PlatformChannels.ScreenshotScrollState, callback),
  copyText: async (text) => {
    await invoke(PlatformChannels.WriteClipboardText, { text });
  },
  pickFiles: () => invoke<string[]>(PlatformChannels.SelectFiles),
};

const launcherAPI: LauncherBridge = {
  rendererReady: () => invoke(PlatformChannels.LauncherRendererReady),
  hide: (generation) => invoke(PlatformChannels.LauncherHide, generation),
  relocateReady: () => invoke(PlatformChannels.LauncherRelocateReady),
  getState: () => invoke(PlatformChannels.LauncherGetState),
  submitTask: (payload) => invoke(PlatformChannels.LauncherSubmitTask, payload),
  listSlashCommands: (payload) => invoke(PlatformChannels.LauncherListSlashCommands, payload),
  transcribeVoice: (payload) => invoke(PlatformChannels.LauncherTranscribeVoice, payload),
  openTask: (target) => invoke(PlatformChannels.LauncherOpenTask, target),
  markOnboardingSeen: () => invoke(PlatformChannels.LauncherOnboardingSeen),
  onSummon: (callback) => subscribe(PlatformChannels.LauncherSummon, callback),
  onWillHide: (callback) => subscribe(PlatformChannels.LauncherWillHide, callback),
  onRelocate: (callback) => subscribe(PlatformChannels.LauncherRelocate, callback),
  onResummon: (callback) => {
    const listener = () => callback();
    ipcRenderer.on(PlatformChannels.LauncherResummon, listener);
    return () => ipcRenderer.removeListener(PlatformChannels.LauncherResummon, listener);
  },
  onToast: (callback) => subscribe(PlatformChannels.LauncherToast, callback),
  onDictation: (callback) => subscribe(PlatformChannels.LauncherDictation, callback),
  onAttach: (callback) => subscribe(PlatformChannels.LauncherAttach, callback),
  pathForFile: (file: File): string | null => {
    try {
      const path = webUtils.getPathForFile(file).trim();
      return path.length > 0 ? path : null;
    } catch {
      return null;
    }
  },
  capture,
};

contextBridge.exposeInMainWorld("launcherAPI", launcherAPI);
