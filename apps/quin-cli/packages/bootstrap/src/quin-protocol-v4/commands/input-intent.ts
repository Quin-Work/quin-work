import { PLUGIN_DISCOVERY_INPUT, type TurnInputIntentMetadata } from "@quin/contracts";
import type { ModelSelection } from "@quin/shared";
import {
  resolveReplacementSubmission,
  type AttachmentRef,
  type CommandEnvelope,
  type CommandPayloadMap,
  type QueueItem,
  type SubmissionMode,
} from "@quin/shared/quin-protocol-v4";
import { commandAdmissionOf } from "./executor.js";
import type { ConversationEditTarget } from "../product-projection.js";
import { V4InputAdmissionRejectedError } from "./input-admission.js";

/**
 * 编辑消息的「新输入」解析。Admission 与真正执行必须用同一份结果，不能按旧消息 kind 写账本：
 * 用户可能把一条普通消息改成 /compact、/goal 或 /side，执行路径因此完全不同。
 */
export function resolveEditedInput(
  payload: CommandPayloadMap["editUserQuery"],
  target: ConversationEditTarget,
) {
  const attachments =
    payload.attachments ??
    target.intent.attachments?.flatMap((item) => (item.ref ? [{ ...item, ref: item.ref }] : []));
  const conversationQuotes = payload.conversationQuotes ?? target.intent.conversationQuotes;
  const result = resolveReplacementSubmission({
    text: payload.newText,
    replacementKind: payload.replacementKind,
    originalKind: target.intent.kind,
    attachments,
    contextAttachmentCount: Math.max(
      payload.contextAttachmentCount ?? 0,
      conversationQuotes?.length ?? 0,
      payload.context_refs?.length ?? 0,
    ),
  });
  if (
    result.kind === "emptyGoal" ||
    result.kind === "unsupportedGoal" ||
    (payload.replacementKind !== undefined && payload.replacementKind !== result.kind)
  ) {
    throw new V4InputAdmissionRejectedError(
      "proto.invalidPayload",
      "Invalid replacement input intent",
    );
  }
  if (
    result.kind !== "sendText" &&
    (attachments?.length || conversationQuotes?.length || payload.context_refs?.length)
  ) {
    throw new V4InputAdmissionRejectedError(
      "proto.invalidPayload",
      "Command does not accept attachments or context",
    );
  }
  return {
    ...result,
    attachments,
    conversationQuotes,
    canonicalText:
      result.kind === "sendGoalCommand"
        ? result.objective
        : result.kind === "compact"
          ? "/compact"
          : result.kind === "resumeGoal"
            ? result.displayText
            : // 纯文本与选择副会话都用正文：副会话的 firstInput 要的是 /side 之后的文本。
              result.text,
  };
}

export interface CanonicalCommandIntent {
  inputOrigin?: "desktop" | "mobile";
  conversationQuotes?: import("@quin/contracts").TurnInputIntentMetadata["conversationQuotes"];
  botGroupSource?: TurnInputIntentMetadata["botGroupSource"];
  kind: "sendText" | "sendGoalCommand";
  text: string;
  modelSelection?: ModelSelection;
  mode?: SubmissionMode;
  planEnabled?: boolean;
  sourceCommandId?: string;
  clientId?: string;
  queueItemId?: string;
  requestedDelivery?: TurnInputIntentMetadata["requestedDelivery"];
  admittedDelivery?: TurnInputIntentMetadata["admittedDelivery"];
  fallbackReasonCode?: string;
  attachmentRefs?: readonly AttachmentRef[];
  sharedContextRefs?: TurnInputIntentMetadata["sharedContextRefs"];
  genUiContext?: TurnInputIntentMetadata["genUiContext"];
  provenance?: TurnInputIntentMetadata["provenance"];
  source?: TurnInputIntentMetadata["source"];
}

export function inputIntentMetadata(
  envelope: CommandEnvelope,
  options: {
    text: string;
    inputOrigin?: "desktop" | "mobile";
    conversationQuotes?: import("@quin/contracts").TurnInputIntentMetadata["conversationQuotes"];
    botGroupSource?: TurnInputIntentMetadata["botGroupSource"];
    requestedDelivery: TurnInputIntentMetadata["requestedDelivery"];
    admittedDelivery?: TurnInputIntentMetadata["admittedDelivery"];
    fallbackReasonCode?: string;
    attachmentRefs?: readonly AttachmentRef[];
    modelSelection?: ModelSelection;
    mode?: SubmissionMode;
    planEnabled?: boolean;
    sharedContextRefs?: TurnInputIntentMetadata["sharedContextRefs"];
    source?: TurnInputIntentMetadata["source"];
    inputSyntax?: TurnInputIntentMetadata["inputSyntax"];
    genUiContext?: TurnInputIntentMetadata["genUiContext"];
  },
): TurnInputIntentMetadata {
  const admission = commandAdmissionOf(envelope);
  const highspeed =
    envelope.type === "sendText"
      ? (envelope.payload as CommandPayloadMap["sendText"]).highspeedMeta
      : undefined;
  return {
    // Host 已按握手确认这个客户端能呈现插件发现卡片；Symbol 键不进入持久历史，
    // 冷恢复不能继承旧端的授权。
    ...(envelope.pluginDiscoveryUi === true ? { [PLUGIN_DISCOVERY_INPUT]: true as const } : {}),
    ...(options.inputOrigin ? { inputOrigin: options.inputOrigin } : {}),
    ...(options.conversationQuotes ? { conversationQuotes: options.conversationQuotes } : {}),
    ...(options.botGroupSource ? { botGroupSource: options.botGroupSource } : {}),
    sourceCommandId: envelope.commandId,
    queueItemId: admission.queueItemId,
    clientId: envelope.clientId || "cli",
    inputSyntax: options.inputSyntax ?? "resolved",
    kind:
      envelope.type === "compact"
        ? "compact"
        : envelope.type === "sendGoalCommand"
          ? "sendGoalCommand"
          : "sendText",
    // live intent 过去只带 kind/来源，projection 只能回退可见 command 文案；
    // goal 的 displayText（如 `/GoAl replace X`）不是 runtime 已解析的 canonical objective。
    text: options.text,
    ...(options.modelSelection ? { modelSelection: options.modelSelection } : {}),
    ...(options.mode ? { mode: options.mode } : {}),
    ...(options.planEnabled !== undefined ? { planEnabled: options.planEnabled } : {}),
    admissionSeq: admission.admissionSeq,
    admittedAt: admission.admittedAt,
    requestedDelivery: options.requestedDelivery,
    admittedDelivery:
      options.admittedDelivery ??
      (options.requestedDelivery === "guide"
        ? "guide"
        : options.requestedDelivery === "queue"
          ? "queue"
          : "startNow"),
    ...(options.fallbackReasonCode ? { fallbackReasonCode: options.fallbackReasonCode } : {}),
    ...(options.attachmentRefs ? { attachmentRefs: [...options.attachmentRefs] } : {}),
    ...(options.sharedContextRefs ? { sharedContextRefs: [...options.sharedContextRefs] } : {}),
    ...(options.genUiContext !== undefined ? { genUiContext: options.genUiContext } : {}),
    ...(highspeed ? { highspeed } : {}),
    ...(options.source ? { source: options.source } : {}),
  };
}

/** edit/retry 以新 commandId 重建，但保留原 canonical kind/delivery/cause。 */
export function inputIntentMetadataFromCanonical(
  envelope: CommandEnvelope,
  canonical: CanonicalCommandIntent,
  text = canonical.text,
): TurnInputIntentMetadata {
  const admission = commandAdmissionOf(envelope);
  const originalSourceCommandId =
    canonical.provenance?.sourceCommandId ?? canonical.sourceCommandId;
  return {
    ...(envelope.pluginDiscoveryUi === true ? { [PLUGIN_DISCOVERY_INPUT]: true as const } : {}),
    ...(canonical.inputOrigin ? { inputOrigin: canonical.inputOrigin } : {}),
    ...(canonical.conversationQuotes ? { conversationQuotes: canonical.conversationQuotes } : {}),
    ...(canonical.botGroupSource ? { botGroupSource: canonical.botGroupSource } : {}),
    sourceCommandId: envelope.commandId,
    queueItemId: admission.queueItemId,
    clientId: envelope.clientId || canonical.clientId || "cli",
    kind: canonical.kind,
    inputSyntax: "resolved",
    text,
    ...(canonical.modelSelection ? { modelSelection: canonical.modelSelection } : {}),
    ...(canonical.mode ? { mode: canonical.mode } : {}),
    ...(canonical.planEnabled !== undefined ? { planEnabled: canonical.planEnabled } : {}),
    admissionSeq: admission.admissionSeq,
    admittedAt: admission.admittedAt,
    requestedDelivery: canonical.requestedDelivery ?? "startNow",
    admittedDelivery: canonical.admittedDelivery ?? "startNow",
    ...(canonical.fallbackReasonCode ? { fallbackReasonCode: canonical.fallbackReasonCode } : {}),
    ...(canonical.attachmentRefs ? { attachmentRefs: [...canonical.attachmentRefs] } : {}),
    ...(canonical.sharedContextRefs ? { sharedContextRefs: [...canonical.sharedContextRefs] } : {}),
    ...(canonical.genUiContext !== undefined ? { genUiContext: canonical.genUiContext } : {}),
    ...(canonical.source ? { source: canonical.source } : {}),
    ...(originalSourceCommandId
      ? {
          provenance: canonical.provenance ?? {
            sourceCommandId: originalSourceCommandId,
            ...(canonical.queueItemId ? { queueItemId: canonical.queueItemId } : {}),
            ...(canonical.clientId ? { clientId: canonical.clientId } : {}),
          },
        }
      : {}),
  };
}

/** sendQueuedNow 只能转换原 QueueItem，禁止用 promotion commandId 重建来源。 */
export function inputIntentMetadataFromQueueItem(
  item: QueueItem,
  canonicalText: string,
): TurnInputIntentMetadata {
  return {
    ...(item.inputOrigin ? { inputOrigin: item.inputOrigin } : {}),
    ...(item.conversationQuotes ? { conversationQuotes: item.conversationQuotes } : {}),
    ...(item.botGroupSource ? { botGroupSource: item.botGroupSource } : {}),
    sourceCommandId: item.sourceCommandId,
    queueItemId: item.queueItemId,
    clientId: item.clientId,
    kind: item.kind,
    inputSyntax: "resolved",
    text: canonicalText,
    ...(item.modelSelection ? { modelSelection: item.modelSelection } : {}),
    ...(item.mode ? { mode: item.mode } : {}),
    ...(item.planEnabled !== undefined ? { planEnabled: item.planEnabled } : {}),
    admissionSeq: item.order.admissionSeq,
    admittedAt: item.admittedAt,
    requestedDelivery: item.delivery.requested,
    admittedDelivery: item.delivery.admitted,
    ...(item.order.queuePosition !== undefined ? { queuePosition: item.order.queuePosition } : {}),
    ...(item.delivery.fallbackReasonCode
      ? { fallbackReasonCode: item.delivery.fallbackReasonCode }
      : {}),
    attachmentRefs: item.attachments,
    ...(item.sharedContextRefs ? { sharedContextRefs: [...item.sharedContextRefs] } : {}),
    ...(item.genUiContext !== undefined ? { genUiContext: item.genUiContext } : {}),
    ...(item.highspeed ? { highspeed: item.highspeed } : {}),
    ...(item.source ? { source: item.source } : {}),
    // 提升只改变调度状态；重试／编辑原始输入的来源关联不能在此丢失。
    ...(item.provenance ? { provenance: { ...item.provenance } } : {}),
  };
}
