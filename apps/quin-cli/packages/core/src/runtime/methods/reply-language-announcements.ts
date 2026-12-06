import { traceContextToLogContext } from "../deps.js";
import type { TraceContext } from "../deps.js";
import {
  isRuntimeAttachmentEntry,
  type RuntimeAttachmentEntry,
  type RuntimeMessageEntry,
} from "../../agent/message-history.js";
import type { AgentRuntimeInternal } from "../internal.js";
import { languageOfReminderBody } from "../helpers/language-reminder.js";
import { querySourceForTask } from "./turn-model-step-usage.js";

/**
 * 回复语言的读取与历史反查（docs/i18n/agent-reply-language.md）。
 *
 * 语言不进 system prompt：它是一条 `language` 输入附件，只在值变化时追加。读取只在主线程的
 * 输入收集点发生；失败只跳过本次公告，不影响本轮，也不缓存失败结果。
 */

/**
 * 回复语言只对主线程宣告，每次收集都向 Host 读当前设置（不推送、不缓存）。
 * null 是没有设置；undefined 是不读或读取失败，只跳过本次公告，不影响本轮。
 * 返回的 promise 不会 reject。
 */
export async function readCurrentReplyLanguage(
  runtime: AgentRuntimeInternal,
  traceContext: TraceContext,
  signal?: AbortSignal,
): Promise<string | null | undefined> {
  const read = runtime.readReplyLanguage;
  if (!read || querySourceForTask(runtime.config.taskType) !== "main_turn") return undefined;
  try {
    // await 同时接住端口的同步 throw 与 reject。
    return await read({ sessionId: runtime.sessionId, signal, traceContext });
  } catch (error) {
    // 每次收集输入附件都会读一次，与消息流同量级：只记 debug，生产不落盘。
    runtime.logger?.debug("Reply language read skipped", {
      ...traceContextToLogContext(traceContext),
      event: "reply_language.read_skipped",
      module: "core.runtime",
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    return undefined;
  }
}

/** 历史中最近一次某来源公告的正文；没有时 undefined。 */
export function lastAnnouncedContent(
  entries: readonly RuntimeMessageEntry[],
  source: RuntimeAttachmentEntry["metadata"]["source"],
): string | undefined {
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index]!;
    if (isRuntimeAttachmentEntry(entry) && entry.metadata?.source === source) return entry.content;
  }
  return undefined;
}

/** 历史中最近一次回复语言公告的语言（已转义，标题生成用）；没有公告或最近一次是清除时为 undefined。 */
export function latestAnnouncedLanguage(
  entries: readonly RuntimeMessageEntry[],
): string | undefined {
  const latest = lastAnnouncedContent(entries, "language");
  return latest === undefined ? undefined : languageOfReminderBody(latest);
}
