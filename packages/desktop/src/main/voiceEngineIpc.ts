import { BrowserWindow, ipcMain, type IpcMainInvokeEvent } from "electron";
import { join } from "node:path";
import { PlatformChannels, VOICE_ENGINE_MODELS, type VoiceEngineModel } from "@quin/shared";
import { VoiceEngineManager } from "./voiceEngine/engineManager.js";

/**
 * 本地语音引擎的 main 侧 IPC：状态 / 下载（进度广播）/ 删除 / 本地识别。
 *
 * 边界：只接受窗口主 frame 的调用（与数据目录迁移同一纪律）；引擎与模型落在数据目录下，
 * 运行库通过运行时下载获得，不随安装包。
 *
 * 引擎根目录默认 `<数据目录>/voice-engine`；设置里的 `voice.localTranscription.enginePath`
 * 是给「自己装了引擎」的高级用户的覆盖项，**每次调用时读取**，改完设置不需要重启。
 */
export interface VoiceEngineIpcHandle {
  /** 主进程内部（如启动器本地听写）直接调用同一引擎实例做转写。 */
  transcribeSamples: (
    samples: Float32Array,
    sampleRate?: number,
    model?: VoiceEngineModel,
  ) => Promise<string>;
}

export function registerVoiceEngineIpc(options: {
  resolveDataBaseDir: () => string;
  resolveEnginePath?: () => Promise<string | undefined>;
}): VoiceEngineIpcHandle {
  let manager: VoiceEngineManager | undefined;
  let managerRoot: string | undefined;

  const managerFor = async (): Promise<VoiceEngineManager> => {
    const configured = await options.resolveEnginePath?.();
    const rootDir = configured?.trim() || join(options.resolveDataBaseDir(), "voice-engine");
    if (!manager || managerRoot !== rootDir) {
      manager = new VoiceEngineManager({ rootDir });
      managerRoot = rootDir;
    }
    return manager;
  };

  const parseModel = (value: unknown): VoiceEngineModel => {
    if (typeof value === "string" && (VOICE_ENGINE_MODELS as readonly string[]).includes(value)) {
      return value as VoiceEngineModel;
    }
    throw new Error("Invalid voice engine model");
  };

  const senderWindow = (event: IpcMainInvokeEvent): BrowserWindow => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.webContents !== event.sender || event.senderFrame !== event.sender.mainFrame) {
      throw new Error("Voice engine requires a desktop window");
    }
    return win;
  };

  ipcMain.handle(PlatformChannels.VoiceEngineStatus, async (event, model: unknown) => {
    senderWindow(event);
    const target = model === undefined ? undefined : parseModel(model);
    return (await managerFor()).status(target);
  });

  ipcMain.handle(PlatformChannels.VoiceEngineDownload, async (event, model: unknown) => {
    const win = senderWindow(event);
    const parsed = parseModel(model);
    const engine = await managerFor();
    return engine.download(parsed, (progress) => {
      if (!win.isDestroyed()) {
        win.webContents.send(PlatformChannels.VoiceEngineProgress, progress);
      }
    });
  });

  ipcMain.handle(PlatformChannels.VoiceEngineEnsureSpeakerModel, async (event) => {
    const win = senderWindow(event);
    const engine = await managerFor();
    return engine.ensureSpeakerModel((progress) => {
      if (!win.isDestroyed()) {
        win.webContents.send(PlatformChannels.VoiceEngineProgress, progress);
      }
    });
  });

  ipcMain.handle(PlatformChannels.VoiceEngineRemove, async (event) => {
    senderWindow(event);
    return (await managerFor()).remove();
  });

  ipcMain.handle(PlatformChannels.VoiceEngineTranscribe, async (event, payload: unknown) => {
    senderWindow(event);
    const request = payload as {
      sampleRate?: unknown;
      samples?: unknown;
      model?: unknown;
    };
    if (typeof request.sampleRate !== "number" || !(request.samples instanceof Float32Array)) {
      throw new Error("Invalid voice engine request");
    }
    const model = request.model === undefined ? "sensevoice" : parseModel(request.model);
    const text = await (await managerFor()).transcribe(request.samples, request.sampleRate, model);
    return { text };
  });

  return {
    transcribeSamples: async (samples, sampleRate = 16_000, model = "sensevoice") => {
      return (await managerFor()).transcribe(samples, sampleRate, model);
    },
  };
}
