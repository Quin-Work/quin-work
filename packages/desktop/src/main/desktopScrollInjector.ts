/**
 * 滚动截图的平台滚轮注入：经原生 helper 子进程发送滚轮输入。
 *
 * - Windows：`native/windows-capture`（SendInput 滚轮）
 * - macOS：`native/macos-capture`（CGEventCreateScrollWheelEvent）
 * - Linux X11：`native/linux-capture`（XTest）
 *
 * Wayland（不允许全局注入）或 helper 缺失时返回 null，由截图服务给出可读的「不支持」提示。
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { app } from "electron";

const SCROLL_TIMEOUT_MS = 5_000;

function helperFileName(): string | null {
  if (process.platform === "win32") return "quin-capture.exe";
  if (process.platform === "darwin" || process.platform === "linux") return "quin-capture";
  return null;
}

/** 解析 capture helper 的绝对路径（不存在时返回 null）。 */
export function resolveCaptureHelperPath(): string | null {
  const fileName = helperFileName();
  if (!fileName) return null;
  const path = app.isPackaged
    ? join(process.resourcesPath, "capture", fileName)
    : join(import.meta.dirname, "..", "..", "resources", "capture", fileName);
  return existsSync(path) ? path : null;
}

export interface ScrollInjectorLogger {
  warn: (message: string, ...args: unknown[]) => void;
}

export interface ScrollInjector {
  /** steps 为滚轮格数：正数向上滚，负数向下滚。 */
  scroll: (steps: number) => Promise<{ ok: boolean; error?: string }>;
}

function isWaylandSession(): boolean {
  return (
    process.platform === "linux" &&
    (process.env.XDG_SESSION_TYPE === "wayland" || Boolean(process.env.WAYLAND_DISPLAY))
  );
}

export function createScrollInjector(logger: ScrollInjectorLogger): ScrollInjector | null {
  if (isWaylandSession()) return null;
  const helperPath = resolveCaptureHelperPath();
  if (!helperPath) return null;
  return {
    scroll: (steps) =>
      new Promise((resolve) => {
        const child = spawn(helperPath, ["scroll", "--dy", String(Math.trunc(steps))], {
          windowsHide: true,
          stdio: ["ignore", "pipe", "pipe"],
        });
        let stdout = "";
        let stderr = "";
        let settled = false;
        const finish = (result: { ok: boolean; error?: string }) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(result);
        };
        const timer = setTimeout(() => {
          child.kill();
          finish({ ok: false, error: "滚轮注入超时" });
        }, SCROLL_TIMEOUT_MS);
        child.stdout?.on("data", (chunk: Buffer) => {
          stdout += chunk.toString("utf8");
        });
        child.stderr?.on("data", (chunk: Buffer) => {
          stderr += chunk.toString("utf8").slice(0, 512);
        });
        child.on("error", (error) => {
          logger.warn("[scroll] inject helper 启动失败", error.message);
          finish({ ok: false, error: `滚轮注入 helper 启动失败：${error.message}` });
        });
        child.on("close", (code) => {
          const line = stdout.trim().split(/\r?\n/).filter(Boolean).pop() ?? "";
          try {
            const parsed = JSON.parse(line) as { ok?: boolean; error?: string };
            if (parsed.ok === true) finish({ ok: true });
            else {
              finish({
                ok: false,
                error: parsed.error || stderr.trim() || `滚轮注入失败（${code ?? "unknown"}）`,
              });
            }
          } catch {
            finish({
              ok: false,
              error: stderr.trim() || `滚轮注入 helper 输出无法解析（${code ?? "unknown"}）`,
            });
          }
        });
      }),
  };
}
