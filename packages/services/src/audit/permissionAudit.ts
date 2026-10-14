import { AuditEventClass, AuditOutcome, buildAuditEvent, type AuditEvent } from "./events.js";
import { createServiceLogger } from "../logger/serviceLogger.js";

/**
 * 把「工具审批」的决定接入审计日志（FR-4.7 的 `permission_grant` 类）。
 *
 * 为什么是**决定**而不是请求：PRD 1039 行那一类的名字就是"权限授予"，而授予发生在
 * 用户（或自动策略）作答的那一刻。请求侧只说明"有人被问过"，决定侧才说明"谁放行了什么"——
 * 审计要回答的是后者。同一份日志里两类都写会让"授予次数"这类聚合失真。
 *
 * `detail` 只放**决定本身**与选项 id：`response.reason` 与 `response.modifiedInput`
 * 都是调用方给的自由文本/结构化输入，可能夹带路径或用户内容，而审计文件是长期留存、
 * 供人翻阅的。净化器只按**键名**过滤，挡不住值里的东西，所以这里干脆不带。
 */

const log = createServiceLogger("services:audit");

/** 决定 → 审计结果的映射；`modify`/`escalate` 都是"放行但换了形态"，不是拒绝。 */
export function outcomeForPermissionDecision(
  decision: "allow" | "deny" | "escalate" | "modify",
): AuditOutcome {
  return decision === "deny" ? AuditOutcome.Denied : AuditOutcome.Allowed;
}

export interface PermissionAuditInput {
  decision: "allow" | "deny" | "escalate" | "modify";
  /** 回执选项 id：UI 上是"允许一次 / 总是允许 / 拒绝"这类具体选项。 */
  optionId: string;
  /** host run id：把这条决定与日志/trace 对上。 */
  runId?: string | undefined;
  /** 被作用对象：会话 id。 */
  taskId: string;
}

export function buildPermissionAuditEvent(input: PermissionAuditInput): AuditEvent {
  return buildAuditEvent({
    class: AuditEventClass.PermissionGrant,
    detail: { decision: input.decision, optionId: input.optionId },
    outcome: outcomeForPermissionDecision(input.decision),
    target: input.taskId,
    ...(input.runId ? { traceId: input.runId } : {}),
  });
}

/** 未注入 sink 时是 no-op；注入了就写一条，失败只留痕不抛出。 */
export async function recordPermissionAudit(
  appendAudit: ((event: AuditEvent) => Promise<unknown>) | undefined,
  input: PermissionAuditInput,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append permission audit event", error),
): Promise<void> {
  if (!appendAudit) return;
  try {
    await appendAudit(buildPermissionAuditEvent(input));
  } catch (error) {
    onFailure(error);
  }
}
