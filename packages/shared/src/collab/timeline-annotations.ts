/**
 * 对话时间线上的**批注**（PRD-Luan-Work.md FR-5.11）。
 *
 * FR-5.11 的口径很明确：「评论、批注、标记、任务指派实时同步。**消息本身仍由 agent 单写者产出，不 CRDT 化**」。
 * 所以这里只描述"人加在消息上的东西"，不碰消息本体——消息由 agent 产出，批注由人产出，两条写入路径不交叉。
 *
 * 纯函数、零 I/O、**可在浏览器里安全加载**（批注要与协作房间的 `Y.Doc` 合流，而那份文档活在渲染层）。
 * 每个函数都接受"来自对端的未知 JSON"并做**运行时校验**：CRDT 里可能出现别的版本写下的脏数据，
 * 与其相信它，不如丢掉那一面。
 */

export type TimelineAnnotationKind = "comment" | "mark" | "assign";

export interface TimelineAnnotation {
  /** 全局唯一 id（由创建方生成，创建后不变）。 */
  id: string;
  kind: TimelineAnnotationKind;
  /** 批注挂在哪个目标上：消息行 id（字符串化）。 */
  targetId: string;
  text: string;
  authorId: string;
  authorName: string;
  createdAtMs: number;
  /** 已处理/已解决。 */
  resolved?: boolean;
  /** `assign` 专用：指派给谁的 id。 */
  assigneeId?: string;
}

export interface TimelineAnnotationDraft {
  authorId: string;
  authorName: string;
  createdAtMs: number;
  id: string;
  kind?: TimelineAnnotationKind;
  targetId: string;
  text: string;
  assigneeId?: string;
}

const KINDS: readonly TimelineAnnotationKind[] = ["comment", "mark", "assign"];

/**
 * 把"来自对端的未知值"收窄成合法批注；不合法的返回 `null`（调用方丢掉它）。
 *
 * 校验必须严：CRDT 文档是多人共写的，也是**持久化过的**，里面可能有旧版本或手改过的数据。
 * 宁可在界面上少显示一条，也不要让一个畸形记录把整份列表带崩。
 */
export function normalizeTimelineAnnotation(value: unknown): TimelineAnnotation | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const { id, targetId, text, authorId, authorName, createdAtMs, kind } = record;
  if (typeof id !== "string" || id.length === 0) return null;
  if (typeof targetId !== "string" || targetId.length === 0) return null;
  if (typeof text !== "string") return null;
  if (typeof authorId !== "string" || authorId.length === 0) return null;
  if (typeof authorName !== "string") return null;
  if (typeof createdAtMs !== "number" || !Number.isFinite(createdAtMs)) return null;
  const resolvedKind =
    typeof kind === "string" && (KINDS as readonly string[]).includes(kind)
      ? (kind as TimelineAnnotationKind)
      : "comment";
  return {
    authorId,
    authorName,
    createdAtMs,
    id,
    kind: resolvedKind,
    targetId,
    text,
    ...(record.resolved === true ? { resolved: true } : {}),
    ...(typeof record.assigneeId === "string" && record.assigneeId.length > 0
      ? { assigneeId: record.assigneeId }
      : {}),
  };
}

/** 从"id → 未知值"的字典里取出全部合法批注，按创建时间升序（稳定的展示顺序）。 */
export function collectTimelineAnnotations(records: Iterable<unknown>): TimelineAnnotation[] {
  const annotations: TimelineAnnotation[] = [];
  for (const record of records) {
    const normalized = normalizeTimelineAnnotation(record);
    if (normalized) annotations.push(normalized);
  }
  return annotations.sort((left, right) => left.createdAtMs - right.createdAtMs);
}

/**
 * 指派与标记的 id 是**确定的**（`assign:<目标>` / `mark:<目标>`），不是随机生成的。
 *
 * 两个理由：
 * 1. **同一个目标只能有一个指派**——随机 id 会让"张三指给 A、李四指给 B"变成两条并存，
 *    而业务语义是"这条消息现在归谁"；确定 id 让后写的一方覆盖前一方（LWW，正是我们要的）；
 * 2. **切换是幂等的**：取消指派就是删掉那个 id，重复点不会堆积垃圾记录。
 */
export function timelineAssignmentId(targetId: string): string {
  return `assign:${targetId}`;
}

export function timelineMarkId(targetId: string): string {
  return `mark:${targetId}`;
}

export function createTimelineAnnotation(draft: TimelineAnnotationDraft): TimelineAnnotation {
  return {
    authorId: draft.authorId,
    authorName: draft.authorName,
    createdAtMs: draft.createdAtMs,
    id: draft.id,
    kind: draft.kind ?? "comment",
    targetId: draft.targetId,
    text: draft.text,
    ...(draft.assigneeId && draft.assigneeId.length > 0 ? { assigneeId: draft.assigneeId } : {}),
  };
}

/** 某个目标（消息行）上的批注。 */
export function annotationsForTarget(
  annotations: readonly TimelineAnnotation[],
  targetId: string,
): TimelineAnnotation[] {
  return annotations.filter((annotation) => annotation.targetId === targetId);
}

/** 未处理的批注条数：消息行上那个小角标用的就是它。 */
export function countOpenAnnotations(
  annotations: readonly TimelineAnnotation[],
  targetId: string,
): number {
  return annotationsForTarget(annotations, targetId).filter(
    (annotation) => annotation.resolved !== true,
  ).length;
}

/** 整段会话里未处理的批注总数。 */
export function countAllOpenAnnotations(annotations: readonly TimelineAnnotation[]): number {
  return annotations.filter((annotation) => annotation.resolved !== true).length;
}

/** 标记已处理/未处理：返回新记录（不改原对象）。 */
export function withResolved(
  annotation: TimelineAnnotation,
  resolved: boolean,
): TimelineAnnotation {
  const next: TimelineAnnotation = { ...annotation };
  if (resolved) next.resolved = true;
  else delete next.resolved;
  return next;
}
