// context 组成的查询入口：有效的请求组成且模型相同时返回它，否则按所查模型预演。
// 规格：apps/quin-cli/docs/design/v2/model/context-composition.md §3.3。
//
// 预演覆盖（preview.ts）：context 前缀（system 段 + meta user 段，含环境、模型、日期、Git 会话上下文、
// 指令文件、Memory 索引、技能名单）、历史消息与工具 schema，以及请求前公告
// （agent listing → 计划退出 → runtime mode → todo → output style → ToolSearch）——后者与真实请求
// 共用 methods/context-refresh.ts 的 buildRequestAnnouncements，不是另写一份。
//
// 仍 fail-closed（预演里没有，真实请求可能有，只少不多，不伪造估算值）：
// - Memory 更新附件：consumePendingProjectMemoryUpdate 是一次性待消费状态，预演取用会吞掉真实请求该拿的更新；
// - 输入附件（图片/文件/prompt_attachment）、插件 hook 注入、incoming_message 与其它 mid-turn 提醒：
//   依赖本轮真实输入与循环中途事件，草稿阶段不存在；
// - turn 状态决定的工具面差异（toolDisallowlist、闲时/自动化限制、output_token_continuation）：
//   预演按普通用户轮处理（同上游 preview.ts）；
// - 上游把环境 / 模型 / 指令 / Git / 日期 / 技能名单都做成逐请求公告（buildRuntimeContextAnnouncements、
//   collectSkillsListing、previewSessionContextAnnouncement 等），Quin 由 ContextBuilder 一次性烘进
//   context 前缀，真实请求里没有对应条目，所以不预演——前缀本身按所查模型重建，与真实首个请求同源。
//
// 已知偏差（只影响 reminders 类别的分量，不影响条目本身）：支持 mid-conversation system 的模型只有
// 在历史里有真实用户消息时才把请求前提醒并进 system 段；草稿阶段那条消息还不存在，提醒仍按带
// wrapper 的 user 消息投影，因此 reminders 会略大于真实首个请求（来源条目集合一致）。
import { traceContextToLogContext } from "../deps.js";
import type { ModelSelection, TraceContext } from "../deps.js";
import type { AgentRuntimeInternal } from "../internal.js";
import { createRuntimeModel } from "../methods/runtime-model.js";
import { toContextCompositionCategories, type ContextCompositionBreakdown } from "./classifier.js";
import { previewContextComposition } from "./preview.js";
import {
  compositionModelOf,
  recordedRequestComposition,
  type ContextCompositionMeasurement,
} from "./state.js";

export interface ContextCompositionQuery {
  /** 完整模型选择；省略时用会话当前模型。 */
  modelSelection?: ModelSelection;
  traceContext?: TraceContext;
}

/** 公开方法：查询组成。有效的请求组成且模型相同时返回它，否则按所查模型预演。 */
export async function getContextComposition(
  this: AgentRuntimeInternal,
  input: ContextCompositionQuery = {},
): Promise<ContextCompositionMeasurement | null> {
  if (this.shuttingDown) return null;
  const selection = input.modelSelection ?? this.getSessionModelSelection();
  // 草稿还没选模型、查询也没给：没有可预演的请求。
  if (!selection) return null;
  const request = recordedRequestComposition(this);
  if (
    request &&
    !request.superseded &&
    request.model.providerId === selection.providerId &&
    request.model.modelId === selection.modelId
  ) {
    return buildContextCompositionMeasurement({
      phase: "request",
      measuredAt: request.measuredAt,
      model: request.model,
      breakdown: request.breakdown,
      ...(request.providerInputTokens !== undefined
        ? { providerInputTokens: request.providerInputTokens }
        : {}),
      ...(request.providerContextTokens !== undefined
        ? { providerContextTokens: request.providerContextTokens }
        : {}),
    });
  }
  const model = createRuntimeModel(this, { selection });
  const traceContext = input.traceContext ?? this.rootTraceContext;
  const breakdown = await previewContextComposition(this, { model, traceContext });
  this.logger?.debug("Context composition previewed", {
    ...traceContextToLogContext(traceContext),
    event: "context_composition.previewed",
    module: "core.runtime",
    modelId: String(model.modelId),
    providerId: String(model.providerId),
  });
  return buildContextCompositionMeasurement({
    phase: "draft-preview",
    // 与 recordRequestContextComposition 同一口径：measuredAt 只是观测时间戳，用墙上时钟，
    // 不消耗 runtime.now() 这个可注入的逻辑时钟。
    measuredAt: Date.now(),
    model: compositionModelOf(model),
    breakdown,
  });
}

export function buildContextCompositionMeasurement(input: {
  phase: ContextCompositionMeasurement["phase"];
  measuredAt: number;
  model: ContextCompositionMeasurement["model"];
  breakdown: ContextCompositionBreakdown;
  providerInputTokens?: number;
  providerContextTokens?: number;
}): ContextCompositionMeasurement {
  const categories = toContextCompositionCategories(input.breakdown);
  const estimatedTokens = categories.reduce((sum, category) => sum + category.tokens, 0);
  const contextWindow = input.model.contextWindow;
  return {
    phase: input.phase,
    measuredAt: input.measuredAt,
    model: input.model,
    tokenMethod: "estimated",
    estimatedTokens,
    ...(input.phase === "request" && input.providerInputTokens !== undefined
      ? { providerInputTokens: input.providerInputTokens }
      : {}),
    ...(input.phase === "request" && input.providerContextTokens !== undefined
      ? { providerContextTokens: input.providerContextTokens }
      : {}),
    freeTokens: contextWindow === null ? null : Math.max(0, contextWindow - estimatedTokens),
    categories,
  };
}
