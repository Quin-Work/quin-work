// 可优化性判定（同步纯函数）：决定 ✨ 按钮的禁用态与润色的作用范围。
// 语义：优化只作用于「用户真正写的正文」——前导结构化标签（技能/快捷动作/@提及）
// 原样保留为 prefix，不被模型改写；正文内部混入结构化内容则整体禁用。
import type { PromptPolishDisabledReason } from "@quin/shared";

export interface PromptPolishEligibility {
  prefix: string;
  prompt: string;
  disabledReason: PromptPolishDisabledReason | null;
}

/** 结构化标签的完整形态（[[quick_action:xxx]] / [[skill:xxx]]），不带位置锚点。 */
const STRUCTURED_TAG_PATTERN = /\[\[(?:quick_action|skill):[^\]]+\]\]/u;
/** 前导允许的结构化标签——与 STRUCTURED_TAG_PATTERN 同形，仅锚定开头。 */
const LEADING_TAG_PATTERN = /^\[\[(?:quick_action|skill):[^\]]+\]\]/u;
/** 全文模板变量（如 {{name}}）——模板输入不支持润色。 */
const TEMPLATE_VARIABLE_PATTERN = /\{\{[^}]+\}\}/u;
/** @提及后允许的边界：空白、指定标点或字符串结尾。 */
const MENTION_BOUNDARY = /^[\s[，。！？!?;；:：]|^$/u;

/** 剥一个 @提及（仅命中 mentionTokens，按长度降序，边界校验防 @张三 误吃 @张三丰）。 */
function stripLeadingMention(text: string, mentionTokens: string[]): string | null {
  if (!text.startsWith("@")) return null;
  const sorted = [...mentionTokens].sort((a, b) => b.length - a.length);
  for (const token of sorted) {
    const candidate = `@${token}`;
    if (!text.startsWith(candidate)) continue;
    const rest = text.slice(candidate.length);
    // charAt 恒返回 string（此处 rest 非空，取到的是首字符），规避 noUncheckedIndexedAccess。
    if (rest.length === 0 || MENTION_BOUNDARY.test(rest.charAt(0))) {
      return text.slice(0, candidate.length);
    }
  }
  return null;
}

/** 从开头循环剥离一个前导标签（结构化标签或 @提及），剥不动返回 null。 */
function stripOneLeadingToken(text: string, mentionTokens: string[]): string | null {
  const tagMatch = LEADING_TAG_PATTERN.exec(text);
  if (tagMatch) return tagMatch[0];
  return stripLeadingMention(text, mentionTokens);
}

export function analyzePromptPolishEligibility(
  text: string,
  mentionTokens: string[],
): PromptPolishEligibility {
  if (text.trim().length === 0) {
    return { prefix: "", prompt: "", disabledReason: "empty" };
  }
  if (TEMPLATE_VARIABLE_PATTERN.test(text)) {
    return { prefix: "", prompt: "", disabledReason: "template" };
  }

  let remainder = text;
  let prefix = "";
  for (;;) {
    const stripped = stripOneLeadingToken(remainder, mentionTokens);
    if (stripped === null) break;
    prefix += stripped;
    // 每剥离一个标签后允许跳过其后空白继续。
    const trimmedStart = remainder.slice(stripped.length);
    const leadingWhitespace = /^\s*/u.exec(trimmedStart)?.[0] ?? "";
    // @提及后紧跟标点（原文无空白）时补一个分隔空格——只进 prefix，不消耗正文字符。
    const padSpace =
      leadingWhitespace.length === 0 && stripped.startsWith("@") ? " " : "";
    prefix += leadingWhitespace + padSpace;
    remainder = trimmedStart.slice(leadingWhitespace.length);
  }

  const prompt = remainder.trim();
  if (prompt.length === 0) {
    return { prefix, prompt: "", disabledReason: "empty" };
  }
  // structured 判定查「任意位置」：正文内部（非仅开头）混入结构化标签或任一提及 token 即整体禁用。
  if (STRUCTURED_TAG_PATTERN.test(prompt) || mentionTokens.some((t) => prompt.includes(t))) {
    return { prefix, prompt, disabledReason: "structured" };
  }
  return { prefix, prompt, disabledReason: null };
}
