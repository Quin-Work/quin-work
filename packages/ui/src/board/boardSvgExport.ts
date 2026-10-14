import { strokeOutline } from "./engine/freehand.js";
import { geoPolygon, type BoardBounds, type GeoKind } from "./engine/geometry.js";
import {
  HIGHLIGHT_ALPHA,
  HIGHLIGHT_SCALE,
  INK_SIZES,
  SIZES,
  themeOf,
  type BoardColorId,
  type BoardTheme,
} from "./engine/palette.js";
import { noteLayout, textLayout } from "./engine/shapes/textLayout.js";
import type { BoardShapeRecord } from "./engine/shapes/types.js";
import type { BoardListNode } from "./boardNodeList.js";

/**
 * 画板的**矢量**导出（FR-20.26 的 SVG 那一项）。
 *
 * 与 PNG 的区别：PNG 是"把画布拍下来"，SVG 是"把内容重新描述一遍矢量"——
 * 手绘、几何、连线、文字都按**模型里的数据**重新写成路径/多边形/文本，于是在别的工具里
 * 可以继续编辑、放大不糊。产物卡片与 PNG 一样画成替身卡（它们是 React 组件，见 PNG 那边的理由）。
 *
 * 三条刻意的取舍：
 * - **手绘用压感轮廓**（`strokeOutline`，与画布同一个函数）：SVG 里的笔画和画布上长得一样，
 *   而不是"中线加圆头"的近似；
 * - **网格不导出**：网格是屏幕上的定位辅助，不是内容（PNG 里保留它是因为那是一张"截图语义"的图）；
 * - **图片形状画成占位框**：图片字节在导出时要另走一遍资源读取（CORS / data URL），
 *   而"这张画布上有什么"由清单与卡片标题说清楚——真正的图片内容由清单里的句柄指过去。
 */

export interface BoardSvgExportOptions {
  readonly bounds: BoardBounds;
  /** 产物替身卡（复用清单导出的那套归一）。 */
  readonly cards: readonly BoardListNode[];
  readonly scale: number;
  readonly shapes: readonly BoardShapeRecord[];
  readonly theme: BoardTheme | "light" | "dark";
}

const FONT_STACK = "system-ui, -apple-system, Segoe UI, sans-serif";

export function buildBoardSvg(options: BoardSvgExportOptions): string {
  const theme = typeof options.theme === "string" ? themeOf(options.theme) : options.theme;
  const { bounds, scale } = options;
  const width = Math.max(1, bounds.w * scale);
  const height = Math.max(1, bounds.h * scale);
  // 视框把页面坐标搬到 (0,0)：内容坐标 = (页面坐标 - 区域左上角) × 比例。
  const body: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${round(height)}" viewBox="0 0 ${round(width)} ${round(height)}">`,
    `<rect width="${round(width)}" height="${round(height)}" fill="${theme.background}"/>`,
    `<g transform="translate(${round(-bounds.x * scale)} ${round(-bounds.y * scale)}) scale(${round(scale, 4)})">`,
  ];
  for (const shape of options.shapes) body.push(...shapeToSvg(shape, theme));
  for (const card of options.cards) body.push(...cardToSvg(card));
  body.push("</g>", "</svg>");
  return body.join("\n");
}

/** 一条形状 → 若干 SVG 元素（不认识的类型跳过：宁可少画，也不要画出一个错的东西）。 */
function shapeToSvg(shape: BoardShapeRecord, theme: BoardTheme): string[] {
  const props = shape.props as {
    readonly bend?: number;
    readonly color?: string;
    readonly dash?: string;
    readonly dx?: number;
    readonly dy?: number;
    readonly geo?: string;
    readonly h?: number;
    readonly pts?: readonly number[];
    readonly size?: string;
    readonly text?: string;
    readonly w?: number;
  };
  const roles = theme.colors[(props.color ?? "black") as BoardColorId] ?? theme.colors.black;
  const sizeId = (props.size ?? "m") as keyof typeof SIZES;
  const transform = shape.rot === 0 ? "" : ` transform="rotate(${round(shape.rot, 3)} 0 0)"`;
  const at = ` transform="translate(${round(shape.x)} ${round(shape.y)})${transform}"`;

  switch (shape.type) {
    case "draw":
    case "highlight": {
      const pts = props.pts ?? [];
      if (shape.type === "highlight") {
        const flat = everyThird(pts);
        if (flat.length < 2) return [];
        return [
          `<polyline${at} points="${flat}" fill="none" stroke="${roles.stroke}" stroke-width="${round(SIZES[sizeId] * HIGHLIGHT_SCALE)}" stroke-linecap="round" stroke-linejoin="round" opacity="${round(HIGHLIGHT_ALPHA, 3)}"/>`,
        ];
      }
      const outline = strokeOutline(pts, { simulate: true, size: INK_SIZES[sizeId], taper: true });
      if (outline.length < 4) return [];
      // 压感墨是一条**填充**轮廓（与画布同一个函数），不是描边路径。
      return [`<polygon${at} points="${flatPoints(outline)}" fill="${roles.stroke}"/>`];
    }
    case "arrow":
    case "line": {
      const dx = props.dx ?? 0;
      const dy = props.dy ?? 0;
      const bend = props.bend ?? 0;
      const width = SIZES[sizeId];
      const dash = dashAttr(props.dash, width);
      if (bend === 0) {
        return [
          `<line${at} x1="0" y1="0" x2="${round(dx)}" y2="${round(dy)}" stroke="${roles.stroke}" stroke-width="${round(width)}"${dash} stroke-linecap="round"/>`,
        ];
      }
      const length = Math.hypot(dx, dy) || 1;
      const controlX = dx / 2 + (-dy / length) * bend * 2;
      const controlY = dy / 2 + (dx / length) * bend * 2;
      return [
        `<path${at} d="M 0 0 Q ${round(controlX)} ${round(controlY)} ${round(dx)} ${round(dy)}" fill="none" stroke="${roles.stroke}" stroke-width="${round(width)}"${dash} stroke-linecap="round"/>`,
      ];
    }
    case "geo": {
      const w = props.w ?? 0;
      const h = props.h ?? 0;
      const polygon = geoPolygon((props.geo ?? "rectangle") as GeoKind, w, h);
      const width = SIZES[sizeId];
      const elements = [
        `<polygon${at} points="${flatPoints(polygon)}" fill="${roles.fill}" stroke="${roles.stroke}" stroke-width="${round(width)}"${dashAttr(props.dash, width)}/>`,
      ];
      const label = (props.text ?? "").trim();
      if (label !== "") {
        elements.push(
          `<text${at} x="${round(w / 2)}" y="${round(h / 2)}" fill="${roles.stroke}" font-family="${FONT_STACK}" font-size="14" text-anchor="middle" dominant-baseline="middle">${escapeXml(label)}</text>`,
        );
      }
      return elements;
    }
    case "text": {
      const layout = textLayout(shape as BoardShapeRecord & { readonly type: "text" });
      return layout.lines.length === 0
        ? []
        : [
            `<text${at} fill="${roles.stroke}" font-family="${layout.font}" font-size="${round(layout.fontSize)}">${layout.lines
              .map(
                (line, index) =>
                  `<tspan x="0" y="${round((index + 1) * layout.lineHeight)}">${escapeXml(line.text)}</tspan>`,
              )
              .join("")}</text>`,
          ];
    }
    case "note": {
      const layout = noteLayout(shape as BoardShapeRecord & { readonly type: "note" });
      const w = 200 * ((shape.props as { scale?: number }).scale ?? 1);
      return [
        `<rect${at} width="${round(w)}" height="${round(layout.boxH)}" rx="6" fill="${roles.note}"/>`,
        `<text${at} fill="${theme.noteText}" font-family="${layout.font}" font-size="${round(layout.fontSize)}">${layout.lines
          .map(
            (line, index) =>
              `<tspan x="10" y="${round(20 + (index + 1) * layout.lineHeight)}">${escapeXml(line.text)}</tspan>`,
          )
          .join("")}</text>`,
      ];
    }
    default:
      // 图片形状：字节要另走资源读取，这里画占位框（见文件头第三条取舍）。
      return [
        `<rect${at} width="${round(props.w ?? 0)}" height="${round(props.h ?? 0)}" rx="4" fill="none" stroke="${roles.stroke}" stroke-dasharray="4 4"/>`,
      ];
  }
}

/** 产物替身卡：圆角矩形 + 标题 + 种类（与 PNG 那边同一套观感）。 */
function cardToSvg(card: BoardListNode): string[] {
  const { bounds } = card;
  const title = escapeXml(truncate(card.title, 60));
  const kind = escapeXml(card.kindLabel);
  return [
    `<g transform="translate(${round(bounds.x)} ${round(bounds.y)})">`,
    `<rect width="${round(bounds.w)}" height="${round(bounds.h)}" rx="12" fill="rgba(128,140,160,0.16)" stroke="#4f96f6"/>`,
    `<text x="10" y="26" fill="#4f96f6" font-family="${FONT_STACK}" font-size="14">${title}</text>`,
    `<text x="10" y="46" fill="#4f96f6" font-family="${FONT_STACK}" font-size="11">${kind}</text>`,
    "</g>",
  ];
}

/** 虚线：与画布同一套说法（`draw` 是压感墨，不是虚线；只有 solid/dashed/dotted 三种）。 */
function dashAttr(dash: string | undefined, width: number): string {
  if (dash === "dashed") return ` stroke-dasharray="${round(width * 3)} ${round(width * 2)}"`;
  if (dash === "dotted") return ` stroke-dasharray="${round(width * 0.1)} ${round(width * 2)}"`;
  return "";
}

/** 取出 `[x, y, pressure, …]` 里的坐标对。 */
function everyThird(pts: readonly number[]): string {
  const flat: number[] = [];
  for (let index = 0; index < pts.length; index += 3) {
    flat.push(pts[index] as number, pts[index + 1] as number);
  }
  return flatPoints(flat);
}

function flatPoints(flat: readonly number[]): string {
  const pairs: string[] = [];
  for (let index = 0; index < flat.length; index += 2) {
    pairs.push(`${round(flat[index] ?? 0)},${round(flat[index + 1] ?? 0)}`);
  }
  return pairs.join(" ");
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/** XML 文本转义：`&` 必须最先换（否则会把后换出来的实体再转义一次）。 */
function escapeXml(value: string): string {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;");
}
