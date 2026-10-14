import { AuditEventClass, AuditOutcome, buildAuditEvent, type AuditEvent } from "./events.js";
import { createServiceLogger } from "../logger/serviceLogger.js";

/**
 * 把「destructive 工具执行」接入审计日志（FR-4.7 的 `destructive_tool` 类）。
 *
 * 这一类的价值在于事后追责：一次 `rm -rf`、一次 `git reset --hard`、一次写盘覆盖，
 * 出事之后要能回答"谁在哪个会话里、对哪个目标执行了它"。所以 `detail` 里只放
 * **谁（会话/工具调用 id）、对什么（工具名与副作用范围）、结果（成功/失败）**——
 * **不放工具入参**：入参里经常夹带路径、URL、甚至用户内容，而审计文件是长期留存、
 * 供人翻阅与导出的（与 permissionAudit 同一条理由：净化器只按**键名**过滤，
 * 挡不住值里的东西）。
 *
 * 在此之前这一类只有"旧数据导入"一条生产者；真正的 destructive 工具执行没有留痕，
 * 本节补的是**执行**这一侧。
 */

const log = createServiceLogger("services:audit");

export interface DestructiveToolAuditInput {
  /**
   * 工具名（如 `Bash` / `Write`）；这是审计里唯一能说明"做了什么"的字段。
   * 线上终态 fact 里它可选（旧 agent 不带），缺省时整条记录仍要落盘——
   * 只是不写这个字段，而不是编造一个占位名。
   */
  toolName?: string | undefined;
  /** 工具调用 id：与转录、日志、trace 对齐。 */
  toolCallId: string;
  /** 会话 id（审计里的"对象"）。 */
  taskId: string;
  /** 副作用范围（`workspace` / `git` / `system` …）；缺省不写。 */
  sideEffectScope?: string | undefined;
  /** 执行结果：成功 / 失败。取消不算失败（用户自己停的）。 */
  status: "completed" | "error" | "cancelled";
  /** 宿主 run id：把这条与日志/trace 对上。 */
  runId?: string | undefined;
}

export function outcomeForToolStatus(status: DestructiveToolAuditInput["status"]): AuditOutcome {
  if (status === "completed") return AuditOutcome.Succeeded;
  if (status === "cancelled") return AuditOutcome.Cancelled;
  return AuditOutcome.Failed;
}

export function buildDestructiveToolAuditEvent(input: DestructiveToolAuditInput): AuditEvent {
  return buildAuditEvent({
    class: AuditEventClass.DestructiveTool,
    detail: {
      toolCallId: input.toolCallId,
      ...(input.toolName ? { toolName: input.toolName } : {}),
      ...(input.sideEffectScope === undefined ? {} : { sideEffectScope: input.sideEffectScope }),
    },
    outcome: outcomeForToolStatus(input.status),
    target: input.taskId,
    ...(input.runId ? { traceId: input.runId } : {}),
  });
}

/** 未注入 sink 时是 no-op；注入了就写一条，失败只留痕不抛出（审计不该拖垮执行）。 */
export async function recordDestructiveToolAudit(
  appendAudit: ((event: AuditEvent) => Promise<unknown>) | undefined,
  input: DestructiveToolAuditInput,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append destructive tool audit event", error),
): Promise<void> {
  if (!appendAudit) return;
  try {
    await appendAudit(buildDestructiveToolAuditEvent(input));
  } catch (error) {
    onFailure(error);
  }
}
