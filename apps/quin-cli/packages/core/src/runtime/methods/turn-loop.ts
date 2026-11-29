import { getTurnTools } from "./turn-tool-visibility.js";
import {
  appendRequestAnnouncements,
  type TotalTokensReminderInput,
} from "./context-refresh.js";
import { CompactPhase, CompactReason, traceContextToLogContext, TurnMachineImpl } from "../deps.js";
import {
  buildRuntimeProviderRequestMessages,
  prepareRuntimeProviderRequest,
  createCompactRapidRefillError,
  throwIfTurnAborted,
} from "../helpers/index.js";
import type { AgentRuntimeInternal } from "../internal.js";
import { runModelBackedTurnStep } from "./turn-model-step.js";
import {
  evaluateRapidRefill,
  MAX_CONSECUTIVE_RAPID_REFILLS,
  RAPID_REFILL_TOOL_TURN_THRESHOLD,
  recordCompactHistoryRound,
  recordCompactSuccess,
} from "./turn-loop-state.js";
import type { RegularTurnLoopState } from "./turn-loop-state.js";
import { consumeSettledProjectMemoryRecall } from "../helpers/project-memory-recall.js";
import { consumePendingProjectMemoryUpdate } from "../helpers/project-memory-dream.js";
import { ACTIVE_PROJECT_MEMORY_RETRIEVAL_BRANCH } from "../../memory/project-memory-retrieval-branch.js";
import {
  appendTurnRequestEntries,
  filterOutputTokenContinuationEntries,
} from "./turn-output-token-continuation.js";
import { refreshOffPeakTurnAfterTakeover } from "../off-peak/turn.js";
import { recordPromptSnapshot } from "../helpers/prompt-snapshot.js";
import { isUserSteeredInput } from "../helpers/provider-entry-origins.js";
import { isRuntimeAttachmentEntry, type RuntimeMessageEntry } from "../../agent/message-history.js";
import type { DrainedPendingInputDiagnostics } from "../types.js";

export async function runRegularTurnLoop(
  this: AgentRuntimeInternal,
  state: RegularTurnLoopState,
): Promise<void> {
  while (true) {
    throwIfTurnAborted(state.turnAbortSignal);
    // 用户接管闲时执行后，主轮在**完整请求边界**切回会话常驻选择：此处之后构造的
    // context prefix、工具面与 model 请求都必须基于新选择，不能沿用免费池的模型。
    refreshOffPeakTurnAfterTakeover(this, state);
    const outputTokenRecoveryActive = state.turnRequestState.outputTokenContinuationCount > 0;
    // guide 只允许由完整 tool result batch 设置这个一次性诊断；普通 queue 不在
    // model roundtrip 起点消费，避免把未来 turn 错并入当前 product turn。
    const drainedSteerForNextRequest = state.drainedSteerForNextRequest;
    state.drainedSteerForNextRequest = undefined;

    if (state.modelStepCount > 0 && !outputTokenRecoveryActive) {
      const drainedRuntimeCommands = await this.drainPendingRuntimeCommandsForActiveLoop();
      state.backgroundSubagentResultConsumed ||=
        drainedRuntimeCommands.backgroundSubagentResultConsumed;
      state.workflowResultConsumed ||= drainedRuntimeCommands.workflowResultConsumed;
      appendTurnRequestEntries(state.turnRequestState, drainedRuntimeCommands.runtimeEntries);
      if (drainedRuntimeCommands.drained > 0) {
        state.repeatedToolCallSignature = undefined;
        state.repeatedToolCallStreakCount = 0;
      }
    }

    // 完整工具批次之后的那次请求是输入附件收集点：预算提醒按 tool_batch 记，不重新起算。
    const collectedToolBatch = state.completedRealToolResultBatch && !outputTokenRecoveryActive;
    if (collectedToolBatch) {
      state.completedRealToolResultBatch = false;
      const recallEntry = consumeSettledProjectMemoryRecall(
        this,
        ACTIVE_PROJECT_MEMORY_RETRIEVAL_BRANCH,
      );
      appendTurnRequestEntries(state.turnRequestState, recallEntry ? [recallEntry] : []);
    }

    const compactPhase =
      state.modelStepCount === 0 ? CompactPhase.PreRequest : CompactPhase.MidTurn;
    await this.microcompactIfNeeded(state.turnTraceContext, state.events, state.turnAbortSignal, {
      model: state.model,
      modelStepIndex: state.modelStepCount,
      phase: compactPhase,
      turnRequestState: state.turnRequestState,
    });
    throwIfTurnAborted(state.turnAbortSignal);

    const rapidRefill = evaluateRapidRefill(state.compactTracking);
    const autoCompactOutcome = await this.autoCompactIfNeeded(
      state.turnTraceContext,
      state.events,
      state.turnAbortSignal,
      {
        getAgentListingTools: () => getTurnTools(this, state),
        compactReason: CompactReason.ContextLimit,
        modelStepIndex: state.modelStepCount,
        phase: compactPhase,
        rapidRefill,
        model: state.model,
        turnRequestState: state.turnRequestState,
      },
    );
    if (autoCompactOutcome === "rapid_refill_blocked") {
      throw createCompactRapidRefillError({
        consecutiveRapidRefills: rapidRefill.consecutiveRapidRefills,
        maxConsecutiveRapidRefills: MAX_CONSECUTIVE_RAPID_REFILLS,
        toolTurnThreshold: RAPID_REFILL_TOOL_TURN_THRESHOLD,
        toolTurnsSinceCompact: rapidRefill.toolTurnsSinceCompact,
      });
    }
    if (autoCompactOutcome === "compacted") {
      recordCompactSuccess(state, rapidRefill);
      recordCompactHistoryRound(state);
    }
    throwIfTurnAborted(state.turnAbortSignal);

    await this.initializeMcp(state.turnTraceContext);
    // tools/list_changed 只在回合开始前生效。
    await this.refreshMcpToolsIfChanged(state.turnTraceContext);
    throwIfTurnAborted(state.turnAbortSignal);
    const tools = getTurnTools(this, state);
    // 请求前公告一律由 context-refresh 的同一份设施产出并提交（草稿预演调同一份），
    // 计划退出是一次性标记：先在本轮消费，再把当时的判断结果交给设施。
    const planModeExit = !outputTokenRecoveryActive && this.needsPlanModeExitReminder;
    if (planModeExit) this.needsPlanModeExitReminder = false;
    const totalTokens = totalTokensReminderInput(state, {
      collectedToolBatch,
      drainedSteerForNextRequest,
      suppressed: outputTokenRecoveryActive,
    });
    await appendRequestAnnouncements(this, state.turnRequestState, {
      model: state.model,
      tools,
      traceContext: state.turnTraceContext,
      // output_style 只在每轮首个模型请求前发（modelStepCount === 0）。
      ...(state.modelStepCount === 0 && state.turnOutputStyle
        ? { outputStyle: state.turnOutputStyle }
        : {}),
      ...(planModeExit ? { planModeExit: true } : {}),
      ...(totalTokens ? { totalTokens } : {}),
      ...(outputTokenRecoveryActive ? { suppressed: true } : {}),
    });
    // （2026-09-12）：原"回合开始注入 plugin_ui_state reminder"已删除，插件给模型的信息
    // 一律走 ui/update-model-context。
    const providerEntries = [...state.turnRequestState.entries];
    // Dream 可能在同一 turn 的首个模型请求期间完成；每次 attachment collection 都检查，
    // 才能把一次性更新放进紧随其后的模型请求，而不是延迟到下一次用户输入。
    const memoryUpdate = outputTokenRecoveryActive
      ? undefined
      : consumePendingProjectMemoryUpdate(this);
    const requestEntries = memoryUpdate ? [...providerEntries, memoryUpdate] : providerEntries;
    // 修复原因：provider-visible user ordering projection 会改变最终 latest user 落点，
    // cache-control 必须在 projection 后统一设置，避免 raw synthetic entry 抢占缓存锚点。
    const prepared = prepareRuntimeProviderRequest(this, {
      model: state.model,
      tools,
      registry: this.getToolRegistry(),
      entries: requestEntries,
      applyCacheControl: true,
    });
    // 主会话没有可用的 prompt 快照时，按本次请求的前缀记录 system。
    await recordPromptSnapshot(this, {
      model: state.model,
      modelSelectionScope: state.modelSelectionScope,
      entries: requestEntries,
      traceContext: state.turnTraceContext,
    });
    const providerProjection = prepared.projection;
    const { messages } = prepared.request;
    const recordableEntries = filterOutputTokenContinuationEntries(prepared.entries);
    const recordableProjection =
      recordableEntries === prepared.entries
        ? providerProjection
        : buildRuntimeProviderRequestMessages(this, {
            entries: recordableEntries,
            loadedToolCallIds: prepared.loadedToolCallIds,
            applyCacheControl: true,
            model: state.model,
          });
    state.turnMachine = new TurnMachineImpl(
      state.turnMachine.startModelRequest(
        `${state.model.providerId}/${state.model.modelId}`,
        recordableProjection.messages,
      ),
    );

    // 生产包需要知道 Turn 是否已经跨过 provider 边界；这里只记录请求元数据，
    // 不记录 prompt、消息内容或 streaming chunk，避免泄露内容并控制日志量。
    this.logger?.info("Model request started", {
      ...traceContextToLogContext(state.turnTraceContext),
      event: "model.request.started",
      module: "core.runtime",
      status: "started",
      messageCount: messages.length,
      iteration: state.toolCallCount === 0 ? 0 : Math.ceil(state.toolCallCount / 10),
    });

    const result = await runModelBackedTurnStep.call(this, state, {
      drainedSteerForNextRequest,
      latestRealUserMessageIndex: providerProjection.diagnostics.latestRealUserMessageIndex,
      messages,
      sourceEntries: providerProjection.sourceEntries,
      originEntries: providerProjection.originEntries,
      requestEntries,
      recordedMessages: recordableProjection.messages,
      tools: prepared.request.tools,
      toolSearch: prepared.toolSearch,
    });

    if (result === "break") {
      break;
    }
  }
}

/**
 * 本次请求的预算提醒收集上下文。只有收集点发提醒：轮首（turn_input）、完整工具批次之后
 * （tool_batch）、文本回复后续上 guide（text_guide）。Stop hook 续跑、流恢复、模型降级、
 * 上下文超限恢复都重发同一份输入，不是收集点，再发会让同一条倒数在同一轮里重复出现。
 */
function totalTokensReminderInput(
  state: RegularTurnLoopState,
  input: {
    collectedToolBatch: boolean;
    drainedSteerForNextRequest: DrainedPendingInputDiagnostics | undefined;
    suppressed: boolean;
  },
): TotalTokensReminderInput | undefined {
  if (input.suppressed) return undefined;
  if (state.modelStepCount === 0) {
    // 轮首只有用户亲手输入的 prompt 才重新起算；通知、goal 续跑与子 agent 任务都不发。
    return {
      reason: "turn_input",
      fromUser: isUserSteeredInput(latestNonAttachmentEntry(state.turnRequestState.entries)),
    };
  }
  if (input.collectedToolBatch) return { reason: "tool_batch", fromUser: false };
  const drained = input.drainedSteerForNextRequest;
  if (!drained) return undefined;
  // 用户亲手 steer 的 guide 重新起算；信箱与协调器跟进照常提醒，但不拨回满额。
  return { reason: "text_guide", fromUser: drained.runtimeEntries.some(isUserSteeredInput) };
}

/** 最新一条非附件 entry：轮首即本轮输入（在此之前注入的附件不影响判定）。 */
function latestNonAttachmentEntry(
  entries: readonly RuntimeMessageEntry[],
): RuntimeMessageEntry | undefined {
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index];
    if (entry && !isRuntimeAttachmentEntry(entry)) return entry;
  }
  return undefined;
}
