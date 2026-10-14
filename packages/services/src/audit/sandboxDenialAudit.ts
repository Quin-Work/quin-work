import type { ConversationTelemetryFact } from "@quin/shared/quin-protocol-v4";
import { AuditEventClass, AuditOutcome, buildAuditEvent, type AuditEvent } from "./events.js";
import { createServiceLogger } from "../logger/serviceLogger.js";

/**
 * 把「沙箱档位拒绝了一次工具调用」接入审计日志（FR-6.9 的 `sandbox_denial` 类）。
 *
 * 这一类在此之前**没有任何生产者**：OS 级沙箱尚不存在（`NOTICE.md` 自认），
 * 而工具级的能力门禁拒绝走的是"权限拒绝"那条路，不会写成沙箱事件。本节补的是
 * FR-6.5 落地后真正会出现的那类拒绝——只读档下声明会写的工具被硬拦。
 *
 * `detail` 只放**谁（会话/工具/调用 id）与为什么会拒（规则号）**：
 * - 不放工具入参：审计文件长期留存且供人翻阅，而入参常夹带路径与用户内容
 *   （与 destructive / permission 两类同一条理由）；
 * - 规则号是**判定事实**（`rule.sandbox.filesystem-read-only`），不是文案——
 *   文案会改，事实不会，审计要能跨版本对齐。
 */

const log = createServiceLogger("services:audit");

export interface SandboxDenialAuditInput {
  /** 触发拒绝的规则号；没有它这条审计就只剩"被拒了"，说服力大打折扣。 */
  ruleId: string;
  /** 被拒的工具名。旧 agent 的 refused 事实可能不带，此时整条记录仍要落盘。 */
  toolName?: string | undefined;
  /** 工具调用 id：与转录、日志、trace 对齐。 */
  toolCallId: string;
  /** 会话 id（审计里的"对象"）。 */
  taskId: string;
  /** 宿主 run id（= 事实里的 turnId）。 */
  runId?: string | undefined;
}

export function buildSandboxDenialAuditEvent(input: SandboxDenialAuditInput): AuditEvent {
  return buildAuditEvent({
    class: AuditEventClass.SandboxDenial,
    detail: {
      ruleId: input.ruleId,
      toolCallId: input.toolCallId,
      ...(input.toolName ? { toolName: input.toolName } : {}),
    },
    outcome: AuditOutcome.Denied,
    target: input.taskId,
    ...(input.runId ? { traceId: input.runId } : {}),
  });
}

/**
 * 线上 telemetry fact → 沙箱拒绝审计输入。
 *
 * 只认 `permission.lifecycle` + `phase: "denied"` + `denialSource: "sandbox"`：
 * `denialSource` 由 agent 侧按规则号命名空间推导（见 contracts 的 `isSandboxRuleId`），
 * 宿主读枚举而不是去匹配文案或前缀——"哪个命名空间算沙箱"只需要在一个地方正确。
 */
export function sandboxDenialAuditInputFromFact(
  fact: ConversationTelemetryFact,
): SandboxDenialAuditInput | undefined {
  if (fact.kind !== "permission.lifecycle") return undefined;
  if (fact.phase !== "denied") return undefined;
  if (fact.denialSource !== "sandbox") return undefined;
  const ruleId = fact.ruleId?.trim();
  if (!ruleId) return undefined;
  return {
    ruleId,
    // 工具名可能缺失（旧 agent 的 denied 事实不带）——缺了也照记，只是不写这个字段。
    ...(fact.toolName ? { toolName: fact.toolName } : {}),
    toolCallId: fact.toolCallId,
    taskId: fact.sessionId,
    ...(fact.turnId ? { runId: fact.turnId } : {}),
  };
}

/** 未注入 sink 时是 no-op；注入了就写一条，失败只留痕不抛出（审计不该拖垮执行）。 */
export async function recordSandboxDenialAudit(
  appendAudit: ((event: AuditEvent) => Promise<unknown>) | undefined,
  input: SandboxDenialAuditInput,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append sandbox denial audit event", error),
): Promise<void> {
  if (!appendAudit) return;
  try {
    await appendAudit(buildSandboxDenialAuditEvent(input));
  } catch (error) {
    onFailure(error);
  }
}
