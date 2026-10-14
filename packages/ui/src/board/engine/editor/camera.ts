import { clamp, boundsUnion, type BoardBounds } from "../geometry.js";
import type { BoardShapeRecord } from "../shapes/types.js";
import { pageBounds } from "../shapes/bounds.js";

/**
 * 相机数学（**纯函数**）：屏幕坐标 ↔ 页面坐标、平移缩放、适配内容。
 * 出处：移植自 Quickdraw v0.2.0 `editor.js` 的 camera 段；把纯数学从 Editor 类里抽出来，
 * 是为了在没有 DOM 的测试里钉住这些公式（移植的重构增量）。
 *
 * 相机是 `{ x, y, z }`：页面点 p 显示在屏幕上的位置是 `(p + camera.x·1) * z`——
 * 即"相机平移多少页面单位，画面往反方向挪多少"，缩放围绕屏幕原点而非视口中心。
 */

export interface BoardCamera {
  x: number;
  y: number;
  z: number;
}

export const ZOOM_MIN = 0.05;
export const ZOOM_MAX = 8;

/** 编辑器当前样式（新形状的默认色/粗细/虚线/填充/字体）。 */
export interface BoardStyles {
  color: string;
  size: "s" | "m" | "l" | "xl";
  dash: "draw" | "solid" | "dashed" | "dotted";
  fill: "none" | "semi" | "solid" | "pattern";
  font: "draw" | "sans" | "serif" | "mono";
}

export const DEFAULT_STYLES: BoardStyles = {
  color: "blue",
  size: "m",
  dash: "draw",
  fill: "none",
  font: "draw",
};

export interface BoardViewSize {
  w: number;
  h: number;
}

export function screenToPage(camera: BoardCamera, sx: number, sy: number): { x: number; y: number } {
  return { x: sx / camera.z - camera.x, y: sy / camera.z - camera.y };
}

export function pageToScreen(camera: BoardCamera, px: number, py: number): { x: number; y: number } {
  return { x: (px + camera.x) * camera.z, y: (py + camera.y) * camera.z };
}

export function viewportPageBounds(camera: BoardCamera, view: BoardViewSize): BoardBounds {
  return { x: -camera.x, y: -camera.y, w: view.w / camera.z, h: view.h / camera.z };
}

/** 平移：屏幕位移按缩放折算成页面位移。 */
export function pannedCamera(camera: BoardCamera, dxScreen: number, dyScreen: number): BoardCamera {
  return { ...camera, x: camera.x + dxScreen / camera.z, y: camera.y + dyScreen / camera.z };
}

/**
 * 以屏幕点 `(sx, sy)` 为锚缩放 `mult` 倍：锚点下的页面点必须留在原屏幕位置，
 * 否则用户的笔尖会"跳"。
 */
export function zoomedCameraAt(
  camera: BoardCamera,
  sx: number,
  sy: number,
  mult: number,
): BoardCamera {
  const z = clamp(camera.z * mult, ZOOM_MIN, ZOOM_MAX);
  const pagePoint = screenToPage(camera, sx, sy);
  return { z, x: sx / z - pagePoint.x, y: sy / z - pagePoint.y };
}

/**
 * 回到 100%：把"此刻视口中心下的那个页面点"留在原位，只有比例回到 1。
 *
 * 直接 `{ ...camera, z: 1 }` 会让画面整体跳一下——相机是绕屏幕原点缩放的，
 * 而用户点 100% 的期望是"看到的东西别动，只是比例回到 1:1"。
 */
export function resetZoomCamera(camera: BoardCamera, view: BoardViewSize): BoardCamera {
  const center = screenToPage(camera, view.w / 2, view.h / 2);
  return { z: 1, x: view.w / 2 - center.x, y: view.h / 2 - center.y };
}

/**
 * 把某个包围盒居中到视口，**缩放保持不变**：搜索定位、跳到某一项都用它。
 *
 * 为什么不复用 `fitCameraForContent`：那个会改缩放（小目标被放大到 1:1 上限），
 * 而"跳到某一项"不该顺手改用户的视野大小——他只是想看看那个东西在哪。
 */
export function centeredCameraFor(
  target: BoardBounds,
  view: BoardViewSize,
  zoom: number,
): BoardCamera {
  const z = clamp(zoom, ZOOM_MIN, ZOOM_MAX);
  return {
    z,
    x: view.w / 2 / z - (target.x + target.w / 2),
    y: view.h / 2 / z - (target.y + target.h / 2),
  };
}

/** 画板上全部形状的并集包围盒（页面坐标）。 */
export function contentBoundsOf(shapes: readonly BoardShapeRecord[]): BoardBounds | null {
  let bounds: BoardBounds | null = null;
  for (const shape of shapes) {
    bounds = boundsUnion(bounds, pageBounds(shape));
  }
  return bounds;
}

/**
 * 适配内容的相机：内容居中、留 `margin` 比例的内边距。
 * 缩放封顶在 `maxZoom`（默认 1:1）——一小块墨迹不该被放大到铺满屏幕。
 * 返回 `null` 表示内容为空（没有可适配的东西）。
 */
export function fitCameraForContent(
  bounds: BoardBounds | null,
  view: BoardViewSize,
  options: { margin?: number; maxZoom?: number } = {},
): BoardCamera | null {
  if (!bounds || bounds.w <= 0 || bounds.h <= 0) return null;
  const margin = options.margin ?? 0.08;
  const maxZoom = options.maxZoom ?? 1;
  const inset = Math.min(view.w, view.h) * margin;
  const z = clamp(
    Math.min(maxZoom, (view.w - inset * 2) / bounds.w, (view.h - inset * 2) / bounds.h),
    ZOOM_MIN,
    ZOOM_MAX,
  );
  if (!Number.isFinite(z) || z <= 0) return null;
  return {
    z,
    x: view.w / 2 / z - (bounds.x + bounds.w / 2),
    y: view.h / 2 / z - (bounds.y + bounds.h / 2),
  };
}

/**
 * 覆盖式适配一个页面矩形（如远端协作者的视口镜像）：矩形中心保持居中，
 * 画面铺满边到边——长宽比不同时裁切而不是加黑边。
 */
export function followCameraForBounds(
  bounds: BoardBounds | null,
  view: BoardViewSize,
): BoardCamera | null {
  if (!bounds || !(bounds.w > 0) || !(bounds.h > 0)) return null;
  const z = clamp(Math.max(view.w / bounds.w, view.h / bounds.h), ZOOM_MIN, ZOOM_MAX);
  if (!Number.isFinite(z) || z <= 0) return null;
  return { z, x: view.w / 2 / z - (bounds.x + bounds.w / 2), y: view.h / 2 / z - (bounds.y + bounds.h / 2) };
}
