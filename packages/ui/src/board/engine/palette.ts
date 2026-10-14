/**
 * 画板的视觉常量：颜色、线宽、虚线风格、字体。出处：移植自 Quickdraw v0.2.0（MIT）
 * `packages/core/src/palette.js`，见本目录 `LICENSE-quickdraw.md`；数值与结构保持一致，
 * 便于后续跟随上游调整。
 */

/** 十二个命名色，白板用户都认识的色板。每个颜色按主题解析：`stroke` 画线与文字，`fill` 是填充形状的淡色身体，`semi` 是中性半透明身体，`note` 是便签纸。 */
export const COLOR_IDS = [
  "black",
  "grey",
  "light-violet",
  "violet",
  "blue",
  "light-blue",
  "yellow",
  "orange",
  "green",
  "light-green",
  "light-red",
  "red",
] as const;

export type BoardColorId = (typeof COLOR_IDS)[number];

export interface BoardColorRoles {
  readonly stroke: string;
  readonly fill: string;
  readonly note: string;
}

const LIGHT: Readonly<Record<BoardColorId, BoardColorRoles>> = {
  black: { stroke: "#1d1d1d", fill: "#e8e8e8", note: "#fdf0a8" },
  grey: { stroke: "#9fa8b2", fill: "#eceef0", note: "#eff0f2" },
  "light-violet": { stroke: "#e085f4", fill: "#f9ebfc", note: "#f5d9fb" },
  violet: { stroke: "#ae3ec9", fill: "#f0dcf5", note: "#e5b9ef" },
  blue: { stroke: "#4263eb", fill: "#dfe5fb", note: "#c0cdf8" },
  "light-blue": { stroke: "#4dabf7", fill: "#e0f0fe", note: "#c6e5fd" },
  yellow: { stroke: "#f1ac4b", fill: "#fcefdc", note: "#fbe5c0" },
  orange: { stroke: "#e16919", fill: "#fae5d5", note: "#f8cfae" },
  green: { stroke: "#099268", fill: "#d3ebe3", note: "#b5e0d1" },
  "light-green": { stroke: "#4cb05e", fill: "#dff0e2", note: "#c5e7cc" },
  "light-red": { stroke: "#f87777", fill: "#fde4e4", note: "#fbcece" },
  red: { stroke: "#e03131", fill: "#f9dcdc", note: "#f4b8b8" },
};

// 便签纸在暗色主题里依旧明亮——便签是暗画布上的"发光物"，便签文字在两种主题里都是深色墨。
const DARK: Readonly<Record<BoardColorId, BoardColorRoles>> = {
  black: { stroke: "#e1e1e1", fill: "#2c2c2c", note: "#fcf089" },
  grey: { stroke: "#93a1ad", fill: "#26292c", note: "#e2e5e8" },
  "light-violet": { stroke: "#e085f4", fill: "#3b2a40", note: "#f2cbfa" },
  violet: { stroke: "#bd63d3", fill: "#352138", note: "#e3aeef" },
  blue: { stroke: "#6285f5", fill: "#20263e", note: "#b4c4f8" },
  "light-blue": { stroke: "#4dabf7", fill: "#1c2c3a", note: "#b9defc" },
  yellow: { stroke: "#f1ac4b", fill: "#382e1e", note: "#fbdda9" },
  orange: { stroke: "#e8833a", fill: "#392619", note: "#f8c69c" },
  green: { stroke: "#12a67c", fill: "#172e27", note: "#a6dcc9" },
  "light-green": { stroke: "#5cbd6e", fill: "#1d3120", note: "#bde4c5" },
  "light-red": { stroke: "#f87777", fill: "#3b2222", note: "#fac1c1" },
  red: { stroke: "#e55959", fill: "#382020", note: "#f3aaaa" },
};

export interface BoardGridPalette {
  readonly minor: string;
  readonly major: string;
}

/** 所有不是形状颜色的主题相关项。 */
export interface BoardTheme {
  readonly id: "light" | "dark";
  readonly background: string;
  readonly colors: Readonly<Record<BoardColorId, BoardColorRoles>>;
  /** 便签墨水在任何便签纸上都保持深色。 */
  readonly noteText: string;
  readonly selection: string;
  readonly selectionFill: string;
  readonly handleFill: string;
  readonly scribble: string;
  readonly grid: { readonly line: BoardGridPalette; readonly dot: BoardGridPalette };
}

export const THEMES: Readonly<Record<"light" | "dark", BoardTheme>> = {
  light: {
    id: "light",
    background: "#fbf9f4", // 暖纸色
    colors: LIGHT,
    noteText: "#1d1d1d",
    selection: "#2f80ec",
    selectionFill: "rgba(47, 128, 236, 0.07)",
    handleFill: "#ffffff",
    scribble: "#f2555a", // 激光笔
    // 可选网格贴在纸面上方：次级刻度低声细语，每五格的主刻度给眼睛一个度量基准。
    // 同等线宽下圆点的墨量远小于横线，所以要更暗一些才达到同样的视觉安静度。
    grid: {
      line: { minor: "rgba(60, 50, 30, 0.13)", major: "rgba(60, 50, 30, 0.26)" },
      dot: { minor: "rgba(60, 50, 30, 0.26)", major: "rgba(60, 50, 30, 0.45)" },
    },
  },
  dark: {
    id: "dark",
    background: "#191713",
    colors: DARK,
    noteText: "#1d1d1d",
    selection: "#4f96f6",
    selectionFill: "rgba(79, 150, 246, 0.09)",
    handleFill: "#26231c",
    scribble: "#f2555a",
    grid: {
      line: { minor: "rgba(255, 246, 224, 0.10)", major: "rgba(255, 246, 224, 0.20)" },
      dot: { minor: "rgba(255, 246, 224, 0.20)", major: "rgba(255, 246, 224, 0.36)" },
    },
  },
};

/** 画布背景。`none` 是素纸；其余都铺同一副格点：横线、笔记本线、圆点、十字（蓝图）、等距三角。 */
export const GRID_IDS = ["none", "lines", "ruled", "dots", "crosses", "iso"] as const;
export type BoardGridId = (typeof GRID_IDS)[number];
/** zoom 1 时的格点间距（页面像素），以及每 N 格的主刻度。 */
export const GRID_STEP = 40;
export const GRID_MAJOR = 5;

export const themeOf = (id: string): BoardTheme => THEMES[id === "dark" ? "dark" : "light"];

/** zoom 1 时的线宽（页面像素）。铅笔的自由手绘轮廓围绕它呼吸；几何形状按它平铺。 */
export const SIZES = { s: 2.5, m: 4, l: 6.5, xl: 10 } as const;
export type BoardSizeId = keyof typeof SIZES;
/** 铅笔的压力墨会细过标称尺寸，S/M 看起来会小一档；给它们补一点。 */
export const INK_SIZES = { s: 3.4, m: 5.2, l: 6.5, xl: 10 } as const;
export const SIZE_IDS = ["s", "m", "l", "xl"] as const;

/** 文本形状 / 标签的字号（页面像素）。 */
export const FONT_SIZES = { s: 20, m: 26, l: 36, xl: 48 } as const;
export const NOTE_FONT_SIZES = { s: 16, m: 20, l: 26, xl: 32 } as const;
export type BoardFontId = keyof typeof FONT_SIZES;

export const DASH_IDS = ["draw", "solid", "dashed", "dotted"] as const;
export type BoardDashId = (typeof DASH_IDS)[number];
export const FILL_IDS = ["none", "semi", "solid", "pattern"] as const;
export type BoardFillId = (typeof FILL_IDS)[number];

export const FONTS = {
  draw: "'Segoe Print', 'Comic Sans MS', 'Chalkboard SE', cursive",
  sans: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', sans-serif",
  serif: "'Iowan Old Style', 'New York', Palatino, Georgia, serif",
  mono: "'SF Mono', ui-monospace, Menlo, monospace",
} as const;
export type BoardFontName = keyof typeof FONTS;

export const GEO_IDS = [
  "rectangle",
  "ellipse",
  "triangle",
  "diamond",
  "hexagon",
  "star",
  "cloud",
] as const;

/** 荧光笔：宽的半透明色带，以正片叠底的方式渗进纸面。 */
export const HIGHLIGHT_ALPHA = 0.55;
/** 色带宽度 = SIZES[size] × 这个系数。 */
export const HIGHLIGHT_SCALE = 4.5;
