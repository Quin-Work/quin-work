import {
  KIMI_SUMMARY_PREFIX,
  buildKimiCompactionInstruction,
} from "./kimi-prompt.js";

export function buildCompactPrompt(customInstructions: string | undefined): string {
  // Kimi 复刻：指令模板自带 text-only 约束，不再需要前置/后置 tool 拒绝段。
  return buildKimiCompactionInstruction(customInstructions);
}

const ANALYSIS_BLOCK = /<analysis>[\s\S]*?<\/analysis>/;
const SUMMARY_BLOCK = /<summary>([\s\S]*?)<\/summary>/;
const LINE_START_SUMMARY_TAG = /^[ \t]*<summary>/m;
// Kimi 模板要求纯文本交接摘要（没有 <summary> 结构），所以"这段文字是不是摘要"改用体量判定：
// 真正的交接摘要至少两段（空行分隔）或超过这个字数；调用工具前的一句开场白远达不到。
const PLAIN_TEXT_SUMMARY_MIN_CHARS = 200;

/**
 * 摘要回复有多个文本块时只用一块：最后一个含 `<summary>` 的块，都不含时用最后一块（空块也算）。
 * 修复原因：原来把各块直接拼接，`<summary>A</summary>` 后面的 `B` 会贴在摘要里，变成 `Summary:\nAB`。
 * 结果没有分块信息时用整段文字。
 */
export function selectCompactSummaryText(result: {
  text: string;
  textBlocks?: readonly { text: string }[];
}): string {
  const blocks = result.textBlocks;
  if (!blocks || blocks.length === 0) return result.text;
  // 从后往前找最后一个含 <summary> 的块；都没有时用最后一块。
  for (let index = blocks.length - 1; index >= 0; index -= 1) {
    const block = blocks[index]!;
    if (block.text.includes("<summary>")) return block.text;
  }
  return blocks[blocks.length - 1]!.text;
}

/**
 * 文本里有摘要：有成对的 `<summary>…</summary>`，或有一行以 `<summary>` 开头（先去掉第一个 analysis）；
 * Kimi 纯文本模板不产出标签，退化为多段或足够长的正文判定。
 * 摘要回复带工具调用时用它判断选出的块能不能当摘要。
 * 修复原因：模型常先解释一句（例如 "Let me read the file first."）再调用工具；工具调用不再导致失败后，
 * 这句话会被当作摘要，用一句话替换整段历史。
 */
export function hasCompactSummaryBlock(text: string): boolean {
  const withoutAnalysis = text.replace(ANALYSIS_BLOCK, "");
  if (SUMMARY_BLOCK.test(withoutAnalysis) || LINE_START_SUMMARY_TAG.test(withoutAnalysis)) {
    return true;
  }
  const paragraphs = withoutAnalysis
    .split(/\n[ \t]*\n/)
    .filter((paragraph) => paragraph.trim().length > 0);
  return paragraphs.length >= 2 || withoutAnalysis.trim().length >= PLAIN_TEXT_SUMMARY_MIN_CHARS;
}

export function formatCompactSummary(text: string | undefined): string {
  // Kimi 模板输出纯文本交接摘要，无 <analysis>/<summary> 结构；仅做归一化。
  // 旧格式兼容：若模型仍输出 summary 标签，剥掉标签保留内容；没有标签时丢掉 analysis 段。
  let formatted = text?.trim() ?? "";
  if (!formatted) return "";
  const summaryMatch = formatted.match(SUMMARY_BLOCK);
  if (summaryMatch) {
    formatted = summaryMatch[1] ?? "";
  } else {
    formatted = formatted.replace(ANALYSIS_BLOCK, "");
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
