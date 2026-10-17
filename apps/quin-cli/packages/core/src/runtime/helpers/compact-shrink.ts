// apps/quin-cli/packages/core/src/runtime/helpers/compact-shrink.ts
import { isRuntimeAttachmentEntry } from "../../agent/message-history.js";
import type { RuntimeMessageEntry } from "../../agent/message-history.js";
import { estimateRuntimeEntryTokens } from "./compact-selection.js";

// Kimi 复刻：压缩请求自身撞上上下文溢出时的历史收缩比例序列（70% → 50% → 35%）。
export const KIMI_OVERFLOW_SHRINK_RATIOS = [0.7, 0.5, 0.35] as const;

// 按目标比例从最老的非 prefix 条目开始丢弃，保留最新尾部；返回 undefined 表示
// 已无可丢弃项（调用方应放弃该档位）。条目级粒度（不做组内劈开），简单且安全。
export function shrinkEntriesToTokenRatio(
  entries: readonly RuntimeMessageEntry[],
  ratio: number,
  options: { useMidConversationSystem?: boolean } = {},
): { entries: RuntimeMessageEntry[]; droppedEntryCount: number } | undefined {
  if (entries.length === 0) return undefined;
  const totalTokens = estimateRuntimeEntryTokens(entries, {
    useMidConversationSystem: options.useMidConversationSystem,
  });
  const targetTokens = Math.floor(totalTokens * ratio);

  let droppedEntryCount = 0;
  let keptTokens = totalTokens;
  let cutIndex = 0;
  for (; cutIndex < entries.length; cutIndex += 1) {
    if (keptTokens <= targetTokens) break;
    const entry = entries[cutIndex]!;
    if (isRuntimeAttachmentEntry(entry)) continue; // prefix/attachment 不作为丢弃起点
    const entryTokens = estimateRuntimeEntryTokens([entry], {
      useMidConversationSystem: options.useMidConversationSystem,
    });
    // 至少保留 1 条，避免收缩成空历史。
    if (entries.length - droppedEntryCount <= 1) break;
    keptTokens -= entryTokens;
    droppedEntryCount += 1;
  }
  if (droppedEntryCount === 0) return undefined;
  return {
    entries: entries.slice(droppedEntryCount),
    droppedEntryCount,
  };
}

// Kimi historySafeToCompact：压缩期间历史若被并发修改（steering 注入、rewind），
// 本次压缩结果作废。判定：快照必须是当前历史的前缀（引用相等）。
// 当前历史比快照短但仍是前缀（rewind 场景）同样视为安全——历史收缩不是改写。
// 集成层现状：MessageHistoryImpl.reset() 对保留元素做克隆，真实 rewind 后旧快照的
// 引用与克隆后的新元素不相等，因此该"截短仍安全"分支在集成层实际不可达（恒判不安全）；
// 方向保守（宁可多重试一次），保留该分支只为单元测试语义完整性。
export function isHistorySafeToCompact(
  snapshot: readonly RuntimeMessageEntry[],
  current: readonly RuntimeMessageEntry[],
): boolean {
  if (current.length < snapshot.length) {
    // 允许"截短但保持前缀"：rewind/undo 只会收缩尾部。
    return snapshot.every((entry, index) => index >= current.length || entry === current[index]);
  }
  return snapshot.every((entry, index) => entry === current[index]);
}
