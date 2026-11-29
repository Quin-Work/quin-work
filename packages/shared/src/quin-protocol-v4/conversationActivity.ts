import { z } from "zod";
import { timestampSchema } from "./core.js";

/**
 * 会话活动事实（ConversationActivityFact）：CLI 进程 → 本机 Host 进程的进程间事实流，
 * 经 v4 通知 `v4/activity/event` 单向送达。它**只在本机两个进程之间流转，不对外上报**。
 *
 * 因此这里只保留**本地功能真正读取**的字段，消费方一共三处：
 *   - `turn.started` / `turn.terminal` → 运行中任务计数（Host 暴露给 UI 的本地状态）；
 *   - `tool.lifecycle`（终态 + `destructive`）→ 破坏性工具审计（本地审计文件）；
 *   - `permission.lifecycle`（`denied` + `denialSource`）→ 沙箱拒绝审计（本地审计文件）。
 *
 * 工具执行性能（`totalMs` / `commandHash` / `fsReadMs` …）、provider 主机名、埋点归因
 * 等纯分析字段**一律不进 schema**：每个分支都 strict，多带一个字段即整条事实被丢弃，
 * 这样"某个 runtime 新字段顺手穿透到下游"不可能悄悄发生。
 */

const factBaseFields = {
  version: z.literal(1),
  eventId: z.string().min(1),
  eventSeq: z.number().int().nonnegative(),
  occurredAt: timestampSchema,
  sessionId: z.string().min(1),
  turnId: z.string().min(1).optional(),
} as const;

/** 一轮开始。只带轮次身份：运行中任务计数按 `sessionId` 增计数。 */
const turnStartedFactSchema = z
  .object({
    ...factBaseFields,
    kind: z.literal("turn.started"),
  })
  .strict();

/**
 * 工具调用生命周期。`destructive` 只在**确实为 true** 时在场（false 是默认值，省带宽；
 * 早于该字段的 agent 不带它），破坏性工具审计按"终态 + `destructive === true`"判定。
 */
const toolLifecycleFactSchema = z
  .object({
    ...factBaseFields,
    kind: z.literal("tool.lifecycle"),
    phase: z.enum(["scheduled", "started", "progress", "completed", "failed"]),
    toolCallId: z.string().min(1),
    toolName: z.string().optional(),
    destructive: z.boolean().optional(),
  })
  .strict();

const permissionLifecycleFactSchema = z
  .object({
    ...factBaseFields,
    kind: z.literal("permission.lifecycle"),
    phase: z.enum(["requested", "resolved", "denied"]),
    toolCallId: z.string().min(1),
    toolName: z.string().optional(),
    /**
     * 拒绝的规则号（如 `rule.sandbox.filesystem-read-only`）。只在 `phase: "denied"` 上出现。
     * 宿主用它决定这条拒绝要不要写 `sandbox_denial` 审计——**不解析文案**。
     */
    ruleId: z.string().min(1).optional(),
    /**
     * 拒绝的来源分类。agent 侧由规则号命名空间推导，宿主据它落审计：
     * 把"哪个命名空间算沙箱"这个知识留在产出方一处，宿主读枚举而不是字符串前缀。
     * 只在 `phase: "denied"` 且能分类时出现。
     */
    denialSource: z.enum(["sandbox"]).optional(),
  })
  .strict();

/** 一轮结束。运行中任务计数按 `sessionId` 减计数。 */
const turnTerminalFactSchema = z
  .object({
    ...factBaseFields,
    kind: z.literal("turn.terminal"),
    status: z.enum(["success", "interrupted", "failed"]),
  })
  .strict();

/**
 * 模型请求状态：扩展进程据此把流式 chunk 归到具体请求（`stream.chunk` 不带 requestId），
 * 并在重试时把已累计的字符数与首 chunk 时间作废（docs/plugins/extension-host.md §10）。
 *
 * 只带生成速率需要的身份与状态；`stream_stalled` 一类诊断状态不读，故不进词表。
 */
const modelRequestStatusFactSchema = z
  .object({
    ...factBaseFields,
    kind: z.literal("model.request.status"),
    requestId: z.string().min(1),
    status: z.enum([
      "model_request_started",
      "model_request_completed",
      "model_request_failed",
      "model_retry_scheduled",
    ]),
    providerId: z.string(),
    modelId: z.string(),
    /** 请求用途：main_turn / session_title / compact / subagent …；只有 main_turn 参与速率聚合。 */
    querySource: z.string().optional(),
  })
  .strict();

/** 流式增量：只带字符数，不带正文。`parentToolCallId` 在场表示来自子代理，不参与主轮速率。 */
const streamChunkFactSchema = z
  .object({
    ...factBaseFields,
    kind: z.literal("stream.chunk"),
    chunkLength: z.number().int().nonnegative(),
    parentToolCallId: z.string().min(1).optional(),
  })
  .strict();

/** 会话活动事实。每个分支都 strict，见文件头注释。 */
export const conversationActivityFactSchema = z.discriminatedUnion("kind", [
  turnStartedFactSchema,
  toolLifecycleFactSchema,
  permissionLifecycleFactSchema,
  turnTerminalFactSchema,
  modelRequestStatusFactSchema,
  streamChunkFactSchema,
]);

export type ConversationActivityFact = z.infer<typeof conversationActivityFactSchema>;

/**
 * 模型请求指标（独立通知，不进上面的 union）：一次成功完成的模型请求的耗时与服务商 usage，
 * 供扩展进程计算生成速率（docs/plugins/extension-host.md §10）。
 *
 * 与活动事实同属本机进程间数据，不带正文、header、URL 或 finish reason。走独立通知而不是加进
 * union，是因为 union 每个分支都 strict：旧 App 解析到未知 kind 会丢掉整条事实；独立通知对
 * 旧 App 只是"不认识的方法，忽略"。
 */
export const modelRequestMetricsFactSchema = z
  .object({
    ...factBaseFields,
    kind: z.literal("model.request.metrics"),
    requestId: z.string().min(1),
    providerId: z.string(),
    modelId: z.string(),
    /** 请求用途：main_turn / session_title / compact / subagent …，来自请求 trace 属性。 */
    querySource: z.string().optional(),
    queryId: z.string().min(1).optional(),
    durationMs: z.number().nonnegative(),
    timeToFirstContentMs: z.number().nonnegative().optional(),
    inputTokens: z.number().nonnegative().optional(),
    outputTokens: z.number().nonnegative().optional(),
    reasoningTokens: z.number().nonnegative().optional(),
    cacheReadTokens: z.number().nonnegative().optional(),
    cacheWriteTokens: z.number().nonnegative().optional(),
    totalTokens: z.number().nonnegative().optional(),
  })
  .strict();
export type ModelRequestMetricsFact = z.infer<typeof modelRequestMetricsFactSchema>;
