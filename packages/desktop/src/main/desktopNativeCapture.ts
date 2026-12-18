/**
 * 原生屏采 helper（Windows GDI CopyFromScreen）作为冻结帧的第一优先采集路径。
 *
 * 选型结论（ADR）：
 * - 默认基线仍是 Electron `desktopCapturer`：跨平台、自带权限与多屏处理；
 * - Windows 上先尝试原生 capture helper（`native/windows-capture`），仅当返回图像尺寸与
 *   期望的设备像素尺寸（显示器 bounds × scaleFactor）一致时才采用——高 DPI 虚拟化、权限或
 *   平台差异导致尺寸不符/失败时返回 null，调用方自动回退 desktopCapturer；
 * - macOS / Linux helper 暂不接入冻结帧采集（macOS 只支持主显示器坐标、Linux 输出 PPM），
 *   helper 目前只用于滚动截图的滚轮注入（desktopScrollInjector.ts）。
 */
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { nativeImage, screen, type Display } from "electron";
import { resolveCaptureHelperPath } from "./desktopScrollInjector.js";
import type { ScreenshotFreezeResult, ScreenshotRect } from "@quin/shared";

export interface NativeScreenCaptureLogger {
  warn: (message: string, ...args: unknown[]) => void;
}

function runHelper(
  helperPath: string,
  args: string[],
  timeoutMs = 8_000,
): Promise<{ stdout: string; stderr: string; code: number | null }> {
  return new Promise((resolve) => {
    const child = spawn(helperPath, args, {
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const finish = (code: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ stdout, stderr, code });
    };
    const timer = setTimeout(() => {
      child.kill();
      finish(null);
    }, timeoutMs);
    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8").slice(0, 1024);
    });
    child.on("error", () => finish(null));
    child.on("close", (code) => finish(code));
  });
}

function parseHelperJson(stdout: string): Record<string, unknown> | null {
  const line = stdout.trim().split(/\r?\n/).filter(Boolean).pop() ?? "";
  if (!line) return null;
  try {
    const parsed = JSON.parse(line) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * 焦点窗口选区：在截图窗口弹出前调用 helper `foreground` 读取前景窗口矩形，
 * 换算成显示器 CSS 像素并裁剪到显示器范围内。窗口不是本工具自身窗口，因此无需排除。
 */
export function createForegroundSelection(
  logger: NativeScreenCaptureLogger,
): ((display: Display) => Promise<ScreenshotRect | null>) | null {
  const helperPath = resolveCaptureHelperPath();
  if (!helperPath) return null;
  return async (display) => {
    try {
      const result = await runHelper(helperPath, ["foreground"]);
      if (result.code !== 0) return null;
      const json = parseHelperJson(result.stdout);
      if (!json || json.ok !== true) return null;
      const x = Number(json.x);
      const y = Number(json.y);
      const width = Number(json.width);
      const height = Number(json.height);
      if (![x, y, width, height].every((value) => Number.isFinite(value))) return null;
      if (width < 20 || height < 20) return null;
      const scale = display.scaleFactor || 1;
      const dipFits =
        x >= display.bounds.x - 2 &&
        y >= display.bounds.y - 2 &&
        x + width <= display.bounds.x + display.bounds.width + 2 &&
        y + height <= display.bounds.y + display.bounds.height + 2;
      // Windows helper 返回物理像素；若不符合 DIP 范围则按 scaleFactor 折算为 DIP。
      const cssX = dipFits ? x : x / scale;
      const cssY = dipFits ? y : y / scale;
      const cssWidth = dipFits ? width : width / scale;
      const cssHeight = dipFits ? height : height / scale;
      const left = Math.max(display.bounds.x, cssX);
      const top = Math.max(display.bounds.y, cssY);
      const right = Math.min(display.bounds.x + display.bounds.width, cssX + cssWidth);
      const bottom = Math.min(display.bounds.y + display.bounds.height, cssY + cssHeight);
      const rect = {
        x: Math.round(left - display.bounds.x),
        y: Math.round(top - display.bounds.y),
        width: Math.round(right - left),
        height: Math.round(bottom - top),
      };
      if (rect.width < 20 || rect.height < 20) return null;
      return rect;
    } catch (error) {
      logger.warn(
        "[capture] foreground window query failed",
        error instanceof Error ? error.message : String(error),
      );
      return null;
    }
  };
}

export type NativeScreenCapture = (display: Display) => Promise<ScreenshotFreezeResult | null>;

function isPpmWhitespace(byte: number): boolean {
  return byte === 0x20 || byte === 0x09 || byte === 0x0a || byte === 0x0d;
}

/** 解析 Linux helper 的 P6 PPM 输出（RGB 8bit）。 */
export function parsePpmP6(buffer: Uint8Array): {
  width: number;
  height: number;
  rgb: Uint8Array;
} | null {
  const tokens: string[] = [];
  let pos = 0;
  while (tokens.length < 4 && pos < buffer.length) {
    while (pos < buffer.length) {
      const byte = buffer[pos] as number;
      if (byte === 0x23) {
        while (pos < buffer.length && buffer[pos] !== 0x0a) pos += 1;
      } else if (isPpmWhitespace(byte)) {
        pos += 1;
      } else {
        break;
      }
    }
    const start = pos;
    while (pos < buffer.length) {
      const byte = buffer[pos] as number;
      if (isPpmWhitespace(byte) || byte === 0x23) break;
      pos += 1;
    }
    if (pos === start) break;
    tokens.push(Buffer.from(buffer.subarray(start, pos)).toString("ascii"));
  }
  if (tokens[0] !== "P6") return null;
  const width = Number.parseInt(tokens[1] ?? "", 10);
  const height = Number.parseInt(tokens[2] ?? "", 10);
  const maxValue = Number.parseInt(tokens[3] ?? "", 10);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return null;
  }
  if (maxValue !== 255) return null;
  // 头部最后一个 token 后有一个空白分隔符，随后是二进制像素。
  if (pos < buffer.length && isPpmWhitespace(buffer[pos] as number)) pos += 1;
  const needed = width * height * 3;
  if (buffer.length - pos < needed) return null;
  return { width, height, rgb: buffer.subarray(pos, pos + needed) };
}

let pngCrcTable: Uint32Array | null = null;

function pngCrc32(bytes: Uint8Array): number {
  if (!pngCrcTable) {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    pngCrcTable = table;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = (pngCrcTable[(crc ^ (bytes[i] as number)) & 0xff] as number) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildPngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, pngCrc32(out.subarray(0, 8 + data.length)), false);
  return out;
}

/** 把 RGB 像素编码成 PNG（zlib 压缩 + 行过滤器 0）。 */
export function encodePngFromRgb(rgb: Uint8Array, width: number, height: number): Uint8Array {
  const stride = width * 3;
  const raw = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    raw.set(rgb.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: truecolor RGB
  const idat = new Uint8Array(deflateSync(Buffer.from(raw)));
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const parts = [
    signature,
    buildPngChunk("IHDR", ihdr),
    buildPngChunk("IDAT", idat),
    buildPngChunk("IEND", new Uint8Array(0)),
  ];
  let total = 0;
  for (const part of parts) total += part.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Windows 原生屏采；其它平台或 helper 缺失时返回 null（由调用方走 desktopCapturer）。 */
export function createNativeScreenCapture(logger: NativeScreenCaptureLogger): NativeScreenCapture | null {
  if (
    process.platform === "linux" &&
    (process.env.XDG_SESSION_TYPE === "wayland" || Boolean(process.env.WAYLAND_DISPLAY))
  ) {
    // Wayland 合成器不允许全局抓屏：交给 desktopCapturer（portal）处理。
    return null;
  }
  const helperPath = resolveCaptureHelperPath();
  if (!helperPath) return null;
  return async (display) => {
    const scale = display.scaleFactor || 1;
    const dir = await mkdtemp(join(tmpdir(), "quin-capture-"));
    const outPath = join(dir, process.platform === "linux" ? "display.ppm" : "display.png");
    try {
      let bytes: Uint8Array;
      if (process.platform === "win32") {
        let rect = display.bounds;
        try {
          const physical = screen.dipToScreenRect(null, display.bounds);
          if (physical.width > 0 && physical.height > 0) rect = physical;
        } catch {
          // 取不到物理矩形时按 DIP 尝试，尺寸校验会拦下并在调用方回退。
        }
        const result = await runHelper(helperPath, [
          "capture",
          "--x",
          String(Math.round(rect.x)),
          "--y",
          String(Math.round(rect.y)),
          "--w",
          String(Math.round(rect.width)),
          "--h",
          String(Math.round(rect.height)),
          "--out",
          outPath,
        ]);
        if (result.code !== 0) return null;
        bytes = new Uint8Array(await readFile(outPath));
      } else if (process.platform === "darwin") {
        // macOS：按显示器 id 整屏抓取（CoreGraphics 坐标为点，尺寸为 点×scaleFactor）。
        const result = await runHelper(helperPath, [
          "capture-display",
          "--display",
          String(display.id),
          "--out",
          outPath,
        ]);
        if (result.code !== 0) return null;
        bytes = new Uint8Array(await readFile(outPath));
      } else {
        // Linux X11：XGetImage 以设备像素取整屏，输出 PPM（P6）再转 PNG。
        const x = Math.round(display.bounds.x * scale);
        const y = Math.round(display.bounds.y * scale);
        const width = Math.round(display.bounds.width * scale);
        const height = Math.round(display.bounds.height * scale);
        const result = await runHelper(helperPath, [
          "capture",
          "--x",
          String(x),
          "--y",
          String(y),
          "--w",
          String(width),
          "--h",
          String(height),
          "--out",
          outPath,
        ]);
        if (result.code !== 0) return null;
        const ppm = parsePpmP6(new Uint8Array(await readFile(outPath)));
        if (!ppm) return null;
        bytes = encodePngFromRgb(ppm.rgb, ppm.width, ppm.height);
      }
      const image = nativeImage.createFromBuffer(Buffer.from(bytes));
      if (image.isEmpty()) return null;
      const size = image.getSize();
      const expectedWidth = Math.round(display.bounds.width * scale);
      const expectedHeight = Math.round(display.bounds.height * scale);
      if (size.width !== expectedWidth || size.height !== expectedHeight) {
        logger.warn("[capture] native capture size mismatch, fallback to desktopCapturer", {
          actual: size,
          expected: { width: expectedWidth, height: expectedHeight },
          platform: process.platform,
        });
        return null;
      }
      return {
        width: size.width,
        height: size.height,
        png: bytes,
        scaleFactor: scale,
      };
    } catch (error) {
      logger.warn(
        "[capture] native capture failed, fallback to desktopCapturer",
        error instanceof Error ? error.message : String(error),
      );
      return null;
    } finally {
      void rm(dir, { recursive: true, force: true }).catch(() => undefined);
    }
  };
}
