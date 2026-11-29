// ============================================================
// 主会话 prompt 快照（docs/design/v2/loop/prompt-snapshot.md）
// ============================================================
// 记录主会话发出的 system，之后的请求按记录发送，冷恢复和升级后 system 字节不变。
// 工具不记录：MCP 工具在会话中途会变，每次请求按当前注册表发送。
// 存在 session_entry（每个会话一行，覆盖写）；runtime.promptSnapshot 是内存副本，
// undefined 表示还没有快照，null 表示 compaction 已清掉。
//
// Quin 差异：上游的上下文前缀只有 system 段，这里还有一段 meta user（指令文件、Memory 索引、
// 技能名单等，见 context-history-entries.ts）。快照必须覆盖**整个前缀**，否则冷恢复时
// meta user 段会按当前代码重建，已发送的前缀字节同样会变——那正是这个快照要防的事。
// 因此 `system` 之外还有 `metaUser`（来源 + 正文，重建时用 systemReminderAttachmentEntry 还原）。

import { SESSION_ENTRY_PROMPT_SNAPSHOT, type ModelInputMessage } from "@quin/contracts";
import {
  countContextPrefixMessages,
  isRuntimeAttachmentEntry,
  systemReminderAttachmentEntry,
  type RuntimeMessageEntry,
} from "../../agent/message-history.js";
import { traceContextToLogContext, type Model, type TraceContext } from "../deps.js";
import {
  SYSTEM_REMINDER_SOURCES,
  type SystemReminderSource,
} from "../../system-reminder/source.js";
import type { AgentRuntimeInternal } from "../internal.js";
import { querySourceForTask } from "../methods/turn-model-step-usage.js";

type ModelIdentity = Pick<Model, "providerId" | "modelId">;

/** 前缀里一条 meta user 提醒：只留重建所需的事实，不留派生投影。 */
export interface PromptSnapshotMetaUser {
  source: string;
  content: string;
}

export interface PromptSnapshot {
  model: { providerId: string; modelId: string };
  system: ModelInputMessage[];
  /** 上下文前缀的 meta user 段；缺席即空（老数据 / 上游形状）。 */
  metaUser?: PromptSnapshotMetaUser[];
}

/** 按快照重建上下文前缀条目；与 buildContextHistoryEntries 产出的形态一致。 */
export function promptSnapshotPrefixEntries(
  snapshot: PromptSnapshot,
): RuntimeMessageEntry[] {
  return [
    ...snapshot.system.map(
      (message): RuntimeMessageEntry => ({ message: structuredClone(message) }),
    ),
    ...(snapshot.metaUser ?? []).flatMap((attachment): RuntimeMessageEntry[] =>
      isSystemReminderSource(attachment.source)
        ? [systemReminderAttachmentEntry(attachment.source, attachment.content)]
        : [],
    ),
  ];
}

/** 只有带 session store 的主会话使用快照；子 agent 与工作流 actor 不用。 */
export function usesPromptSnapshot(runtime: AgentRuntimeInternal): boolean {
  return (
    Boolean(runtime.sessionStore) && querySourceForTask(runtime.config.taskType) === "main_turn"
  );
}

/** 请求模型与快照模型相同（只比较 provider 与 model id）时返回快照。 */
export function promptSnapshotFor(
  runtime: AgentRuntimeInternal,
  model: ModelIdentity | undefined,
): PromptSnapshot | undefined {
  const snapshot = runtime.promptSnapshot;
  if (!snapshot || !model || !usesPromptSnapshot(runtime)) return undefined;
  return snapshot.model.providerId === model.providerId && snapshot.model.modelId === model.modelId
    ? snapshot
    : undefined;
}

/** 恢复会话时读取快照；读取失败或数据无效都按没有快照处理，不阻断恢复。 */
export async function loadPromptSnapshot(
  runtime: AgentRuntimeInternal,
  traceContext: TraceContext,
): Promise<void> {
  runtime.promptSnapshot = undefined;
  if (!usesPromptSnapshot(runtime)) return;
  try {
    const entries = await runtime.sessionStore?.sessionEntries?.({
      sessionID: runtime.sessionId,
      type: SESSION_ENTRY_PROMPT_SNAPSHOT,
    });
    runtime.promptSnapshot = parsePromptSnapshot(entries?.at(-1)?.data);
  } catch (error) {
    runtime.logger?.warn("Prompt snapshot read failed", {
      ...traceContextToLogContext(traceContext),
      error: error instanceof Error ? error.message : String(error),
      event: "prompt_snapshot.read_failed",
    });
  }
}

/**
 * 主循环请求准备之后调用：没有可用快照、且请求用的是会话模型（不是固定执行模型）时，
 * 按本次请求的前缀记录 system。
 */
export async function recordPromptSnapshot(
  runtime: AgentRuntimeInternal,
  input: {
    model: ModelIdentity;
    modelSelectionScope?: "execution";
    entries: readonly RuntimeMessageEntry[];
    traceContext: TraceContext;
  },
): Promise<void> {
  if (!usesPromptSnapshot(runtime) || promptSnapshotFor(runtime, input.model)) return;
  if (input.modelSelectionScope === "execution" || !isSessionModel(runtime, input.model)) return;
  const prefix = prefixEntries(input.entries);
  const snapshot: PromptSnapshot = {
    model: { providerId: input.model.providerId, modelId: input.model.modelId },
    system: prefix.system,
    ...(prefix.metaUser.length > 0 ? { metaUser: prefix.metaUser } : {}),
  };
  runtime.promptSnapshot = snapshot;
  await savePromptSnapshotEntry(runtime, snapshot, input.traceContext);
}

/** compaction 成功后清掉快照；返回之前是否有快照（有则调用方要重建前缀）。 */
export async function clearPromptSnapshot(
  runtime: AgentRuntimeInternal,
  traceContext: TraceContext,
): Promise<boolean> {
  if (!usesPromptSnapshot(runtime)) return false;
  const hadSnapshot = Boolean(runtime.promptSnapshot);
  runtime.promptSnapshot = null;
  // 修复原因：原来内存里没有快照就不写清除标记。冷恢复读快照失败时内存为空，库里却还是
  // 压缩前那一行；压缩后没再记录就退出，下次冷恢复会把压缩前的 system 用到压缩后的窗口。
  // 库里的行是否清掉不能由内存副本决定，主会话每次压缩成功都写。
  await savePromptSnapshotEntry(runtime, { cleared: true }, traceContext);
  return hadSnapshot;
}

/** fork 时复制到 child 会话的 entry；没有快照时不复制。 */
export function buildForkedPromptSnapshotEntry(
  runtime: AgentRuntimeInternal,
  childSessionId: AgentRuntimeInternal["sessionId"],
) {
  const snapshot = runtime.promptSnapshot;
  if (!snapshot || !usesPromptSnapshot(runtime)) return undefined;
  return promptSnapshotEntry(childSessionId, structuredClone(snapshot));
}

/**
 * legacy fork 建 child 后复制父会话当前的快照；没有快照时不写。
 * 写入失败只记 warning、不中断 fork，与主会话的快照写入相同：child 少一份快照无害，第一个请求会
 * 自己记录；中断则会留下一个没有消息的 child。
 */
export async function copyPromptSnapshotToFork(
  runtime: AgentRuntimeInternal,
  childSessionId: AgentRuntimeInternal["sessionId"],
  traceContext: TraceContext,
): Promise<void> {
  const entry = buildForkedPromptSnapshotEntry(runtime, childSessionId);
  if (entry) await saveEntry(runtime, entry, traceContext);
}

function isSessionModel(runtime: AgentRuntimeInternal, model: ModelIdentity): boolean {
  const selection = runtime.getSessionModelSelection();
  return selection?.providerId === model.providerId && selection.modelId === model.modelId;
}

/** 上下文前缀拆成两段：system 消息与 meta user 提醒（都按原字节记录）。 */
function prefixEntries(entries: readonly RuntimeMessageEntry[]): {
  system: ModelInputMessage[];
  metaUser: PromptSnapshotMetaUser[];
} {
  const prefix = entries.slice(0, countContextPrefixMessages(entries));
  const system: ModelInputMessage[] = [];
  const metaUser: PromptSnapshotMetaUser[] = [];
  for (const entry of prefix) {
    if (isRuntimeAttachmentEntry(entry)) {
      // 只记录 system-reminder 形态的提醒：其它 attachment 来源不会被
      // systemReminderAttachmentEntry 无损还原，宁可不进快照。
      if (!isSystemReminderSource(entry.metadata.source)) continue;
      metaUser.push({ source: entry.metadata.source, content: entry.content });
      continue;
    }
    if (entry.message.role !== "system") continue;
    system.push({
      role: "system",
      content: structuredClone(entry.message.content),
      ...(entry.message.cacheControl ? { cacheControl: { ...entry.message.cacheControl } } : {}),
    });
  }
  return { system, metaUser };
}

function isSystemReminderSource(source: string): source is SystemReminderSource {
  return (SYSTEM_REMINDER_SOURCES as readonly string[]).includes(source);
}

async function savePromptSnapshotEntry(
  runtime: AgentRuntimeInternal,
  data: PromptSnapshot | { cleared: true },
  traceContext: TraceContext,
): Promise<void> {
  await saveEntry(runtime, promptSnapshotEntry(runtime.sessionId, data), traceContext);
}

/** 快照行写入失败只记 warning，不中断调用方。 */
async function saveEntry(
  runtime: AgentRuntimeInternal,
  entry: ReturnType<typeof promptSnapshotEntry>,
  traceContext: TraceContext,
): Promise<void> {
  try {
    await runtime.sessionStore?.saveSessionEntry?.(entry);
  } catch (error) {
    runtime.logger?.warn("Prompt snapshot write failed", {
      ...traceContextToLogContext(traceContext),
      error: error instanceof Error ? error.message : String(error),
      event: "prompt_snapshot.write_failed",
    });
  }
}

function promptSnapshotEntry(
  sessionId: AgentRuntimeInternal["sessionId"],
  data: PromptSnapshot | { cleared: true },
) {
  const timestamp = Date.now();
  return {
    id: `${sessionId}:runtime-prompt-snapshot`,
    sessionID: sessionId,
    type: SESSION_ENTRY_PROMPT_SNAPSHOT,
    touchSession: false,
    time: { created: timestamp, updated: timestamp },
    data,
  };
}

export function parsePromptSnapshot(data: unknown): PromptSnapshot | null | undefined {
  if (!isRecord(data)) return undefined;
  if (data.cleared === true) return null;
  const { model, system } = data;
  if (
    !isRecord(model) ||
    typeof model.providerId !== "string" ||
    typeof model.modelId !== "string" ||
    !Array.isArray(system)
  )
    return undefined;
  const systemValid = system.every(
    (message) =>
      isRecord(message) &&
      message.role === "system" &&
      (typeof message.content === "string" || Array.isArray(message.content)) &&
      (message.cacheControl === undefined || isRecord(message.cacheControl)),
  );
  if (!systemValid) return undefined;
  const metaUser = data.metaUser;
  if (metaUser !== undefined) {
    const metaValid =
      Array.isArray(metaUser) &&
      metaUser.every(
        (attachment) =>
          isRecord(attachment) &&
          typeof attachment.source === "string" &&
          typeof attachment.content === "string",
      );
    if (!metaValid) return undefined;
  }
  return {
    model: { providerId: model.providerId, modelId: model.modelId },
    system: system as ModelInputMessage[],
    ...(metaUser === undefined ? {} : { metaUser: metaUser as PromptSnapshotMetaUser[] }),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
