// apps/quin-cli/packages/core/src/compact/handoff.ts

// Kimi 复刻：压缩后真实用户消息的保留切分（handoff 纯函数）。
// tail 从最新往回收（最新一条超预算时可截断保住开头），head 从最老往前收，
// 两端都容纳不下的中间消息整体省略并累计 token；由 Task 6 在重建 entries 时消费。
import { modelMessageContentToText } from "@quin/contracts";
import { cloneRuntimeMessageEntry, isRuntimeAttachmentEntry } from "../agent/message-history.js";
import type { RuntimeMessageEntry } from "../agent/message-history.js";
import { systemReminderAttachmentEntry } from "../agent/message-history.js";
import { estimateTokensByScript } from "./token-estimate.js";
import { buildElisionNotice } from "./kimi-prompt.js";

// Kimi 复刻：真实用户输入保留预算 —— head 固定 2000，其余给 tail（总计 20000）。
export const HANDOFF_HEAD_BUDGET_TOKENS = 2_000;
export const HANDOFF_TAIL_BUDGET_TOKENS = 18_000;

export interface HandoffUserMessageEntry {
  /** 原始 entry（截断时按 copy-on-write 替换 content）。 */
  entry: RuntimeMessageEntry;
  /** 在原 entries 数组中的下标。 */
  index: number;
  estimatedTokens: number;
}

export interface HandoffKeptMessage extends HandoffUserMessageEntry {
  /** 截断后的展示文本；未截断时与原文一致。 */
  truncatedText: string;
  truncated: boolean;
}

export interface HandoffSplitResult {
  headMessages: HandoffKeptMessage[];
  tailMessages: HandoffKeptMessage[];
  /** 中间省略部分的估算 tokens（含被截断丢弃的尾部）。 */
  omittedTokens: number;
}

export function collectRealUserHandoffMessages(
  entries: readonly RuntimeMessageEntry[],
): HandoffUserMessageEntry[] {
  const collected: HandoffUserMessageEntry[] = [];
  entries.forEach((entry, index) => {
    if (isRuntimeAttachmentEntry(entry)) return;
    if (entry.message.role !== "user") return;
    if (entry.metadata?.source !== "real_user") return;
    collected.push({
      entry,
      index,
      estimatedTokens: estimateTokensByScript(modelMessageContentToText(entry.message.content)),
    });
  });
  return collected;
}

export function splitRealUserMessagesByBudget(
  messages: readonly HandoffUserMessageEntry[],
  budgets: { headBudget?: number; tailBudget?: number },
): HandoffSplitResult {
  const headBudget = budgets.headBudget ?? HANDOFF_HEAD_BUDGET_TOKENS;
  const tailBudget = budgets.tailBudget ?? HANDOFF_TAIL_BUDGET_TOKENS;

  // Kimi 语义：tail 从最新往回收，可对单条消息做文本截断；head 从最老往前收；
  // 两端都容纳不下的中间消息整体省略并累计 token。
  const tailMessages: HandoffKeptMessage[] = [];
  let tailRemaining = tailBudget;
  let tailStartIndex = messages.length;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i]!;
    if (message.estimatedTokens <= tailRemaining) {
      tailMessages.unshift({ ...message, truncatedText: messageTextOf(message.entry), truncated: false });
      tailRemaining -= message.estimatedTokens;
      tailStartIndex = i;
      continue;
    }
    if (tailRemaining > 0 && tailStartIndex === messages.length) {
      // 最新一条超预算：截断保住开头（最新请求的前文最重要）。
      // tailStartIndex 停在本条：它以截断形态归属 tail，整体省略区间不含它，
      // 被丢弃的部分由下方 kept.truncated 分支单独补算，避免“全文 + 丢弃”双计。
      tailMessages.unshift({
        ...message,
        truncatedText: truncateTextToTokenBudget(message.entry, tailRemaining),
        truncated: true,
      });
      tailStartIndex = i;
    }
    break;
  }

  const headMessages: HandoffKeptMessage[] = [];
  let headRemaining = headBudget;
  let headEndIndex = -1;
  for (let i = 0; i < tailStartIndex; i += 1) {
    const message = messages[i]!;
    if (message.estimatedTokens <= headRemaining) {
      headMessages.push({ ...message, truncatedText: messageTextOf(message.entry), truncated: false });
      headRemaining -= message.estimatedTokens;
      headEndIndex = i;
      continue;
    }
    break;
  }

  // 中间省略 = (head 末尾, tail 起点) 之间的消息 + 被截断丢弃的部分。
  const omittedStart = headEndIndex + 1;
  const omittedEnd = tailStartIndex; // exclusive
  let omittedTokens = 0;
  for (let i = omittedStart; i < omittedEnd; i += 1) {
    omittedTokens += messages[i]!.estimatedTokens;
  }
  for (const kept of [...headMessages, ...tailMessages]) {
    if (!kept.truncated) continue;
    const fullText = messageTextOf(kept.entry);
    omittedTokens += estimateTokensByScript(fullText) - estimateTokensByScript(kept.truncatedText);
  }

  return { headMessages, tailMessages, omittedTokens };
}

export function buildHandoffEntries(split: HandoffSplitResult): RuntimeMessageEntry[] {
  // 截断退化为空串的 kept 消息不可发出（空 user 消息）：整条丢弃，其 tokens 并入省略量。
  // 先统一并口再组装，保证 elision 的插入判断与注记数值都基于最终省略口径；
  // 使用局部变量累计，不回写入参 split（不可变）。
  const isBlankTruncated = (kept: HandoffKeptMessage): boolean =>
    kept.truncated && kept.truncatedText.length === 0;
  let omittedTokens = split.omittedTokens;
  for (const kept of [...split.headMessages, ...split.tailMessages]) {
    if (isBlankTruncated(kept)) omittedTokens += kept.estimatedTokens;
  }

  const entries: RuntimeMessageEntry[] = [];
  for (const kept of split.headMessages) {
    if (!isBlankTruncated(kept)) entries.push(cloneKeptEntry(kept));
  }
  if (omittedTokens > 0) {
    entries.push(systemReminderAttachmentEntry("compaction_elision", buildElisionNotice(omittedTokens)));
  }
  for (const kept of split.tailMessages) {
    if (!isBlankTruncated(kept)) entries.push(cloneKeptEntry(kept));
  }
  return entries;
}

function cloneKeptEntry(kept: HandoffKeptMessage): RuntimeMessageEntry {
  const cloned = cloneRuntimeMessageEntry(kept.entry);
  if (!kept.truncated || isRuntimeAttachmentEntry(cloned)) return cloned;
  return {
    ...cloned,
    message: {
      ...cloned.message,
      content: kept.truncatedText,
    },
  };
}

function messageTextOf(entry: RuntimeMessageEntry): string {
  if (isRuntimeAttachmentEntry(entry)) return entry.content;
  return modelMessageContentToText(entry.message.content);
}

function truncateTextToTokenBudget(entry: RuntimeMessageEntry, budgetTokens: number): string {
  const text = messageTextOf(entry);
  // 按码点二分收缩到预算内（中文 1:1 场景下近似按字符数即 token 数）；
  // 空文本或预算 <= 0 时自然收敛为空串。
  const chars = Array.from(text);
  let low = 0;
  let high = chars.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (estimateTokensByScript(chars.slice(0, mid).join("")) <= budgetTokens) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return chars.slice(0, low).join("");
}
