import { SEND_MESSAGE_TOOL_NAME, TOOL_SEARCH_NAME, type ModelToolContract } from "@quin/contracts";
import { buildToolSearchAnnouncement, buildToolExposure } from "../../tool/search/exposure.js";
import { prepareRuntimeProviderRequest } from "../helpers/runtime-provider-request-messages.js";
import { collectDiscoveredTools, compactDiscoveryMetadata } from "../../tool/search/history.js";
import { collectRuntimeAgentListing } from "../helpers/agent-listing.js";
import { collectSkillsListing } from "../helpers/skills-listing.js";
import {
  buildCompactTaskStatusEntries,
  canReadBackgroundOutputFile,
} from "../helpers/compact-task-status.js";
import {
  CompactPhase,
  CompactReason,
  CompactTrigger,
  CompactTimelineStatus,
  SessionEventType,
  CoreErrorType,
  createChildTraceContext,
  createCoreError,
  isCoreError,
  createMessageId,
  createPartId,
  traceContextToLogContext,
  buildCompactPrompt,
  buildCompactSummaryMessage,
  buildManualCompactBoundary,
  createCompactBoundaryId,
  getAutoCompactOutputReserveTokens,
  getUsageTotalTokens,
} from "../deps.js";
import type { SessionEvent, TraceContext } from "../deps.js";
import {
  defaultCompactPhaseForTrigger,
  defaultCompactReasonForTrigger,
  buildPostCompactReadStateReminderEntries,
  buildTodoReminderBody,
  countCompactPreservedRuntimeMessages,
  buildPostCompactRuntimeEntries,
  compactFailureReasonFromError,
  estimateRuntimeEntryTokens,
  getRuntimeEntriesToSummarize,
  hasEnoughRuntimeEntriesToCompact,
  selectCompactEntries,
  selectCompactEntriesAfterPromptTooLong,
  selectCompactEntriesForInitialPromptTooLong,
  throwIfTurnAborted,
  isTurnCancellationError,
  isModelContextExceededError,
  isModelMediaTooLargeError,
  logMediaBudgetProjection,
  logMediaCapabilityProjection,
  projectCompactMediaForRetry,
  projectMessagesForModelMediaPolicy,
  logCompactMediaRetryProjection,
  readApprovedPlanFileReferenceEntry,
} from "../helpers/index.js";
import type { CompactTimelineContext, RuntimeModelTextResult } from "../types.js";
import type { Model } from "../deps.js";
import type { AgentRuntimeInternal } from "../internal.js";
import type { CompactAttemptOutcome } from "./turn-loop-state.js";
import {
  legacySyntheticRuntimeMetadata,
  systemReminderAttachmentEntry,
  type RuntimeMessageEntry,
} from "../../agent/message-history.js";
import {
  HANDOFF_HEAD_BUDGET_TOKENS,
  HANDOFF_TAIL_BUDGET_TOKENS,
  buildHandoffEntries,
  collectRealUserHandoffMessages,
  splitRealUserMessagesByBudget,
} from "../../compact/handoff.js";
import { KIMI_CONTINUATION_REMINDER_BODY } from "../../compact/kimi-prompt.js";
import { selectPersistedCompactTail } from "../helpers/compact-preservation.js";
import {
  KIMI_OVERFLOW_SHRINK_RATIOS,
  isHistorySafeToCompact,
  shrinkEntriesToTokenRatio,
} from "../helpers/compact-shrink.js";
import {
  createCompactContextExceededFinishError,
  createCompactPromptTooLongError,
  formatCompactSummaryOrThrow,
  persistCompactTimelineEvent,
  warnCompactSummaryOutputLimit,
} from "./compact-active-helpers.js";
import { deleteCompactionRecoveryLog, writeCompactionRecoveryLog } from "./compact-recovery-log.js";
import { runCompactSummaryModelRequest } from "./compact-summary-model-request.js";
import { resolveAutoCompactPolicyConfig } from "./model-token-limits.js";
import { createRefreshRuntimeHeadersBeforeModelAttempt } from "./model-runtime-headers.js";
import { recordModelUsageFact } from "./usage-observability.js";
import { resetProjectMemoryRecall } from "../helpers/project-memory-recall.js";
import { supersedeContextComposition } from "../context-composition/state.js";
import { clearPromptSnapshot } from "../helpers/prompt-snapshot.js";
import { createRuntimeModel } from "./runtime-model.js";
import {
  preserveCanonicalContextPrefix,
} from "./turn-output-token-continuation.js";

// Kimi compactionMaxAttempts = 5：整体重试上限（含比例收缩与安全校验重来）。
const AUTO_COMPACT_MAX_ATTEMPTS = 5;
const COMPACT_TOOL_KEEP_MAX_COUNT = 100;

export async function compactActiveConversation(
  this: AgentRuntimeInternal,
  customInstructions: string | undefined,
  turnTraceContext: TraceContext,
  events: SessionEvent[],
  options: {
    abortSignal?: AbortSignal;
    autoCompactThreshold?: number;
    compactReason?: CompactReason;
    initialPromptTooLongCause?: unknown;
    phase?: CompactPhase;
    sourceCommandId?: string;
    trigger?: CompactTrigger;
    model?: Model;
    agentListingTools?: readonly { name: string }[];
    activeEntries?: readonly RuntimeMessageEntry[];
    /** 继续执行作用域的工具面；公告必须按它判断当前可用性。 */
    getContinuationTools?: () => readonly ModelToolContract[];
  } = {},
): Promise<{
  displayText: string;
  entries: readonly RuntimeMessageEntry[];
  outcome: Extract<CompactAttemptOutcome, "compacted" | "skipped">;
  tokenCount: number;
  truePostCompactTokenCount: number;
}> {
  return compactActiveConversationImpl.call(
    this,
    customInstructions,
    turnTraceContext,
    events,
    options,
  );
}

async function compactActiveConversationImpl(
  this: AgentRuntimeInternal,
  customInstructions: string | undefined,
  turnTraceContext: TraceContext,
  events: SessionEvent[],
  options: {
    abortSignal?: AbortSignal;
    autoCompactThreshold?: number;
    compactReason?: CompactReason;
    initialPromptTooLongCause?: unknown;
    phase?: CompactPhase;
    sourceCommandId?: string;
    trigger?: CompactTrigger;
    model?: Model;
    agentListingTools?: readonly { name: string }[];
    activeEntries?: readonly RuntimeMessageEntry[];
    getContinuationTools?: () => readonly ModelToolContract[];
  } = {},
): Promise<{
  displayText: string;
  entries: readonly RuntimeMessageEntry[];
  outcome: Extract<CompactAttemptOutcome, "compacted" | "skipped">;
  tokenCount: number;
  truePostCompactTokenCount: number;
}> {
  throwIfTurnAborted(options.abortSignal);
  const trigger = options.trigger ?? CompactTrigger.Manual;
  const phase = options.phase ?? defaultCompactPhaseForTrigger(trigger);
  const compactReason = options.compactReason ?? defaultCompactReasonForTrigger(trigger);
  const compactModel =
    options.model ??
    createRuntimeModel(this, {
      selection: this.getSessionModelSelection(),
    });
  // Active compact 会跨多个 await 保留这份成员浅快照；它依赖 RuntimeMessageEntry
  // 不可变约定。selection、provider render 和最终 replace 会创建各自拥有的副本，
  // 禁止在 compact 期间原地修改 activeEntries 内共享的 entry/message/content。
  // let：historySafeToCompact 校验失败重试时，以最新历史重新快照（见 retry 分支）。
  let activeEntries = [
    ...(options.activeEntries ?? this.messageHistory.borrowReadOnlyRuntimeEntries()),
  ];
  // 前缀校验基准必须是全量历史：auto 路径的 options.activeEntries 是 turn 增量投影
  // （turnRequestState.entries），与 messageHistory 不构成前缀关系，不能直接对比。
  let historySnapshotForSafety = [...this.messageHistory.borrowReadOnlyRuntimeEntries()];
  const useMidConversationSystem =
    this.config.midConversationSystem?.mode === "force" ||
    compactModel.properties.supportsMidConversationSystem;
  const initialSelection = selectInitialCompactEntriesForActiveConversation({
    activeEntries,
    initialPromptTooLongCause: options.initialPromptTooLongCause,
    trigger,
    useMidConversationSystem,
  });
  let currentSelection = initialSelection;
  let preservedEntries = currentSelection.preservedEntries;
  let entriesForSummary = currentSelection.entriesForSummary;
  let entriesToSummarize = getRuntimeEntriesToSummarize(entriesForSummary);
  const preCompactTokenCount = estimateRuntimeEntryTokens(activeEntries, {
    useMidConversationSystem,
  });
  const maxAttempts = trigger === CompactTrigger.Auto ? AUTO_COMPACT_MAX_ATTEMPTS : 1;
  let attempt = 1;
  // boundaryId 与 operationId 同作用域：一次 compact 操作一个 id。若放进 attempt
  // 循环，重试会换 id 生成旁车 JSONL，留下无人引用的孤儿文件。
  const boundaryId = createCompactBoundaryId();
  // 本次操作已成功落盘旁车 JSONL 的 storageDir（同 boundaryId 覆盖写，只需记目录）；
  // summary 最终失败时据此删除孤儿旁车，成功路径无需清理。
  let writtenRecoveryStorageDir: string | undefined;
  const compactTimeline: CompactTimelineContext = {
    operationId: `cmp_${crypto.randomUUID()}`,
    messageId: createMessageId(),
    partId: createPartId(),
    trigger,
    phase,
    compactReason,
    ...(options.sourceCommandId ? { sourceCommandId: options.sourceCommandId } : {}),
    startedAt: Date.now(),
    preCompactTokenCount,
  };

  if (!hasEnoughRuntimeEntriesToCompact(entriesForSummary)) {
    const skippedPayload = this.buildCompactTimelinePayload(compactTimeline, {
      endedAt: Date.now(),
      replace: true,
      status: CompactTimelineStatus.Skipped,
    });
    // 刚压缩过或历史太少时，/compact 是健康 no-op，不能暴露成系统故障。
    // 上层快速回填 tracker 只能记录真实 boundary，因此必须显式返回 skipped。
    await persistCompactTimelineEvent(
      this,
      SessionEventType.CompactCompleted,
      skippedPayload,
      turnTraceContext,
      events,
    );
    return {
      displayText: "Context is up to date; no compression needed",
      entries: activeEntries,
      outcome: "skipped",
      tokenCount: preCompactTokenCount,
      // skipped 未产生新基线：以上下文现状（压缩前估算）作为防抖基线，语义上等价于"当前就是压缩后的体量"。
      truePostCompactTokenCount: preCompactTokenCount,
    };
  }

  const compactStartedPayload = this.buildCompactTimelinePayload(compactTimeline, {
    ...(maxAttempts > 1 ? { attempt, maxAttempts } : {}),
    status: CompactTimelineStatus.Started,
  });
  await persistCompactTimelineEvent(
    this,
    SessionEventType.CompactStarted,
    compactStartedPayload,
    turnTraceContext,
    events,
  );
  // 止血原因：massive MCP 工具会把 compact summary request 的 provider context 撑爆。
  // ToolSearch/deferred tools 完成前，仅在工具数超过阈值时让 compact summary 保持无工具。
  await this.initializeMcp(turnTraceContext);
  throwIfTurnAborted(options.abortSignal);
  const runtimeCompactTools = this.getTools(compactModel);
  const registry = this.getToolRegistry();
  let compactCandidates = runtimeCompactTools.filter(
    (tool) =>
      tool.name === "Read" ||
      tool.name === TOOL_SEARCH_NAME ||
      tool.name === "DeferredToolCall" ||
      registry.get(tool.name)?.metadata.mcpPresentation,
  );
  // Bug 根因：只看 provider 能力会在 ToolSearch 被禁用或全部常驻时绕过数量保护，
  // 让大量 MCP schema 再次撑大压缩请求；实际不可启用时恢复原普通工具策略。
  if (
    !buildToolExposure({
      model: compactModel,
      mode: this.config.toolSearch?.mode,
      tools: compactCandidates,
      registry,
      entries: [],
    }).enabled
  ) {
    compactCandidates = runtimeCompactTools.filter(
      (tool) => tool.name !== TOOL_SEARCH_NAME && tool.name !== "DeferredToolCall",
    );
    if (compactCandidates.length > COMPACT_TOOL_KEEP_MAX_COUNT) compactCandidates = [];
  }

  while (true) {
    try {
      const lastSummarizedMessageId = this.latestConversationMessageId;
      const modelTraceContext = createChildTraceContext(turnTraceContext, {
        attributes: {
          model: `${compactModel.providerId}/${compactModel.modelId}`,
          querySource: "compact",
        },
      });
      const compactPrompt = buildCompactPrompt(customInstructions);
      let result: RuntimeModelTextResult;
      let compactPromptTooLongAttempts = 0;
      let stripMediaForSummary = false;
      const reselectEntriesAfterPromptTooLong = (cause: unknown): boolean => {
        const reselected = selectCompactEntriesAfterPromptTooLong({
          currentGroupsPreserved: currentSelection.groupsPreserved,
          entries: activeEntries,
          promptTooLongCause: cause,
          trigger,
          useMidConversationSystem,
        });
        if (!reselected) return false;

        compactPromptTooLongAttempts += 1;
        currentSelection = reselected;
        preservedEntries = reselected.preservedEntries;
        entriesForSummary = reselected.entriesForSummary;
        entriesToSummarize = getRuntimeEntriesToSummarize(entriesForSummary);
        return true;
      };
      // Kimi 复刻：压缩请求自身超窗时按比例序列（70% → 50% → 35%）收缩历史重试，
      // 对所有触发类型（含 Auto/Reactive）开放；档位耗尽或无可丢弃项则放弃该链路。
      let shrinkRatioIndex = 0;
      const shrinkEntriesAfterPromptTooLong = (cause: unknown): boolean => {
        if (shrinkRatioIndex >= KIMI_OVERFLOW_SHRINK_RATIOS.length) return false;
        const ratio = KIMI_OVERFLOW_SHRINK_RATIOS[shrinkRatioIndex]!;
        shrinkRatioIndex += 1;
        const shrunk = shrinkEntriesToTokenRatio(activeEntries, ratio, {
          useMidConversationSystem,
        });
        if (!shrunk) return false;
        this.logger?.info("Compact summary overflow; shrinking history for retry", {
          ...traceContextToLogContext(modelTraceContext),
          event: "compact.request.overflow_shrink.retry",
          module: "core.runtime",
          ratio,
          droppedEntryCount: shrunk.droppedEntryCount,
        });
        entriesForSummary = shrunk.entries;
        entriesToSummarize = getRuntimeEntriesToSummarize(entriesForSummary);
        return true;
      };

      while (true) {
        const prepared = prepareRuntimeProviderRequest(this, {
          model: compactModel,
          tools: compactCandidates,
          registry,
          entries: entriesForSummary,
          prompt: compactPrompt,
          applyCacheControl: true,
          skipCacheWrite: true,
        });
        const requestMessages = prepared.request.messages;
        // Compact 曾只执行 capability projection，漏掉普通 turn 共用的聚合
        // 媒体预算；统一走模型媒体策略，避免 summary 请求绕过全局请求上限。
        const mediaPolicyProjection = projectMessagesForModelMediaPolicy(
          requestMessages,
          compactModel.properties.inputFormat,
        );
        logMediaCapabilityProjection(
          this.logger,
          modelTraceContext,
          mediaPolicyProjection.capabilityProjection,
          {
            event: "compact.request.media_capability_projection",
            message: "Compact request media capability projection",
            model: `${compactModel.providerId}/${compactModel.modelId}`,
          },
        );
        logMediaBudgetProjection(
          this.logger,
          modelTraceContext,
          mediaPolicyProjection.mediaBudgetProjection,
          {
            event: "compact.request.media_projection",
            message: "Compact request media budget projection",
          },
        );
        let projectedRequestMessages = mediaPolicyProjection.messages;
        if (stripMediaForSummary) {
          // 复用通用 media budget 文案会污染 summary 的 provider-visible 内容。
          const mediaProjection = projectCompactMediaForRetry(projectedRequestMessages);
          projectedRequestMessages = mediaProjection.messages;
          logCompactMediaRetryProjection(this.logger, modelTraceContext, mediaProjection);
        }

        const modelRequestEvent = this.createEvent(
          SessionEventType.ModelRequest,
          {
            // Continue 现在本身就有持久化记录，事件与 provider 请求用同一份投影。
            messages: projectedRequestMessages,
            providerId: String(compactModel.providerId),
            modelId: String(compactModel.modelId),
            querySource: "compact",
            toolCount: prepared.request.tools.length,
            compactPromptTooLongRetry: compactPromptTooLongAttempts,
          },
          modelTraceContext,
        );
        await this.appendEvent(modelRequestEvent, modelTraceContext);
        events.push(modelRequestEvent);
        const modelStartedAt = Date.now();
        const networkEventStartIndex = events.length;
        const compactSummaryMaxOutputTokens = capCompactSummaryMaxOutputTokens(this, compactModel);
        const compactModelRequest = {
          abortSignal: options.abortSignal,
          maxOutputTokens: compactSummaryMaxOutputTokens,
          messages: projectedRequestMessages,
          metadata: traceContextToLogContext(modelTraceContext),
          modelCall: {
            operation: "context_compaction" as const,
            operationId: compactTimeline.operationId,
          },
          statusSink: this.createModelStatusSink(modelTraceContext, events),
          // compact 的首个真实 provider event 结束 SSE retry 资格；隐藏 partial 在
          // content block 提交前仍可丢弃并 HTTP fallback，block end 后则禁止任何重放。
          preserveProviderStreamBoundaries: true,
          traceContext: modelTraceContext,
          tools: prepared.request.tools,
          refreshRuntimeHeadersBeforeAttempt: createRefreshRuntimeHeadersBeforeModelAttempt(this, {
            abortSignal: options.abortSignal,
            model: compactModel,
            traceContext: modelTraceContext,
          }),
        };

        try {
          result = await runCompactSummaryModelRequest({
            logger: this.logger,
            model: compactModel,
            request: compactModelRequest,
          });
        } catch (error) {
          await recordModelUsageFact(this, {
            attemptIndex: compactPromptTooLongAttempts,
            error,
            events,
            model: compactModel,
            networkEventStartIndex,
            querySource: "compact",
            startedAt: modelStartedAt,
            status: isTurnCancellationError(error, options.abortSignal) ? "cancelled" : "error",
            traceContext: modelTraceContext,
          });
          if (isTurnCancellationError(error, options.abortSignal)) {
            throw error;
          }
          if (isModelMediaTooLargeError(error) && !stripMediaForSummary) {
            stripMediaForSummary = true;
            this.logger?.info(
              "Compact summary hit media-size error; retrying with stripped media",
              {
                ...traceContextToLogContext(modelTraceContext),
                errorMessage: error instanceof Error ? error.message : String(error),
                event: "compact.request.media_too_large.retry",
                module: "core.runtime",
              },
            );
            continue;
          }
          if (isModelContextExceededError(error)) {
            if (reselectEntriesAfterPromptTooLong(error)) continue;
            if (shrinkEntriesAfterPromptTooLong(error)) continue;
            throw createCompactPromptTooLongError({
              attempt: compactPromptTooLongAttempts,
              cause: error,
              preCompactTokenCount,
            });
          }
          throw error;
        }

        await recordModelUsageFact(this, {
          attemptIndex: compactPromptTooLongAttempts,
          events,
          model: compactModel,
          networkEventStartIndex,
          querySource: "compact",
          result,
          startedAt: modelStartedAt,
          status: "completed",
          toolCallCount: this.extractToolCallsFromResult(result).length,
          traceContext: modelTraceContext,
        });
        const contextError = createCompactContextExceededFinishError(result);
        if (contextError) {
          // compact summary 也可能以 finishReason 返回超窗而不是 throw；
          // 必须先进入同一套 recent preserve 重选逻辑，避免 finishReason 路径丢上下文。
          if (reselectEntriesAfterPromptTooLong(contextError)) continue;
          if (shrinkEntriesAfterPromptTooLong(contextError)) continue;
          throw createCompactPromptTooLongError({
            attempt: compactPromptTooLongAttempts,
            cause: contextError,
            preCompactTokenCount,
          });
        }
        // 摘要成功但撞上输出上限：记一条 warn（摘要仍按原逻辑落库），否则线上只能靠抓包发现截断。
        warnCompactSummaryOutputLimit(this, result, {
          maxOutputTokens: compactSummaryMaxOutputTokens,
          traceContext: modelTraceContext,
          trigger,
        });
        break;
      }

      const summary = formatCompactSummaryOrThrow(this, result, modelTraceContext);
      const persistedSummary = summary;
      const planFileReferenceEntry = this.fileSystemPort
        ? await readApprovedPlanFileReferenceEntry({
            abortSignal: options.abortSignal,
            fileSystemPort: this.fileSystemPort,
            sessionId: this.sessionId,
            traceContext: modelTraceContext,
            workspaceRoot: this.workspaceRoot,
          })
        : undefined;
      // Bug 根因：compact 丢弃旧公告后曾依赖下一次请求补齐，纯 Continue 无正常收集机会。
      // 在取消检查后按保留历史重建，使用继续执行的作用域，不使用摘要候选工具。
      throwIfTurnAborted(options.abortSignal);
      const preCompactDiscoveredTools = collectDiscoveredTools(activeEntries);
      const discovery = compactDiscoveryMetadata({
        boundaryId,
        preCompactDiscoveredTools: [...preCompactDiscoveredTools],
      });
      // 新检查点尚未提交；公告使用同一候选分类，避免把即将提升的工具重新公告为待加载。
      const toolAnnouncement = buildToolSearchAnnouncement(
        {
          model: compactModel,
          mode: this.config.toolSearch?.mode,
          tools: options.getContinuationTools?.() ?? this.getTools(compactModel),
          registry,
          entries: preservedEntries,
        },
        preCompactDiscoveredTools,
      );
      // 继续执行的作用域工具（不含本轮禁用规则）：agent listing 与后台任务补回共用这一份。
      const continuationTools =
        options.agentListingTools ?? this.getTools(options.model ?? compactModel);
      // skill 名单同样按保留段重建：被丢弃的历史里那些「已公告」事实不能带过来。
      const skillsListing = collectSkillsListing(this, preservedEntries, continuationTools);
      const agentListingEntry = collectRuntimeAgentListing(
        this,
        preservedEntries,
        continuationTools,
      );
      // ---- Kimi 复刻：真实用户消息保留 + TODO 重挂 + 继续提醒 ----
      const handoffSplit = splitRealUserMessagesByBudget(
        collectRealUserHandoffMessages(activeEntries),
        {
          headBudget: HANDOFF_HEAD_BUDGET_TOKENS,
          tailBudget: HANDOFF_TAIL_BUDGET_TOKENS,
        },
      );
      const handoffEntries = buildHandoffEntries(handoffSplit);
      // ---- Kimi 复刻：恢复脚注（旁车 JSONL） ----
      // 宿主未实现 getSessionStorageLocation 时优雅关闭：摘要不带脚注，仍自足。
      const storageLocation = this.sessionStore
        ? await this.sessionStore.getSessionStorageLocation?.(this.sessionId)
        : undefined;
      const recoveryLog = storageLocation
        ? await writeCompactionRecoveryLog({
            boundaryId,
            entries: entriesToSummarize,
            sessionId: this.sessionId,
            storageDir: storageLocation,
          })
        : undefined;
      if (recoveryLog && storageLocation) {
        // 仅在确实写成文件时更新跟踪；写失败（返回 undefined）不产生可清理对象。
        writtenRecoveryStorageDir = storageLocation;
      }
      const todoReminderBody = await buildPostCompactTodoReminderBody(this, turnTraceContext);
      // 后台任务状态：summary 返回后读一次本 runtime 的注册表，之后结束的任务由通知队列送达。
      const continuationToolNames = continuationTools.map((tool) => tool.name);
      const taskStatusEntries = buildCompactTaskStatusEntries({
        branchGeneration: this.branchGeneration,
        canContinueAgent: continuationToolNames.includes(SEND_MESSAGE_TOOL_NAME),
        canReadOutputFile: canReadBackgroundOutputFile(continuationToolNames),
        now: this.now(),
        tasks: Object.values(this.runtimeTaskRegistry.all()),
      });
      // compaction 附件顺序：文件恢复 → 任务状态 → TODO 重挂 → 继续提醒。
      const postCompactReminderEntries = [
        ...(agentListingEntry ? [agentListingEntry] : []),
        ...(planFileReferenceEntry ? [planFileReferenceEntry] : []),
        ...(toolAnnouncement ? [toolAnnouncement] : []),
        ...(skillsListing ? [skillsListing] : []),
        ...buildPostCompactReadStateReminderEntries({
          preservedEntries,
          readFileState: this.readFileState,
        }),
        ...taskStatusEntries,
        ...(todoReminderBody
          ? [systemReminderAttachmentEntry("todo_reminder", todoReminderBody)]
          : []),
        systemReminderAttachmentEntry(
          "compaction_continuation",
          KIMI_CONTINUATION_REMINDER_BODY,
        ),
      ];

      const modelCompleteEvent = this.createEvent(
        SessionEventType.ModelComplete,
        {
          content: summary,
          stopReason: result.finishReason,
          usage: result.usage,
          querySource: "compact",
          toolCallCount: 0,
        },
        modelTraceContext,
      );
      await this.appendEvent(modelCompleteEvent, modelTraceContext);
      events.push(modelCompleteEvent);

      const summaryMessageId = createMessageId();
      const summaryMessageContent = buildCompactSummaryMessage(persistedSummary, {
        ...(recoveryLog ? { recoveryFooter: recoveryLog.footer } : {}),
      });
      // Continue 没有对应 Session message；无 store 的统计也不能把它计入保留记录。
      const preservation = this.sessionStore
        ? await selectPersistedCompactTail({
            sessionStore: this.sessionStore,
            sessionId: this.sessionId,
            groupsPreserved: currentSelection.groupsPreserved,
            summaryMessageId,
          })
        : { keptMessageCount: countCompactPreservedRuntimeMessages(preservedEntries) };
      const summaryEntry = {
        message: { role: "user" as const, content: summaryMessageContent },
        // 发现检查点跟随 summary 原子保存；冷恢复据此恢复已发现集合。
        metadata: { ...legacySyntheticRuntimeMetadata(), compactBoundary: discovery },
      };
      const postCompactEntries = buildPostCompactRuntimeEntries(
        activeEntries,
        summaryEntry,
        {
          handoffEntries,
          postCompactReminderEntries,
          preservedEntries,
        },
      );
      const truePostCompactTokenCount = estimateRuntimeEntryTokens(postCompactEntries, {
        useMidConversationSystem,
      });
      const providerPostCompactTokenCount = getUsageTotalTokens(result.usage);
      const compactBoundary = buildManualCompactBoundary({
        ...discovery,
        autoCompactThreshold: options.autoCompactThreshold,
        compactReason,
        customInstructions,
        lastSummarizedMessageId,
        phase,
        postCompactTokenCount: providerPostCompactTokenCount,
        preCompactTokenCount,
        summarizedMessageCount: entriesToSummarize.length,
        summaryMessageId,
        traceContext: turnTraceContext,
        trigger,
        ...(currentSelection.groupsPreserved > 0
          ? {
              keptMessageCount: preservation.keptMessageCount,
            }
          : {}),
        preservedSegment: preservation.preservedSegment,
        truePostCompactTokenCount,
        willRetriggerNextTurn:
          options.autoCompactThreshold !== undefined
            ? truePostCompactTokenCount >= options.autoCompactThreshold
            : undefined,
      });

      await this.persistCompactSummary(
        summaryMessageId,
        summaryMessageContent,
        persistedSummary,
        compactBoundary,
        modelTraceContext,
        {
          model: compactModel,
          operationId: compactTimeline.operationId,
          handoffEntries,
          postCompactReminderEntries,
        },
      );

      const compactBoundaryEvent = this.createEvent(
        SessionEventType.CompactBoundary,
        compactBoundary,
        turnTraceContext,
      );
      await this.appendEvent(compactBoundaryEvent, turnTraceContext);
      events.push(compactBoundaryEvent);

      const compactCompletedPayload = this.buildCompactTimelinePayload(compactTimeline, {
        ...(maxAttempts > 1 ? { attempt, maxAttempts } : {}),
        boundaryId: compactBoundary.boundaryId,
        endedAt: Date.now(),
        postCompactTokenCount: providerPostCompactTokenCount,
        replace: true,
        status: CompactTimelineStatus.Completed,
        summaryMessageId,
        tailStartMessageId: lastSummarizedMessageId,
        truePostCompactTokenCount,
      });
      await persistCompactTimelineEvent(
        this,
        SessionEventType.CompactCompleted,
        compactCompletedPayload,
        turnTraceContext,
        events,
      );

      this.latestConversationMessageId = summaryMessageId;
      // Kimi historySafeToCompact：压缩期间历史被并发改动作废重来。
      if (
        !isHistorySafeToCompact(
          historySnapshotForSafety,
          this.messageHistory.borrowReadOnlyRuntimeEntries(),
        )
      ) {
        throw createCoreError(
          CoreErrorType.ModelError,
          "History changed during compaction; retrying with fresh snapshot",
          { recoverable: true, retryable: true },
        );
      }
      this.messageHistory.replaceMessages(
        options.activeEntries
          ? preserveCanonicalContextPrefix(
              this.messageHistory.borrowReadOnlyRuntimeEntries(),
              postCompactEntries,
            )
          : postCompactEntries,
      );
      this.readFileState.clear();
      resetProjectMemoryRecall(this);
      // 压缩成功后清掉 prompt 快照：压缩前的快照不能再套到压缩后的窗口上。
      // 与上游的差别：上游在这里重建前缀，因为它的 compaction 会按当前代码重新组装 system；
      // Quin 的 compaction 用 preserveCanonicalContextPrefix 原样保留前缀，所以不需要重建 ——
      // 下一次主循环请求会重新记录同一份字节。
      await clearPromptSnapshot(this, turnTraceContext);
      // 压缩后历史被摘要替换：最近一次请求的组成不再代表下一个请求。
      supersedeContextComposition(this, "compact");

      return {
        displayText: "Compacted",
        entries: postCompactEntries,
        outcome: "compacted",
        tokenCount: providerPostCompactTokenCount,
        truePostCompactTokenCount,
      };
    } catch (error) {
      if (
        trigger === CompactTrigger.Auto &&
        attempt < maxAttempts &&
        !isTurnCancellationError(error, options.abortSignal) &&
        isAutoCompactRetryableError(error)
      ) {
        attempt += 1;
        const retryPayload = this.buildCompactTimelinePayload(compactTimeline, {
          attempt,
          maxAttempts,
          reason: compactFailureReasonFromError(error),
          status: CompactTimelineStatus.Retrying,
        });
        // 自动 compact 的中间失败不能提前落成 failed 横线。
        // 这里在同一个 operation 上发 retrying，直到第 5 次（AUTO_COMPACT_MAX_ATTEMPTS）仍失败才写最终 failed。
        await persistCompactTimelineEvent(
          this,
          SessionEventType.CompactStarted,
          retryPayload,
          turnTraceContext,
          events,
        );
        this.logger?.warn("Auto compact retrying", {
          ...traceContextToLogContext(turnTraceContext),
          attempt,
          errorMessage: error instanceof Error ? error.message : String(error),
          event: "compact.auto.retrying",
          maxAttempts,
          module: "core.runtime",
          timelineStatus: CompactTimelineStatus.Retrying,
        });
        // historySafeToCompact 校验失败等场景下，过期快照上的 selection 不能复用：
        // 以最新历史重新快照并重建初始 selection（boundaryId 保持不变，旁车 JSONL
        // 仍按同 id 覆盖写，不产生孤儿文件）。压缩输入 activeEntries 同步刷新为
        // 全量，保证 selection、handoff、postCompact 组装基于同一份最新快照。
        activeEntries = [...this.messageHistory.borrowReadOnlyRuntimeEntries()];
        historySnapshotForSafety = [...activeEntries];
        currentSelection = selectInitialCompactEntriesForActiveConversation({
          activeEntries,
          initialPromptTooLongCause: options.initialPromptTooLongCause,
          trigger,
          useMidConversationSystem,
        });
        preservedEntries = currentSelection.preservedEntries;
        entriesForSummary = currentSelection.entriesForSummary;
        entriesToSummarize = getRuntimeEntriesToSummarize(entriesForSummary);
        continue;
      }
      await this.finishCompactTimelineFailure({
        abortSignal: options.abortSignal,
        attempt,
        error,
        events,
        maxAttempts: maxAttempts > 1 ? maxAttempts : undefined,
        timeline: compactTimeline,
        traceContext: turnTraceContext,
      });
      // summary 最终失败（含 auto 第 5 次 attempt 仍失败、manual 唯一一次失败）：
      // 删除本次已写的旁车 JSONL，避免留下没有脚注引用的孤儿文件。
      if (writtenRecoveryStorageDir) {
        await deleteCompactionRecoveryLog(writtenRecoveryStorageDir, this.sessionId, boundaryId);
      }
      throw error;
    }
  }
}

function isAutoCompactRetryableError(error: unknown): boolean {
  return isCoreError(error) ? error.retryable : true;
}

function selectInitialCompactEntriesForActiveConversation(input: {
  activeEntries: readonly RuntimeMessageEntry[];
  initialPromptTooLongCause?: unknown;
  trigger: CompactTrigger;
  useMidConversationSystem?: boolean;
}) {
  const baseSelection = selectCompactEntries({
    entries: input.activeEntries,
    trigger: input.trigger,
  });
  if (input.initialPromptTooLongCause === undefined) {
    return baseSelection;
  }

  return (
    selectCompactEntriesForInitialPromptTooLong({
      entries: input.activeEntries,
      promptTooLongCause: input.initialPromptTooLongCause,
      trigger: input.trigger,
      useMidConversationSystem: input.useMidConversationSystem,
    }) ?? baseSelection
  );
}

function capCompactSummaryMaxOutputTokens(runtime: AgentRuntimeInternal, model: Model): number {
  // 修复原因：摘要曾固定封顶 20K，推理和交接摘要也挤在里面，大窗口会话常被 length 截断。
  // 现在直接取 Auto Compact reserve：触发时这部分窗口正好留给摘要，大窗口按窗口比例加大。
  // 不按 usage 估算剩余窗口：截断旧轮或剥离媒体后重试时，留下的旧 usage 已过期，会算错上限。
  return getAutoCompactOutputReserveTokens(resolveAutoCompactPolicyConfig(runtime, model));
}

// 压缩完成后重挂 TODO 活版本（Kimi：摘要不许转录 TODO，由 live source 重挂）。
async function buildPostCompactTodoReminderBody(
  runtime: AgentRuntimeInternal,
  traceContext: TraceContext,
): Promise<string | undefined> {
  try {
    const todos = await runtime.readSessionTodosForContext(traceContext);
    if (!todos || todos.length === 0) return undefined;
    return buildTodoReminderBody(todos);
  } catch (error) {
    // TODO 读取失败不阻断压缩主流程；下一轮 turn-loop 的常规 todo reminder 兜底。
    // 静默吞错不利于排查，记一条 warn 便于诊断（Task 9 A8 审查移交）。
    runtime.logger?.warn("Compact 后 TODO 重挂读取失败，跳过本次重挂", {
      ...traceContextToLogContext(traceContext),
      errorMessage: error instanceof Error ? error.message : String(error),
      event: "compact.todo_reminder.read_failed",
      module: "core.runtime",
    });
    return undefined;
  }
}
