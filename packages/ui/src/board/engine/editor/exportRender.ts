import type { BoardBounds } from "../geometry.js";
import { centeredCameraFor } from "./camera.js";
import type { BoardEditor } from "./Editor.js";
import { renderEditorScene } from "./sceneRender.js";

/**
 * 把画板的某个页面区域渲染进一张**离屏画布**（导出图片用，FR-20.26）。
 *
 * 三条刻意的决定：
 * - **复用同一套渲染**（`renderEditorScene`）：导出必须是"看到什么导出什么"，
 *   另写一套绘制迟早与界面漂移（旧画布也是这个理由）；
 * - **只临时换相机，不动视图状态**：导出期间把相机换成"正好框住这个区域"的那一台，画完立刻还原。
 *   不走 `setCamera` 是有意的——那会发事件、改界面，而相机在这里只是渲染参数；
 * - **画完补一次重渲染**：临时相机期间产物覆盖层的位置被顺手写成了导出坐标
 *   （`publishArtifactLayout` 照常被调用），立刻重渲染把它们放回界面坐标。
 *   浏览器只会在当前任务跑完后才绘制，所以用户看不到中间那一帧。
 */
export function renderBoardRegionToCanvas(
  editor: BoardEditor,
  options: { readonly bounds: BoardBounds; readonly scale: number; readonly transparent?: boolean },
): HTMLCanvasElement | null {
  const width = Math.max(1, Math.round(options.bounds.w * options.scale));
  const height = Math.max(1, Math.round(options.bounds.h * options.scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx === null) return null;

  const previous = editor.camera;
  editor.camera = centeredCameraFor(options.bounds, { h: height, w: width }, options.scale);
  try {
    // dpr 固定 1：这张画布本身就是"像素尺寸"，再乘一次设备像素比会把图放大一倍。
    renderEditorScene(editor, ctx, width, height, 1, { transparent: options.transparent });
  } finally {
    editor.camera = previous;
  }
  editor.requestRender();
  return canvas;
}
