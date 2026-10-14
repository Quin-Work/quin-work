import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { toCanvasContextItems, type CanvasContextItem } from "@/lib/canvasContext.js";
import { readAnnotation } from "./boardAnnotations.js";
import type { BoardStore } from "./engine/store.js";

/**
 * 「加入对话上下文」的条目归一（FR-20.27）。
 *
 * 只把**产物卡片**算进去：形状（笔画 / 几何 / 便签）没有句柄，对话那一侧读不到它们，
 * 硬塞进去只会让模型看到一个读不到的引用。句柄与种类的出处是 `items` 的 `source`
 * （那才是"这个产物在哪、是什么"），标题优先用用户改过的名字。
 *
 * 复用旧画布同一条归一（`toCanvasContextItems`）与同一条派发管线，所以两套引擎
 * 进 composer 的引用文本、附件形态与工作区闸门完全一致。
 */
export function boardContextItems(options: {
  readonly items: readonly CanvasArtifactItem[];
  readonly selection: readonly string[];
  readonly store: BoardStore;
}): readonly CanvasContextItem[] {
  const { items, selection, store } = options;
  const bySource = new Map(items.map((item) => [item.id, item]));
  const candidates: { source: CanvasArtifactItem["source"]; title: string }[] = [];
  for (const id of selection) {
    const record = store.get(id);
    if (record === undefined || record.typeName !== "artifact") continue;
    const sourceId = typeof record.sourceId === "string" ? record.sourceId : "";
    const item = bySource.get(sourceId);
    if (item === undefined) continue;
    const annotation = readAnnotation(record);
    candidates.push({
      source: item.source,
      title: annotation.title !== "" ? annotation.title : item.title,
    });
  }
  return toCanvasContextItems(candidates);
}
