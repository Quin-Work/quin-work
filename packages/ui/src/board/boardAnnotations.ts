import type { BoardRecord } from "./engine/store.js";

/**
 * 记录级注释（FR-20.14 的第二批）：重命名 / 标签 / 备注。
 *
 * 三条与旧画布一致的取舍：
 * - **注释写进记录本身**（`title` / `tags` / `note`），不另存一份覆盖表：与"隐藏 / 分组"同一个理由——
 *   多一份表就多一处会与记录失同步的地方（撤销、远端、换文档都要对账）；
 * - **不碰引擎的几何字段**：注释只影响显示与导出，画布怎么画仍然由引擎说了算；
 * - **清洗放在这里**（长度与条数上界），UI 只管收键盘：超长写不进存储，调用点也不必各判一遍。
 */

export const BOARD_ANNOTATION_LIMITS = {
  maxNoteChars: 2000,
  maxTagChars: 24,
  maxTags: 12,
  maxTitleChars: 120,
} as const;

export interface BoardAnnotation {
  readonly note: string;
  readonly tags: readonly string[];
  /** 用户改过的名字；**空串表示"用原名"**（派生标题由调用方给）。 */
  readonly title: string;
}

export function readAnnotation(record: BoardRecord): BoardAnnotation {
  return {
    note: typeof record.note === "string" ? record.note : "",
    tags: Array.isArray(record.tags)
      ? record.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    title: typeof record.title === "string" ? record.title : "",
  };
}

/** 标题清洗：去首尾空白 + 截断。空串是**合法**值——那就是"用原名"。 */
export function clampTitle(value: string): string {
  return value.trim().slice(0, BOARD_ANNOTATION_LIMITS.maxTitleChars);
}

export function clampNote(value: string): string {
  return value.slice(0, BOARD_ANNOTATION_LIMITS.maxNoteChars);
}

/** 标签清洗：去掉 `#` 前缀与空白再截断；清洗后为空就是不合法（返回 `null`）。 */
export function normalizeTag(raw: string): string | null {
  const value = raw.trim().replace(/^#+/u, "").trim().slice(0, BOARD_ANNOTATION_LIMITS.maxTagChars);
  return value === "" ? null : value;
}

/** 加标签：重复与超条数都静默忽略（返回原数组的副本，调用方不必先判）。 */
export function addTag(tags: readonly string[], raw: string): string[] {
  const tag = normalizeTag(raw);
  if (tag === null || tags.includes(tag) || tags.length >= BOARD_ANNOTATION_LIMITS.maxTags) {
    return [...tags];
  }
  return [...tags, tag];
}

export function removeTag(tags: readonly string[], tag: string): string[] {
  return tags.filter((candidate) => candidate !== tag);
}

/** 显示用标题：用户改过的优先，空串则用派生标题（"用原名"就是把它清空）。 */
export function displayTitle(annotation: BoardAnnotation, derivedTitle: string): string {
  return annotation.title === "" ? derivedTitle : annotation.title;
}
