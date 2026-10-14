import { COLLABORATION_TAG } from "lexical";

/**
 * 编辑器变更要不要**立刻**镜像给 composer（PRD FR-5.10 / D8"一次做到实时协同编辑"）。
 *
 * 背景（2026-09-22 真机）：把 `<CollaborationPlugin>` 真正装上之后，输入框立刻进入
 * `Maximum update depth exceeded`——协同绑定把远端变更回灌成编辑器更新，编辑器的 `onChange`
 * 又同步驱动 composer 的 `setState`，两边在同一个提交批次里互相触发。
 *
 * **不能简单"跳过"远端更新**：composer 的 `textRef`（提交与自动保存都读它）是靠这条 `onChange`
 * 保持新鲜的，跳过就会变成"协作者打的字我提交时丢了"——那是比卡死更隐蔽的正确性 bug。
 * 所以这里区分的是**时机**而不是"要不要"：
 *
 * - 远端协同更新 → `deferred`：把镜像挪到当前任务之后（微任务），切断"同步 setState ↔ 编辑器更新"
 *   的同一个批次，但文本照样会到达 `textRef`；
 * - 本地输入与程序化改写 → `sync`：用户的字要立刻反映到草稿状态（否则自动保存会慢一拍）。
 */
export type EditorChangeMirrorMode = "deferred" | "sync";

export function resolveEditorChangeMirrorMode(input: {
  readonly tags: ReadonlySet<string>;
}): EditorChangeMirrorMode {
  return input.tags.has(COLLABORATION_TAG) ? "deferred" : "sync";
}
