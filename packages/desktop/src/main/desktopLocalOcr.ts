/**
 * 本地离线 OCR 运行器：经平台原生 helper 子进程识别选区 PNG 中的文字。
 *
 * - Windows：`native/windows-ocr`（C# `Windows.Media.Ocr.OcrEngine`）
 * - macOS：`native/macos-ocr`（Swift Vision `VNRecognizeTextRequest`）
 * - Linux：暂无系统 OCR，返回 undefined，由截图服务给出可读提示（可切远程 OCR）。
 *
 * helper 协议（与两份原生源码保持同一约定）：
 *   helper <pngPath> [--language <tag>]
 *   stdout 输出一行 JSON：{"ok":true,"text":"..."} 或 {"ok":false,"error":"..."}
 * 图片仅经应用数据临时目录传递，不进入项目目录，调用结束即清理。
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { app } from "electron";
import type { LocalOcrRunner } from "./desktopScreenshotService.js";

const OCR_TIMEOUT_MS = 30_000;
const OCR_MAX_OUTPUT_BYTES = 1024 * 1024;

export interface LocalOcrLogger {
  info: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
}

function helperFileName(): string | null {
  if (process.platform === "win32") return "quin-ocr.exe";
  if (process.platform === "darwin") return "quin-ocr";
  return null;
}

/** 解析本地 OCR helper 的绝对路径（不存在时返回 null）。 */
export function resolveLocalOcrHelperPath(): string | null {
  const fileName = helperFileName();
  if (!fileName) return null;
  const path = app.isPackaged
    ? join(process.resourcesPath, "ocr", fileName)
    : join(import.meta.dirname, "..", "..", "resources", "ocr", fileName);
  return existsSync(path) ? path : null;
}

export function createLocalOcrRunner(logger: LocalOcrLogger): LocalOcrRunner | undefined {
  const helperPath = resolveLocalOcrHelperPath();
  if (!helperPath) return undefined;
  return async (png: Uint8Array, language?: string): Promise<{ text: string }> => {
    const tempDir = await mkdtemp(join(tmpdir(), "quin-ocr-"));
    const pngPath = join(tempDir, "selection.png");
    try {
      await writeFile(pngPath, png);
      const args = [pngPath, ...(language ? ["--language", language] : [])];
      const output = await new Promise<string>((resolve, reject) => {
        const child = spawn(helperPath, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
        let stdout = "";
        let stderr = "";
        let settled = false;
        const finish = (error: Error | null, text?: string) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (error) reject(error);
          else resolve(text ?? "");
        };
        const timer = setTimeout(() => {
          child.kill();
          finish(new Error("本地 OCR 超时"));
        }, OCR_TIMEOUT_MS);
        child.stdout?.on("data", (chunk: Buffer) => {
          stdout += chunk.toString("utf8");
          if (stdout.length > OCR_MAX_OUTPUT_BYTES) {
            child.kill();
            finish(new Error("本地 OCR 输出过大"));
          }
        });
        child.stderr?.on("data", (chunk: Buffer) => {
          stderr += chunk.toString("utf8").slice(0, 4096);
        });
        child.on("error", (error) => finish(new Error(`本地 OCR 启动失败：${error.message}`)));
        // helper 无论成功失败都在 stdout 输出一行 JSON；退出码非 0 且没有 JSON 时用 stderr。
        child.on("close", (code) => {
          if (stdout.trim()) finish(null, stdout);
          else if (code !== 0) {
            finish(new Error(stderr.trim() || `本地 OCR 异常退出（${code ?? "unknown"}）`));
          } else finish(null, "");
        });
      });
      const line = output.trim().split(/\r?\n/).filter(Boolean).pop() ?? "";
      let parsed: { ok?: boolean; text?: string; error?: string } | null = null;
      try {
        parsed = JSON.parse(line) as { ok?: boolean; text?: string; error?: string };
      } catch {
        parsed = null;
      }
      if (!parsed) {
        logger.warn("[ocr] helper 输出无法解析", { length: output.length });
        throw new Error("本地 OCR 返回了无法解析的结果");
      }
      if (parsed.ok === false) throw new Error(parsed.error || "本地 OCR 识别失败");
      return { text: typeof parsed.text === "string" ? parsed.text : "" };
    } finally {
      void rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
    }
  };
}
