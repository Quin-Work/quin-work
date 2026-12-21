/**
 * 桌面全局热键后端：优先使用平台原生键盘钩子 helper（down/up 两相 + 吞键），
 * helper 未构建或该加速键无法由 helper 表达时，回退 Electron globalShortcut（单击触发）。
 *
 * helper 协议见 `packages/desktop/native/*-keyboard-hook`：
 *   启动时传 --keycode/--vk/--keysym；stdout 每行输出 {"type":"down"} / {"type":"up"}；
 *   创建监听失败时输出 {"type":"error","reason":"accessibility"|"tap-create-failed"} 后退出。
 *
 * macOS 特例：裸修饰键（AltRight/AltLeft）无法用 Electron globalShortcut 表达，helper 因
 * 「辅助功能」未授权失败时不能偷换成别的键位（Alt+Shift），而是上报「不可用：需要授权」，
 * 由主进程发起授权提示、等待授权后自动重新拉起 helper（用户无需重启）。
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { app, globalShortcut, systemPreferences } from "electron";
import { createElectronGlobalHotkeyBackend } from "./desktopLauncherService.js";
import type {
  HotkeyBackend,
  HotkeyHandlers,
  HotkeyStatusUnavailableReason,
} from "./launcherHotkeyArbitrator.js";

export interface DesktopHotkeyBackendLogger {
  info: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
}

/** 授权后轮询 systemPreferences 的间隔：授权完成即可自动恢复，不需要用户重启应用。 */
const ACCESSIBILITY_RECOVERY_POLL_MS = 1000;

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
 * helper 不可用时，判断这组加速键能否用 Electron globalShortcut 兜底。
 *
 * Electron globalShortcut 不支持把单个修饰键（AltRight/AltLeft）当加速键——此前映射成
 * `Alt+Shift` 会直接抛错（只有修饰符、没有主键），而且语义完全不同。返回 null 表示
 * 无法兜底，调用方必须如实上报不可用，不能偷换成别的键位。
 */
export function resolveGlobalShortcutFallbackAccelerator(accelerator: string): string | null {
  const trimmed = accelerator.trim();
  if (trimmed === "AltRight" || trimmed === "AltLeft") return null;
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
  /** 被主动 unregister/退出清理杀掉的 helper：其 close/error 回调不得再触发兜底或恢复轮询。 */
  const stoppedChildren = new WeakSet<ChildProcess>();
  const recoveryTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const helperPath = resolveKeyboardHookHelperPath();
  /** 每次进程生命周期只主动弹一次系统授权提示，避免轮询/重试反复打扰。 */
  let accessibilityPromptShown = false;

  const clearRecoveryTimer = (accelerator: string) => {
    const timer = recoveryTimers.get(accelerator);
    if (timer !== undefined) {
      clearTimeout(timer);
      recoveryTimers.delete(accelerator);
    }
  };

  const scheduleRecoveryPoll = (accelerator: string, handlers: HotkeyHandlers, delayMs: number) => {
    clearRecoveryTimer(accelerator);
    const timer = setTimeout(() => {
      recoveryTimers.delete(accelerator);
      if (children.has(accelerator)) return;
      let trusted = false;
      try {
        trusted = systemPreferences.isTrustedAccessibilityClient(false);
      } catch {
        trusted = false;
      }
      if (!trusted) {
        scheduleRecoveryPoll(accelerator, handlers, ACCESSIBILITY_RECOVERY_POLL_MS);
        return;
      }
      const args = resolveHookHelperArgs(accelerator);
      if (!args) return;
      options.logger.info("[hotkey] 检测到 macOS 辅助功能授权，重新注册热键", accelerator);
      if (!registerHelper(accelerator, handlers, args, true)) {
        // 授权已到位但 helper 仍失败：保持不可用状态并继续观察，不反复弹系统提示。
        scheduleRecoveryPoll(accelerator, handlers, ACCESSIBILITY_RECOVERY_POLL_MS);
      }
    }, delayMs);
    if (typeof timer === "object" && "unref" in timer) timer.unref();
    recoveryTimers.set(accelerator, timer);
  };

  const promptAccessibilityIfNeeded = () => {
    if (process.platform !== "darwin" || accessibilityPromptShown) return;
    accessibilityPromptShown = true;
    try {
      // prompt=true：由主进程（Quin Work）发起系统授权提示，并把应用加入「辅助功能」列表。
      systemPreferences.isTrustedAccessibilityClient(true);
    } catch (error) {
      options.logger.warn("[hotkey] 请求 macOS 辅助功能授权失败", error);
    }
  };

  const reportUnavailable = (
    handler: HotkeyHandlers,
    reason: HotkeyStatusUnavailableReason,
  ) => {
    handler.onStatusChange?.({ state: "unavailable", reason });
  };

  const registerFallback = (accelerator: string, handlers: HotkeyHandlers): boolean => {
    const fallbackAccelerator = resolveGlobalShortcutFallbackAccelerator(accelerator);
    if (!fallbackAccelerator) {
      // 裸修饰键（AltRight/AltLeft）在 globalShortcut 中不可表达：明确报告不可用，不偷换键位。
      options.logger.warn("[hotkey] 该键位无法用 globalShortcut 兜底，标记为不可用", accelerator);
      reportUnavailable(handlers, "unavailable");
      return false;
    }
    try {
      if (!fallback.register(fallbackAccelerator, handlers)) {
        options.logger.warn("[hotkey] globalShortcut.register failed", fallbackAccelerator);
        reportUnavailable(handlers, "unavailable");
        return false;
      }
      handlers.onStatusChange?.({ state: "registered" });
      return true;
    } catch (error) {
      options.logger.warn("[hotkey] globalShortcut.register threw", fallbackAccelerator, error);
      reportUnavailable(handlers, "unavailable");
      return false;
    }
  };

  /**
   * 启动 helper 子进程。
   * @param reportRegisteredOnSpawn 授权后自动恢复时使用：新 helper 启动成功即回报已恢复；
   *   首次注册由调用方根据返回值设置状态，避免先闪一次 registered。
   */
  function registerHelper(
    accelerator: string,
    handlers: HotkeyHandlers,
    args: string[],
    reportRegisteredOnSpawn: boolean,
  ): boolean {
    if (!helperPath) return registerFallback(accelerator, handlers);
    try {
      // 让 helper 在右 Alt 按下时把前台切换权限授予 Electron 主进程
      // （Windows 前台锁：只有收到最近输入事件的进程能 SetForegroundWindow）。
      const spawnArgs = [...args, "--allow-foreground", String(process.pid)];
      const child = spawn(helperPath, spawnArgs, {
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"],
      });
      let settled = false;
      let helperErrorReason: "accessibility" | "tap-create-failed" | null = null;
      let buffered = "";

      const finishWithoutHelper = (reason: "accessibility" | "tap-create-failed") => {
        if (settled) return;
        settled = true;
        if (children.get(accelerator) === child) children.delete(accelerator);
        if (reason === "accessibility") {
          // 主进程负责发起授权提示；裸修饰键没有合法兜底，直接上报未授权并等待授权后自动恢复。
          promptAccessibilityIfNeeded();
          options.logger.warn("[hotkey] macOS 辅助功能未授权，等待用户授权后自动恢复", {
            accelerator,
          });
          reportUnavailable(handlers, "accessibility");
          scheduleRecoveryPoll(accelerator, handlers, ACCESSIBILITY_RECOVERY_POLL_MS);
          return;
        }
        options.logger.warn("[hotkey] helper 不可用，尝试 globalShortcut 兜底", { accelerator, reason });
        registerFallback(accelerator, handlers);
      };

      child.stdout?.on("data", (chunk: Buffer) => {
        if (stoppedChildren.has(child)) return;
        buffered += chunk.toString("utf8");
        let newlineIndex = buffered.indexOf("\n");
        while (newlineIndex >= 0) {
          const line = buffered.slice(0, newlineIndex).trim();
          buffered = buffered.slice(newlineIndex + 1);
          newlineIndex = buffered.indexOf("\n");
          if (!line) continue;
          try {
            const event = JSON.parse(line) as { type?: unknown; reason?: unknown };
            if (event.type === "error") {
              helperErrorReason = event.reason === "accessibility" ? "accessibility" : "tap-create-failed";
              finishWithoutHelper(helperErrorReason);
              continue;
            }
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
        if (settled || stoppedChildren.has(child)) return;
        options.logger.warn("[hotkey] helper 启动失败", error);
        finishWithoutHelper("tap-create-failed");
      });
      child.on("close", (code) => {
        if (settled || stoppedChildren.has(child)) return;
        options.logger.warn("[hotkey] helper 已退出", { accelerator, code });
        finishWithoutHelper(helperErrorReason ?? "tap-create-failed");
      });
      children.set(accelerator, child);
      if (reportRegisteredOnSpawn) handlers.onStatusChange?.({ state: "registered" });
      return true;
    } catch (error) {
      options.logger.warn("[hotkey] helper 启动异常", error);
      return registerFallback(accelerator, handlers);
    }
  }

  const disposeAll = () => {
    for (const accelerator of recoveryTimers.keys()) {
      clearRecoveryTimer(accelerator);
    }
    for (const child of children.values()) {
      stoppedChildren.add(child);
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
      clearRecoveryTimer(accelerator);
      const args = helperPath ? resolveHookHelperArgs(accelerator) : null;
      if (!helperPath || !args) return registerFallback(accelerator, handlers);
      return registerHelper(accelerator, handlers, args, false);
    },
    unregister(accelerator) {
      clearRecoveryTimer(accelerator);
      const child = children.get(accelerator);
      if (child) {
        children.delete(accelerator);
        stoppedChildren.add(child);
        try {
          child.kill();
        } catch {
          // 忽略。
        }
      }
      const mapped = resolveGlobalShortcutFallbackAccelerator(accelerator);
      for (const candidate of new Set(mapped ? [accelerator, mapped] : [accelerator])) {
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
