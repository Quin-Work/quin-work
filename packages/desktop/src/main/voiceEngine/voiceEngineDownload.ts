/**
 * 本地语音引擎的下载与解压工具：npm 包候选源、系统 tar 解压、流式下载、SHA-256 校验。
 *
 * 只依赖系统 `tar`（Windows 10+ 自带 bsdtar；macOS / Linux 自带），不新增解压依赖。
 * 与 `engineManager` 拆开是为了各自保持可读；本文件不 import electron。
 */

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readdir, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { promisify } from "node:util";

export type VoiceEnginePlatform = "win32" | "darwin" | "linux";
export type VoiceEngineArch = "x64" | "arm64" | "ia32";

/** sherpa-onnx 的 npm 包版本；与 huiyi 参考实现（NuGet 2.0.1）同属 2.x 线。 */
export const SHERPA_ONNX_NODE_VERSION = "2.0.4";

const PLATFORM_PACKAGE: Record<string, string> = {
  "win32-x64": "sherpa-onnx-win-x64",
  "win32-arm64": "sherpa-onnx-win-arm64",
  "win32-ia32": "sherpa-onnx-win-ia32",
  "darwin-x64": "sherpa-onnx-darwin-x64",
  "darwin-arm64": "sherpa-onnx-darwin-arm64",
  "linux-x64": "sherpa-onnx-linux-x64",
  "linux-arm64": "sherpa-onnx-linux-arm64",
};

/** 当前平台对应的原生运行库包；不支持的组合返回 null（调用方给出明确错误）。 */
export function resolveSherpaPlatformPackage(
  platform: string,
  arch: string,
): string | null {
  return PLATFORM_PACKAGE[`${platform}-${arch}`] ?? null;
}

/** npm 包 tgz 的候选下载地址：官方 registry 优先，失败切 npmmirror。 */
export function buildNpmPackageCandidates(name: string, version = SHERPA_ONNX_NODE_VERSION): string[] {
  const file = `${name}-${version}.tgz`;
  return [
    `https://registry.npmjs.org/${name}/-/${file}`,
    `https://registry.npmmirror.com/${name}/-/${file}`,
  ];
}

/**
 * 只依赖系统 tar：.tgz 用 -xzf，.tar.bz2 用 -xjf。
 *
 * npm tgz 的内容根统一是 `package/`，解到 node_modules 下必须用 `--strip-components=1`
 * 去掉这一层，否则会得到 `node_modules/<pkg>/package/...`，Node 的模块解析找不到它。
 */
export function extractArchiveCommand(
  archivePath: string,
  targetDir: string,
  options: { stripComponents?: number } = {},
): {
  args: string[];
  command: string;
} {
  const args = [archivePath.endsWith(".tar.bz2") ? "-xjf" : "-xzf", archivePath, "-C", targetDir];
  if (options.stripComponents !== undefined) {
    args.push(`--strip-components=${options.stripComponents}`);
  }
  return { args, command: "tar" };
}

/**
 * 归档与解压目标 → 相对引擎根目录的正斜杠路径。
 *
 * 必须避开绝对路径：Windows 上 PATH 里的 tar 可能是 GNU tar（Git for Windows 自带），
 * 它把 `C:\...` 里的冒号当 `host:path` 的远程归档语法，报 “Cannot connect to C:”。
 * 交给 execFile 的 `cwd` + 相对路径后，bsdtar 与 GNU tar 的行为一致。
 */
export function archiveRelativePath(rootDir: string, path: string): string {
  const relativePath = relative(rootDir, path).replace(/\\/gu, "/");
  return relativePath === "" ? "." : relativePath;
}

export interface VoiceEngineProgress {
  phase: "engine" | "model" | "vad" | "speaker";
  receivedBytes: number;
  totalBytes: number;
  /** 当前尝试的源（用户可在设置页看到「正在用镜像」）。 */
  source: string;
}

/**
 * 镜像「连得上但极慢」时不能死等：下载 15 秒（或 512 KB）后平均速度仍低于 20 KB/s
 * 就放弃当前源、切下一个候选。弱网下第三方代理经常是「不断流但只有几十 KB/s」，
 * 没有这条会把 240 MB 的模型拖成几个小时，而用户看到的只是一个不动的进度条。
 */
const SLOW_SOURCE_CHECK_BYTES = 512 * 1024;
const SLOW_SOURCE_CHECK_AFTER_MS = 15_000;
const SLOW_SOURCE_MIN_BYTES_PER_SECOND = 20 * 1024;

/** 单源响应头超时：连上了却迟迟不给响应头，同样视为该源不可用。 */
const HEADER_TIMEOUT_MS = 15_000;

export async function downloadToFile(
  urls: readonly string[],
  destination: string,
  onProgress: (progress: VoiceEngineProgress, source: string) => void,
  phase: VoiceEngineProgress["phase"],
  signal?: AbortSignal,
): Promise<string> {
  let lastError: unknown;
  for (const url of urls) {
    const controller = new AbortController();
    const forwardAbort = (): void => controller.abort();
    signal?.addEventListener("abort", forwardAbort, { once: true });
    const headerTimer = setTimeout(() => controller.abort(), HEADER_TIMEOUT_MS);
    try {
      const response = await fetch(url, { redirect: "follow", signal: controller.signal });
      clearTimeout(headerTimer);
      if (!response.ok || !response.body) {
        lastError = new Error(`HTTP ${response.status} ${url}`);
        continue;
      }
      const totalBytes = Number(response.headers.get("content-length") ?? 0);
      const stream = createWriteStream(destination);
      const startedAt = Date.now();
      let receivedBytes = 0;
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          receivedBytes += value.byteLength;
          if (!stream.write(value)) {
            await new Promise<void>((resolve) => stream.once("drain", () => resolve()));
          }
          onProgress({ phase, receivedBytes, totalBytes, source: url }, url);
        }
        const elapsedMs = Date.now() - startedAt;
        if (
          (receivedBytes >= SLOW_SOURCE_CHECK_BYTES || elapsedMs >= SLOW_SOURCE_CHECK_AFTER_MS) &&
          receivedBytes / Math.max(elapsedMs / 1000, 0.1) < SLOW_SOURCE_MIN_BYTES_PER_SECOND
        ) {
          await reader.cancel().catch(() => {});
          stream.destroy();
          throw new Error(`下载速度过低，切换下一个源：${url}`);
        }
      }
      await new Promise<void>((resolve, reject) => {
        stream.end((error?: Error | null) => (error ? reject(error) : resolve()));
      });
      return url;
    } catch (error) {
      clearTimeout(headerTimer);
      lastError = error;
    } finally {
      signal?.removeEventListener("abort", forwardAbort);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("voice engine download failed");
}

/** 流式 SHA-256（模型文件最大 240 MB，一次性读进内存没有必要）。 */
export async function sha256OfFile(path: string): Promise<string> {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk as Buffer);
  }
  return hash.digest("hex");
}

/** 文件已就绪：大小对得上且 `.ok` 标记存在（标记里是下载时校验过的哈希）。 */
export async function isFileReady(path: string, expected: { size: number }): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.size === expected.size && (await pathExists(`${path}.ok`));
  } catch {
    return false;
  }
}

export async function pathExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

export async function directorySize(path: string): Promise<number> {
  try {
    const entries = await readdir(path, { withFileTypes: true });
    let total = 0;
    for (const entry of entries) {
      const child = join(path, entry.name);
      total += entry.isDirectory() ? await directorySize(child) : (await stat(child)).size;
    }
    return total;
  } catch {
    return 0;
  }
}

/** 确保目录存在（下载落点可能是多层子目录）。 */
export async function ensureDirectory(path: string): Promise<void> {
  await mkdir(path, { recursive: true });
}

export const execFileAsync = promisify(execFile);
