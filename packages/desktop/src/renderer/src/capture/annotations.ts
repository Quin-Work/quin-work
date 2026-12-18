/**
 * 截图标注模型与绘制（预览与导出共用同一套 draw 函数）。
 * 所有坐标均为窗口 CSS 像素；导出时由调用方把 ctx 变换到选区设备像素坐标系。
 */

export interface Point {
  x: number;
  y: number;
}

export type AnnotationTool =
  | "select"
  | "rect"
  | "ellipse"
  | "arrow"
  | "line"
  | "pen"
  | "highlight"
  | "mosaic"
  | "text"
  | "number"
  | "eraser";

export interface ShapeAnnotation {
  id: number;
  type: "rect" | "ellipse" | "arrow" | "line" | "pen" | "highlight" | "mosaic";
  color: string;
  width: number;
  start: Point;
  end: Point;
  points: Point[];
}

export interface TextAnnotation {
  id: number;
  type: "text";
  color: string;
  x: number;
  y: number;
  text: string;
  fontSize: number;
}

export interface NumberAnnotation {
  id: number;
  type: "number";
  color: string;
  x: number;
  y: number;
  index: number;
}

export type Annotation = ShapeAnnotation | TextAnnotation | NumberAnnotation;

/** 标注默认色板（Quin 品牌色优先；均为标注专用高对比纯色）。 */
export const ANNOTATION_COLORS = [
  "var-brand",
  "color-ink",
  "color-red",
  "color-amber",
  "color-green",
  "color-blue",
] as const;
export type AnnotationColorKey = (typeof ANNOTATION_COLORS)[number];

const FALLBACK_COLORS: Record<string, string> = {
  "var-brand": "#2743d9",
  "color-ink": "#111827",
  "color-red": "#dc2626",
  "color-amber": "#d97706",
  "color-green": "#16a34a",
  "color-blue": "#2563eb",
};

/** 把色板键解析成 canvas 可用的具体颜色；品牌色读取主题令牌。 */
export function resolveAnnotationColor(key: string): string {
  if (key === "var-brand") {
    try {
      const value = getComputedStyle(document.documentElement)
        .getPropertyValue("--color-brand")
        .trim();
      if (value) return value;
    } catch {
      // 取主题色失败时回落默认品牌色。
    }
  }
  return FALLBACK_COLORS[key] ?? key;
}

function clampToRect(point: Point, rect: { x: number; y: number; width: number; height: number }): Point {
  return {
    x: Math.min(Math.max(point.x, rect.x), rect.x + rect.width),
    y: Math.min(Math.max(point.y, rect.y), rect.y + rect.height),
  };
}

export function normalizeAnnotationPoints(
  annotation: Annotation,
  bounds: { x: number; y: number; width: number; height: number },
): Annotation {
  if (annotation.type === "text" || annotation.type === "number") {
    const p = clampToRect({ x: annotation.x, y: annotation.y }, bounds);
    return { ...annotation, x: p.x, y: p.y };
  }
  const start = clampToRect(annotation.start, bounds);
  const end = clampToRect(annotation.end, bounds);
  return {
    ...annotation,
    start,
    end,
    points: annotation.points.map((p) => clampToRect(p, bounds)),
  };
}

function drawArrowHead(ctx: CanvasRenderingContext2D, from: Point, to: Point, size: number): void {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const head = Math.max(size * 3.2, 10);
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - head * Math.cos(angle - Math.PI / 7), to.y - head * Math.sin(angle - Math.PI / 7));
  ctx.lineTo(to.x - head * Math.cos(angle + Math.PI / 7), to.y - head * Math.sin(angle + Math.PI / 7));
  ctx.closePath();
  ctx.fill();
}

/** 在 CSS 像素坐标系里绘制一条标注（调用方负责 translate/scale 变换）。 */
export function drawAnnotation(ctx: CanvasRenderingContext2D, annotation: Annotation): void {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (annotation.type === "text") {
    ctx.fillStyle = annotation.color;
    ctx.font = `600 ${annotation.fontSize}px sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText(annotation.text, annotation.x, annotation.y);
    ctx.restore();
    return;
  }
  if (annotation.type === "number") {
    const radius = 13;
    ctx.fillStyle = annotation.color;
    ctx.beginPath();
    ctx.arc(annotation.x, annotation.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(annotation.index), annotation.x, annotation.y + 0.5);
    ctx.restore();
    return;
  }
  ctx.strokeStyle = annotation.color;
  ctx.fillStyle = annotation.color;
  ctx.lineWidth = annotation.width;
  const { start, end } = annotation;
  switch (annotation.type) {
    case "rect": {
      ctx.strokeRect(
        Math.min(start.x, end.x),
        Math.min(start.y, end.y),
        Math.abs(end.x - start.x),
        Math.abs(end.y - start.y),
      );
      break;
    }
    case "ellipse": {
      ctx.beginPath();
      ctx.ellipse(
        (start.x + end.x) / 2,
        (start.y + end.y) / 2,
        Math.abs(end.x - start.x) / 2,
        Math.abs(end.y - start.y) / 2,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      break;
    }
    case "line": {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      break;
    }
    case "arrow": {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      drawArrowHead(ctx, start, end, annotation.width);
      break;
    }
    case "pen": {
      if (annotation.points.length > 0) {
        ctx.beginPath();
        ctx.moveTo(annotation.points[0]!.x, annotation.points[0]!.y);
        for (const point of annotation.points.slice(1)) ctx.lineTo(point.x, point.y);
        ctx.stroke();
      }
      break;
    }
    case "highlight": {
      ctx.save();
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = Math.max(annotation.width * 4, 12);
      ctx.strokeStyle = annotation.color;
      if (annotation.points.length > 0) {
        ctx.beginPath();
        ctx.moveTo(annotation.points[0]!.x, annotation.points[0]!.y);
        for (const point of annotation.points.slice(1)) ctx.lineTo(point.x, point.y);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case "mosaic": {
      // 预览：用半透明网格提示马赛克区域；导出时按像素块真实打码。
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = annotation.color;
      ctx.lineWidth = 1.5;
      const x = Math.min(start.x, end.x);
      const y = Math.min(start.y, end.y);
      const w = Math.abs(end.x - start.x);
      const h = Math.abs(end.y - start.y);
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = "rgba(128,128,128,0.18)";
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      break;
    }
  }
  ctx.restore();
}

/** 对导出 canvas 的指定区域做像素化（马赛克）。 */
export function applyMosaicToCanvas(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; width: number; height: number },
  blockSize: number,
): void {
  const x = Math.max(0, Math.round(rect.x));
  const y = Math.max(0, Math.round(rect.y));
  const width = Math.round(rect.width);
  const height = Math.round(rect.height);
  if (width <= 0 || height <= 0) return;
  const block = Math.max(2, Math.round(blockSize));
  const image = ctx.getImageData(x, y, width, height);
  const data = image.data;
  for (let by = 0; by < height; by += block) {
    for (let bx = 0; bx < width; bx += block) {
      const sampleX = Math.min(bx + Math.floor(block / 2), width - 1);
      const sampleY = Math.min(by + Math.floor(block / 2), height - 1);
      const sampleIndex = (sampleY * width + sampleX) * 4;
      const r = data[sampleIndex] ?? 0;
      const g = data[sampleIndex + 1] ?? 0;
      const b = data[sampleIndex + 2] ?? 0;
      const a = data[sampleIndex + 3] ?? 255;
      const maxY = Math.min(by + block, height);
      const maxX = Math.min(bx + block, width);
      for (let py = by; py < maxY; py += 1) {
        for (let px = bx; px < maxX; px += 1) {
          const index = (py * width + px) * 4;
          data[index] = r;
          data[index + 1] = g;
          data[index + 2] = b;
          data[index + 3] = a;
        }
      }
    }
  }
  ctx.putImageData(image, x, y);
}

/** 合成选区导出 PNG（含标注）。选区为窗口 CSS 像素；scale 为冻结帧设备像素倍率。 */
export async function compositeSelectionToPng(options: {
  baseCanvas: HTMLCanvasElement;
  selection: { x: number; y: number; width: number; height: number };
  scale: number;
  annotations: readonly Annotation[];
  maxSide?: number;
}): Promise<Uint8Array> {
  const { baseCanvas, selection, scale, annotations } = options;
  const deviceWidth = Math.max(1, Math.round(selection.width * scale));
  const deviceHeight = Math.max(1, Math.round(selection.height * scale));
  const output = document.createElement("canvas");
  output.width = deviceWidth;
  output.height = deviceHeight;
  const ctx = output.getContext("2d");
  if (!ctx) throw new Error("无法创建导出画布");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    baseCanvas,
    Math.round(selection.x * scale),
    Math.round(selection.y * scale),
    deviceWidth,
    deviceHeight,
    0,
    0,
    deviceWidth,
    deviceHeight,
  );
  // 马赛克先作用于底图像素，再画矢量标注。
  for (const annotation of annotations) {
    if (annotation.type !== "mosaic") continue;
    const x = Math.min(annotation.start.x, annotation.end.x);
    const y = Math.min(annotation.start.y, annotation.end.y);
    applyMosaicToCanvas(
      ctx,
      {
        x: (x - selection.x) * scale,
        y: (y - selection.y) * scale,
        width: Math.abs(annotation.end.x - annotation.start.x) * scale,
        height: Math.abs(annotation.end.y - annotation.start.y) * scale,
      },
      Math.max(6, 8 * scale),
    );
  }
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-selection.x, -selection.y);
  for (const annotation of annotations) {
    if (annotation.type === "mosaic") continue;
    drawAnnotation(ctx, annotation);
  }
  ctx.restore();
  const blob = await new Promise<Blob | null>((resolve) => output.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("导出 PNG 失败");
  const buffer = await blob.arrayBuffer();
  return new Uint8Array(buffer);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}
