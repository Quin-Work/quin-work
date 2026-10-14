import type * as Y from "yjs";

import {
  collectTimelineAnnotations,
  createTimelineAnnotation,
  timelineAssignmentId,
  timelineMarkId,
  withResolved,
  type TimelineAnnotation,
  type TimelineAnnotationDraft,
} from "@luan/shared";

import { logger } from "@/logger.js";

/**
 * 批注与协作房间里的 `Y.Doc` 的合流（PRD-Luan-Work.md FR-5.11）。
 *
 * 存放形态：`doc.getMap("annotations")`，键是批注 id、值是普通对象。
 * 为什么用 Map 而不是 Array：批注的增删改天然按 id 定位，
 * Map 的每个键各自合并（**两条不同批注不会互相覆盖**），而 Array 在并发插入时容易产生"同一位置插两条"的纠缠。
 *
 * 已知取舍（写下来免得被当成 bug）：**同一条批注被两人同时改**（比如一人标记已处理、一人改文字）时，
 * 按 CRDT 的 last-write-wins 收敛到其中一份整条记录，而不是字段级合并。
 * 对批注这种粒度（几十个字符 + 一个开关）足够，且比字段级合并好理解；真要字段级合并时应换 Y.Map 嵌套。
 */

const ANNOTATIONS_KEY = "annotations";

export interface TimelineAnnotationsSync {
  /** 当前全部合法批注（按创建时间升序）。 */
  list(): TimelineAnnotation[];
  add(draft: TimelineAnnotationDraft): TimelineAnnotation;
  remove(id: string): void;
  setResolved(id: string, resolved: boolean): void;
  /** 指派（幂等）：同一目标上后写的覆盖先写的，取消就是删掉。 */
  assign(input: {
    assigneeId: string;
    authorId: string;
    authorName: string;
    createdAtMs: number;
    targetId: string;
  }): void;
  /** 标记（幂等）：每个目标最多一个标记。 */
  mark(input: {
    authorId: string;
    authorName: string;
    createdAtMs: number;
    label: string;
    targetId: string;
  }): void;
  unassign(targetId: string): void;
  unmark(targetId: string): void;
  destroy(): void;
}

export function createTimelineAnnotationsSync(options: {
  doc: Y.Doc;
  onChange: (annotations: TimelineAnnotation[]) => void;
}): TimelineAnnotationsSync {
  const map = options.doc.getMap<unknown>(ANNOTATIONS_KEY);

  const list = (): TimelineAnnotation[] => collectTimelineAnnotations(map.values());

  const emit = (): void => options.onChange(list());

  const observer = (): void => emit();
  map.observe(observer);
  emit();

  return {
    add(draft) {
      // 同一 id 已存在时**返回文档里那一条**（而不是返回"我刚造的那份"）：
      // 调用方拿到的是"文档的真实状态"，避免界面显示一份文档里并不存在的批注。
      // 已存在但畸形（别的版本写坏过）时按新记录覆盖，顺手把它修好。
      const existing = collectTimelineAnnotations([map.get(draft.id)])[0];
      if (existing) return existing;
      const annotation = createTimelineAnnotation(draft);
      map.set(annotation.id, annotation);
      return annotation;
    },
    destroy() {
      map.unobserve(observer);
    },
    list,
    assign(input) {
      const id = timelineAssignmentId(input.targetId);
      map.set(
        id,
        createTimelineAnnotation({
          authorId: input.authorId,
          authorName: input.authorName,
          assigneeId: input.assigneeId,
          createdAtMs: input.createdAtMs,
          id,
          kind: "assign",
          targetId: input.targetId,
          text: "",
        }),
      );
    },
    mark(input) {
      const id = timelineMarkId(input.targetId);
      map.set(
        id,
        createTimelineAnnotation({
          authorId: input.authorId,
          authorName: input.authorName,
          createdAtMs: input.createdAtMs,
          id,
          kind: "mark",
          targetId: input.targetId,
          text: input.label,
        }),
      );
    },
    remove(id) {
      map.delete(id);
    },
    unassign(targetId) {
      map.delete(timelineAssignmentId(targetId));
    },
    unmark(targetId) {
      map.delete(timelineMarkId(targetId));
    },
    setResolved(id, resolved) {
      const current = map.get(id);
      const normalized = collectTimelineAnnotations([current])[0];
      if (!normalized) {
        // 对端可能刚删掉它，或者记录是脏的：留一条 warn，不假装成功。
        logger.warn(`[collab] 找不到要标记的批注 id=${id}`);
        return;
      }
      map.set(id, withResolved(normalized, resolved));
    },
  };
}
