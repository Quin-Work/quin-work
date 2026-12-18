// edit/retry 的 canonical intent 重发原语：rewind 截断之后，把 projection resolver 解析出的
// canonical user intent（含附件引用、模型 Selection、goal 命令语义）重新发起为一轮。
// 从 fork-edit-retry.ts 抽出：editUserQuery 与 retryTurn 共用，forkAssistant 不经过这里
// （fork 只做 conversation-only copy，不 rewind、不重发）。
//
// 编辑可以换成任意一种输入意图（纯文本 / goal / compact / resumeGoal / 选择副会话）：
// prepareEditReplacement 在任何破坏性操作之前把「替换输入」解析、预检并冻结成一个 execute 闭包，
// 调用方 rewind 之后再执行它——检查的输入与执行的输入必须是同一份。
import type {
  CommandEnvelope,
  CommandPayloadMap,
  CommandResult,
} from "@quin/shared/quin-protocol-v4";
import { isHighspeedProviderId } from "@quin/shared";
import type { TurnInputIntentMetadata } from "@quin/contracts";
import { mapAttachmentRefsToTurnAttachments } from "../attachment-refs.js";
import {
  resolveSessionFallbackModelSelection,
  hasPromptInput,
  V4InputAdmissionRejectedError,
} from "../input-admission.js";
import { inputIntentMetadataFromCanonical, resolveEditedInput } from "../input-intent.js";
import { normalizeGenUiInput } from "@quin/core";
import { preflightPromptTurn, startPromptTurn, V4PromptRejectedError } from "../prompt-turn.js";
import { createModelExecutionContext } from "../model-execution.js";
import type { V4CommandCoreHost, V4QueuedTurnExecution, V4SessionRecordView } from "../types.js";
import {
  applyGoalCommand,
  applyResumeGoal,
  preflightCompactOperation,
  preflightGoalModel,
  startManualCompact,
} from "./goal-compact.js";
import { selectionSideSessionHandlers } from "./selection-side-session.js";
import type { ConversationEditTarget } from "../../product-projection.js";

const EDIT_QUEUE_FALLBACK_REASON = "edit.admissionRace";

type CanonicalHighspeed = {
  card: NonNullable<CommandPayloadMap["editUserQuery"]["highspeedMeta"]>;
  modelSelection: NonNullable<CommandPayloadMap["editUserQuery"]["modelSelection"]>;
  execution: V4QueuedTurnExecution;
};

export function stableAttachmentRefs(editTarget: ConversationEditTarget) {
  return editTarget.intent.attachments?.flatMap((attachment) =>
    attachment.ref ? [{ ...attachment, ref: attachment.ref }] : [],
  );
}

/**
 * 本次重发的 canonical intent（纯函数，无副作用）。替换型编辑（replacementKind 在场）的
 * 交付方式、来源与会话都按「新的主动发送」处理，不继承被编辑那轮；旧客户端缺省沿用原 intent。
 */
export function buildCanonicalIntent(
  record: V4SessionRecordView,
  envelope: CommandEnvelope,
  editTarget: ConversationEditTarget,
  text: string,
  attachmentRefs: ReturnType<typeof stableAttachmentRefs>,
  highspeed: CanonicalHighspeed | undefined,
  requireQueue: boolean,
  canRetainQueuedHighspeed: boolean,
): TurnInputIntentMetadata {
  const editPayload =
    envelope.type === "editUserQuery"
      ? (envelope.payload as CommandPayloadMap["editUserQuery"])
      : undefined;
  const intent = inputIntentMetadataFromCanonical(
    envelope,
    {
      kind: editTarget.intent.kind,
      conversationQuotes:
        envelope.type === "editUserQuery"
          ? ((envelope.payload as CommandPayloadMap["editUserQuery"]).conversationQuotes ??
            editTarget.intent.conversationQuotes)
          : editTarget.intent.conversationQuotes,
      text: editTarget.intent.text,
      genUiContext: editPayload?.genUiContext ?? editTarget.intent.genUiContext,
      sharedContextRefs: editPayload?.replacementKind
        ? editPayload.context_refs
        : (editPayload?.context_refs ?? editTarget.intent.sharedContextRefs),
      source: editPayload?.replacementKind ? editPayload.source : editTarget.intent.source,
      botGroupSource: editPayload?.replacementKind ? undefined : editTarget.intent.botGroupSource,
      sourceCommandId: editTarget.intent.sourceCommandId,
      clientId: editTarget.intent.clientId,
      queueItemId: editTarget.intent.queueItemId,
      requestedDelivery: editPayload?.replacementKind
        ? "startNow"
        : editTarget.intent.requestedDelivery,
      admittedDelivery: editPayload?.replacementKind
        ? "startNow"
        : editTarget.intent.admittedDelivery,
      fallbackReasonCode: editPayload?.replacementKind
        ? undefined
        : editTarget.intent.fallbackReasonCode,
      modelSelection: editPayload?.modelSelection ?? editTarget.intent.modelSelection,
      mode: editPayload?.mode ?? editTarget.intent.mode,
      planEnabled: editPayload?.planEnabled ?? editTarget.intent.planEnabled,
      attachmentRefs,
      provenance: editTarget.intent.provenance,
    },
    // 旧客户端可能把页面状态写在正文尾块里：结构化字段优先，否则在边界解码。
    normalizeGenUiInput(text, editPayload?.genUiContext).text,
  );
  const appliesHighspeed = highspeed !== undefined && (!requireQueue || canRetainQueuedHighspeed);
  if (appliesHighspeed && highspeed) {
    intent.highspeed = highspeed.card;
    // 编辑重发是新的一次发送：canonical intent 的模型要换成本次卡的 Selection，
    // 不能沿用被 rewind 那轮的旧模型，否则提升时会拿加速凭据打普通端点。
    intent.modelSelection = highspeed.modelSelection;
  } else if (isHighspeedProviderId(intent.modelSelection?.providerId)) {
    // Bug 根因：retry、卡过期/未重新抽到卡的 edit、宿主无法暂存凭据的入队 edit 都没有本轮执行材料，
    // 却沿用了被 rewind 那轮持久化的 account:*-highspeed-card Selection。加速 Selection 只有与同一轮
    // requestAuth 成对才有效：单独保留会让 Core 以 ModelRequestAuthMissing 失败，还会被固定进新的
    // canonical intent，让后续普通发送继续携带无法使用的加速 Provider。与队列提升共用同一 resolver
    // 退回会话常驻 Selection，只改本轮 intent、不改 session 模型（spec §3 规则 13）。
    intent.modelSelection = resolveSessionFallbackModelSelection(record);
  }
  if (requireQueue) {
    intent.requestedDelivery = "queue";
    intent.admittedDelivery = "queue";
    intent.fallbackReasonCode = EDIT_QUEUE_FALLBACK_REASON;
  }
  return intent;
}

function modelExecutionOf(highspeed: CanonicalHighspeed | undefined) {
  return highspeed ? createModelExecutionContext(highspeed.execution) : undefined;
}

/**
 * 破坏性操作（preempt / branch cut / workspace rewind）之前的准入：只判不写，返回「真正要发的
 * intent」，供 startCanonicalIntent 原样复用——预检与执行不能各算一次 intent，否则两者可能分叉。
 */
export function preflightCanonicalIntent(
  host: V4CommandCoreHost,
  record: V4SessionRecordView,
  envelope: CommandEnvelope,
  editTarget: ConversationEditTarget,
  text: string,
  attachmentRefs: ReturnType<typeof stableAttachmentRefs>,
  highspeed: CanonicalHighspeed | undefined,
  preparedIntent?: TurnInputIntentMetadata,
): TurnInputIntentMetadata {
  const intent =
    preparedIntent ??
    buildCanonicalIntent(
      record,
      envelope,
      editTarget,
      text,
      attachmentRefs,
      highspeed,
      false,
      false,
    );
  if (intent.kind === "sendGoalCommand") {
    preflightGoalModel(
      record,
      intent.modelSelection ?? record.app.runtime?.getSessionModelSelection?.(),
      intent.planEnabled,
    );
    return intent;
  }
  preflightPromptTurn({
    host,
    record,
    params: {
      intent,
      modelExecution: modelExecutionOf(highspeed),
    },
  });
  return intent;
}

export async function startCanonicalIntent(
  host: V4CommandCoreHost,
  record: V4SessionRecordView,
  envelope: CommandEnvelope,
  editTarget: ConversationEditTarget,
  text: string,
  attachmentRefs: ReturnType<typeof stableAttachmentRefs>,
  attachments: Awaited<ReturnType<typeof mapAttachmentRefsToTurnAttachments>>,
  highspeed?: CanonicalHighspeed,
  options?: {
    requireQueue?: boolean;
    requireIdle?: boolean;
    displayText?: string;
    foregroundPromotionLeaseId?: string;
    preparedIntent?: TurnInputIntentMetadata;
  },
): Promise<void> {
  const requireQueue = options?.requireQueue === true;
  const retainQueuedTurnExecution = host.retainQueuedTurnExecution;
  // 入队路径的凭据只能驻留内存；宿主不提供暂存能力时必须整体退回会话模型，不留半程加速。
  const canRetainQueuedHighspeed =
    requireQueue && highspeed !== undefined && retainQueuedTurnExecution !== undefined;
  // preparedIntent 只适用于普通（非入队）发送：它是按 startNow 构造并预检过的。
  const intent =
    (!requireQueue ? options?.preparedIntent : undefined) ??
    buildCanonicalIntent(
      record,
      envelope,
      editTarget,
      text,
      attachmentRefs,
      highspeed,
      requireQueue,
      canRetainQueuedHighspeed,
    );
  if (requireQueue) {
    if (canRetainQueuedHighspeed && highspeed && retainQueuedTurnExecution) {
      retainQueuedTurnExecution(record.app.sessionId, envelope.commandId, highspeed.execution);
    }
  }
  if (editTarget.intent.kind === "sendGoalCommand") {
    await applyGoalCommand(host, record, {
      inputId: envelope.commandId,
      objective: text,
      ...(options?.displayText ? { displayText: options.displayText } : {}),
      heldQueueDisposition: "keepQueueAndSend",
      preflighted: true,
      ...(options?.foregroundPromotionLeaseId
        ? { foregroundPromotionLeaseId: options.foregroundPromotionLeaseId }
        : {}),
      intent,
    });
    return;
  }
  try {
    const started = await startPromptTurn(host, record, {
      content: intent.text ?? text,
      inputId: envelope.commandId,
      intent,
      ...(requireQueue
        ? { requireQueue: true }
        : highspeed
          ? { modelExecution: createModelExecutionContext(highspeed.execution) }
          : {}),
      ...(attachments ? { attachments } : {}),
      ...(intent.sharedContextRefs ? { sharedContextRefs: intent.sharedContextRefs } : {}),
      ...(options?.requireIdle && !requireQueue ? { requireIdle: true } : {}),
    });
    if (requireQueue && started.admission.kind !== "queued") {
      throw new Error("edited input was not admitted to the queue");
    }
  } catch (error) {
    if (canRetainQueuedHighspeed) {
      host.deleteQueuedTurnExecution?.(record.app.sessionId, envelope.commandId);
    }
    throw error;
  }
}

/**
 * 在任何破坏性操作之前把编辑输入冻结成可执行的替换：解析 → 预检 → 返回 execute 闭包。
 * 执行统一走对应普通提交的同一条原语（compact / goal / resumeGoal / 选择副会话 / prompt turn）。
 */
export async function prepareEditReplacement(
  host: V4CommandCoreHost,
  record: V4SessionRecordView,
  envelope: CommandEnvelope,
  originalTarget: ConversationEditTarget,
) {
  const payload = envelope.payload as CommandPayloadMap["editUserQuery"];
  const replacement = resolveEditedInput(payload, originalTarget);
  const editTarget: ConversationEditTarget = {
    ...originalTarget,
    intent: {
      ...originalTarget.intent,
      kind: replacement.kind === "sendGoalCommand" ? "sendGoalCommand" : "sendText",
    },
  };
  const attachmentRefs = replacement.attachments;
  if (!hasPromptInput(payload.newText, attachmentRefs) && !replacement.conversationQuotes?.length) {
    throw new V4InputAdmissionRejectedError("proto.invalidPayload", "input must not be empty");
  }
  const attachments = await mapAttachmentRefsToTurnAttachments(record.app, attachmentRefs);
  const highspeed =
    replacement.kind === "sendText" &&
    payload.highspeedMeta &&
    payload.highspeedMeta.taskId === record.app.sessionId &&
    payload.highspeedMeta.expiresAt > Date.now() &&
    payload.modelSelection &&
    payload.modelExecution &&
    isHighspeedProviderId(payload.modelSelection.providerId)
      ? {
          card: payload.highspeedMeta,
          modelSelection: payload.modelSelection,
          execution: payload.modelExecution,
        }
      : undefined;
  const preparedIntent = buildCanonicalIntent(
    record,
    envelope,
    editTarget,
    replacement.canonicalText,
    attachmentRefs,
    highspeed,
    false,
    false,
  );
  switch (replacement.kind) {
    case "compact":
      preflightCompactOperation(host, record);
      preflightGoalModel(
        record,
        preparedIntent.modelSelection ?? record.app.runtime?.getSessionModelSelection?.(),
      );
      break;
    case "resumeGoal":
      preflightGoalModel(
        record,
        record.app.runtime?.getSessionModelSelection?.(),
        record.app.runtime?.getPlanEnabled?.() ?? record.app.getMode?.() === "plan",
      );
      break;
    case "createSelectionSideSession":
      if (!host.createSelectionSideSession)
        throw new V4InputAdmissionRejectedError(
          "proto.invalidPayload",
          "Selection side chat is unavailable",
        );
      preflightGoalModel(
        record,
        payload.modelSelection ?? record.app.runtime?.getSessionModelSelection?.(),
      );
      break;
    default:
      preflightCanonicalIntent(
        host,
        record,
        envelope,
        editTarget,
        replacement.canonicalText,
        attachmentRefs,
        highspeed,
        preparedIntent,
      );
  }
  async function execute(
    foregroundPromotionLeaseId?: string,
  ): Promise<{ result?: CommandResult; leaseTransferred: boolean }> {
    switch (replacement.kind) {
      case "compact":
        await startManualCompact(host, record, {
          inputId: envelope.commandId,
          preflighted: true,
          ...(foregroundPromotionLeaseId ? { foregroundPromotionLeaseId } : {}),
        });
        return { leaseTransferred: true };
      case "resumeGoal": {
        await applyResumeGoal(host, record, {
          inputId: envelope.commandId,
          preflighted: true,
          ...(foregroundPromotionLeaseId ? { foregroundPromotionLeaseId } : {}),
        });
        const result = {
          type: "editUserQuery",
          disposition: "rewind",
          sessionId: record.app.sessionId,
          replacementKind: "resumeGoal",
        } as const;
        try {
          await host.recordPersistentCommandFact?.(record.app.sessionId, "timeline", {
            commandId: envelope.commandId,
            status: "accepted",
            revisionAtDecision: envelope.baseRevision ?? 0,
            result,
          });
        } catch (error) {
          host.logger?.warn?.("v4 edit resumeGoal persistent command fact failed", {
            commandId: envelope.commandId,
            error: String(error),
          });
        }
        return { result, leaseTransferred: true };
      }
      case "createSelectionSideSession": {
        const result = await selectionSideSessionHandlers.createSelectionSideSession(host, {
          ...envelope,
          type: "createSelectionSideSession",
          payload: {
            firstInput: { text: replacement.text, modelSelection: payload.modelSelection },
          },
        });
        return { result, leaseTransferred: false };
      }
      default:
        try {
          await startCanonicalIntent(
            host,
            record,
            envelope,
            editTarget,
            replacement.canonicalText,
            attachmentRefs,
            attachments,
            highspeed,
            {
              requireIdle: Boolean(foregroundPromotionLeaseId),
              ...(replacement.kind === "sendGoalCommand"
                ? { displayText: replacement.displayText }
                : {}),
              ...(foregroundPromotionLeaseId ? { foregroundPromotionLeaseId } : {}),
              preparedIntent,
            },
          );
        } catch (error) {
          if (
            replacement.kind !== "sendText" ||
            !(error instanceof V4PromptRejectedError) ||
            error.reasonCode !== "activePrompt"
          ) {
            throw error;
          }
          // 可恢复的持久分支切点已经发生：旧 turn 仍在收口时把替换输入原子入队，
          // 否则旧消息已截断而新消息随异常一起丢失。
          host.logger?.warn?.("v4 editUserQuery admission recovered by queue", {
            reason: error.message,
            sessionId: record.app.sessionId,
            targetRowId: payload.target.rowId,
          });
          await startCanonicalIntent(
            host,
            record,
            envelope,
            editTarget,
            replacement.canonicalText,
            attachmentRefs,
            attachments,
            highspeed,
            { requireQueue: true },
          );
        }
        return { leaseTransferred: replacement.kind === "sendGoalCommand" };
    }
  }
  return { kind: replacement.kind, attachmentCount: attachmentRefs?.length ?? 0, execute };
}
