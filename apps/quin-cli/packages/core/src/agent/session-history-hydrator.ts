import { ModelCallWrapperSchema } from "@quin/contracts";
import {
  hydrateToolSearchContent,
  hydrateCompactDiscovery,
  hydrateToolSearchAnnouncement,
  hydrateToolSearchMcpDelta,
} from "./tool-search-hydration.js";
import { parseToolSearchHiddenNames } from "../tool/search/history.js";
import { parseAgentListingDelta } from "./agent-listing-metadata.js";
import { runtimeInputMetadata } from "./runtime-input-presentation.js";
import { genUiModelContextSchema, type GenUiModelContext } from "@quin/shared/gen-ui";
// ============================================================
// Session History Hydration - rebuild provider-visible context
// ============================================================

import { modelMessageContentToText, providerReplayFromPartMetadata, selectActiveConversationBranch } from "@quin/contracts";
import {
  STREAM_RECOVERY_DISCARDED_ERROR_NAME,
  hasOrderedAssistantBlocks,
  isBrowserTurnScreenshotPart,
} from "@quin/contracts";
import type {
  FilePart,
  Logger,
  MessagePart,
  MessageWithParts,
  ModelMessageContent,
  ModelMessageContentBlock,
  ModelReasoningContentBlock,
  MessageId,
  ToolArtifactStorePort,
  ToolPart,
} from "@quin/contracts";
import {
  getSystemReminderDescriptor,
  wrapSystemReminderForSource,
  type SystemReminderSource,
} from "../system-reminder/source.js";
import {
  buildPromptAttachmentReminderBodies,
  type PromptAttachmentReminderInput,
} from "../system-reminder/prompt-attachment.js";
import { persistedTokenUsageBaseline } from "./message-history-usage.js";
import {
  isProviderExecutedToolPartMetadata,
  withCompactGroupKey,
} from "../runtime/provider-tool-rounds/contract.js";
import {
  attachGenUiContext,
  buildAssistantEntries,
  createRuntimeAssistantEntry,
  createRuntimeToolResultEntry,
  isKnownSystemReminderSource,
  legacySyntheticRuntimeMetadata,
  needsRuntimeEntryTime,
  normalizeGenUiInput,
  OUTPUT_TOKEN_CONTINUATION_SOURCE,
  realUserRuntimeMetadata,
  systemReminderAttachmentEntry,
  systemReminderRuntimeMetadata,
  todoReminderRuntimeMetadata,
  withSignedReasoningReset,
  type AssistantHistoryBlock,
  type MessageHistory,
  type RuntimeMessageEntry,
  type RuntimeMessageMetadata,
  type RuntimeMessageSource,
  type ToolCallInput,
} from "./message-history.js";
import { compactActiveSessionMessages, isActiveCompactionBoundaryPart } from "./compact-session.js";
import { filePartToContentBlock, projectPersistedToolMediaContent } from "./file-part-hydration.js";
import { selectToolPartsForHistory } from "./tool-part-order.js";

const INTERRUPTED_TOOL_RESULT = "[Tool execution was interrupted before resume]";

export interface SessionHistoryHydrationResult {
  appliedMessageCount: number;
  interruptedToolCount: number;
  messageCount: number;
  partCount: number;
}

export async function hydrateMessageHistoryFromSession(input: {
  logger?: Logger;
  artifactStore?: ToolArtifactStorePort;
  branchCutAfterMessageId?: MessageId;
  history: MessageHistory;
  messages: MessageWithParts[];
  rewindCreatedMessageId?: MessageId;
  rewindKeptMessageIds?: readonly MessageId[];
  rewindTargetMessageId?: MessageId;
}): Promise<SessionHistoryHydrationResult> {
  const activeMessages = activeSessionMessages(input.messages, {
    branchCutAfterMessageId: input.branchCutAfterMessageId,
    rewindCreatedMessageId: input.rewindCreatedMessageId,
    rewindKeptMessageIds: input.rewindKeptMessageIds,
    rewindTargetMessageId: input.rewindTargetMessageId,
  });
  let appliedMessageCount = 0,
    interruptedToolCount = 0,
    partCount = 0;

  for (const message of activeMessages) {
    // 旧话题背景已由可查看文本附件替代；保留存储记录，但恢复时不能重新隐藏注入。
    if (
      message.info.role === "user" &&
      message.info.synthetic &&
      message.info.source === "bot_topic_context"
    )
      continue;
    const parts = dedupeParts(message.parts).filter(
      (part) =>
        !(
          part.type === "text" &&
          part.synthetic &&
          metadataFromSyntheticTextPart(part).source === "bot_topic_context"
        ),
    );
    partCount += parts.length;
    // 条目时间取这条持久化记录的时间（assistant 取完成时间），与 live 加入历史的时间对应；
    // 静默轮次提醒按它计时。持久化记录里没有“响应结束”时刻时，工具调用类的 assistant 只能退到
    // completed 缺失时的 created。
    const time =
      message.info.role === "assistant"
        ? (message.info.time.completed ?? message.info.time.created)
        : message.info.time.created;
    // 只给需要当静默提醒锚点的条目补时间（用户输入、assistant 响应与提醒自身），
    // 与 live 历史写入同一条规则，冷恢复读回的条目与 live 相同。
    const timed = (entries: RuntimeMessageEntry[]): RuntimeMessageEntry[] =>
      entries.map((entry) => (needsRuntimeEntryTime(entry) ? { ...entry, time } : entry));

    if (message.info.role === "user") {
      const sharedContextStatus =
        message.info.source === "shared_context" &&
        message.info.metadata &&
        typeof message.info.metadata === "object"
          ? (message.info.metadata as Record<string, unknown>).sharedContextStatus
          : undefined;
      if (
        message.info.source === "shared_context" &&
        sharedContextStatus !== undefined &&
        sharedContextStatus !== "attached"
      ) {
        // Share handover 的 pending/reserved context 只是本地候选，不能在用户首次
        // 发送前偷偷进入 provider history；attach 后由 runtime 显式注入一次。
        continue;
      }
      // session 持久化的是 raw synthetic notice，hydrate 阶段若提前包成
      // user <system-reminder>，后续 mid-conversation system projection 会失去 attachment source。
      const syntheticAttachment = syntheticSystemReminderAttachmentFromParts(parts);
      if (syntheticAttachment) {
        input.history.addEntries(
          timed([
            {
              kind: "attachment",
              content: syntheticAttachment.content,
              metadata: syntheticAttachment.metadata,
            },
          ]),
        );
        appliedMessageCount++;
        continue;
      }

      const intent =
        message.info.metadata?.conversationInputIntent ?? message.info.metadata?.inputIntent;
      const genUiContext = genUiModelContextSchema.safeParse(
        intent && typeof intent === "object"
          ? (intent as Record<string, unknown>).genUiContext
          : undefined,
      );
      const entries = await userEntriesFromParts(
        parts,
        input.artifactStore,
        genUiContext.success ? genUiContext.data : undefined,
      );
      if (entries.length === 0) continue;
      const presentation = runtimeInputMetadata(
        (message.info.metadata as Record<string, unknown> | undefined)?.inputPresentation,
      );
      // 压缩后首个用户消息承载发现检查点；冷恢复必须按边界事实重建已发现集合。
      const boundaryPart = parts.find(isActiveCompactionBoundaryPart);
      const compactBoundary =
        boundaryPart?.type === "compaction"
          ? hydrateCompactDiscovery(boundaryPart.compactBoundary)
          : undefined;
      if (compactBoundary && entries[0]) {
        entries[0] = {
          ...entries[0],
          metadata: {
            ...legacySyntheticRuntimeMetadata(),
            ...entries[0].metadata,
            compactBoundary,
          },
        };
      }
      input.history.addEntries(
        timed(
          presentation
            ? entries.map((entry) =>
                entry.kind === "attachment" ? entry : { ...entry, metadata: presentation },
              )
            : entries,
        ),
      );
      appliedMessageCount++;
      continue;
    }

    // 断流重试 / 执行模型回退作废的 attempt：正文、思考和服务端内置工具轮次从不进入 live history
    // （服务端轮次在流中提前落盘），冷恢复必须同样剔除；退回前已结算的本地工具调用与结果
    // 已提交到 live history，继续保留。不能靠「作废消息恰好没有这些 part」的隐式前提。
    // 浏览器轮尾截图 part 只用于展示，live 从不把它放进模型历史。以前冷恢复会把它变成一个
    // 工具调用加结果，导致冷恢复请求和 live 不同；这里跳过它，UI 仍然从原始 parts 显示。
    const assistantParts = (
      message.info.error?.name === STREAM_RECOVERY_DISCARDED_ERROR_NAME
        ? parts.filter(
            (part) =>
              part.type !== "text" &&
              part.type !== "reasoning" &&
              !(isToolPart(part) && isProviderExecutedToolPartMetadata(part.metadata)),
          )
        : parts
    ).filter((part) => !isBrowserTurnScreenshotPart(part));
    const assistantModel =
      message.info.modelId && message.info.providerId
        ? { modelId: message.info.modelId, providerId: message.info.providerId }
        : undefined;

    // 签名修复后成功的那一步：标记回到这条消息拆出的第一条 assistant，与 live 提交时一致。
    const markRepaired = (entries: RuntimeMessageEntry[]) =>
      message.info.metadata?.signedReasoningReset === true
        ? withSignedReasoningReset(entries)
        : entries;

    if (hasOrderedAssistantBlocks(assistantParts)) {
      // 有序消息与 live 共用 buildAssistantEntries（docs/design/v2/model/assistant-block-order.md）。
      const toolParts = selectToolPartsForHistory(
        assistantParts.filter(
          (part): part is ToolPart =>
            isToolPart(part) && !isProviderExecutedToolPartMetadata(part.metadata),
        ),
      );
      const entries = buildAssistantEntries({
        blocks: [
          ...orderedContentBlocksFromParts(assistantParts),
          ...assistantParts.filter(isToolPart).flatMap((part): AssistantHistoryBlock[] =>
            isProviderExecutedToolPartMetadata(part.metadata)
              ? [
                  {
                    kind: "provider_tool",
                    call: {
                      id: part.callID,
                      input: part.state.input,
                      name: part.tool,
                      blockIndex: part.blockIndex,
                    },
                    result: providerToolResultFromPart(part),
                  },
                ]
              : [],
          ),
          ...toolParts.map(
            (part): AssistantHistoryBlock => ({
              kind: "tool",
              call: { ...toolCallInputFromPart(part), blockIndex: part.blockIndex },
            }),
          ),
        ],
        model: assistantModel,
        tokens: message.info.tokens,
        groupKey: message.info.id,
        keepEmptyFinal: persistedTokenUsageBaseline(message.info.tokens) !== undefined,
      });
      if (entries.length === 0) continue;
      input.history.addEntries(timed(markRepaired(entries)));
      appliedMessageCount++;
      interruptedToolCount += await addToolResultsFromParts(input, toolParts);
      continue;
    }

    // 服务端内置工具在流中按顺序落盘：工具 part 之前的 reasoning/text 属于同一轮。
    // 与 live history 一致，每轮回放为 assistant(text, [工具]) + tool(结果)，剩下的走原逻辑。
    const { rounds: providerRounds, remainingParts } = splitProviderToolRoundParts(assistantParts);
    // 这条消息拆出的所有 assistant entry 共用分组键：compact 按数据库消息定持久化边界，两边组数才一致。
    const compactGroupKey = providerRounds.length > 0 ? message.info.id : undefined;
    input.history.addEntries(
      timed(
        markRepaired(
          withCompactGroupKey(
            providerRounds.flatMap((round) => {
              const toolPart = round.toolPart;
              return [
                createRuntimeAssistantEntry(
                  assistantTextFromParts(round.parts),
                  [{ id: toolPart.callID, input: toolPart.state.input, name: toolPart.tool }],
                  assistantReasoningFromParts(round.parts),
                  assistantModel,
                ),
                createRuntimeToolResultEntry(
                  toolPart.callID,
                  toolPart.tool,
                  providerToolResultFromPart(toolPart).output,
                  providerToolResultFromPart(toolPart).isError,
                ),
              ];
            }),
            compactGroupKey,
          ),
        ),
      ),
    );

    const text = assistantTextFromParts(remainingParts);
    const reasoning = assistantReasoningFromParts(remainingParts);
    const toolParts = selectToolPartsForHistory(remainingParts.filter(isToolPart));
    // 有服务端内置工具轮次时，持久化 usage 是服务端多轮请求的合计，不能当上下文估算锚点；
    // 与 live 一致不挂 tokens，也不为它保留空 assistant。
    const contextUsage = compactGroupKey ? undefined : message.info.tokens;
    // live history 会保留带合法 provider usage 的空 assistant 作为估算锚点，
    // 旧 hydration 却无条件丢弃它，导致重启前后的 context estimate 不一致。
    if (
      text.trim().length === 0 &&
      reasoning.length === 0 &&
      toolParts.length === 0 &&
      !persistedTokenUsageBaseline(contextUsage)
    ) {
      if (providerRounds.length > 0) appliedMessageCount++;
      continue;
    }

    const finalToolCalls = toolParts.map(toolCallInputFromPart);
    const finalEntries = withCompactGroupKey(
      [createRuntimeAssistantEntry(text, finalToolCalls, reasoning, assistantModel, contextUsage)],
      compactGroupKey,
    );
    input.history.addEntries(
      timed(providerRounds.length > 0 ? finalEntries : markRepaired(finalEntries)),
    );
    appliedMessageCount++;
    interruptedToolCount += await addToolResultsFromParts(input, toolParts);
  }

  return {
    appliedMessageCount,
    interruptedToolCount,
    messageCount: activeMessages.length,
    partCount,
  };
}

/**
 * 有序条目的内容块：text / reasoning part 按 part 自带的 blockIndex 映射成模型块。
 * 忽略 ignored 的 text part，与旧路径的 assistantTextFromParts 一致。
 */
function orderedContentBlocksFromParts(parts: MessagePart[]): AssistantHistoryBlock[] {
  const blocks: AssistantHistoryBlock[] = [];
  for (const part of parts) {
    if (part.type === "reasoning") {
      blocks.push({
        kind: "content",
        block: {
          type: "reasoning",
          text: part.text,
          providerOptions: part.metadata ? { ...part.metadata } : undefined,
          blockIndex: part.blockIndex,
        },
      });
    } else if (part.type === "text" && !part.ignored) {
      // 冷恢复与 live 一致：Gemini 签名从 text part metadata 还原（google-gemini-protocols.md §4.3）。
      const providerReplay = providerReplayFromPartMetadata(part.metadata);
      blocks.push({
        kind: "content",
        block: {
          type: "text",
          text: part.text,
          blockIndex: part.blockIndex,
          ...(providerReplay ? { providerReplay } : {}),
        },
      });
    }
  }
  return blocks;
}

/** 把选中的工具 part 按给定顺序回放成结果；返回中断收口的工具数量。 */
async function addToolResultsFromParts(
  input: { artifactStore?: ToolArtifactStorePort; history: MessageHistory; logger?: Logger },
  toolParts: readonly ToolPart[],
): Promise<number> {
  let interruptedCount = 0;
  for (const part of toolParts) {
    const toolName = historyToolNameFromPart(part);
    const modelCallWrapper = modelCallWrapperFromPart(part);
    if (part.state.status === "completed") {
      // live tool result 使用结构化媒体，但旧恢复只读取 output 摘要，
      // 导致模型切换或冷恢复后丢失 Read/MCP 产生的真实媒体。
      const attachmentBlocks = part.state.attachments
        ? await Promise.all(
            part.state.attachments.map((attachment) =>
              filePartToContentBlock(attachment, input.artifactStore),
            ),
          )
        : [];
      // 旧 completed part 也可能有 attachments；只有完整有效的 layout 才能证明
      // 它们属于新的 provider-visible 媒体内容，缺失或损坏时必须保留 legacy output。
      const projectedMediaContent =
        attachmentBlocks.length > 0
          ? projectPersistedToolMediaContent(
              part.state.metadata?.modelContentLayout,
              attachmentBlocks,
            )
          : undefined;
      const content =
        hydrateToolSearchContent(part.state.metadata?.modelContent, input.logger) ??
        projectedMediaContent ??
        part.state.output;
      // 修复原因：原来固定传 isError=false，错误结果（Bash 非零退出、超时、取消，MCP isError）
      // 冷恢复后丢掉 live 请求里的 is_error。按结算时存下的 providerIsError 还原；旧 part 没有这个
      // 标记时按成功结果回放，不按输出文字推断。
      input.history.addToolResult(
        part.callID,
        toolName,
        content,
        true,
        part.state.metadata?.providerIsError === true,
        modelCallWrapper,
      );
      continue;
    }

    if (part.state.status === "error") {
      const persistedModelContent = part.state.metadata?.modelContent;
      // 实时链路使用 ToolExecutionResult.modelContent，但旧恢复逻辑只重放
      // 面向 UI / 日志的 state.error；优先使用持久化字符串并兼容旧 session。
      input.history.addToolResult(
        part.callID,
        toolName,
        typeof persistedModelContent === "string" ? persistedModelContent : part.state.error,
        false,
        true,
        modelCallWrapper,
      );
      continue;
    }

    interruptedCount++;
    input.history.addToolResult(
      part.callID,
      toolName,
      INTERRUPTED_TOOL_RESULT,
      false,
      true,
      modelCallWrapper,
    );
  }
  return interruptedCount;
}

export function activeSessionMessages(
  messages: MessageWithParts[],
  options: {
    branchCutAfterMessageId?: MessageId;
    includeCompactPreservedSegment?: boolean;
    rewindCreatedMessageId?: MessageId;
    rewindKeptMessageIds?: readonly MessageId[];
    rewindTargetMessageId?: MessageId;
  } = {},
): MessageWithParts[] {
  if (!options.branchCutAfterMessageId) {
    // 旧数据没有 branch cut，继续使用 compact-first/createdMessageID 兼容语义；不能把
    // 历史上非法的 compact 前 kept IDs 解释成新式 branch，从而改变既有冷恢复结果。
    let legacyCompactIndex = -1;
    for (let index = messages.length - 1; index >= 0; index--) {
      if (messages[index]!.parts.some(isActiveCompactionBoundaryPart)) {
        legacyCompactIndex = index;
        break;
      }
    }
    const compactActiveMessages =
      legacyCompactIndex >= 0
        ? compactActiveSessionMessages(
            messages,
            legacyCompactIndex,
            options.includeCompactPreservedSegment !== false,
          )
        : messages;
    if (options.rewindKeptMessageIds && legacyCompactIndex >= 0) {
      const postCompactIds = new Set(
        messages.slice(legacyCompactIndex).map((message) => message.info.id),
      );
      if (!options.rewindKeptMessageIds.some((messageId) => postCompactIds.has(messageId))) {
        return compactActiveMessages;
      }
    }
    return selectActiveConversationBranch(compactActiveMessages, options);
  }

  // 最后一个 compact boundary。顺序相反会让 compact 前 kept prefix 永远无法恢复。
  const branchActiveMessages = selectActiveConversationBranch(messages, options);
  let lastCompactionIndex = -1;
  for (let index = branchActiveMessages.length - 1; index >= 0; index--) {
    if (branchActiveMessages[index]!.parts.some(isActiveCompactionBoundaryPart)) {
      lastCompactionIndex = index;
      break;
    }
  }
  return lastCompactionIndex >= 0
    ? compactActiveSessionMessages(
        branchActiveMessages,
        lastCompactionIndex,
        options.includeCompactPreservedSegment !== false,
      )
    : branchActiveMessages;
}

function dedupeParts(parts: MessagePart[]): MessagePart[] {
  const byId = new Map<string, MessagePart>();
  for (const part of parts) {
    byId.set(part.id, part);
  }
  return [...byId.values()];
}

async function userEntriesFromParts(
  parts: MessagePart[],
  artifactStore: ToolArtifactStorePort | undefined,
  genUiContext?: GenUiModelContext,
): Promise<RuntimeMessageEntry[]> {
  const attachmentBlocks: ModelMessageContentBlock[] = [];
  // 媒体数据块（image/video）统一后置组，恢复顺序对齐 live 主路径 [text, media]。
  const inlineMediaBlocks: ModelMessageContentBlock[] = [];
  const promptBlocks: ModelMessageContentBlock[] = [];
  const syntheticAttachmentEntries: RuntimeMessageEntry[] = [];
  const promptAttachmentEntries: RuntimeMessageEntry[] = [];

  for (const part of parts) {
    if (part.type === "text" && !part.ignored) {
      const syntheticAttachment = syntheticSystemReminderAttachmentFromTextPart(part);
      if (syntheticAttachment) {
        syntheticAttachmentEntries.push({
          kind: "attachment",
          content: syntheticAttachment.content,
          metadata: syntheticAttachment.metadata,
        });
        continue;
      }
      // 旧 App 把页面状态拼在正文尾块里；新会话走结构化 genUiContext，两者在边界处归一。
      const input = part.synthetic
        ? { text: textPartToProviderText(part) }
        : normalizeGenUiInput(part.text, genUiContext);
      if (input.genUiContext !== undefined) genUiContext = input.genUiContext;
      promptBlocks.push({ type: "text", text: input.text });
      continue;
    }

    if (part.type === "file") {
      const block = await filePartToContentBlock(part, artifactStore);
      // local_ref 是附件恢复历史时的唯一路径句柄，不能因为 metadata_only 过滤。
      if (block.type === "text") {
        const promptAttachmentInput = promptAttachmentReminderInputForFilePart(part, block);
        if (promptAttachmentInput) {
          const reminderBody =
            buildPromptAttachmentReminderBodies(promptAttachmentInput).join("\n");
          promptAttachmentEntries.push(
            systemReminderAttachmentEntry("prompt_attachment", reminderBody),
          );
          continue;
        }
      }
      if (block.type === "image" || block.type === "video") {
        inlineMediaBlocks.push(block);
      } else {
        attachmentBlocks.push(block);
      }
      continue;
    }

    if (part.type === "agent") {
      promptBlocks.push({ type: "text", text: `[Selected agent: ${part.name}]` });
    }
  }

  const content = contentFromUserBlocks(
    [...attachmentBlocks, ...promptBlocks, ...inlineMediaBlocks],
    {
      preserveBlocks: attachmentBlocks.length > 0 || inlineMediaBlocks.length > 0,
    },
  );
  const hasUserContent = modelMessageContentToText(content).trim().length > 0;
  const userMetadata = metadataFromUserParts(parts);
  // 文本附件从原始 file part 恢复为 prompt_attachment 后，空正文的
  // real_user envelope 曾被 trim 判空丢弃，导致 live 与 resume 的 provider history 不一致。
  // 这里只恢复 Agent 内存锚点；bare-empty 和纯 synthetic/meta user 仍不生成空消息。
  const shouldRestoreRealUserEnvelope =
    hasUserContent || (userMetadata.source === "real_user" && promptAttachmentEntries.length > 0);
  if (
    !shouldRestoreRealUserEnvelope &&
    syntheticAttachmentEntries.length === 0 &&
    promptAttachmentEntries.length === 0
  ) {
    return [];
  }
  return [
    ...(shouldRestoreRealUserEnvelope
      ? [
          // 页面状态挂回所属输入，与热态同形；输入本身没有恢复时，状态也不发出。
          attachGenUiContext(
            {
              message: { role: "user" as const, content },
              metadata: userMetadata,
            },
            genUiContext,
          ),
        ]
      : []),
    ...syntheticAttachmentEntries,
    ...promptAttachmentEntries,
  ];
}

function contentFromUserBlocks(
  blocks: readonly ModelMessageContentBlock[],
  options: { preserveBlocks?: boolean } = {},
): ModelMessageContent {
  if (options.preserveBlocks) {
    return blocks.map((block) => ({ ...block })) as ModelMessageContentBlock[];
  }
  const textBlocks = blocks.filter(
    (block): block is Extract<ModelMessageContentBlock, { type: "text" }> => block.type === "text",
  );
  if (blocks.length === textBlocks.length) {
    return textBlocks
      .map((block) => block.text)
      .filter(Boolean)
      .join("\n\n");
  }
  return blocks.map((block) => ({ ...block })) as ModelMessageContentBlock[];
}

function promptAttachmentReminderInputForFilePart(
  part: FilePart,
  block: Extract<ModelMessageContentBlock, { type: "text" }>,
): (PromptAttachmentReminderInput & { content: string; kind: "file" | "inline_text" }) | undefined {
  if (!part.mime.startsWith("text/")) return undefined;
  if (!part.source) {
    return {
      content: block.text,
      kind: "inline_text",
      label: part.filename,
      preview: part.metadata?.preview,
    };
  }
  if (part.metadata?.storageKind !== "inline") return undefined;
  if (
    part.metadata.recoverability !== "provider_ready" &&
    part.metadata.recoverability !== "preview_only"
  ) {
    return undefined;
  }
  if (part.metadata.preview?.text !== block.text) return undefined;
  return {
    content: block.text,
    kind: "file",
    label: part.source.text.value ?? part.filename,
    preview: part.metadata.preview,
  };
}

function textPartToProviderText(part: Extract<MessagePart, { type: "text" }>): string {
  if (!part.synthetic) {
    return part.text;
  }
  if (isProviderWrappedSystemReminderText(part.text)) {
    return part.text;
  }

  const runtimeMetadata = runtimeMessageMetadataFromPartMetadata(part.metadata);
  if (runtimeMetadata?.source === "task_status" && part.metadata?.source !== "background_task") {
    return wrapSystemReminderForSource("task_status", part.text);
  }
  if (
    runtimeMetadata?.source === "queued_system_notification" ||
    part.metadata?.source === "subagent"
  ) {
    // subagent notification 同样只在 provider history 恢复时包外层，避免改动 session/UI raw transcript。
    return wrapSystemReminderForSource("queued_system_notification", part.text);
  }
  return part.text;
}

interface SyntheticSystemReminderAttachment {
  metadata: RuntimeMessageMetadata;
  content: string;
}

function syntheticSystemReminderAttachmentFromParts(
  parts: MessagePart[],
): SyntheticSystemReminderAttachment | undefined {
  const visibleParts = parts.filter((part) => !(part.type === "text" && part.ignored));
  if (visibleParts.length !== 1) return undefined;

  const part = visibleParts[0]!;
  if (part.type !== "text" || !part.synthetic) return undefined;
  return syntheticSystemReminderAttachmentFromTextPart(part);
}

function syntheticSystemReminderAttachmentFromTextPart(
  part: Extract<MessagePart, { type: "text" }>,
): SyntheticSystemReminderAttachment | undefined {
  if (!part.synthetic) return undefined;
  if (part.text.trim().length === 0) return undefined;
  if (isProviderWrappedSystemReminderText(part.text)) return undefined;
  const metadata = metadataFromSyntheticTextPart(part);
  if (!isRestorableSystemReminderAttachmentSource(metadata.source)) return undefined;

  return {
    metadata,
    content: part.text,
  };
}

function isRestorableSystemReminderAttachmentSource(
  source: RuntimeMessageSource,
): source is SystemReminderSource {
  if (!isKnownSystemReminderSource(source)) return false;
  const descriptor = getSystemReminderDescriptor(source);
  return (
    descriptor.isMeta &&
    descriptor.providerVisibility === "provider_visible" &&
    descriptor.channel !== "real_user" &&
    descriptor.channel !== "tool_result"
  );
}

function isProviderWrappedSystemReminderText(text: string): boolean {
  return text.trimStart().startsWith("<system-reminder");
}

function metadataFromUserParts(parts: MessagePart[]): RuntimeMessageMetadata {
  const visibleTextParts = parts.filter(
    (part): part is Extract<MessagePart, { type: "text" }> => part.type === "text" && !part.ignored,
  );
  const hasRealUserText = visibleTextParts.some((part) => !part.synthetic);
  const hasStructuredUserPart = parts.some((part) => part.type === "file" || part.type === "agent");
  if (hasRealUserText || hasStructuredUserPart) {
    return realUserRuntimeMetadata();
  }

  const syntheticTextPart = visibleTextParts.find((part) => part.synthetic);
  if (!syntheticTextPart) {
    return realUserRuntimeMetadata();
  }

  return metadataFromSyntheticTextPart(syntheticTextPart);
}

function metadataFromSyntheticTextPart(
  part: Extract<MessagePart, { type: "text" }>,
): RuntimeMessageMetadata {
  const source = part.metadata?.source;
  if (source === "background_task" || source === "subagent_message") {
    // runtime command carrier 对齐直接 user-like 注入；即使旧持久化里带过
    // system reminder metadata，恢复时也不能把后台完成或 child 回复重新包成 reminder。
    return legacySyntheticRuntimeMetadata();
  }

  const persistedRuntimeMetadata = runtimeMessageMetadataFromPartMetadata(part.metadata);
  if (persistedRuntimeMetadata) {
    return persistedRuntimeMetadata;
  }

  if (source === "subagent") {
    return systemReminderRuntimeMetadata("queued_system_notification");
  }
  if (source === "todo_reminder") {
    return todoReminderRuntimeMetadata();
  }
  if (source === "goal-continuation") {
    return systemReminderRuntimeMetadata("target_continuation");
  }
  if (source === "rewind" || source === "fork") {
    return systemReminderRuntimeMetadata("rewind_notice");
  }
  if (isKnownSystemReminderSource(source)) {
    return systemReminderRuntimeMetadata(source);
  }

  return legacySyntheticRuntimeMetadata();
}

function runtimeMessageMetadataFromPartMetadata(
  metadata: Record<string, unknown> | undefined,
): RuntimeMessageMetadata | undefined {
  const runtimeMessage = metadata?.runtimeMessage;
  if (!isRecord(runtimeMessage)) return undefined;

  const presentation = runtimeInputMetadata(runtimeMessage.inputPresentation);
  if (presentation) return presentation;
  const source = runtimeMessage.source;
  if (source === "agent_listing_delta") {
    const delta = parseAgentListingDelta(runtimeMessage.agentListingDelta);
    return { source, ...(delta ? { agentListingDelta: delta } : {}) };
  }
  if (source === "real_user") {
    return realUserRuntimeMetadata();
  }
  // Continue 提示按持久化 source 还原：live 与冷恢复必须用同一判据识别续写条目，
  // 否则恢复后它会被当成用户输入、并被 compact 记录剔除，请求前缀从这里改变。
  if (source === OUTPUT_TOKEN_CONTINUATION_SOURCE) {
    return { source };
  }
  if (source === "legacy_synthetic" || source === "tool_search_announcement") {
    const announcement = hydrateToolSearchAnnouncement(runtimeMessage.toolSearchAnnouncement);
    // 宽松字段：只有公告 removedNames 里的名称才算隐藏，其余一律丢弃。
    const hiddenNames =
      announcement &&
      parseToolSearchHiddenNames(runtimeMessage.toolSearchHiddenNames, announcement);
    // MCP 状态同样宽松：损坏时只丢这一段，不能让整条公告失效。
    const mcpDelta = hydrateToolSearchMcpDelta(runtimeMessage.toolSearchMcpDelta);
    return {
      ...legacySyntheticRuntimeMetadata(),
      ...(announcement
        ? { source: "tool_search_announcement" as const, toolSearchAnnouncement: announcement }
        : {}),
      ...(hiddenNames ? { toolSearchHiddenNames: hiddenNames } : {}),
      ...(mcpDelta ? { toolSearchMcpDelta: mcpDelta } : {}),
    };
  }
  if (source === "todo_reminder") {
    return todoReminderRuntimeMetadata();
  }
  if (isKnownSystemReminderSource(source)) {
    return systemReminderRuntimeMetadata(source);
  }

  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assistantTextFromParts(parts: MessagePart[]): string {
  const chunks: string[] = [];

  for (const part of parts) {
    if (part.type === "text" && !part.ignored) {
      chunks.push(part.text);
    }
  }

  return chunks.join("\n\n");
}

function assistantReasoningFromParts(parts: MessagePart[]): ModelReasoningContentBlock[] {
  const blocks: ModelReasoningContentBlock[] = [];

  for (const part of parts) {
    if (part.type === "reasoning") {
      blocks.push({
        type: "reasoning",
        text: part.text,
        providerOptions: part.metadata ? { ...part.metadata } : undefined,
      });
    }
  }

  return blocks;
}

function isToolPart(part: MessagePart): part is ToolPart {
  return part.type === "tool";
}

/**
 * 服务端内置工具的轮次边界：工具 part 之前的 reasoning/text 属于同一轮。
 * 非内容 part（step-start/step-finish 等）不进轮次，按原顺序留给剩余逻辑。
 */
function splitProviderToolRoundParts(parts: MessagePart[]): {
  rounds: Array<{ parts: MessagePart[]; toolPart: ToolPart }>;
  remainingParts: MessagePart[];
} {
  if (
    !parts.some((part) => isToolPart(part) && isProviderExecutedToolPartMetadata(part.metadata))
  ) {
    return { rounds: [], remainingParts: parts };
  }
  const rounds: Array<{ parts: MessagePart[]; toolPart: ToolPart }> = [];
  const remainingParts: MessagePart[] = [];
  let pending: MessagePart[] = [];
  for (const part of parts) {
    if (isToolPart(part) && isProviderExecutedToolPartMetadata(part.metadata)) {
      rounds.push({ parts: pending, toolPart: part });
      pending = [];
    } else if (part.type === "text" || part.type === "reasoning") {
      pending.push(part);
    } else {
      remainingParts.push(part);
    }
  }
  return { rounds, remainingParts: [...remainingParts, ...pending] };
}

function toolCallInputFromPart(part: ToolPart): ToolCallInput {
  // 冷恢复与 live 一致：Gemini 签名从 tool part metadata 还原（google-gemini-protocols.md §4.3）。
  const providerReplay = providerReplayFromPartMetadata(part.metadata);
  return {
    id: part.callID,
    input: part.state.input,
    modelCallWrapper: modelCallWrapperFromPart(part),
    name: historyToolNameFromPart(part),
    ...(providerReplay ? { providerReplay } : {}),
  };
}

/** 服务端内置工具的持久化结果：completed 取 output，error 取 error，没有结果按中断收口。 */
function providerToolResultFromPart(part: ToolPart): { output: string; isError: boolean } {
  return {
    output:
      part.state.status === "completed"
        ? part.state.output
        : part.state.status === "error"
          ? part.state.error
          : INTERRUPTED_TOOL_RESULT,
    isError: part.state.status === "error",
  };
}

function modelCallWrapperFromPart(part: ToolPart) {
  const parsed = ModelCallWrapperSchema.safeParse(part.metadata?.modelCallWrapper);
  return parsed.success ? parsed.data : undefined;
}

function historyToolNameFromPart(part: ToolPart): string {
  const providerToolName = part.metadata?.providerToolName;
  // 空字符串在 cold hydration 中曾只能依赖 non-empty ToolPart.tool；
  // 必须按字段存在性恢复原值，不能用 truthy 判断把空名重新覆盖成占位值。
  return providerToolName !== undefined && typeof providerToolName === "string"
    ? providerToolName
    : part.tool;
}
