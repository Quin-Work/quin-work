/**
 * 全局热键的 Electron 胶水层（PRD-Quin-Work.md FR-14.14 ③）。
 *
 * 只有这一层碰 `globalShortcut`：注册规则、幂等边界与三类结果的判定全在
 * `voiceGlobalHotkeyController.ts`（不依赖 Electron，可单测）。这里负责三件事：
 * - 把 IPC 请求（注册 / 注销 / 查询）翻译成控制器调用，并把 webContents id 作为持有者；
 * - 触发事件投递给**持有注册的那个窗口**——不是"聚焦窗口"，因为热键的价值恰恰在未聚焦时；
 * - 窗口销毁 / 进程退出时释放，不留"按键被吞但没人接"的系统级注册。
 */

import { globalShortcut, ipcMain, webContents } from "electron";
import {
  PlatformChannels,
  type VoiceGlobalHotkeyRegistration,
  type VoiceGlobalHotkeyTriggeredPayload,
} from "@quin/shared";
import {
  createVoiceGlobalHotkeyController,
  type VoiceGlobalHotkeyController,
  type VoiceGlobalHotkeyRegistry,
} from "./voiceGlobalHotkeyController.js";
import type { GlobalHotkeyArbitrator } from "./launcherHotkeyArbitrator.js";

export interface DesktopVoiceGlobalHotkeyOptions {
  logger: {
    info: (message: string, meta?: Record<string, unknown>) => void;
    warn: (message: string, meta?: Record<string, unknown>) => void;
  };
  /** 统一热键仲裁器：与启动器/截图/录屏热键共用同一注册表，冲突时明确返回不可用。 */
  arbitrator?: GlobalHotkeyArbitrator;
}

export interface DesktopVoiceGlobalHotkeyHandle {
  controller: VoiceGlobalHotkeyController;
  /** 进程退出时调用：放开持有的全局热键。 */
  dispose: () => void;
}

export function registerDesktopVoiceGlobalHotkeyIpc(
  options: DesktopVoiceGlobalHotkeyOptions,
): DesktopVoiceGlobalHotkeyHandle {
  const { logger } = options;
  /** 已挂过销毁监听的 webContents：重复注册请求不该叠监听。 */
  const watchedOwners = new Set<number>();

  const arbitrator = options.arbitrator;
  const registry: VoiceGlobalHotkeyRegistry = arbitrator
    ? {
        register: (accelerator, onTriggered) =>
          arbitrator.register("voice", accelerator, { trigger: onTriggered }).ok,
        unregister: (accelerator) => {
          arbitrator.unregister("voice", accelerator);
        },
        unregisterAll: () => {
          arbitrator.releaseOwner("voice");
        },
      }
    : {
        register: (accelerator, onTriggered) => globalShortcut.register(accelerator, onTriggered),
        unregister: (accelerator) => globalShortcut.unregister(accelerator),
        unregisterAll: () => globalShortcut.unregisterAll(),
      };

  const controller = createVoiceGlobalHotkeyController({
    registry,
    deliverTrigger: (webContentsId, accelerator) => {
      const target = webContents.fromId(webContentsId);
      if (!target || target.isDestroyed()) {
        return false;
      }
      const payload: VoiceGlobalHotkeyTriggeredPayload = { accelerator };
      target.send(PlatformChannels.VoiceHotkeyTriggered, payload);
      return true;
    },
    logger,
  });

  function watchOwnerCleanup(webContentsId: number): void {
    if (watchedOwners.has(webContentsId)) return;
    const owner = webContents.fromId(webContentsId);
    if (!owner) return;
    watchedOwners.add(webContentsId);
    owner.once("destroyed", () => {
      watchedOwners.delete(webContentsId);
      // 窗口关掉时 renderer 侧不会再发注销（React cleanup 不保证跑），main 必须自己收口。
      controller.releaseOwner(webContentsId);
    });
  }

  ipcMain.handle(PlatformChannels.SetVoiceGlobalHotkey, (event, payload: unknown) => {
    const raw = (payload as { accelerator?: unknown } | null | undefined)?.accelerator;
    if (raw !== undefined && typeof raw !== "string") {
      logger.warn("[voice-hotkey] 非法注册载荷", { payload });
      return { status: "invalid", accelerator: "" } satisfies VoiceGlobalHotkeyRegistration;
    }
    watchOwnerCleanup(event.sender.id);
    return controller.apply(raw, event.sender.id);
  });

  ipcMain.handle(PlatformChannels.GetVoiceGlobalHotkey, () => controller.current());

  return {
    controller,
    dispose: () => {
      controller.dispose();
    },
  };
}
