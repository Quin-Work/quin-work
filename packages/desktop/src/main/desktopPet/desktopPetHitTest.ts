import type { BrowserWindow } from "electron";
// 用命名空间导入而不是命名导入：本文件同时被 node:test 直接加载，
// 命名导入在纯 Node 下会因 electron 的 CJS 入口没有对应命名导出而抛 SyntaxError；
// 命名空间导入在 Node 下只得到 undefined，纯函数测试因此不受影响。
import * as electronRuntime from "electron";
import { readFileSync } from "node:fs";
import {
  expandHitRect,
  resolveRowWindowShape,
  type PetLayout,
  type RowHitboxTable,
  type WindowRect,
} from "./desktopPetGeometry.js";

export type HitRect = [number, number, number, number];
/** 热区表缺失或单元格未收录时的兜底包络（源像素）。 */
export const PET_FALLBACK_HIT_RECT: HitRect = [16, 8, 176, 194];
export const PET_FPS = 24;

export function resolveFrameIndex(playedMs: number, frameCount: number, loop: boolean): number {
  if (frameCount <= 0) return 0;
  const raw = Math.floor((Math.max(0, playedMs) * PET_FPS) / 1000);
  return loop ? raw % frameCount : Math.min(frameCount - 1, raw);
}

/**
 * 把屏幕光标坐标换算为宠物素材的源像素坐标。
 *
 * 窗口是正方形，单元格在窗口内水平居中：水平方向要扣除透明边距 padding
 * 与居中偏移 cellOffsetX，垂直方向只扣 padding。渲染层按源像素布局并整体
 * 缩放 petScale，因此换算回源坐标时先在屏幕空间减掉偏移，再除以 petScale。
 */
export function cursorToSourcePoint(
  cursor: { x: number; y: number },
  winOrigin: { x: number; y: number },
  layout: { petScale: number; padding: number; cellOffsetX: number },
): { x: number; y: number } {
  return {
    x: (cursor.x - winOrigin.x - layout.padding - layout.cellOffsetX) / layout.petScale,
    y: (cursor.y - winOrigin.y - layout.padding) / layout.petScale,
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
 * 按渲染层上报的当前图集单元格热区判断。
 */
export function shouldIgnoreMouse(params: {
  cursor: { x: number; y: number };
  winBounds: { x: number; y: number; width: number; height: number };
  layout: { petScale: number; padding: number; cellOffsetX: number };
  hitRect: HitRect;
  dragging: boolean;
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
  const point = cursorToSourcePoint(cursor, winBounds, params.layout);
  return !isPointInRect(point, params.hitRect);
}

/**
 * 热区轮询间隔：16ms ≈ 60fps。
 *
 * 鼠标刚移到宠物身上、或刚停下的瞬间右键时，窗口若还处于 setIgnoreMouseEvents(true)
 * 状态，右键会被穿透到桌面，用户观感就是「要点两次才弹菜单」。50ms 最多带来 3 帧延迟，
 * 16ms 保证穿透状态在 1 帧内切换。
 * 开销可控：每 tick 只有一次 getBounds + getCursorScreenPoint + 一次内存表查询，
 * 热区表加载后常驻缓存，不涉及任何文件 IO。
 */
export const HIT_TEST_INTERVAL_MS = 16;

/**
 * 热区外扩像素（源像素）。
 * 每格 alpha 包络紧贴身体，落在边缘会被判成穿透；外扩 6px 让「点偏一点」也能命中。
 */
export const HIT_RECT_EXPAND_PX = 6;

/** atlas-hitboxes.json 的结构：键为「行-列」，值为该单元格的热区（源像素）。 */
export type HitboxTable = RowHitboxTable;

export interface HitTestControllerOptions {
  getWindow: () => BrowserWindow | null;
  /** 每次轮询都重新取布局：显示器变化后 petScale / padding 会随之更新。 */
  getLayout: () => PetLayout;
  /** 图集热区表 atlas-hitboxes.json 的绝对路径。 */
  hitboxesPath: string;
  logger: { warn: (...args: unknown[]) => void };
  /**
   * 光标相对单元格中心的偏移（屏幕像素），供视线跟随使用。
   * 全屏范围都上报：宠物窗口只是一个几百像素的小方块，若只在窗口内上报，
   * 用户鼠标绝大多数时间都在窗口外，视线会一直回落正面而形同虚设。
   * 调用方需按 petScale 换算回源像素后再判死区与最大跟随距离。
   */
  onCursorMoved?: (offset: { dx: number; dy: number }) => void;
  /**
   * 当前图集行的窗口裁剪区域变化回调（行变化或布局重排后触发）。
   * 同一行内换列不会重复调用，避免高频轮询反复 setShape。
   */
  onRowChanged?: (row: number, shape: readonly WindowRect[]) => void;
  /**
   * 每个轮询帧回调一次屏幕光标坐标，供系统级空闲判定复用同一 16ms 轮询。
   * 与 onCursorMoved 的区别：这里给的是绝对屏幕坐标，调用方自行比较位移。
   */
  onTick?: (cursor: { x: number; y: number }) => void;
}

export interface HitTestController {
  /** 渲染层上报当前图集单元（行/列），用于查该单元格热区并按行重算窗口裁剪。 */
  updateCell(row: number, col: number): void;
  /** 布局变化后按当前行重算窗口裁剪；尚未收到任何帧时返回 false（调用方回退静态包络）。 */
  refreshShape(): boolean;
  /** 拖拽期间强制不穿透，避免窗口移动时指针事件被系统吞掉。 */
  setDragging(value: boolean): void;
  dispose(): void;
}

/**
 * 创建透明区域点击穿透控制器。
 *
 * 轮询鼠标位置并按「图集行+列」查当前单元格热区判断是否位于宠物身体上：
 * - 在热区内：取消穿透，窗口可接收点击/右键/拖拽；
 * - 在热区外：开启穿透，点击落到桌面或其他窗口；
 * - 拖拽中：强制取消穿透。
 *
 * 仅在穿透状态发生变化时调用 setIgnoreMouseEvents，避免高频切换引发闪烁。
 */
export function createHitTestController(options: HitTestControllerOptions): HitTestController {
  // 热区表加载成功后常驻内存；失败只记一次日志，避免 16ms 轮询刷屏。
  let table: HitboxTable | null = null;
  let loadFailed = false;
  let currentRow = 0;
  let currentCol = 0;
  // 上一次应用窗口裁剪时所在的行；null 表示本窗口尚未上报过任何帧。
  // 与 currentRow 分开记录，才能让首帧（row 可能也是 0）也触发一次按行裁剪。
  let lastShapeRow: number | null = null;
  let dragging = false;
  // null 表示尚未同步过，保证窗口创建后第一次轮询一定会下发一次状态。
  let mouseIgnored: boolean | null = null;

  const loadHitboxes = (): HitboxTable | null => {
    if (table || loadFailed) return table;
    try {
      const parsed = JSON.parse(readFileSync(options.hitboxesPath, "utf8")) as HitboxTable;
      if (!parsed || typeof parsed !== "object" || !parsed.cells) {
        throw new Error("invalid hitbox table");
      }
      table = parsed;
      return table;
    } catch (error) {
      // 缺文件或格式错误不应导致轮询崩溃；后续一律使用兜底包络。
      loadFailed = true;
      options.logger.warn("[desktop-pet] hitboxes load failed", { error });
      return null;
    }
  };

  /** 当前单元格热区；查表未命中时回退静态包络。 */
  const currentRect = (): HitRect => {
    const loaded = loadHitboxes();
    if (!loaded) return PET_FALLBACK_HIT_RECT;
    const rect = loaded.cells[`${currentRow}-${currentCol}`];
    if (!rect) return PET_FALLBACK_HIT_RECT;
    // 热区外扩与窗口裁剪共用 expandHitRect，保证两处边界始终一致。
    return expandHitRect(rect, loaded.cellWidth, loaded.cellHeight, HIT_RECT_EXPAND_PX);
  };

  /** 按指定行计算窗口裁剪区域；布局取最新的，热区表缺失时内部回退静态包络。 */
  const resolveShapeForRow = (row: number): WindowRect[] => {
    const layout = options.getLayout();
    return resolveRowWindowShape(loadHitboxes(), row, layout, HIT_RECT_EXPAND_PX);
  };

  const emitRowShape = (row: number): boolean => {
    if (!options.onRowChanged) return false;
    options.onRowChanged(row, resolveShapeForRow(row));
    return true;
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
    const layout = options.getLayout();

    // 系统级空闲判定：复用同一轮询采样光标位置，避免再开一条定时器。
    options.onTick?.(cursor);

    // 视线跟随：上报光标相对单元格中心的偏移（屏幕像素），全屏范围都算。
    if (options.onCursorMoved) {
      const centerX =
        bounds.x + layout.padding + layout.cellOffsetX + layout.cellWidth / 2;
      const centerY = bounds.y + layout.padding + layout.petSize / 2;
      options.onCursorMoved({ dx: cursor.x - centerX, dy: cursor.y - centerY });
    }

    const ignored = shouldIgnoreMouse({
      cursor,
      winBounds: bounds,
      layout,
      hitRect: currentRect(),
      dragging,
    });
    setIgnored(win, ignored);
  }, HIT_TEST_INTERVAL_MS);

  return {
    updateCell(row, col) {
      currentRow = row;
      currentCol = col;
      // 窗口只按行裁剪：同一行内的帧切换不改变并集，跳过重复 setShape。
      if (lastShapeRow === row) return;
      lastShapeRow = row;
      emitRowShape(row);
    },
    refreshShape() {
      // 缩放/跨屏后布局变了，但当前行没变，需要主动按新布局重算一次。
      if (lastShapeRow === null) return false;
      return emitRowShape(lastShapeRow);
    },
    setDragging(value) {
      dragging = value;
    },
    dispose() {
      clearInterval(timer);
    },
  };
}
