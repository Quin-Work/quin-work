import type { BrowserWindow } from "electron";
// 用命名空间导入而不是命名导入：本文件同时被 node:test 直接加载，
// 命名导入在纯 Node 下会因 electron 的 CJS 入口没有对应命名导出而抛 SyntaxError；
// 命名空间导入在 Node 下只得到 undefined，纯函数测试因此不受影响。
import * as electronRuntime from "electron";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PetLayout } from "./desktopPetGeometry.js";

export type HitRect = [number, number, number, number];
export const PET_FALLBACK_HIT_RECT: HitRect = [24, 20, 224, 236];
export const PET_FPS = 24;
/** celebrate 素材在窗口内整体下移的视觉偏移（源像素），与渲染层 translateY 补偿对应。 */
export const PET_CELEBRATE_OFFSET_Y = 14;

export function resolveFrameIndex(playedMs: number, frameCount: number, loop: boolean): number {
  if (frameCount <= 0) return 0;
  const raw = Math.floor((Math.max(0, playedMs) * PET_FPS) / 1000);
  return loop ? raw % frameCount : Math.min(frameCount - 1, raw);
}

/**
 * 把屏幕光标坐标换算为宠物素材的源像素坐标。
 *
 * `visualOffsetY` 是素材在窗口内的视觉下移量（源像素，例如 celebrate 的 14px）。
 * 渲染层按源像素布局并整体缩放 petScale，因此它映射到屏幕上的偏移是
 * `visualOffsetY * petScale` 个屏幕像素；换算回源坐标时先在屏幕空间减掉该偏移，
 * 再除以 petScale，等价于减去 `visualOffsetY` 后缩放。
 */
export function cursorToSourcePoint(
  cursor: { x: number; y: number },
  winOrigin: { x: number; y: number },
  layout: { petScale: number; padding: number },
  visualOffsetY = 0,
): { x: number; y: number } {
  return {
    x: (cursor.x - winOrigin.x - layout.padding) / layout.petScale,
    y:
      (cursor.y - winOrigin.y - layout.padding - visualOffsetY * layout.petScale) /
      layout.petScale,
  };
}

export function resolveHitRect(
  frames: readonly HitRect[],
  frameIndex: number,
  fallback: HitRect = PET_FALLBACK_HIT_RECT,
): HitRect {
  if (frames.length === 0) return fallback;
  return frames[Math.min(frames.length - 1, Math.max(0, frameIndex))] ?? fallback;
}

export function isPointInRect(
  point: { x: number; y: number },
  rect: HitRect,
): boolean {
  return point.x >= rect[0] && point.y >= rect[1] && point.x < rect[2] && point.y < rect[3];
}

/**
 * 判断当前光标是否应让窗口穿透鼠标事件。
 *
 * 拖拽中永不穿透；光标在窗口外一律穿透；窗口内则把光标换算为素材源坐标，
 * 按当前帧热区判断（帧数据过期时回退到静态包络）。
 */
export function shouldIgnoreMouse(params: {
  cursor: { x: number; y: number };
  winBounds: { x: number; y: number; width: number; height: number };
  layout: { petScale: number; padding: number };
  hitRect: HitRect;
  animation: string;
  dragging: boolean;
  stale: boolean;
}): boolean {
  if (params.dragging) return false;
  const { cursor, winBounds } = params;
  if (
    cursor.x < winBounds.x ||
    cursor.y < winBounds.y ||
    cursor.x >= winBounds.x + winBounds.width ||
    cursor.y >= winBounds.y + winBounds.height
  ) {
    return true;
  }
  const offsetY = params.animation === "celebrate" ? PET_CELEBRATE_OFFSET_Y : 0;
  const point = cursorToSourcePoint(cursor, winBounds, params.layout, offsetY);
  const rect = params.stale ? PET_FALLBACK_HIT_RECT : params.hitRect;
  return !isPointInRect(point, rect);
}

/** 热区轮询间隔：50ms 兼顾跟手与主进程开销。 */
export const HIT_TEST_INTERVAL_MS = 50;
/** 渲染层超过该时长未上报帧号时视为数据过期，回退到静态包络，避免热区卡在旧姿态。 */
export const FRAME_STALE_MS = 500;

export interface HitTestControllerOptions {
  getWindow: () => BrowserWindow | null;
  /** 每次轮询都重新取布局：显示器变化后 petScale / padding 会随之更新。 */
  getLayout: () => PetLayout;
  /** 桌宠素材根目录（含 hitmaps 子目录）。 */
  assetsDir: string;
  logger: { warn: (...args: unknown[]) => void };
}

export interface HitTestController {
  /** 渲染层上报当前动画与帧号，用于查逐帧热区。 */
  updateFrame(animation: string, frameIndex: number): void;
  /** 拖拽期间强制不穿透，避免窗口移动时指针事件被系统吞掉。 */
  setDragging(value: boolean): void;
  dispose(): void;
}

/**
 * 创建透明区域点击穿透控制器。
 *
 * 轮询鼠标位置并用当前帧热区判断是否位于宠物身体上：
 * - 在热区内：取消穿透，窗口可接收点击/右键/拖拽；
 * - 在热区外：开启穿透，点击落到桌面或其他窗口；
 * - 拖拽中：强制取消穿透。
 *
 * 仅在穿透状态发生变化时调用 setIgnoreMouseEvents，避免高频切换引发闪烁。
 */
export function createHitTestController(options: HitTestControllerOptions): HitTestController {
  const hitmaps = new Map<string, HitRect[]>();
  let currentAnimation = "idle-standing";
  let currentFrame = 0;
  let frameUpdatedAt = 0;
  let dragging = false;
  // null 表示尚未同步过，保证窗口创建后第一次轮询一定会下发一次状态。
  let mouseIgnored: boolean | null = null;

  const loadHitmap = (animation: string): HitRect[] => {
    const cached = hitmaps.get(animation);
    if (cached) return cached;
    try {
      const raw = JSON.parse(
        readFileSync(join(options.assetsDir, "hitmaps", `${animation}.json`), "utf8"),
      ) as { frames: HitRect[] };
      const frames = Array.isArray(raw.frames) ? raw.frames : [];
      hitmaps.set(animation, frames);
      return frames;
    } catch (error) {
      // 单个动画素材缺失不应导致轮询崩溃；后续同动画直接命中空缓存。
      options.logger.warn("[desktop-pet] hitmap load failed", { animation, error });
      hitmaps.set(animation, []);
      return [];
    }
  };

  const setIgnored = (win: BrowserWindow, ignored: boolean) => {
    if (mouseIgnored === ignored) return;
    mouseIgnored = ignored;
    if (ignored) win.setIgnoreMouseEvents(true, { forward: true });
    else win.setIgnoreMouseEvents(false);
  };

  const timer = setInterval(() => {
    const win = options.getWindow();
    if (!win || win.isDestroyed()) return;

    const bounds = win.getBounds();
    const cursor = electronRuntime.screen.getCursorScreenPoint();
    // 帧数据过期时无需加载热区文件，直接使用静态包络判定。
    const stale = Date.now() - frameUpdatedAt > FRAME_STALE_MS;
    const hitRect = stale
      ? PET_FALLBACK_HIT_RECT
      : resolveHitRect(loadHitmap(currentAnimation), currentFrame, PET_FALLBACK_HIT_RECT);
    const ignored = shouldIgnoreMouse({
      cursor,
      winBounds: bounds,
      layout: options.getLayout(),
      hitRect,
      animation: currentAnimation,
      dragging,
      stale,
    });
    setIgnored(win, ignored);
  }, HIT_TEST_INTERVAL_MS);

  return {
    updateFrame(animation, frameIndex) {
      currentAnimation = animation;
      currentFrame = frameIndex;
      frameUpdatedAt = Date.now();
    },
    setDragging(value) {
      dragging = value;
    },
    dispose() {
      clearInterval(timer);
    },
  };
}
