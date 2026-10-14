import type { LuanPromptAttachment } from "@luan/shared";

export function deriveSessionTitle(
  content: string,
  attachments: readonly LuanPromptAttachment[],
): string {
  if (content.length > 0) {
    return truncateTitle(content);
  }

  const firstAttachment = attachments[0];
  if (!firstAttachment) {
    return "";
  }

  const extraCount = attachments.length - 1;
  return extraCount > 0 ? `${firstAttachment.filename} +${extraCount}` : firstAttachment.filename;
}

const SESSION_TITLE_MAX_LENGTH = 50;

/**
 * 截断标题。
 *
 * 按**码点**切而不是按 UTF-16 码元：`slice(0, 50)` 会把一个 emoji（代理对）从中间切开，
 * 留下孤立的代理项，界面上渲染成一个方块——标题是用户第一眼看到的东西，
 * 不该出现"看起来坏了"的字符。
 */
function truncateTitle(content: string): string {
  const codePoints = [...content];
  if (codePoints.length <= SESSION_TITLE_MAX_LENGTH) {
    return content;
  }
  return `${codePoints.slice(0, SESSION_TITLE_MAX_LENGTH).join("")}...`;
}
