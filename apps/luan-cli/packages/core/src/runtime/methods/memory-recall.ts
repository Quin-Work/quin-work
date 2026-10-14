import type { TraceContext } from "../deps.js";
import type { AgentRuntimeInternal } from "../internal.js";
import { formatMemoryRecall, retrieveMemoryRecall } from "../../memory/recall/retrieve.js";

/**
 * 每轮刷新记忆检索（PRD-Luan-Work.md FR-18.M2）。
 *
 * 目的只有一个：把"`MEMORY.md` 全文塞进上下文"换成"这一轮真正相关的几条片段"。
 * 三条刻意的处理：
 *
 * 1. **查询用本轮输入**，而不是会话开头那句——用户的第二个问题往往与第一个完全不同，
 *    拿旧查询检索等于一直给同一批记忆。
 * 2. **检索失败不阻断回合**：记忆是增强能力，读盘出错时退回"没有检索结果"，
 *    于是上下文中仍会有 `MEMORY.md` 索引（`memoryRecall` 缺席即退回索引），而不是让整轮失败。
 * 3. **没有检索结果时不写空串**：把 `memoryRecall` 置为 `undefined`，
 *    让 `buildRequestUserContextSection` 自己决定退回索引还是什么都不注入。
 */
export async function refreshMemoryRecall(
  this: AgentRuntimeInternal,
  input: string,
  traceContext: TraceContext,
  signal?: AbortSignal,
): Promise<void> {
  const fileSystemPort = this.fileSystemPort;
  const memoryRoot = this.memoryRoot;
  if (!fileSystemPort || !memoryRoot || this.config.memory?.use === false) {
    this.memoryRecall = undefined;
    return;
  }

  try {
    const entries = await retrieveMemoryRecall({
      fileSystem: fileSystemPort,
      query: input,
      rootDir: memoryRoot,
      ...(signal ? { signal } : {}),
    });
    const block = formatMemoryRecall(entries);
    this.memoryRecall = block;
    this.logger?.debug("Memory recall refreshed", {
      ...traceContextToLogContextSafe(traceContext),
      event: "memory.recall.refreshed",
      hitCount: entries.length,
      module: "core.memory",
      snippetChars: block?.length ?? 0,
      status: "completed",
    });
  } catch (error) {
    // 见上：检索是增强能力，失败退回索引，不阻断回合。
    this.memoryRecall = undefined;
    this.logger?.warn("Memory recall failed", {
      errorMessage: error instanceof Error ? error.message : String(error),
      event: "memory.recall.failed",
      module: "core.memory",
      status: "failed",
      turnId: traceContext.turnId,
    });
  }
}

/** 只取日志需要的字段，避免把整份 trace 打进去。 */
function traceContextToLogContextSafe(traceContext: TraceContext) {
  return {
    sessionId: traceContext.sessionId,
    traceId: traceContext.traceId,
    turnId: traceContext.turnId,
  };
}
