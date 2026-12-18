/**
 * 桌面全局热键后端：优先使用平台原生键盘钩子 helper（down/up 两相 + 吞键），
 * helper 未构建或该加速键无法由 helper 表达时，回退 Electron globalShortcut（单击触发）。
 *
 * helper 协议见 `packages/desktop/native/*-keyboard-hook`：
 *   启动时传 --keycode/--vk/--keysym；stdout 每行输出 {"type":"down"} / {"type":"up"}。
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { app, globalShortcut } from "electron";
import { createElectronGlobalHotkeyBackend } from "./desktopLauncherService.js";
import type { HotkeyBackend, HotkeyHandlers } from "./launcherHotkeyArbitrator.js";

export interface DesktopHotkeyBackendLogger {
  info: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
}

function helperFileName(platform: NodeJS.Platform): string {
  return platform === "win32" ? "quin-keyboard-hook.exe" : "quin-keyboard-hook";
}

/** 解析平台键盘钩子 helper 路径（未构建时返回 null，回退 globalShortcut）。 */
export function resolveKeyboardHookHelperPath(platform: NodeJS.Platform = process.platform): string | null {
  const fileName = helperFileName(platform);
  const candidate = app.isPackaged
    ? join(process.resourcesPath, "keyboard-hook", fileName)
    : join(import.meta.dirname, "..", "..", "resources", "keyboard-hook", fileName);
  return existsSync(candidate) ? candidate : null;
}

const VK_MAP: Record<string, string> = {
  AltRight: "0xA5",
  AltLeft: "0xA4",
  F1: "0x70",
  F2: "0x71",
  F3: "0x72",
  F4: "0x73",
  F5: "0x74",
  F6: "0x75",
  F7: "0x76",
  F8: "0x77",
  F9: "0x78",
  F10: "0x79",
  F11: "0x7A",
  F12: "0x7B",
};

const MAC_KEYCODE_MAP: Record<string, string> = {
  AltRight: "61",
  AltLeft: "58",
  F1: "122",
  F2: "120",
  F3: "99",
  F4: "118",
  F5: "96",
  F6: "97",
  F7: "98",
  F8: "100",
  F9: "101",
  F10: "109",
  F11: "103",
  F12: "111",
};

const X11_KEYSYM_MAP: Record<string, string> = {
  AltRight: "0xffea",
  AltLeft: "0xffe9",
  F1: "0xffbe",
  F2: "0xffbf",
  F3: "0xffc0",
  F4: "0xffc1",
  F5: "0xffc2",
  F6: "0xffc3",
  F7: "0xffc4",
  F8: "0xffc5",
  F9: "0xffc6",
  F10: "0xffc7",
  F11: "0xffc8",
  F12: "0xffc9",
};

/**
 * Electron globalShortcut 不支持把单个修饰键（AltRight/AltLeft）当加速键；
 * 回退到 globalShortcut 时换成合法且不常用的组合键，避免 register 直接抛 TypeError。
 */
export function toGlobalShortcutAccelerator(accelerator: string): string {
  const trimmed = accelerator.trim();
  if (trimmed === "AltRight" || trimmed === "AltLeft") return "Alt+Shift";
  return trimmed;
}

/** 加速键 → helper 启动参数；组合键或未知键返回 null（走 globalShortcut）。 */
export function resolveHookHelperArgs(
  accelerator: string,
  platform: NodeJS.Platform = process.platform,
): string[] | null {
  const trimmed = accelerator.trim();
  if (!trimmed || trimmed.includes("+")) return null;
  if (platform === "win32") {
    const vk = VK_MAP[trimmed];
    // 吞键模式（参考 Kimi）：右 Alt 不传给前台应用，否则主窗口/其它输入框会收到
    // 这个按键，且按住 Alt 时的系统焦点行为会干扰启动器输入框聚焦。
    return vk ? ["--vk", vk] : null;
  }
  if (platform === "darwin") {
    const keycode = MAC_KEYCODE_MAP[trimmed];
    return keycode ? ["--keycode", keycode] : null;
  }
  if (platform === "linux") {
    const keysym = X11_KEYSYM_MAP[trimmed];
    return keysym ? ["--keysym", keysym] : null;
  }
  return null;
}

export function createDesktopHotkeyBackend(options: {
  logger: DesktopHotkeyBackendLogger;
}): HotkeyBackend & { dispose: () => void } {
  const fallback = createElectronGlobalHotkeyBackend();
  const children = new Map<string, ChildProcess>();
  const helperPath = resolveKeyboardHookHelperPath();

  const registerFallback = (accelerator: string, handlers: HotkeyHandlers): boolean => {
    const fallbackAccelerator = toGlobalShortcutAccelerator(accelerator);
    try {
      if (!fallback.register(fallbackAccelerator, handlers)) {
        options.logger.warn("[hotkey] globalShortcut.register failed", fallbackAccelerator);
        return false;
      }
      if (fallbackAccelerator !== accelerator) {
        options.logger.info("[hotkey] 回退到 globalShortcut 组合键", {
          accelerator,
          fallbackAccelerator,
        });
      }
      return true;
    } catch (error) {
      options.logger.warn("[hotkey] globalShortcut.register threw", fallbackAccelerator, error);
      return false;
    }
  };

  const disposeAll = () => {
    for (const child of children.values()) {
      try {
        child.kill();
      } catch {
        // 清理失败由进程退出回收。
      }
    }
    children.clear();
  };
  app.once("will-quit", disposeAll);

  return {
    register(accelerator, handlers) {
      const args = helperPath ? resolveHookHelperArgs(accelerator) : null;
      if (!helperPath || !args) return registerFallback(accelerator, handlers);
      try {
        // 让 helper 在右 Alt 按下时把前台切换权限授予 Electron 主进程
        // （Windows 前台锁：只有收到最近输入事件的进程能 SetForegroundWindow）。
        const spawnArgs = [...args, "--allow-foreground", String(process.pid)];
        const child = spawn(helperPath, spawnArgs, {
          windowsHide: true,
          stdio: ["ignore", "pipe", "pipe"],
        });
        let exited = false;
        let buffered = "";
        child.stdout?.on("data", (chunk: Buffer) => {
          buffered += chunk.toString("utf8");
          let newlineIndex = buffered.indexOf("\n");
          while (newlineIndex >= 0) {
            const line = buffered.slice(0, newlineIndex).trim();
            buffered = buffered.slice(newlineIndex + 1);
            newlineIndex = buffered.indexOf("\n");
            if (!line) continue;
            try {
              const event = JSON.parse(line) as { type?: unknown };
              // 只提供 trigger 的调用方（截图/录屏/语音）在第一次 down 触发一次；启动器同时用 down/up。
              if (event.type === "down") {
                if (handlers.down) handlers.down();
                else handlers.trigger?.();
              } else if (event.type === "up") {
                handlers.up?.();
              }
            } catch {
              // 忽略非协议行。
            }
          }
        });
        child.stderr?.on("data", (chunk: Buffer) => {
          const text = chunk.toString("utf8").trim();
          if (text) options.logger.warn("[hotkey] helper stderr", text.slice(0, 300));
        });
        child.on("error", (error) => {
          if (exited) return;
          exited = true;
          options.logger.warn("[hotkey] helper 启动失败，回退 globalShortcut", error);
          if (children.get(accelerator) === child) children.delete(accelerator);
          registerFallback(accelerator, handlers);
        });
        child.on("exit", (code) => {
          if (children.get(accelerator) === child) children.delete(accelerator);
          if (!exited) {
            exited = true;
            options.logger.warn("[hotkey] helper 已退出，回退 globalShortcut", { accelerator, code });
            registerFallback(accelerator, handlers);
          }
        });
        children.set(accelerator, child);
        return true;
      } catch (error) {
        options.logger.warn("[hotkey] helper 启动异常，回退 globalShortcut", error);
        return registerFallback(accelerator, handlers);
      }
    },
    unregister(accelerator) {
      const child = children.get(accelerator);
      if (child) {
        children.delete(accelerator);
        try {
          child.kill();
        } catch {
          // 忽略。
        }
      }
      const mapped = toGlobalShortcutAccelerator(accelerator);
      for (const candidate of new Set([accelerator, mapped])) {
        try {
          if (globalShortcut.isRegistered(candidate)) fallback.unregister(candidate);
        } catch {
          // 非法加速键直接忽略。
        }
      }
    },
    dispose: disposeAll,
  };
}
