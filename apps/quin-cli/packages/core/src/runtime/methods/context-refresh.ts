import { ASK_USER_QUESTION_TOOL_NAME } from "@quin/contracts";
import { countContextPrefixMessages, createMessageId } from "../deps.js";

import type {
  Model,
  ModelToolContract,
  OutputStylePromptConfig,
  SyntheticUserMessageSource,
  TraceContext,
} from "../deps.js";
import {
  systemReminderAttachmentEntry,
  type RuntimeAttachmentEntry,
  type RuntimeMessageEntry,
} from "../../agent/message-history.js";
import {
  lastAnnouncedContent,
  readCurrentReplyLanguage,
} from "./reply-language-announcements.js";
import { buildToolSearchAnnouncement } from "../../tool/search/exposure.js";
import { collectSkillsListing } from "../helpers/skills-listing.js";
import { collectRuntimeAgentListing } from "../helpers/agent-listing.js";
import {
  buildLanguageReminderBody,
  buildPlanModeExitReminderBody,
  buildRuntimeModeReminderBody,
  buildRuntimeOutputStyleReminderBody,
  buildTodoReminderBody,
  LANGUAGE_CLEARED_REMINDER,
  shouldBuildTodoReminder,
} from "../helpers/runtime-reminders.js";
import type { AgentRuntimeInternal } from "../internal.js";
import {
  consumeTotalTokensBudget,
  decideTotalTokensReminder,
  reanchorTotalTokensBudget,
  type InputAttachmentCollectionReason,
  type TotalTokensBudgetState,
} from "../helpers/total-tokens-budget.js";
import { formatTotalTokensReminder } from "../../context/total-tokens.js";
import { latestContextTokens, querySourceForTask } from "./turn-model-step-usage.js";
import { buildContextHistoryEntries } from "./context-history-entries.js";
import { supersedeContextComposition } from "../context-composition/state.js";
import { appendTurnRequestEntries, commitTurnRequestEntries } from "./turn-output-token-continuation.js";
import type { TurnRequestState } from "./turn-loop-state.js";
import { promptSnapshotFor, promptSnapshotPrefixEntries } from "../helpers/prompt-snapshot.js";

export function rebuildContextPrefix(
  runtime: AgentRuntimeInternal,
  options: { model?: Model; turnRequestEntries?: readonly RuntimeMessageEntry[] } = {},
): readonly RuntimeMessageEntry[] {
  // 通知在 microtask 之后才发出（bootstrap tracker 合并），届时下面的同步重建已经完成。
  supersedeContextComposition(runtime, "context_prefix");
  if (!runtime.contextBuilder || !runtime.contextInitialized) {
    // 首轮 context 初始化前，model/outputStyle/language 变更只能刷新同步预览，
    // 不能把 config-only fallback envInfo 写入 config.envInfo。否则真实 context source
    // 会以为 envInfo 已由外部显式提供，跳过平台和 git 探测。
    if (runtime.contextBuilder) {
      runtime.contextBuilder = runtime.createContextBuilderFromSnapshot(
        runtime.createConfigOnlyContextSnapshot(runtime.workingDirectory),
        runtime.memoryRoot,
        {
          memoryIndexContent: runtime.memoryIndexContent,
          memoryRecall: runtime.memoryRecall,
          ignoredMemoryFileNames: runtime.ignoredMemoryFileNames,
          model: options.model,
          persistEnvInfo: false,
        },
      );
    }
    return options.turnRequestEntries ?? runtime.messageHistory.borrowReadOnlyRuntimeEntries();
  }

  const contextSnapshot =
    runtime.contextSourceSnapshot ??
    runtime.createConfigOnlyContextSnapshot(runtime.workingDirectory);
  runtime.contextBuilder = runtime.createContextBuilderFromSnapshot(
    contextSnapshot,
    runtime.memoryRoot,
    {
      memoryIndexContent: runtime.memoryIndexContent,
      memoryRecall: runtime.memoryRecall,
      ignoredMemoryFileNames: runtime.ignoredMemoryFileNames,
      model: options.model,
    },
  );
  const effectiveContextResult = runtime.contextBuilder.build();
  // 主会话的 prompt 快照适用于这个模型时，system 用快照记录的字节，不用当前代码的渲染结果。
  // 修复原因：system 原来每次按当前代码重建，升级或冷恢复后已发送的前缀字节改变，prompt cache 失效。
  const snapshot = promptSnapshotFor(runtime, options.model);
  const contextEntries: RuntimeMessageEntry[] = snapshot
    ? promptSnapshotPrefixEntries(snapshot)
    : buildContextHistoryEntries(effectiveContextResult);
  const canonicalEntries = runtime.messageHistory.borrowReadOnlyRuntimeEntries();
  const canonicalConversationEntries = canonicalEntries.slice(
    countContextPrefixMessages(canonicalEntries),
  );

  runtime.latestContextBuildResult = effectiveContextResult;
  runtime.messageHistory.replaceMessages([...contextEntries, ...canonicalConversationEntries]);

  const turnEntries = options.turnRequestEntries;
  if (!turnEntries) return runtime.messageHistory.borrowReadOnlyRuntimeEntries();
  return [...contextEntries, ...turnEntries.slice(countContextPrefixMessages(turnEntries))];
}

// ============================================================
// 请求前公告
// ============================================================
//
// 与上游的结构对应：上游把环境、模型、指令、Git、日期都做成逐请求公告，
// 由 context-refresh.ts 的 build*Announcements 产出、append*Announcements 提交，turn-loop 与
// context 组成预演（context-composition/preview.ts）调同一份。Quin 的差异：环境、模型、日期、
// Git 会话上下文、指令文件与 Memory 索引仍由 ContextBuilder 一次性烘进 context 前缀
// （system 段 + meta user 段），真实请求里没有对应的逐请求公告。
//
//   agent listing → 计划退出 → runtime mode → todo → output style → ToolSearch → skill 名单
//
// 两条调用路径必须共用这一份，否则预演出的提醒会与真实首个请求漂移——预演存在的唯一理由
// 就是与真实请求一致。

/** TodoWrite 的注册名（与 turn-loop.ts 同字面；contracts 没有常量）。 */
const TODO_WRITE_TOOL_NAME = "TodoWrite";

/** 请求前公告的输入：turn-loop 与草稿预演各自填自己知道的那部分，产出必须一致。 */
export interface RequestAnnouncementInput {
  model: Model;
  tools: readonly ModelToolContract[];
  traceContext: TraceContext;
  /**
   * output style 只在每轮首个模型请求前宣告（turn-loop 的 `modelStepCount === 0`）。
   * 后续模型步骤与 output_token_continuation 的恢复请求传 undefined。
   */
  outputStyle?: OutputStylePromptConfig;
  /**
   * 计划退出提醒：turn-loop 在消费一次性标记后传入当时的判断结果；预演只读标记、不消费，
   * 用过一次即清空的状态因此不会被预演吞掉。
   */
  planModeExit?: boolean;
  /**
   * token 预算倒数的收集上下文；不是输入附件收集点的请求传 undefined（不发提醒）。
   * 预演与真实首个请求传同一份，因此产物逐字一致。
   */
  totalTokens?: TotalTokensReminderInput;
  /**
   * Host 的回复语言设置（docs/i18n/agent-reply-language.md）。`null` 是没有设置（最近一次是语言公告时
   * 追加清除公告）；`undefined` 是不读、读取失败或预演——不改变已公告的语言。
   */
  replyLanguage?: string | null;
  /** output_token_continuation 的恢复请求不发请求前公告（turn-loop 的既有判断）。 */
  suppressed?: boolean;
}

/** token 预算提醒的收集上下文，见 runtime/helpers/total-tokens-budget.ts 的判定规则。 */
export interface TotalTokensReminderInput {
  reason: InputAttachmentCollectionReason;
  /** 触发本次收集的输入是否出自用户本人；`tool_batch` 不看它。 */
  fromUser: boolean;
}

/** 请求前公告与它派生出的预算计数器：真实请求用后者推进计数器，预演丢弃返回值。 */
export interface RequestAnnouncementResult {
  announcements: RuntimeAttachmentEntry[];
  /**
   * 落库成功后要写回的计数器。预演拿到的同样是**值**，没有任何写入口，
   * 因此预演不可能推进预算状态。
   */
  totalTokensBudget?: TotalTokensBudgetState;
}

/**
 * 预算提醒的纯计算：读数来自 runtime 计数器与最近一条带 usage 的 assistant，不写任何状态。
 * 真实请求在提醒落库成功后把 `state` 写回 runtime；预演只取 `entry`。
 */
export function planTotalTokensReminder(
  runtime: AgentRuntimeInternal,
  entries: readonly RuntimeMessageEntry[],
  request: TotalTokensReminderInput,
): { entry?: RuntimeAttachmentEntry; state?: TotalTokensBudgetState } {
  const decision = decideTotalTokensReminder({
    reason: request.reason,
    mainSession: querySourceForTask(runtime.config.taskType) === "main_turn",
    fromUser: request.fromUser,
  });
  if (!decision.emit) return {};
  const context = latestContextTokens(entries);
  const budget = decision.reanchor
    ? reanchorTotalTokensBudget(runtime.totalTokensBudget, context)
    : runtime.totalTokensBudget;
  const consumed = consumeTotalTokensBudget(budget, context);
  return {
    entry: systemReminderAttachmentEntry(
      "total_tokens_reminder",
      formatTotalTokensReminder(consumed.remaining),
    ),
    state: consumed.state,
  };
}

/**
 * 预演用：计划退出提醒是否待发。只读，不消费标记（消费由 turn-loop 负责）。
 */
export function hasPendingPlanModeExitReminder(runtime: AgentRuntimeInternal): boolean {
  return runtime.needsPlanModeExitReminder;
}

/**
 * 请求前公告的纯计算部分：不写任何状态（只读历史、runtime 配置与 Session 的 todo 列表），
 * 不消费一次性状态，不改权威历史。顺序与触发条件就是 Quin 真实请求的契约。
 */
export async function buildRequestAnnouncements(
  runtime: AgentRuntimeInternal,
  entries: readonly RuntimeMessageEntry[],
  input: RequestAnnouncementInput,
): Promise<RuntimeAttachmentEntry[]> {
  return (await buildRequestAnnouncementsWithBudget(runtime, entries, input)).announcements;
}

/**
 * 与 buildRequestAnnouncements 同一份计算，额外把预算计数器的**新值**交给调用方。
 * 预演走 buildRequestAnnouncements（拿不到新值，也就无从推进计数器）。
 */
export async function buildRequestAnnouncementsWithBudget(
  runtime: AgentRuntimeInternal,
  entries: readonly RuntimeMessageEntry[],
  input: RequestAnnouncementInput,
): Promise<RequestAnnouncementResult> {
  if (input.suppressed) return { announcements: [] };
  const { model, tools, traceContext } = input;
  const announcements: RuntimeAttachmentEntry[] = [];
  // 每条公告的决定都要看到前面已经产出的公告（与 turn-loop 逐条提交后的历史一致）。
  const visible: RuntimeMessageEntry[] = [...entries];
  const announce = (entry: RuntimeAttachmentEntry | undefined): void => {
    if (!entry) return;
    announcements.push(entry);
    visible.push(entry);
  };

  announce(collectRuntimeAgentListing(runtime, visible, tools));
  if (input.planModeExit) {
    announce(systemReminderAttachmentEntry("plan_mode_exit", buildPlanModeExitReminderBody()));
  }
  const modeReminder = buildRuntimeModeReminderBody(
    visible,
    runtime.getMode(),
    runtime.getPlanEnabled(),
    // 子会话没有 ExitPlanMode，也不参与交互式五阶段流程：只发精简提醒。
    runtime.config.taskType === "subagent_child"
      ? {
          askUserQuestionAvailable: tools.some(
            (tool) => tool.name === ASK_USER_QUESTION_TOOL_NAME,
          ),
        }
      : undefined,
  );
  if (modeReminder) announce(systemReminderAttachmentEntry("runtime_mode", modeReminder));
  // todo 提醒只依赖历史与 Session 的 todo 列表（只读），可以在循环外重放；读失败时退化成空列表。
  if (
    tools.some((tool) => tool.name === TODO_WRITE_TOOL_NAME) &&
    shouldBuildTodoReminder(visible)
  ) {
    const todos = await runtime.readSessionTodosForContext(traceContext);
    announce(systemReminderAttachmentEntry("todo_reminder", buildTodoReminderBody(todos)));
  }
  // 预算倒数在 output style 之前宣告（与上游收集顺序一致）。这里只算不写：
  // 计数器由真实请求在提醒落库成功后推进，预演只读。
  const totalTokens = input.totalTokens
    ? planTotalTokensReminder(runtime, visible, input.totalTokens)
    : {};
  announce(totalTokens.entry);
  const outputStyleReminder = input.outputStyle
    ? buildRuntimeOutputStyleReminderBody(input.outputStyle)
    : null;
  if (outputStyleReminder) {
    announce(systemReminderAttachmentEntry("output_style", outputStyleReminder));
  }
  // 回复语言：与最近一次公告不同时才追加；没有设置（null）时，若最近一次是语言公告，追加一次清除。
  // 读取失败（undefined）是暂时的，不当作清除，否则下次读到同一语言会再公告一次。
  const previousLanguage = lastAnnouncedContent(visible, "language");
  const languageBody =
    input.replyLanguage === undefined
      ? undefined
      : input.replyLanguage === null
        ? previousLanguage !== undefined
          ? LANGUAGE_CLEARED_REMINDER
          : undefined
        : buildLanguageReminderBody(input.replyLanguage);
  if (languageBody !== undefined && languageBody !== previousLanguage) {
    announce(systemReminderAttachmentEntry("language", languageBody));
  }
  announce(
    buildToolSearchAnnouncement({
      model,
      mode: runtime.config.toolSearch?.mode,
      tools,
      registry: runtime.getToolRegistry(),
      entries: visible,
      // 连接状态只在变化时进公告；本步没有 MCP 事实时不参与（例如没有 MCP 端口的会话）。
      ...(runtime.mcpServerStatusFacts ? { mcp: runtime.mcpServerStatusFacts } : {}),
    }),
  );
  // skill 列表按实时目录只追加增量：首条公告就是整段列表，之后只补新增或内容变化的行。
  // 已恢复的列表不改写（冷恢复、rewind 后变化的行由下一次收集追加），prompt 前缀保持字节稳定。
  announce(collectSkillsListing(runtime, visible, tools));
  return {
    announcements,
    ...(totalTokens.state ? { totalTokensBudget: totalTokens.state } : {}),
  };
}

/**
 * 真实请求用：产出请求前公告，逐条落库（会话恢复与去重都靠它）并提交到本轮请求历史。
 * 每条公告的落库与提交顺序与改造前 turn-loop 的逐条写法一致。
 */
export async function appendRequestAnnouncements(
  runtime: AgentRuntimeInternal,
  state: TurnRequestState,
  input: RequestAnnouncementInput,
): Promise<void> {
  const built = await buildRequestAnnouncementsWithBudget(runtime, state.entries, input);
  for (const entry of built.announcements) {
    await persistRequestAnnouncement(runtime, state, entry, input.traceContext);
  }
  // 修复原因：计数器只在提醒成功写进本轮请求历史之后才推进。落库抛错时保持原值，
  // 下一次请求按同一读数重发，不会因为一条没发出去的提醒白扣一次预算。
  if (built.totalTokensBudget) runtime.totalTokensBudget = built.totalTokensBudget;
}

async function persistRequestAnnouncement(
  runtime: AgentRuntimeInternal,
  state: TurnRequestState,
  entry: RuntimeAttachmentEntry,
  traceContext: TraceContext,
): Promise<void> {
  const source = entry.metadata.source;
  if (source === "agent_listing_delta") {
    // 持久化成功后才提交到权威历史，失败不能让后续请求误判为已通知。
    await persistRequestNotice(runtime, entry, traceContext, source);
    commitTurnRequestEntries(runtime, state, [entry]);
    return;
  }
  if (source === "todo_reminder" || source === "tool_search_announcement" || source === "language") {
    // 公告正文和增量事实必须先一起进请求历史再落盘；否则 fork/resume 会把已公告内容重新当成首次出现。
    commitTurnRequestEntries(runtime, state, [entry]);
    await persistRequestNotice(runtime, entry, traceContext, source);
    return;
  }
  if (source === "total_tokens_reminder") {
    // 预算倒数只属于本轮请求：只进 turn-local 请求历史，不进 canonical 历史也不落 session。
    // 读数由 runtime 内存计数器派生（resume 后重新起算），回放旧读数没有意义；若写进 canonical
    // 历史，每轮都会多留一条 user 消息，改动压缩边界计数与 live/冷恢复的列表公告比对。
    appendTurnRequestEntries(state, [entry]);
    return;
  }
  // 计划退出、runtime mode、output style 只是本轮请求的投影，不落 session。
  commitTurnRequestEntries(runtime, state, [entry]);
}

function persistRequestNotice(
  runtime: AgentRuntimeInternal,
  entry: RuntimeAttachmentEntry,
  traceContext: TraceContext,
  source: SyntheticUserMessageSource,
): Promise<void> {
  return runtime.persistSyntheticUserNoticeForSession({
    messageID: createMessageId(),
    metadata: { runtimeMessage: entry.metadata },
    sessionId: runtime.sessionId,
    source,
    text: entry.content,
    traceContext,
  });
}
