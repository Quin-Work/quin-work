import {
  EraserIcon,
  HandIcon,
  HighlighterIcon,
  ImageIcon,
  MinusIcon,
  MousePointer2Icon,
  MoveUpRightIcon,
  PencilIcon,
  StickyNoteIcon,
  SquareIcon,
  TypeIcon,
  ZapIcon,
  type LucideIcon,
} from "lucide-react";
import type { BoardGridId } from "./engine/index.js";
import type { BoardToolId } from "./engine/editor/tools.js";

/**
 * 画板顶栏与工具条的**纯模型**（PRD-Quin-Work.md 画板面板布局）。
 *
 * 工具清单、背景样式清单、主题模式与"实际用哪个明暗"的算法都放这里，理由与 engine 的纯决策层相同：
 * 规则要能在没有 DOM 的用例里成立，组件只负责把它们摆到屏幕上。
 */

export interface BoardToolEntry {
  readonly Icon: LucideIcon;
  /** dock 上的 `image` 是"选图插入"的动作而非引擎工具，因此 id 允许这一个非工具值。 */
  readonly id: BoardToolId | "image";
  /** 工具名的 i18n key（文案不写死在组件里）。 */
  readonly labelId: string;
}

/**
 * 底部胶囊里的工具顺序：**逐字对齐 Quickdraw 官方 dock**
 * （app.tryquickdraw.com：选择 抓手 ｜ 画笔 橡皮 荧光笔 激光 ｜ 直线 箭头 矩形 文字 便签 图片）。
 *
 * 文字/便签/图片按官方补齐：文字与便签点按即建形并进入就地编辑（BoardTextEditor 覆盖层），
 * 图片按钮打开文件选择（宿主还接了粘贴与拖放）。
 */
export const BOARD_TOOLS: readonly BoardToolEntry[] = [
  { Icon: MousePointer2Icon, id: "select", labelId: "canvas.board.tool.select" },
  { Icon: HandIcon, id: "hand", labelId: "canvas.board.tool.hand" },
  { Icon: PencilIcon, id: "draw", labelId: "canvas.board.tool.draw" },
  { Icon: HighlighterIcon, id: "highlight", labelId: "canvas.board.tool.highlight" },
  { Icon: EraserIcon, id: "eraser", labelId: "canvas.board.tool.eraser" },
  { Icon: ZapIcon, id: "laser", labelId: "canvas.board.tool.laser" },
  { Icon: MinusIcon, id: "line", labelId: "canvas.board.tool.line" },
  { Icon: MoveUpRightIcon, id: "arrow", labelId: "canvas.board.tool.arrow" },
  { Icon: SquareIcon, id: "geo", labelId: "canvas.board.tool.geo" },
  { Icon: TypeIcon, id: "text", labelId: "canvas.board.tool.text" },
  { Icon: StickyNoteIcon, id: "note", labelId: "canvas.board.tool.note" },
  { Icon: ImageIcon, id: "image", labelId: "canvas.board.tool.image" },
];

/** 官方 dock 的分组切分（渲染成分隔线）：选择/抓手 ｜ 画笔类 ｜ 线条与内容。 */
export const BOARD_TOOL_GROUP_SIZES: readonly number[] = [2, 4, 6];

/** 各工具的官方快捷键提示（dock 悬浮 title 用，对齐官方 'Select — V' 形态）。 */
export const BOARD_TOOL_SHORTCUTS: Readonly<Partial<Record<BoardToolId | "image", string>>> = {
  select: "V",
  hand: "H",
  draw: "D",
  highlight: "I",
  eraser: "E",
  laser: "K",
  line: "L",
  arrow: "A",
  geo: "G",
  text: "T",
  note: "N",
};

/** 窄面板时工具的让位顺序（对齐官方 DROP_ORDER：select 与 draw 永不让位）。 */
export const BOARD_TOOL_DROP_ORDER: readonly (BoardToolId | "image")[] = [
  "hand",
  "laser",
  "line",
  "note",
  "image",
  "highlight",
  "text",
  "arrow",
  "eraser",
  "geo",
];

export interface BoardBackgroundEntry {
  readonly id: BoardGridId;
  readonly labelId: string;
}

/** 背景样式（上游 `GRID_IDS` 全套）：素纸 / 横线 / 笔记本线 / 圆点 / 十字 / 等距三角。 */
export const BOARD_BACKGROUNDS: readonly BoardBackgroundEntry[] = [
  { id: "none", labelId: "canvas.board.background.none" },
  { id: "lines", labelId: "canvas.board.background.lines" },
  { id: "ruled", labelId: "canvas.board.background.ruled" },
  { id: "dots", labelId: "canvas.board.background.dots" },
  { id: "crosses", labelId: "canvas.board.background.crosses" },
  { id: "iso", labelId: "canvas.board.background.iso" },
];

/** 默认背景：横线格（`lines`）——与 Quickdraw 官方默认一致。 */
export const DEFAULT_BOARD_BACKGROUND: BoardGridId = "lines";

export const BOARD_THEME_MODES = ["follow", "light", "dark"] as const;
export type BoardThemeMode = (typeof BOARD_THEME_MODES)[number];

/** 主题模式的文案 key（顺序即下拉里的顺序：跟随在最前，因为它是默认）。 */
export const BOARD_THEME_MODE_LABELS: Readonly<Record<BoardThemeMode, string>> = {
  follow: "canvas.board.theme.follow",
  light: "canvas.board.theme.light",
  dark: "canvas.board.theme.dark",
};

export function isBoardThemeMode(value: string | null): value is BoardThemeMode {
  return value !== null && (BOARD_THEME_MODES as readonly string[]).includes(value);
}

export function isBoardBackgroundId(value: string | null): value is BoardGridId {
  return value !== null && BOARD_BACKGROUNDS.some((entry) => entry.id === value);
}

/** 画板实际用的明暗：`follow` 跟应用主题走，其余是显式选择（画板自己的选择不该改应用主题）。 */
export function resolveBoardTheme(
  mode: BoardThemeMode,
  appTheme: "light" | "dark",
): "light" | "dark" {
  return mode === "follow" ? appTheme : mode;
}
