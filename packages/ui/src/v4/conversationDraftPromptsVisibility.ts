// 草稿推荐提示（ConversationDraftSuggestedPromptsContainer）的渲染判定。
// spec：docs/ui/side-pane-full-view.md
import type { ConversationPanePresentationValue } from "@/side-pane-full-view/contract.js";

/**
 * 推荐提示只属于主对话区，两种展示形态下必须隐藏：
 *
 * - `floating`：完整视图浮窗收起态只露出输入框本身，提示会溢出到浮窗外面；
 * - `fullViewActive`：完整视图的**停靠**形态（对话宿主 mode !== "normal"）里，
 *   presentation 仍是 docked，光看它区分不出来，但提示同样不属于那一列。
 *
 * 普通视图与侧栏辅助对话（docked + fullViewActive === false）保持渲染。
 */
export function shouldRenderConversationDraftSuggestedPrompts(
  presentation: ConversationPanePresentationValue,
): boolean {
  return presentation.presentation !== "floating" && !presentation.fullViewActive;
}
