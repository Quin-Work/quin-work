import type { ProjectMemoryFileSummary } from "@quin/services";

/**
 * 记忆编辑的**判断逻辑**（PRD-Quin-Work.md FR-18.M4 的 UI 一半）。
 *
 * 抽出来的理由很实际：这套 UI 没有组件级渲染测试，凡是"能不能点、要不要提示"的规则
 * 都应该落在可以单测的纯函数里，而不是散在 JSX 的条件表达式中。
 *
 * 三条规则：
 * 1. **索引不可编辑**：`MEMORY.md` 由抽取流程维护，UI 只读（写入侧也会拒绝，这里是提前呈现）；
 * 2. **脏判断按内容**：与原文逐字比较，不用 input 事件推断——外部回填（重新加载、保存成功）
 *    不应该把编辑器标成"有未保存修改"；
 * 3. **冲突按时间戳**：磁盘 mtime 与会话快照不一致时，保存必然被服务端拒绝，
 *    所以先提示"重新加载"，而不是让用户点一个注定失败的保存。
 *
 * frontmatter 的解析（`memoryBodyWithoutFrontmatter` / `mergeMemoryFlagsIntoDraft`）也留在这里：
 * 合并草稿与按正文搜索都以它为准，两个地方各写一份正则迟早会分叉。
 */

/** 与服务端乐观并发同一容差（mtime 毫秒的小数位）。 */
export const MEMORY_UPDATED_AT_TOLERANCE_MS = 0.001;

export interface MemoryEditorSnapshot {
  content: string;
  updatedAt: number;
}

type MemoryErrorCode = { code?: unknown };

export function isMemoryEntryEditable(
  file: Pick<ProjectMemoryFileSummary, "kind"> | undefined,
): boolean {
  return file?.kind === "item";
}

export function isMemoryDraftDirty(
  snapshot: MemoryEditorSnapshot | undefined,
  draft: string,
): boolean {
  if (!snapshot) return false;
  return snapshot.content !== draft;
}

/** 目录里的 mtime 比快照新：说明磁盘上的内容已经不是编辑器里的那一份。 */
export function isMemorySnapshotStale(params: {
  snapshot: MemoryEditorSnapshot | undefined;
  file: Pick<ProjectMemoryFileSummary, "updatedAt"> | undefined;
}): boolean {
  if (!params.snapshot || !params.file) return false;
  return (
    Math.abs(params.file.updatedAt - params.snapshot.updatedAt) > MEMORY_UPDATED_AT_TOLERANCE_MS
  );
}

export function isMemoryFileChangedError(error: unknown): boolean {
  return (error as MemoryErrorCode | null)?.code === "PROJECT_MEMORY_FILE_CHANGED";
}

export function isMemoryIndexProtectedError(error: unknown): boolean {
  return (error as MemoryErrorCode | null)?.code === "PROJECT_MEMORY_INDEX_PROTECTED";
}

export function isMemoryPreviewLimitError(error: unknown): boolean {
  return (error as MemoryErrorCode | null)?.code === "PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED";
}

/** frontmatter 块（含两侧 `---`），与 core / services 的形态一致。 */
const MEMORY_FRONTMATTER_BLOCK_PATTERN =
  /^(\uFEFF?---(?:\r\n|\n)[\s\S]*?(?:\r\n|\n)---)(?=(?:\r\n|\n)|$)/u;

/**
 * 记忆文件的**正文**（剥掉开头那个 frontmatter 块）。
 *
 * 给按正文搜索用：frontmatter 里的 `description` / `name` 有自己的匹配档位，
 * 不剥掉的话它们也会算成"命中正文"，用户看到的命中理由就是错的。
 * 没有 frontmatter 时原样返回。
 */
export function memoryBodyWithoutFrontmatter(content: string): string {
  const match = MEMORY_FRONTMATTER_BLOCK_PATTERN.exec(content);
  return match ? content.slice(match[0].length) : content;
}

/**
 * 把磁盘上刚写入的 frontmatter 合并进草稿（**正文用草稿的**）。
 *
 * 存在的理由是一个真实的丢字路径：用户在编辑器里改了正文，然后顺手点了「固定」——
 * 固定会写一次盘，于是编辑器里那份快照立刻过期；此后的保存会被乐观并发拒绝，
 * 而「重新加载」按原样实现会把草稿覆盖掉，用户刚写的字就没了。
 *
 * 合并规则：frontmatter 用磁盘的（标记刚写进去，必须以它为准），正文用草稿的。
 * 任一一边没有 frontmatter 时**原样返回草稿**——宁可让这次合并无效，也不猜用户的文件结构。
 */
export function mergeMemoryFlagsIntoDraft(params: { freshContent: string; draft: string }): string {
  const freshMatch = MEMORY_FRONTMATTER_BLOCK_PATTERN.exec(params.freshContent);
  const draftMatch = MEMORY_FRONTMATTER_BLOCK_PATTERN.exec(params.draft);
  if (!freshMatch || !draftMatch) return params.draft;
  return `${freshMatch[1]}${params.draft.slice(draftMatch[1]!.length)}`;
}

/**
 * 生命周期字段的界面换算（FR-18.M3：置信度、过期时间、失效标记）。
 *
 * 这些函数存在的理由是**往返一致**：界面写下去的值必须能被界面自己认出来，
 * 否则用户改完再打开会看到另一个档位，进而怀疑「我改的到底存了没有」。
 *
 * 另一条容易被写错的规则：**没评过 ≠ 低分**（见 `ProjectMemoryMetadata.confidence`），
 * 所以「未评分」必须是独立的一档，不能用 0 代替。
 */

export const MEMORY_CONFIDENCE_LEVELS = ["unrated", "low", "medium", "high"] as const;

export type MemoryConfidenceLevel = (typeof MEMORY_CONFIDENCE_LEVELS)[number];

const MEMORY_CONFIDENCE_BY_LEVEL: Record<MemoryConfidenceLevel, number | null> = {
  unrated: null,
  low: 0.2,
  medium: 0.5,
  high: 0.8,
};

/** 界面档位 → 写入的 `metadata.confidence`；`unrated` 写 `null`（即清掉该字段）。 */
export function memoryConfidenceFromLevel(level: MemoryConfidenceLevel): number | null {
  return MEMORY_CONFIDENCE_BY_LEVEL[level];
}

/**
 * 已写入的 `metadata.confidence` → 界面档位。
 *
 * 缺省（没评过）归「未评分」；抽取器写进来的任意分值按**最近档位**归位，
 * 这样界面不会因为不认识某个小数就把用户的评分显示成空白。
 */
export function memoryConfidenceToLevel(confidence: number | undefined): MemoryConfidenceLevel {
  if (typeof confidence !== "number" || !Number.isFinite(confidence)) return "unrated";
  let best: MemoryConfidenceLevel = "medium";
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const level of MEMORY_CONFIDENCE_LEVELS) {
    const value = MEMORY_CONFIDENCE_BY_LEVEL[level];
    if (value === null) continue;
    const distance = Math.abs(value - confidence);
    if (distance < bestDistance) {
      best = level;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * `metadata.expiresAtMs` → `<input type="date">` 的 `YYYY-MM-DD`（**本地时区**）。
 *
 * 用本地日期而不是 UTC：用户在选择器里点的是自己日历上的那一天，
 * 按 UTC 渲染会让东八区的用户在晚上看到前一天。
 */
export function formatMemoryExpiryDate(expiresAtMs: number | undefined): string {
  if (typeof expiresAtMs !== "number" || !Number.isFinite(expiresAtMs)) return "";
  const date = new Date(expiresAtMs);
  if (Number.isNaN(date.getTime())) return "";
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * `<input type="date">` 的值 → 要写入的 ISO 时间；`null` 表示清掉过期时间。
 *
 * 日期取**当天本地 23:59:59.999**：用户选「9 月 30 日」的意思是这一天结束前还有效，
 * 若取当天零点，用户选今天就会立刻过期。
 *
 * 回读校验不能省：`2025-02-31` 会被 `Date` 静默归一化成 3 月 3 日，
 * 那种情况下宁可当作清空，也不要把一个用户没选过的日期写进记忆。
 */
export function parseMemoryExpiryDateInput(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 23, 59, 59, 999);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date.toISOString();
}
