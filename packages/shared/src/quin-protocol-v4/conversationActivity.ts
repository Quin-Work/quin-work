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

/** 会话活动事实。每个分支都 strict，见文件头注释。 */
export const conversationActivityFactSchema = z.discriminatedUnion("kind", [
  turnStartedFactSchema,
  toolLifecycleFactSchema,
  permissionLifecycleFactSchema,
  turnTerminalFactSchema,
]);

export type ConversationActivityFact = z.infer<typeof conversationActivityFactSchema>;
