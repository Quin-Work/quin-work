/**
 * 贴图管理窗口的 preload：暴露 `window.pinManagerAPI`。
 * 仅允许列出当前打开的贴图并对选中的贴图执行批量复制/保存/关闭/排序。
 */
import { contextBridge, ipcRenderer } from "electron";
import {
  PlatformChannels,
  type ScreenshotPinManagerActionRequest,
  type ScreenshotPinManagerActionResult,
  type ScreenshotPinManagerItem,
} from "@quin/shared";

export interface PinManagerBridge {
  list: () => Promise<ScreenshotPinManagerItem[]>;
  act: (request: ScreenshotPinManagerActionRequest) => Promise<ScreenshotPinManagerActionResult>;
}

const pinManagerAPI: PinManagerBridge = {
  list: () =>
    ipcRenderer.invoke(PlatformChannels.ScreenshotPinManagerList) as Promise<
      ScreenshotPinManagerItem[]
    >,
  act: (request) =>
    ipcRenderer.invoke(
      PlatformChannels.ScreenshotPinManagerAction,
      request,
    ) as Promise<ScreenshotPinManagerActionResult>,
};

contextBridge.exposeInMainWorld("pinManagerAPI", pinManagerAPI);
