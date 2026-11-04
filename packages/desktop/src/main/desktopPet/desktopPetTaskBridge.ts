import { sanitizePetTask, type PetTask } from "@quin/shared";

/** 用户关闭某条任务后，30 分钟内不再被同一份快照重新拉起。 */
export const DISMISS_TTL_MS = 30 * 60_000;

/**
 * 主进程侧的任务聚合状态。
 *
 * 每个 sender（主窗口 webContents.id）维护自己的快照桶：同一 threadId 可能被多个窗口
 * 同时报告，某窗口清空时不能误删其他窗口仍在报告的任务。
 */
export interface TaskBridgeState {
  /** 所有 sender 桶合并后的任务；供状态广播与气泡渲染读取。 */
  tasks: PetTask[];
  tasksBySender: Map<number, Map<string, PetTask>>;
  /** 全局单调递增的上报序号；合并时旧快照不能覆盖新状态。 */
  nextReportSeq: number;
  /** 每个 sender 最近一次上报快照的序号；用于判定快照新鲜度。 */
  reportSeqBySender: Map<number, number>;
  /** 被关闭的任务：记录关闭时刻与当时的任务状态，供 TTL 内过滤与状态变化后重新出现。 */
  dismissed: Map<string, { at: number; status: PetTask["status"] }>;
  /**
   * 完成边沿时刻：threadId → 首次观察到 completed 的时间戳。
   * 气泡据此在完成后保留约 1.5s 的完成态；非 completed 或任务消失时清理。
   */
  completedAt: Map<string, number>;
  completionToken: number;
  /** 错误边沿 token：错误任务数从 0 变为 >0 时递增。 */
  errorToken: number;
}

export function createTaskBridgeState(): TaskBridgeState {
  return {
    tasks: [],
    tasksBySender: new Map(),
    nextReportSeq: 0,
    reportSeqBySender: new Map(),
    dismissed: new Map(),
    completedAt: new Map(),
    completionToken: 0,
    errorToken: 0,
  };
}

/** 状态排序即任务气泡顺序：attention → error → running → completed。 */
const TASK_STATUS_RANK: Record<PetTask["status"], number> = {
  attention: 0,
  error: 1,
  running: 2,
  completed: 3,
};

function pruneExpiredDismissals(state: TaskBridgeState, now: number): void {
  for (const [threadId, dismissed] of state.dismissed) {
    if (now - dismissed.at >= DISMISS_TTL_MS) state.dismissed.delete(threadId);
  }
}

/**
 * 合并所有 sender 桶：threadId 去重（最近上报的 sender 覆盖先前的），再按状态排序。
 *
 * 遍历顺序按 sender 的上报序号升序，保证后上报的快照最后落盘；
 * Map 的插入顺序只是 sender 首次出现顺序，不能代表快照的新鲜度。
 */
function collapseSenderTasks(state: TaskBridgeState): PetTask[] {
  const nextByThread = new Map<string, { task: PetTask; senderId: number }>();
  const senders = Array.from(state.tasksBySender.entries()).sort(
    ([left], [right]) =>
      (state.reportSeqBySender.get(left) ?? 0) - (state.reportSeqBySender.get(right) ?? 0),
  );
  for (const [senderId, senderTasks] of senders) {
    for (const [threadId, task] of senderTasks) {
      nextByThread.set(threadId, { task, senderId });
    }
  }
  return Array.from(nextByThread.values())
    .sort((left, right) => {
      const rank = TASK_STATUS_RANK[left.task.status] - TASK_STATUS_RANK[right.task.status];
      if (rank !== 0) return rank;
      // 同一状态内按 sender 最近上报序号倒序：越新鲜的任务越靠前。
      return (
        (state.reportSeqBySender.get(right.senderId) ?? 0) -
        (state.reportSeqBySender.get(left.senderId) ?? 0)
      );
    })
    .map((entry) => entry.task);
}

/** 清理已完成边沿记录：任务已不在聚合结果中时不再保留时间戳。 */
function pruneCompletedMarks(state: TaskBridgeState, tasks: readonly PetTask[]): void {
  if (state.completedAt.size === 0) return;
  const alive = new Set(tasks.map((task) => task.threadId));
  for (const threadId of state.completedAt.keys()) {
    if (!alive.has(threadId)) state.completedAt.delete(threadId);
  }
}

/**
 * 移除某个 sender（主窗口 webContents.id）的任务桶，并重算聚合任务。
 *
 * 窗口销毁后调用，避免已关闭窗口的任务继续驱动宠物动画与气泡；
 * sender 不存在时返回 false，聚合任务保持不变。
 */
export function removeTaskSender(state: TaskBridgeState, senderId: number): boolean {
  const removed = state.tasksBySender.delete(senderId);
  if (!removed) return false;
  state.reportSeqBySender.delete(senderId);
  state.tasks = collapseSenderTasks(state);
  pruneCompletedMarks(state, state.tasks);
  return true;
}

/**
 * 找到最近上报某条任务的 sender，用于把气泡交互动作路由回正确的窗口。
 * 同一 threadId 可能被多个窗口同时报告，必须选择上报序号最大的那个。
 */
export function resolveTaskSender(
  state: TaskBridgeState,
  threadId: string,
): number | undefined {
  let resolved: number | undefined;
  let resolvedSeq = Number.NEGATIVE_INFINITY;
  for (const [senderId, senderTasks] of state.tasksBySender) {
    if (!senderTasks.has(threadId)) continue;
    const seq = state.reportSeqBySender.get(senderId) ?? 0;
    if (seq >= resolvedSeq) {
      resolved = senderId;
      resolvedSeq = seq;
    }
  }
  return resolved;
}

/**
 * 合并某个窗口上报的任务快照。
 *
 * 语义：
 * - 每个 sender 只替换自己的桶，其他窗口的快照不受影响；
 * - 同一 threadId 出现在多个窗口时，后遍历的 sender 覆盖；
 * - dismiss TTL 内的任务忽略，防止关闭后又被快照拉起；
 * - 任意状态（含 attention/error）→ completed 的边沿累加 completionToken，
 *   供宠物播放完成礼花；连续上报 completed 不重复计数；
 * - 错误任务数从 0 变为 >0 的边沿累加 errorToken，供宠物播放一次失败动画。
 */
export function mergeTaskSnapshot(
  state: TaskBridgeState,
  senderWebContentsId: number,
  incoming: readonly unknown[],
): {
  tasks: PetTask[];
  completionToken: number;
  errorToken: number;
  attentionCount: number;
  errorCount: number;
} {
  const now = Date.now();
  // 先记录上报序号：后续合并按它决定哪个 sender 的快照更新。
  state.nextReportSeq += 1;
  state.reportSeqBySender.set(senderWebContentsId, state.nextReportSeq);
  pruneExpiredDismissals(state, now);

  const incomingByThread = new Map<string, PetTask>();
  for (const raw of incoming) {
    const task = sanitizePetTask(raw);
    if (!task) continue;
    const dismissed = state.dismissed.get(task.threadId);
    if (dismissed) {
      if (now - dismissed.at >= DISMISS_TTL_MS) {
        state.dismissed.delete(task.threadId);
      } else if (dismissed.status === task.status) {
        continue;
      } else {
        // 任务状态发生变化（重新 running/attention/error/completed），允许再次出现。
        state.dismissed.delete(task.threadId);
      }
    }
    // 同一快照内重复 threadId 时以最后一行为准。
    incomingByThread.set(task.threadId, task);
  }
  // 清空快照只清空该 sender 的桶；其他 sender 仍在报告的任务会在合并后保留。
  state.tasksBySender.set(senderWebContentsId, incomingByThread);

  const previousStatuses = new Map(state.tasks.map((task) => [task.threadId, task.status]));
  const previousErrorCount = errorCount(state.tasks);
  const next = collapseSenderTasks(state);

  for (const task of next) {
    const previousStatus = previousStatuses.get(task.threadId);
    // 状态仍在推进：清掉旧的 dismiss 记录，避免下一次重新出现时被误拦。
    if (previousStatus !== undefined && previousStatus !== task.status) {
      state.dismissed.delete(task.threadId);
    }
  }
  // 首次出现的 completed 只是历史快照，不算完成边沿（必须有过非 completed 的前态）。
  const completed = next.some(
    (task) =>
      previousStatuses.get(task.threadId) !== undefined &&
      previousStatuses.get(task.threadId) !== "completed" &&
      task.status === "completed",
  );
  state.tasks = next;
  // 记录完成边沿时刻：只在「非 completed → completed」时打时间戳；持续上报 completed
  // 不重置，保证气泡的 1.5s 完成态从第一次完成时开始计时。回到其他状态则清除。
  for (const task of next) {
    const previousStatus = previousStatuses.get(task.threadId);
    if (task.status === "completed") {
      if (
        previousStatus !== undefined &&
        previousStatus !== "completed" &&
        !state.completedAt.has(task.threadId)
      ) {
        state.completedAt.set(task.threadId, now);
      }
    } else {
      state.completedAt.delete(task.threadId);
    }
  }
  pruneCompletedMarks(state, next);
  if (completed) state.completionToken += 1;
  const nextErrorCount = errorCount(next);
  // 只在「错误数量 0 → >0」的边沿递增，持续错误不会反复播放失败动画。
  if (previousErrorCount === 0 && nextErrorCount > 0) state.errorToken += 1;
  return {
    tasks: next,
    completionToken: state.completionToken,
    errorToken: state.errorToken,
    attentionCount: attentionCount(next),
    errorCount: nextErrorCount,
  };
}

/**
 * 用户从气泡关闭任务：记录当前状态后立即移出所有 sender 的桶。
 * TTL 内同状态快照会被过滤；任务状态发生变化时允许重新出现。
 */
export function dismissTask(state: TaskBridgeState, threadId: string): void {
  const task = state.tasks.find((candidate) => candidate.threadId === threadId);
  if (task) {
    state.dismissed.set(threadId, { at: Date.now(), status: task.status });
  }
  state.completedAt.delete(threadId);
  for (const senderTasks of state.tasksBySender.values()) {
    senderTasks.delete(threadId);
  }
  state.tasks = collapseSenderTasks(state);
}

/** 宠物进入任务动画的条件：只统计真正在运行的任务（attention/error 不计入）。 */
export function runningCount(tasks: readonly PetTask[]): number {
  return tasks.filter((task) => task.status === "running").length;
}

/** 需要用户处理的会话数（权限/提问）：渲染层据此循环 waiting。 */
export function attentionCount(tasks: readonly PetTask[]): number {
  return tasks.filter((task) => task.status === "attention").length;
}

/** 失败任务数：用于判定错误边沿，不直接驱动动画。 */
export function errorCount(tasks: readonly PetTask[]): number {
  return tasks.filter((task) => task.status === "error").length;
}
