import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { readAnnotation } from "./boardAnnotations.js";
import { UNKNOWN_KIND_LABEL_ID, shapeKindLabelId, type BoardListNode } from "./boardNodeList.js";
import { searchableTextOf } from "./boardSearch.js";
import { recordBounds } from "./engine/editor/snap.js";
import { isHidden } from "./engine/editor/visibility.js";
import type { BoardRecord, BoardStore } from "./engine/store.js";

/**
 * 把画板上的记录整理成"清单条目"（FR-20.26 的导出输入）。
 *
 * 两类记录在这里归一：
 * - **产物卡片**：标题取记录里的 `title`（拖进来时写下的），种类与句柄从它对应的条目上取
 *   （`items` 的 `source.kindLabel / path / uri / sizeBytes`——那才是产物句柄的出处）；
 * - **形状**：种类走 `shapeKindLabelId`（与工具条同一套说法），文字取它上面的字
 *   （`searchableTextOf` 已经会取 text / label），标题用第一行。
 *
 * 文案不在这里决定：调用方传 `label(id)` 进来（它才知道语言），于是这一层可以在没有 i18n 的用例里成立。
 */

/** 形状标题最多这么长：清单是给人扫的，一行太长反而找不到东西。 */
const TITLE_MAX = 60;

export function boardListNodes(options: {
  readonly items: readonly CanvasArtifactItem[];
  readonly label: (id: string) => string;
  readonly store: BoardStore;
}): BoardListNode[] {
  const { items, label, store } = options;
  const bySource = new Map(items.map((item) => [item.id, item]));
  const nodes: BoardListNode[] = [];

  for (const record of store.all()) {
    // 隐藏的记录（FR-20.33）不进清单：导出的是"这张画布上看得见的东西"。
    if (isHidden(record)) continue;
    const bounds = recordBounds(record);
    if (bounds === null) continue;
    const text = searchableTextOf(record).trim();
    const firstLine = text.split("\n")[0]?.trim() ?? "";
    const node = isArtifact(record)
      ? artifactNode(record, bounds, bySource, label, firstLine)
      : shapeNode(record, bounds, label, firstLine, text);
    if (node !== null) nodes.push(node);
  }
  return nodes;
}

function isArtifact(record: BoardRecord): boolean {
  return record.typeName === "artifact";
}

function artifactNode(
  record: BoardRecord,
  bounds: BoardListNode["bounds"],
  bySource: ReadonlyMap<string, CanvasArtifactItem>,
  label: (id: string) => string,
  fallbackTitle: string,
): BoardListNode {
  const sourceId = typeof record.sourceId === "string" ? record.sourceId : "";
  const item = bySource.get(sourceId);
  const annotation = readAnnotation(record);
  const title =
    annotation.title !== "" ? annotation.title : (item?.title ?? fallbackTitle) || record.id;
  const handle = item?.source?.path?.trim() || item?.source?.uri?.trim() || undefined;
  const sizeBytes = item?.source?.sizeBytes;
  return {
    bounds,
    id: record.id,
    kindLabel: item?.source?.kindLabel ?? label(UNKNOWN_KIND_LABEL_ID),
    title,
    ...(handle === undefined || handle === "" ? {} : { handle }),
    ...(sizeBytes === undefined ? {} : { sizeBytes }),
    ...(annotation.tags.length === 0 ? {} : { tags: annotation.tags }),
  };
}

function shapeNode(
  record: BoardRecord,
  bounds: BoardListNode["bounds"],
  label: (id: string) => string,
  firstLine: string,
  text: string,
): BoardListNode | null {
  const type = typeof record.type === "string" ? record.type : "";
  const annotation = readAnnotation(record);
  const kindLabel = label(shapeKindLabelId(type));
  const title =
    annotation.title !== "" ? annotation.title : truncate(firstLine === "" ? kindLabel : firstLine);
  // 备注优先用用户写的那条；没有才退回形状上的字（多行时才另起一行：单行时标题已经说完）。
  const note =
    annotation.note.trim() !== ""
      ? annotation.note
      : text === "" || text === firstLine
        ? undefined
        : text;
  return {
    bounds,
    id: record.id,
    kindLabel,
    title,
    ...(note === undefined ? {} : { note }),
    ...(annotation.tags.length === 0 ? {} : { tags: annotation.tags }),
  };
}

function truncate(value: string): string {
  return value.length > TITLE_MAX ? `${value.slice(0, TITLE_MAX - 1)}…` : value;
}

/**
 * 记录的**派生标题**（用户没用改名前它是什么）：产物取条目的标题，形状取它上面的字的第一行。
 * 注释面板拿它当输入框的占位符，也是「用原名」要退回的那个值。
 */
export function derivedTitleOf(record: BoardRecord, itemTitle: string | undefined): string {
  if (record.typeName === "artifact") {
    const title = itemTitle?.trim() ?? "";
    return title === "" ? record.id : title;
  }
  const firstLine = searchableTextOf(record).trim().split("\n")[0]?.trim() ?? "";
  return firstLine === "" ? record.id : firstLine;
}
