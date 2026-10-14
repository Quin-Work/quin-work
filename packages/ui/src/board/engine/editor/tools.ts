
/**
 * 工具与样式的**纯决策**。出处：移植自 Quickdraw v0.2.0 `editor.js` 的
 * setTool / setStyle / currentStyles 段；把"改什么"从"怎么改"里抽出来，
 * 让这些规则在没有 DOM 的测试里成立（Editor 只负责调 store 与发事件）。
 */

export const TOOL_IDS = [
  "select",
  "hand",
  "draw",
  "highlight",
  "eraser",
  "laser",
  "arrow",
  "line",
  "geo",
  "text",
  "note",
] as const;

export type BoardToolId = (typeof TOOL_IDS)[number];

export function isToolId(value: string): value is BoardToolId {
  return (TOOL_IDS as readonly string[]).includes(value);
}

/** 切工具时的选择语义：离开 select 就清空选择（画笔没有"选中的形状"概念）。 */
export function selectionAfterToolChange(
  tool: BoardToolId,
  currentSelectionIds: readonly string[],
): readonly string[] {
  return tool === "select" ? currentSelectionIds : [];
}

/**
 * 样式键 → 适用的形状类型（上游 `APPLIES` 表）。`fill` 只对几何形状有意义；
 * `font` 对 text/note/geo（geo 是内置标签）。
 */
export const STYLE_TARGETS: Readonly<
  Record<"color" | "size" | "dash" | "fill" | "font", readonly string[]>
> = {
  color: ["draw", "highlight", "geo", "arrow", "line", "text", "note"],
  size: ["draw", "highlight", "geo", "arrow", "line", "text", "note"],
  dash: ["draw", "geo", "arrow", "line"],
  fill: ["geo"],
  font: ["text", "note", "geo"],
};

export type BoardStyleKey = keyof typeof STYLE_TARGETS;

export interface BoardStyleBearer {
  readonly type: string;
  readonly props: Record<string, unknown>;
}

/**
 * 对选中项应用一个样式键（一个事务内逐个改；不适用的类型跳过）。
 * `store` 只需要 put/update/get/transact（BoardStore 即满足）。
 */
export function applyStyleToSelection<Store extends { get(id: string): { type: unknown; props: unknown } | undefined }>(
  store: Store & {
    transact(fn: () => void): void;
    update(id: string, patch: { props: Record<string, unknown> }): void;
  },
  selectionIds: readonly string[],
  key: BoardStyleKey,
  value: string,
): void {
  const targets = STYLE_TARGETS[key];
  store.transact(() => {
    for (const id of selectionIds) {
      const shape = store.get(id);
      if (shape !== undefined && targets.includes(String(shape.type))) {
        store.update(id, { props: { [key]: value } });
      }
    }
  });
}

/**
 * 选中项的**共享样式**（某键在选中项之间值不一致 → 该键为 `null` = 混合）；
 * 没有选中项时返回笔的样式。
 */
export function mergedStylesOf(
  selectedShapes: readonly BoardStyleBearer[] | undefined,
  penStyles: Record<string, string>,
): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const shape of selectedShapes ?? []) {
    for (const key of ["color", "size", "dash", "fill", "font"] as const) {
      const value = shape.props[key];
      if (value === undefined) continue;
      const candidate = String(value);
      if (!(key in out)) out[key] = candidate;
      else if (out[key] !== candidate) out[key] = null;
    }
  }
  return { ...penStyles, ...out };
}

/** 命中容差：屏幕 8px 折算成页面单位（缩放越大容差越小）。 */
export function hitToleranceForZoom(camera: { readonly z: number }): number {
  return 8 / camera.z;
}

/** 光标跟工具走（对齐 Quickdraw：画笔类十字线、抓手手型、文字/便签输入光标）。 */
export const CURSOR_BY_TOOL: Readonly<Record<BoardToolId, string>> = {
  select: "default",
  hand: "grab",
  draw: "crosshair",
  highlight: "crosshair",
  eraser: "crosshair",
  laser: "crosshair",
  arrow: "crosshair",
  line: "crosshair",
  geo: "crosshair",
  text: "text",
  note: "text",
};
