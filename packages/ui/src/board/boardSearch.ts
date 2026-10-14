import { readAnnotation } from "./boardAnnotations.js";
import { asBoardShapeRecord } from "./engine/shapes/types.js";
import type { BoardRecord, BoardStore } from "./engine/store.js";

/**
 * 画板内搜索（FR-20.25）：找到"能搜的东西"，并给出"下一个"的推进规则。
 *
 * 画板上可搜的文本只有两类：**产物卡片的标题**（记录里就带着 `title`）与**形状上的字**
 * （文字 / 便签的 text、几何形状的 label）。规则刻意简单——大小写不敏感的子串匹配，
 * 结果**按 id 排序**（顺序稳定，"下一个"才不会在两次按键之间跳来跳去）。
 */

/**
 * 记录里可搜的文本（没有就返回空串）。
 *
 * 三类都算：**记录上的名字与注释**（FR-20.14：用户自己写的东西最该被搜到）、
 * 形状上的字（文字 / 便签的 `text`、几何形状的 `label`）。
 */
export function searchableTextOf(record: BoardRecord): string {
  const annotation = readAnnotation(record);
  const parts: string[] = [];
  if (annotation.title !== "") parts.push(annotation.title);
  if (annotation.note !== "") parts.push(annotation.note);
  parts.push(...annotation.tags);
  if (record.typeName !== "artifact") {
    const shape = asBoardShapeRecord(record);
    if (shape !== null) {
      const props = shape.props as { label?: unknown; text?: unknown };
      for (const value of [props.text, props.label]) {
        if (typeof value === "string" && value !== "") parts.push(value);
      }
    }
  }
  return parts.join(" ");
}

/** 命中哪些记录（空查询返回空数组：搜空串不该命中全部）。 */
export function findBoardMatches(store: BoardStore, query: string): string[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return [];
  return store
    .all()
    .filter((record) => searchableTextOf(record).toLowerCase().includes(needle))
    .map((record) => record.id)
    .sort((left, right) => left.localeCompare(right));
}

/** "下一个"：环形推进（到尾回到第一个）；没命中时恒为 0。 */
export function nextMatchIndex(current: number, count: number): number {
  if (count <= 0) return 0;
  return (Math.max(0, current) + 1) % count;
}
