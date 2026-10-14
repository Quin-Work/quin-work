// ============================================================
// 视频生成的后台停止分支（runtime.stopBackgroundTask 的 local_video_generation 分派）
// ============================================================
//
// 与 background-stop-dynamic-workflow.ts 同构，是**唯一一条取消路径**的末端：
//   1. GUI：v4 `cancelBackgroundWork {workId}` → `app.cancelBackgroundTask`
//      → `runtime.cancelBackgroundTask` → `runtime.stopBackgroundTask`（lenient）
//   2. 模型：`TaskStop` 工具 → `backgroundTaskControlPort.stopBackgroundTask`
//      （runtime-tools.ts 把它绑定到同一个 `runtime.stopBackgroundTask`，strict: true）
// 两者只在 strict 上不同（strict 让已终结的任务返回 not_running 而不是宽松的成功）。
//
// 端口侧 aborts 的就是交给 provider 客户端的那个信号：轮询下一拍立刻停，不再占额度——
// 这正是 FR-15.6 要保住的那条语义（"工具已取消但后台还在烧额度"是缺陷，不是行为）。
//
// 单独成模块是为了限制 background.ts 的规模：那边只留一个 import 与一行分派。

import type { AgentRuntimeInternal } from "../internal.js";
import type {
  RuntimeBackgroundStopInitiator,
  RuntimeBackgroundStopResult,
  TypedRuntimeBackgroundStopTarget,
} from "./background-stop-types.js";

export async function stopVideoGenerationBackgroundTask(
  this: AgentRuntimeInternal,
  target: TypedRuntimeBackgroundStopTarget,
  unsupported: (target: TypedRuntimeBackgroundStopTarget) => RuntimeBackgroundStopResult,
  initiator?: RuntimeBackgroundStopInitiator,
): Promise<RuntimeBackgroundStopResult> {
  const port = this.videoGenerationPort;
  if (!port || typeof port.cancelTask !== "function") {
    // 宿主没接后台面（只有同步 generate）：没有可取消的任务，如实回能力不支持。
    return unsupported(target);
  }
  // 先记「是谁停的」再 abort：终态通知是稍后由 waiter 结算时铸造的，registry 条目是两者之间
  // 唯一的共享状态（与 dwf 分支同款，写在 abort 之前）。
  if (initiator !== undefined && target.registryTask !== undefined) {
    this.runtimeTaskRegistry.update(target.taskId, (current) => ({
      ...current,
      stopInitiator: initiator,
    }));
  }
  const snapshot = await port.cancelTask(target.taskId);
  if (!snapshot) {
    return {
      ok: false,
      reason: "background_task_not_found",
      status: "lost",
      taskId: target.taskId,
      type: "local_video_generation",
    };
  }
  return {
    ok: true,
    // 端口只回四个状态；`running` 不可能出现在这里（cancelTask 先落终态再 abort），
    // 真出现也按"已停下"报告——调用方已经在取消路径上，不该被告知"还在跑"。
    status: snapshot.status === "running" ? "cancelled" : snapshot.status,
    taskId: target.taskId,
    type: "local_video_generation",
  };
}
