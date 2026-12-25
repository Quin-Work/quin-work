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
import {
  resolveGlobalShortcutFallbackAccelerator,
  resolveHookHelperArgs,
} from "./desktopHotkeyHelperArgs.js";
import type {
  HotkeyBackend,
  HotkeyHandlers,
  HotkeyPressMode,
  HotkeyStatusUnavailableReason,
} from "./launcherHotkeyArbitrator.js";

// 保持既有导出面：helper 参数解析与 globalShortcut 兜底转换在同包独立模块，
// 这里统一 re-export，调用方/测试继续从本模块导入。
export {
  resolveGlobalShortcutFallbackAccelerator,
  resolveHookHelperArgs,
} from "./desktopHotkeyHelperArgs.js";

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

export function createDesktopHotkeyBackend(options: {
  logger: DesktopHotkeyBackendLogger;
}): HotkeyBackend & { dispose: () => void } {
  const fallback = createElectronGlobalHotkeyBackend();
  const children = new Map<string, ChildProcess>();
  /** 已注册键位的真实按压能力：helper 路径 = hold，globalShortcut 兜底 = tap-only。 */
  const registrationModes = new Map<string, HotkeyPressMode>();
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
      registrationModes.set(accelerator, "tap-only");
      handlers.onStatusChange?.({ state: "registered", mode: "tap-only" });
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
        if (children.get(accelerator) === child) {
          children.delete(accelerator);
          registrationModes.delete(accelerator);
        }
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
      registrationModes.set(accelerator, "hold");
      if (reportRegisteredOnSpawn) handlers.onStatusChange?.({ state: "registered", mode: "hold" });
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
    registrationModes.clear();
  };
  app.once("will-quit", disposeAll);

  return {
    register(accelerator, handlers) {
      clearRecoveryTimer(accelerator);
      // 只有「单击触发」语义的调用方（如语音全局热键只传 trigger，没有 down/up）继续走
      // Electron globalShortcut：不引入「辅助功能授权」依赖，保持原有可用性。
      // 需要按住两相（down/up）的调用方（启动器）才必须走原生 helper。
      const triggerOnly =
        typeof handlers.trigger === "function" &&
        typeof handlers.down !== "function" &&
        typeof handlers.up !== "function";
      if (triggerOnly) return registerFallback(accelerator, handlers);
      const args = helperPath ? resolveHookHelperArgs(accelerator) : null;
      if (!helperPath || !args) return registerFallback(accelerator, handlers);
      return registerHelper(accelerator, handlers, args, false);
    },
    unregister(accelerator) {
      clearRecoveryTimer(accelerator);
      registrationModes.delete(accelerator);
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
    registrationMode(accelerator) {
      const recorded = registrationModes.get(accelerator);
      if (recorded !== undefined) return recorded;
      // 尚未注册时的静态判断：有 helper 且有可用参数才具备 hold 能力。
      return helperPath && resolveHookHelperArgs(accelerator) ? "hold" : "tap-only";
    },
    dispose: disposeAll,
  };
}
