import type { CompactBoundaryPayload, MessagePart, MessageWithParts } from "@quin/contracts";
import { invalidateRuntimeTokenUsage } from "./message-history.js";

export function compactActiveSessionMessages(
  messages: MessageWithParts[],
  boundaryIndex: number,
  includePreservedSegment: boolean,
): MessageWithParts[] {
  const activeMessages = messages.slice(boundaryIndex);
  if (!includePreservedSegment) {
    return reorderCompactHandoffMessagesBeforeSummary(activeMessages);
  }

  const boundary = compactBoundaryFromMessage(messages[boundaryIndex]!);
  const preservedMessages = compactPreservedSegmentMessages(messages, boundaryIndex);
  if (!boundary?.preservedSegment || preservedMessages.length === 0) {
    return reorderCompactHandoffMessagesBeforeSummary(activeMessages);
  }

  const anchorIndex = activeMessages.findIndex(
    (message) => message.info.id === boundary.preservedSegment?.anchorMessageId,
  );
  const insertIndex = anchorIndex >= 0 ? anchorIndex + 1 : 1;
  const withPreserved = [
    ...activeMessages.slice(0, insertIndex),
    ...preservedMessages,
    ...activeMessages.slice(insertIndex),
  ];
  return reorderCompactHandoffMessagesBeforeSummary(withPreserved);
}

// ---- handoff 段冷恢复重排（Kimi 复刻 Task 7 布局对齐）----
// 持久化顺序为 摘要(boundary) → handoff 副本 → reminders，preservedSegment 又由
// compact-session 重插到摘要之后，冷恢复自然布局是 [摘要→preserved→handoff→reminders]；
// 而 live 布局是 [prefix→handoff→摘要→preserved→reminders]。persistCompactSummary
// 在 handoff 副本（head/elision/tail）的 metadata 写入 compactHandoff.order 标记，
// 这里按标记把 handoff 副本移到摘要之前，最终 [handoff→摘要→preserved→reminders]，
// 与 live（除 live 特有的 prefix 外）逐字对齐。
// 多轮压缩安全性：activeSessionMessages 只取最近一个 boundary 并 slice，更早 boundary
// 的 handoff 副本已被丢弃，重排只可能命中最近 boundary 自己的 handoff 段。
function reorderCompactHandoffMessagesBeforeSummary(
  messages: MessageWithParts[],
): MessageWithParts[] {
  const handoffIndexes: Array<{ index: number; order: number }> = [];
  messages.forEach((message, index) => {
    const order = compactHandoffOrderFromMessage(message);
    if (order !== undefined) handoffIndexes.push({ index, order });
  });
  if (handoffIndexes.length === 0) return messages;
  // order 升序还原 head → elision → tail 的落盘顺序；其余消息保持相对顺序不动。
  handoffIndexes.sort((a, b) => a.order - b.order);
  const handoffIndexSet = new Set(handoffIndexes.map((item) => item.index));
  return [
    ...handoffIndexes.map((item) => messages[item.index]!),
    ...messages.filter((_, index) => !handoffIndexSet.has(index)),
  ];
}

/** 读取 handoff 副本上的段内序号标记（part metadata 优先，message metadata 兜底）。 */
export function compactHandoffOrderFromMessage(message: MessageWithParts): number | undefined {
  for (const part of message.parts) {
    // MessagePart 是 discriminated union，仅部分 part 变体带 metadata 字段。
    const order = compactHandoffOrderFromMetadata(
      "metadata" in part ? (part.metadata as Record<string, unknown> | undefined) : undefined,
    );
    if (order !== undefined) return order;
  }
  return compactHandoffOrderFromMetadata(message.info.metadata as Record<string, unknown> | undefined);
}

function compactHandoffOrderFromMetadata(
  metadata: Record<string, unknown> | undefined,
): number | undefined {
  const marker = metadata?.compactHandoff;
  if (typeof marker !== "object" || marker === null) return undefined;
  const order = (marker as { order?: unknown }).order;
  return typeof order === "number" && Number.isInteger(order) && order >= 0 ? order : undefined;
}

export function compactPreservedSegmentMessages(
  messages: MessageWithParts[],
  boundaryIndex: number,
): MessageWithParts[] {
  const boundary = compactBoundaryFromMessage(messages[boundaryIndex]!);
  const segment = boundary?.preservedSegment;
  if (!segment) return [];

  const headIndex = messages.findIndex((message) => message.info.id === segment.headMessageId);
  const tailIndex = messages.findIndex((message) => message.info.id === segment.tailMessageId);
  if (headIndex < 0 || tailIndex < headIndex || tailIndex >= boundaryIndex) {
    return [];
  }

  return messages
    .slice(headIndex, tailIndex + 1)
    .filter(isCompactPreservableSessionMessage)
    .map(cloneCompactPreservedSessionMessage);
}

function cloneCompactPreservedSessionMessage(message: MessageWithParts): MessageWithParts {
  if (message.info.role !== "assistant") return message;
  return {
    ...message,
    info: {
      ...message.info,
      tokens: invalidateRuntimeTokenUsage(message.info.tokens),
    },
  };
}

export function compactBoundaryFromMessage(
  message: MessageWithParts,
): CompactBoundaryPayload | undefined {
  for (const part of message.parts) {
    if (part.type === "compaction" && part.compactBoundary) {
      return part.compactBoundary;
    }
  }
  return undefined;
}

export function isCompactPreservableSessionMessage(message: MessageWithParts): boolean {
  // UI timeline 也使用 assistant role，但不属于模型轮，不能让保留组的起点错位。
  if (message.info.semantics?.providerVisibility === "hidden") return false;
  if (message.parts.some((part) => part.type === "compaction")) {
    return false;
  }
  // synthetic/model-only 只描述输入身份和 UI 可见性；已选中的回信、任务结果和
  // attachment 没有进入 summary，冷恢复不能据此再次丢弃它们。
  if (message.info.role === "assistant" && message.info.error) {
    return false;
  }
  return message.info.role === "user" || message.info.role === "assistant";
}

export function isActiveCompactionBoundaryPart(part: MessagePart): boolean {
  return part.type === "compaction" && (Boolean(part.compactBoundary) || !part.timelineStatus);
}
