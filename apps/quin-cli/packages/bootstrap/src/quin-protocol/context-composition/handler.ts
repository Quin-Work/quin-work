// v4/conversation/contextComposition 的 CLI 侧处理。规格：apps/quin-cli/docs/design/v2/model/context-composition.md §3.3。
//
// existing-only：会话不在内存时回 null，不为查询冷启动或恢复会话。
// 修订号在测量之前读：测量期间又有变化时，后到的通知带更大的修订号，消费方据此丢弃旧结果。
//
// Quin 差异：测量能力仍按上游签名声明成可选，缺席时回 `{ composition: null }`（fail-closed，
// 不伪造估算值）。core 的 AgentRuntime 已实现该方法：有同模型的历史请求就用它，否则按所查模型
// 给草稿预演（覆盖范围与仍然 fail-closed 的部分见 core 的 runtime/context-composition/query.ts）。
import type { ModelSelection, TraceContext } from "@quin/contracts";
import {
  v4ConversationContextCompositionParamsSchema,
  v4ConversationContextCompositionResultSchema,
  type ContextComposition,
  type V4ConversationContextCompositionResult,
} from "@quin/shared/quin-protocol-v4";
import { parseParams, type QuinProtocolAgentServerContext } from "../server-types.js";
import { getContextCompositionTracker } from "./tracker.js";

/** 测量结果：除 sessionId / revision 之外的组成事实（修订号由 tracker 拥有）。 */
export type ContextCompositionMeasurement = Omit<ContextComposition, "sessionId" | "revision">;

/**
 * runtime 侧的组成测量入口（上游 `AgentRuntime.getContextComposition`）。
 * 未实现时返回 null，与「没有可用模型」同义。
 */
export interface ContextCompositionRuntimeCapability {
  getContextComposition?(input: {
    modelSelection?: ModelSelection;
    traceContext: TraceContext;
  }): Promise<ContextCompositionMeasurement | null>;
}

export async function getConversationContextComposition(
  context: Pick<
    QuinProtocolAgentServerContext,
    "contextCompositionTracker" | "notify" | "sessions"
  >,
  rawParams: unknown,
): Promise<V4ConversationContextCompositionResult> {
  const params = parseParams(v4ConversationContextCompositionParamsSchema, rawParams);
  const record = context.sessions.get(params.sessionId);
  if (!record) return { composition: null };
  const revision = getContextCompositionTracker(context).revision(params.sessionId);
  const capability = record.app.runtime as Partial<ContextCompositionRuntimeCapability>;
  if (typeof capability.getContextComposition !== "function") return { composition: null };
  const measurement = await capability.getContextComposition({
    ...(params.modelSelection ? { modelSelection: params.modelSelection } : {}),
    traceContext: record.traceContext,
  });
  return v4ConversationContextCompositionResultSchema.parse({
    composition: measurement ? { sessionId: params.sessionId, revision, ...measurement } : null,
  });
}
