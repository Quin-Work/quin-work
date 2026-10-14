import { FONTS, FONT_SIZES, NOTE_FONT_SIZES, type BoardFontName, type BoardSizeId } from "../palette.js";
import type { BoardShapeRecord } from "./types.js";

/**
 * 文字排版：换行、行高、（可注入的）文本度量。
 * 出处：移植自 Quickdraw v0.2.0 `shapes.js` 的 wrapLines / textLayout / noteLayout / geoLabelLayout / lineBaseline。
 *
 * **度量器可注入**是移植的重构增量：上游直接用 OffscreenCanvas/document，
 * 在 node 测试环境里两者都不存在；注入一个确定性的假度量器后，换行与布局就能在
 * 无 DOM 的测试里验证（浏览器路径不变）。
 */

export interface BoardTextMeasurer {
  font: string;
  measureText(text: string): { width: number };
}

let measureOverride: BoardTextMeasurer | null = null;
let measureContext: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;

/** 测试注入：传 `null` 恢复默认（浏览器）度量器。 */
export function setBoardTextMeasurer(measurer: BoardTextMeasurer | null): void {
  measureOverride = measurer;
}

function measurer(): BoardTextMeasurer {
  if (measureOverride !== null) return measureOverride;
  if (measureContext === null) {
    const surface =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(1, 1)
        : document.createElement("canvas");
    measureContext = surface.getContext("2d") as CanvasRenderingContext2D;
  }
  return measureContext;
}

export interface BoardTextLine {
  readonly text: string;
  readonly w: number;
}

export interface BoardTextLayout {
  readonly lines: readonly BoardTextLine[];
  readonly fontSize: number;
  readonly font: string;
  readonly lineHeight: number;
  readonly w: number;
  readonly h: number;
}

/** 排版缓存：以 props 对象为键（记录不可变，替换即失效）。文字/便签/geo 标签各一份（类型互不兼容，不共用）。 */
const textLayoutCache = new WeakMap<object, BoardTextLayout>();
const noteLayoutCache = new WeakMap<object, BoardNoteLayout>();
const geoLabelCache = new WeakMap<object, BoardGeoLabelLayout>();

function wrapLines(text: unknown, font: string, fontSize: number, maxWidth: number): BoardTextLine[] {
  const context = measurer();
  context.font = `500 ${fontSize}px ${font}`;
  const out: BoardTextLine[] = [];
  for (const paragraph of String(text ?? "").split("\n")) {
    if (paragraph === "") {
      out.push({ text: "", w: 0 });
      continue;
    }
    let line = "";
    for (const word of paragraph.split(/(\s+)/u)) {
      const candidate = line + word;
      if (line !== "" && maxWidth !== 0 && context.measureText(candidate).width > maxWidth) {
        out.push({ text: line, w: context.measureText(line).width });
        line = word.trimStart();
      } else {
        line = candidate;
      }
    }
    out.push({ text: line, w: context.measureText(line).width });
  }
  return out;
}

/** 文本形状的布局（按 props 对象身份缓存；记录不可变，替换即失效）。 */
export function textLayout(shape: BoardShapeRecord & { readonly type: "text" }): BoardTextLayout {
  const p = shape.props;
  const cached = textLayoutCache.get(p);
  if (cached) return cached;
  const fontSize = FONT_SIZES[p.size] * (p.scale ?? 1);
  const font = FONTS[p.font ?? "draw"];
  const lineHeight = fontSize * 1.32;
  const maxWidth = p.autosize === false && p.w ? p.w : 0;
  const lines = wrapLines(p.text, font, fontSize, maxWidth);
  const width =
    maxWidth || Math.max(8, ...lines.map((line) => line.w)) + 2;
  const layout: BoardTextLayout = {
    lines,
    fontSize,
    font,
    lineHeight,
    w: width,
    h: Math.max(lineHeight, lines.length * lineHeight),
  };
  textLayoutCache.set(p, layout);
  return layout;
}

export interface BoardNoteLayout {
  readonly lines: readonly BoardTextLine[];
  readonly fontSize: number;
  readonly font: string;
  readonly lineHeight: number;
  readonly textH: number;
  readonly boxH: number;
}

export function noteLayout(shape: BoardShapeRecord & { readonly type: "note" }): BoardNoteLayout {
  const p = shape.props;
  const cached = noteLayoutCache.get(p);
  if (cached) return cached;
  const fontSize = NOTE_FONT_SIZES[p.size];
  const font = FONTS[p.font ?? "draw"];
  const lineHeight = fontSize * 1.35;
  const lines = wrapLines(p.text, font, fontSize, 200 - 40);
  const textH = lines.length * lineHeight;
  const layout: BoardNoteLayout = {
    lines,
    fontSize,
    font,
    lineHeight,
    textH,
    boxH: Math.max(200, textH + 40),
  };
  noteLayoutCache.set(p, layout);
  return layout;
}

export interface BoardGeoLabelLayout {
  readonly lines: readonly BoardTextLine[];
  readonly fontSize: number;
  readonly font: string;
  readonly lineHeight: number;
  readonly textH: number;
}

/** 几何形状的内置标签排版；没有 label 时返回 null。 */
export function geoLabelLayout(
  shape: BoardShapeRecord & { readonly type: "geo" },
): BoardGeoLabelLayout | null {
  const p = shape.props;
  if (!p.label) return null;
  const cached = geoLabelCache.get(p);
  if (cached) return cached;
  const fontSize = FONT_SIZES[p.labelSize ?? "s"];
  const font = FONTS[p.font ?? "draw"];
  const lineHeight = fontSize * 1.3;
  const lines = wrapLines(p.label, font, fontSize, Math.max(24, p.w - 24));
  const layout: BoardGeoLabelLayout = { lines, fontSize, font, lineHeight, textH: lines.length * lineHeight };
  geoLabelCache.set(p, layout);
  return layout;
}

const baselineCache = new Map<string, number>();

/**
 * 文本基线的 y 值。
 *
 * 编辑用的 textarea 按 CSS 行盒公式（ascent+descent 外侧的半行距）定位字形，
 * 而 canvas 的 `middle` 以 em 方块居中——两者差几个像素，提交的文字就会跳一下。
 * 改用 `alphabetic` 画在 CSS 基线上，canvas 与 textarea 就对齐了。
 */
export function lineBaseline(font: string, fontSize: number, lineHeight: number): number {
  const key = `${fontSize}|${lineHeight}|${font}`;
  const cached = baselineCache.get(key);
  if (cached !== undefined) return cached;
  const context = measurer();
  context.font = `500 ${fontSize}px ${font}`;
  const metrics = context.measureText("Mg");
  const ascent =
    "fontBoundingBoxAscent" in metrics && typeof metrics.fontBoundingBoxAscent === "number"
      ? metrics.fontBoundingBoxAscent
      : fontSize * 0.8;
  const descent =
    "fontBoundingBoxDescent" in metrics && typeof metrics.fontBoundingBoxDescent === "number"
      ? metrics.fontBoundingBoxDescent
      : fontSize * 0.2;
  const baseline = (lineHeight - (ascent + descent)) / 2 + ascent;
  baselineCache.set(key, baseline);
  return baseline;
}

export function fontOf(name: BoardFontName | undefined): string {
  return FONTS[name ?? "draw"];
}

export function fontScaleHint(size: BoardSizeId): number {
  return FONT_SIZES[size];
}
