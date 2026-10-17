import {
  KIMI_SUMMARY_PREFIX,
  buildKimiCompactionInstruction,
} from "./kimi-prompt.js";

export function buildCompactPrompt(customInstructions: string | undefined): string {
  // Kimi 复刻：指令模板自带 text-only 约束，不再需要前置/后置 tool 拒绝段。
  return buildKimiCompactionInstruction(customInstructions);
}

export function formatCompactSummary(text: string | undefined): string {
  // Kimi 模板输出纯文本交接摘要，无 <analysis>/<summary> 结构；仅做归一化。
  // 旧格式兼容：若模型仍输出 summary 标签，剥掉标签保留内容。
  let formatted = text?.trim() ?? "";
  if (!formatted) return "";
  const summaryMatch = formatted.match(/<summary>([\s\S]*?)<\/summary>/);
  if (summaryMatch) {
    formatted = summaryMatch[1];
  }
  return formatted.replace(/\n\n+/g, "\n\n").trim();
}

export function buildCompactSummaryMessage(
  summary: string,
  options: {
    recoveryFooter?: string;
  } = {},
): string {
  // Kimi 复刻结构：前缀 + 摘要 +（可选）恢复脚注。
  // 旧 options（recentMessagesPreserved / replStateCleared / suppressFollowup /
  // transcriptPath）随 9 段式退役；continuation 语义由独立的 compaction_continuation
  // attachment 承担（见 Task 6），transcriptPath 语义由恢复脚注承担（见 Task 7）。
  let message = `${KIMI_SUMMARY_PREFIX}\n\n${formatCompactSummary(summary)}`;
  if (options.recoveryFooter) {
    message += `\n\n${options.recoveryFooter}`;
  }
  return message;
}
