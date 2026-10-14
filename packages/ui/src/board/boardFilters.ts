import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { shapeKindLabelId } from "./boardNodeList.js";
import { isVisible } from "./engine/editor/visibility.js";
import type { BoardStore } from "./engine/store.js";

/**
 * 按类型筛选（FR-20.17 / FR-20.25 后半）。
 *
 * 做法与"筛选后把不匹配的藏起来"不同：这里**选出匹配的那一批**（等于给了一次"按类型选择"），
 * 于是紧接着就能做真正想做的事——打标签、编组、隐藏、加入对话上下文。
 * 藏起来的做法还有个大问题：用户看不见的东西会突然消失，而他并不知道是筛选干的。
 *
 * 两类来源各按自己的维度分：**产物按 `docKind`**（图片 / 视频 / HTML / 文件）、
 * **形状按类型**（画笔 / 荧光笔 / 箭头 / 连线 / 形状 / 文字 / 便签）。
 */

/** 类型筛选项：带一个条数，用户才看得见"这一类有几件"。 */
export interface BoardKindOption {
  readonly count: number;
  /** `kind:<docKind>`（产物）或 `shape:<type>`（形状）。 */
  readonly id: string;
  /** 已经本地化好的名字（产物取条目的 `kindLabel`，形状走与工具条同一套键）。 */
  readonly label: string;
}

/** "全部"不是一个筛选结果：选中它等于清空一次筛选动作。 */
export const ALL_KINDS = "all";

export function boardKindOptions(options: {
  readonly items: readonly CanvasArtifactItem[];
  readonly label: (id: string) => string;
  readonly store: BoardStore;
}): BoardKindOption[] {
  const { items, label, store } = options;
  const bySource = new Map(items.map((item) => [item.id, item]));
  const counts = new Map<string, { count: number; label: string }>();
  const bump = (id: string, text: string): void => {
    const current = counts.get(id);
    counts.set(id, { count: (current?.count ?? 0) + 1, label: current?.label ?? text });
  };

  for (const record of store.all()) {
    if (!isVisible(record)) continue;
    if (record.typeName === "artifact") {
      const item = bySource.get(typeof record.sourceId === "string" ? record.sourceId : "");
      // 认不出的产物当"文件"（与写入画布文档时的兜底同一个判断）。
      bump(
        `kind:${item?.source?.docKind ?? "file"}`,
        item?.source?.kindLabel ?? label("canvas.toolArtifact.file"),
      );
      continue;
    }
    const type = typeof record.type === "string" ? record.type : "";
    bump(`shape:${type}`, label(shapeKindLabelId(type)));
  }

  return [...counts.entries()]
    .map(([id, entry]) => ({ count: entry.count, id, label: entry.label }))
    .sort((left, right) => right.count - left.count || left.id.localeCompare(right.id));
}

/** 某一类的记录 id（只算看得见的；`all` 返回空数组——"全部"不是筛选结果）。 */
export function recordsOfKind(options: {
  readonly items: readonly CanvasArtifactItem[];
  readonly kindId: string;
  readonly store: BoardStore;
}): string[] {
  const { items, kindId, store } = options;
  if (kindId === ALL_KINDS) return [];
  const bySource = new Map(items.map((item) => [item.id, item]));
  const ids: string[] = [];
  for (const record of store.all()) {
    if (!isVisible(record)) continue;
    const id =
      record.typeName === "artifact"
        ? `kind:${bySource.get(typeof record.sourceId === "string" ? record.sourceId : "")?.source?.docKind ?? "file"}`
        : `shape:${typeof record.type === "string" ? record.type : ""}`;
    if (id === kindId) ids.push(record.id);
  }
  return ids;
}

/** 来源会话筛选项（FR-20.17 的另一半）：按 `sourceSessionId` 归类。 */
export interface BoardSessionOption {
  readonly count: number;
  readonly id: string;
  readonly label: string;
}

/** 会话 id 是机器值：只展示末尾几位——旧画布展示整串，更长的串在窄顶栏里放不下。 */
export function shortSessionLabel(sessionId: string): string {
  return sessionId.length <= 8 ? sessionId : `…${sessionId.slice(-8)}`;
}

/** 有哪些来源会话（只算看得见的产物卡片；形状没有来源）。 */
export function boardSessionOptions(options: {
  readonly items: readonly CanvasArtifactItem[];
  readonly store: BoardStore;
}): BoardSessionOption[] {
  const { items, store } = options;
  const bySource = new Map(items.map((item) => [item.id, item]));
  const counts = new Map<string, number>();
  for (const record of store.all()) {
    if (record.typeName !== "artifact" || !isVisible(record)) continue;
    const sessionId = bySource.get(typeof record.sourceId === "string" ? record.sourceId : "")
      ?.source?.sourceSessionId;
    if (typeof sessionId !== "string" || sessionId === "") continue;
    counts.set(sessionId, (counts.get(sessionId) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([id, count]) => ({ count, id, label: shortSessionLabel(id) }))
    .sort((left, right) => right.count - left.count || left.id.localeCompare(right.id));
}

/** 某个来源会话的记录 id（只算看得见的产物卡片）。 */
export function recordsOfSession(options: {
  readonly items: readonly CanvasArtifactItem[];
  readonly sessionId: string;
  readonly store: BoardStore;
}): string[] {
  const { items, sessionId, store } = options;
  const bySource = new Map(items.map((item) => [item.id, item]));
  const ids: string[] = [];
  for (const record of store.all()) {
    if (record.typeName !== "artifact" || !isVisible(record)) continue;
    const source = bySource.get(typeof record.sourceId === "string" ? record.sourceId : "")?.source;
    if (source?.sourceSessionId === sessionId) ids.push(record.id);
  }
  return ids;
}
