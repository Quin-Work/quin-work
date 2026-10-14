import type { BoardBounds } from "./engine/geometry.js";
import type { BoardRecord } from "./engine/store.js";

/**
 * 「导出节点清单」（PRD-Quin-Work.md FR-20.26 的第三项；画板版）。
 *
 * 输出格式与旧画布的清单（2026-09 已删除，见 board/SPEC.md 与备份包）**刻意一致**
 * （同一个 `# 标题 / 时间 · 条数 / - 条目` 骨架）：
 * 收到清单的人不该因为"导出的是哪套引擎"而拿到两种文件。
 *
 * 三条取舍与旧版同源：
 * - **导出引用而不是内容**：产物写路径 / uri，形状写它上面的字——把图片塞进 Markdown 会让文件从几 KB 变几十 MB；
 * - **顺序 = 画布上的阅读顺序**（上→下、左→右）：与人看到的排列一致，而不是对象键序；
 * - **形状也进清单**：手绘与便签同样是画布上的内容，漏掉等于告诉接收方"这画布只有产物"。
 */

export interface BoardListNode {
  /** 页面坐标下的包围盒（排序与位置行用）。 */
  readonly bounds: BoardBounds;
  /** 产物句柄：工作区路径优先，其次产物 uri。 */
  readonly handle?: string | undefined;
  readonly id: string;
  /** 种类的人类可读名（i18n 在接线处算好）。 */
  readonly kindLabel: string;
  /** 形状上的字（文字 / 便签的内容、几何形状的标签）。 */
  readonly note?: string | undefined;
  readonly sizeBytes?: number | undefined;
  /** 用户打的标签（FR-20.14）：导出成 `#标签`，收到清单的人据此做筛选。 */
  readonly tags?: readonly string[] | undefined;
  readonly title: string;
}

export interface BoardNodeListInput {
  readonly canvasName?: string | undefined;
  /** 导出时间（ISO 字符串）：由调用方给，测试里可固定。 */
  readonly exportedAt: string;
  readonly nodes: readonly BoardListNode[];
  /** 只导出这些记录（选中导出）；缺省导出全部。 */
  readonly onlyIds?: readonly string[] | undefined;
}

/** 形状类型 → 文案 key：与工具条共用同一套说法（同一个东西不该有两个名字）。 */
const SHAPE_KIND_LABEL_IDS: Readonly<Record<string, string>> = {
  arrow: "canvas.board.tool.arrow",
  draw: "canvas.board.tool.draw",
  geo: "canvas.board.tool.geo",
  highlight: "canvas.board.tool.highlight",
  image: "canvas.toolArtifact.image",
  line: "canvas.board.tool.line",
  note: "canvas.board.tool.note",
  text: "canvas.board.tool.text",
};

/** 认不出的形状类型给哪条文案（宁可说"其他"，也不要漏掉一条内容）。 */
export const UNKNOWN_KIND_LABEL_ID = "canvas.board.record.other";

export function shapeKindLabelId(type: string): string {
  return SHAPE_KIND_LABEL_IDS[type] ?? UNKNOWN_KIND_LABEL_ID;
}

export function buildBoardNodeListMarkdown(input: BoardNodeListInput): string {
  const allowed = input.onlyIds === undefined ? undefined : new Set(input.onlyIds);
  const entries = [...input.nodes]
    .filter((node) => allowed === undefined || allowed.has(node.id))
    .sort(
      (left, right) =>
        left.bounds.y - right.bounds.y ||
        left.bounds.x - right.bounds.x ||
        left.id.localeCompare(right.id),
    );

  const lines = [
    `# ${input.canvasName?.trim() || "Canvas"}`,
    "",
    `${input.exportedAt} · ${entries.length}`,
    "",
  ];
  for (const entry of entries) {
    const kind = entry.kindLabel.trim();
    const tags = entry.tags ?? [];
    // 标签跟在条目行尾（`#标签`）：清单是给人与 agent 扫的，标签必须在同一行才扫得动。
    const tagSuffix = tags.length === 0 ? "" : ` ${tags.map((tag) => `#${tag}`).join(" ")}`;
    lines.push(`- ${entry.title}${kind === "" ? "" : ` (${kind})`}${tagSuffix}`);
    const handle = entry.handle?.trim();
    if (handle !== undefined && handle !== "") lines.push(`  - ${handle}`);
    if (entry.sizeBytes !== undefined) lines.push(`  - ${entry.sizeBytes} bytes`);
    if (entry.note !== undefined && entry.note.trim() !== "") {
      lines.push(`  - ${entry.note.replace(/\s+/gu, " ").trim()}`);
    }
  }
  lines.push("");
  return lines.join("\n");
}

/**
 * 一条记录能不能进清单：拿得到页面包围盒就行。
 * 拿不到坐标的记录（理论上不该存在）跳过，而不是写一行没有位置的条目。
 */
export function listableRecord(record: BoardRecord): boolean {
  return typeof record.x === "number" && typeof record.y === "number";
}
