import type { ConversationActivityFact } from "@quin/shared/quin-protocol-v4";
import type { DestructiveToolAuditInput } from "./destructiveToolAudit.js";

/**
 * 会话活动事实 → destructive 审计输入（FR-4.7 的 `destructive_tool` 类）。
 *
 * 为什么在 host 而不是 UI：事实的 emitter 只在有 renderer 订阅时才送达，而审计要求
 * "用户没开着会话也要留痕"。所以 host 在分发点无条件观察每条已校验事实，本函数负责判定
 * **这条事实算不算一次需要留痕的破坏性执行**。
 *
 * 只认终态（`completed` / `failed`）：
 *   - `scheduled` / `started` / `progress` 都还没有结果，此刻落审计会把"执行次数"虚增，
 *     而且用户在其间取消会留下一条永远无法收敛的记录；
 *   - 事实的 phase 枚举里**没有 cancelled**（取消在 CLI 侧收敛为 failed 或不再上送终态），
 *     所以 `DestructiveToolAuditInput` 的 cancelled 分支不会被事实命中，这里不硬凑。
 *
 * 只认 `destructive === true`：该字段只在 true 时上送，缺省（含旧 agent）视为非破坏性——
 * 这是有意的保守选择，宁可不记也不要把每条 `Read` 都写成破坏性执行。
 */
export function destructiveToolAuditInputFromFact(
  fact: ConversationActivityFact,
): DestructiveToolAuditInput | undefined {
  if (fact.kind !== "tool.lifecycle") return undefined;
  if (fact.phase !== "completed" && fact.phase !== "failed") return undefined;
  if (fact.destructive !== true) return undefined;

  const toolName = fact.toolName?.trim();
  return {
    // 旧 agent 的终态事实可能不带工具名：此时既不丢这条记录，也不编造占位名。
    ...(toolName ? { toolName } : {}),
    toolCallId: fact.toolCallId,
    taskId: fact.sessionId,
    status: fact.phase === "completed" ? "completed" : "error",
    // 事实没有独立的宿主 run id；一个 turn 就是一次宿主 run，用它对齐日志/trace。
    ...(fact.turnId ? { runId: fact.turnId } : {}),
  };
}
