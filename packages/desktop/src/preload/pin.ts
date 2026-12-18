/**
 * 贴图窗口的 preload：暴露 `window.pinAPI`。
 * 贴图是主进程落盘的临时本地 HTML 页面，只能发送贴图动作（缩放/不透明度/点击穿透/菜单）并接收主进程命令。
 */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import {
  PlatformChannels,
  type ScreenshotPinActionRequest,
  type ScreenshotPinActionResult,
  type ScreenshotPinCommand,
} from "@quin/shared";

export interface PinBridge {
  send: (request: ScreenshotPinActionRequest) => Promise<ScreenshotPinActionResult>;
  onCommand: (callback: (command: ScreenshotPinCommand) => void) => () => void;
}

const pinAPI: PinBridge = {
  send: (request) =>
    ipcRenderer.invoke(
      PlatformChannels.ScreenshotPinAction,
      request,
    ) as Promise<ScreenshotPinActionResult>,
  onCommand: (callback) => {
    const handler = (_event: IpcRendererEvent, command: ScreenshotPinCommand) => callback(command);
    ipcRenderer.on(PlatformChannels.ScreenshotPinCommand, handler);
    return () => ipcRenderer.removeListener(PlatformChannels.ScreenshotPinCommand, handler);
  },
};

contextBridge.exposeInMainWorld("pinAPI", pinAPI);
