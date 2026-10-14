import { addTag, readAnnotation, removeTag, type BoardAnnotation } from "./boardAnnotations.js";
import type { BoardRecord } from "./engine/store.js";

/**
 * 批量打标签（FR-20.24）。
 *
 * 为什么"批量"只做标签，不做改名与备注：改名与备注是**单条**的事——"把 12 个东西都叫同一个名字"
 * 只可能是误操作（旧画布的批量面板也写着同一句话，见 `canvas.batch.hint`，这里直接沿用）。
 *
 * 标签则相反：它天生是横切的（"这几张都是参考图"），批量加/删才是它最有用的形态。
 */

export interface BatchTagEntry {
  /** 有多少个选中项带着这个标签。 */
  readonly count: number;
  readonly tag: string;
}

/** 选中项上的标签汇总：按"覆盖条数"降序、同数按名字排（覆盖得多的靠前）。 */
export function selectionTagSummary(annotations: readonly BoardAnnotation[]): BatchTagEntry[] {
  const counts = new Map<string, number>();
  for (const annotation of annotations) {
    for (const tag of annotation.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ count, tag }))
    .sort((left, right) => right.count - left.count || left.tag.localeCompare(right.tag));
}

export interface BatchTagPatch {
  readonly id: string;
  readonly tags: readonly string[];
}

/**
 * 给选中项都加上这个标签。**只返回真正变化的那些**（已有该标签的、清洗后不合法的都不出现）——
 * 调用方据此写盘就不会产生一堆"写了等于没写"的 diff。
 */
export function addTagPatch(records: readonly BoardRecord[], raw: string): BatchTagPatch[] {
  const patches: BatchTagPatch[] = [];
  for (const record of records) {
    const tags = readAnnotation(record).tags;
    const next = addTag(tags, raw);
    if (next.length !== tags.length) patches.push({ id: record.id, tags: next });
  }
  return patches;
}

/** 从选中项里都删掉这个标签（没有它的条目不动）。 */
export function removeTagPatch(records: readonly BoardRecord[], tag: string): BatchTagPatch[] {
  const patches: BatchTagPatch[] = [];
  for (const record of records) {
    const tags = readAnnotation(record).tags;
    if (!tags.includes(tag)) continue;
    patches.push({ id: record.id, tags: removeTag(tags, tag) });
  }
  return patches;
}
