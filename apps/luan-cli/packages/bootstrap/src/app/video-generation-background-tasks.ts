// ============================================================
// 后台视频任务表：进度 / 等待 / 取消（PRD-Luan-Work.md FR-15.6）
// ============================================================
// 端口回答"这次生成跑成什么样"，这张表回答"这个任务现在跑到哪一步"。分成两个文件是因为
// 前者是 provider 语义（路由、载荷、计费），后者是任务生命周期（句柄、进度、取消），
// 两者的读者也不同：前者被 generate() 用，后者被后台追踪器与 TaskStop 用。
//
// 形状照抄后台 Bash 的任务记录（adapters/src/exec/node-execution-adapter-lifecycle.ts）：
// 一条记录一个 AbortController、一个 completion promise、一个**先到先得**的终态。
// 取消要真的传下去——abort 的就是交给 provider 客户端的那个信号，轮询下一拍立刻停。

import type {
  VideoGenerationOutcome,
  VideoGenerationTaskSnapshot,
  VideoGenerationTaskStatus,
} from "@luan/contracts";

/** 出片任务的 id 前缀，与后台 Bash 的 `exec_` 同款：一眼能看出是哪种后台任务。 */
const VIDEO_TASK_ID_PREFIX = "video_";

const PROGRESS_COMMITTED = "已提交";
const PROGRESS_CANCELLED = "已取消，已停止轮询 provider";

interface VideoGenerationTaskRecord {
  controller: AbortController;
  completion: Promise<void>;
  completedAt?: Date;
  error?: string;
  outcome?: VideoGenerationOutcome;
  progress?: string;
  startedAt: Date;
  startedAtMs: number;
  /** 终态只有一个，且**先到先得**：取消后的迟到结算不改写"被用户停掉"这个事实。 */
  status: VideoGenerationTaskStatus;
  taskId: string;
}

export interface VideoGenerationBackgroundTasks {
  cancel(taskId: string): VideoGenerationTaskSnapshot | undefined;
  get(taskId: string): VideoGenerationTaskSnapshot | undefined;
  /** 登记一个已在飞的后台生成，回它的 taskId（≡ 后台任务 id ≡ cancel 的入参）。 */
  start(run: (signal: AbortSignal) => Promise<VideoGenerationOutcome>): string;
  wait(
    taskId: string,
    options?: { signal?: AbortSignal },
  ): Promise<VideoGenerationTaskSnapshot | undefined>;
}

/**
 * 记录**不设淘汰**：与后台 Bash 的任务表同款（会话内数量级是"用户按了几次生成"），
 * 而 TaskOutput 的终态读取只依赖 runtime task registry 里那份快照，不依赖这张表。
 */
export function createVideoGenerationBackgroundTasks(
  now: () => number = Date.now,
): VideoGenerationBackgroundTasks {
  const records = new Map<string, VideoGenerationTaskRecord>();

  const settle = (record: VideoGenerationTaskRecord, outcome: VideoGenerationOutcome): void => {
    if (isTerminal(record)) return;
    record.outcome = outcome;
    record.completedAt = new Date(now());
    if (outcome.ok) {
      record.progress = `完成：已生成 ${outcome.videos.length} 段视频`;
      record.status = "completed";
      return;
    }
    // 取消是**用户的决定**，不是 provider 失败：abort 之后迟到的那条失败文案不算数。
    if (record.controller.signal.aborted) {
      finishCancelled(record);
      return;
    }
    record.error = outcome.message;
    record.progress = `失败：${outcome.message}`;
    record.status = "failed";
  };

  const settleError = (record: VideoGenerationTaskRecord, error: unknown): void => {
    if (isTerminal(record)) return;
    record.completedAt = new Date(now());
    if (record.controller.signal.aborted) {
      finishCancelled(record);
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    record.error = message;
    record.progress = `失败：${message}`;
    record.status = "failed";
  };

  const finishCancelled = (record: VideoGenerationTaskRecord): void => {
    record.completedAt ??= new Date(now());
    record.error = PROGRESS_CANCELLED;
    record.progress = PROGRESS_CANCELLED;
    record.status = "cancelled";
  };

  const snapshot = (record: VideoGenerationTaskRecord): VideoGenerationTaskSnapshot => ({
    taskId: record.taskId,
    status: record.status,
    progress: record.progress ?? runningProgress(record, now()),
    startedAt: record.startedAt,
    ...(record.completedAt === undefined ? {} : { completedAt: record.completedAt }),
    ...(record.outcome === undefined ? {} : { outcome: record.outcome }),
    ...(record.error === undefined ? {} : { error: record.error }),
  });

  return {
    start(run) {
      const taskId = `${VIDEO_TASK_ID_PREFIX}${crypto.randomUUID()}`;
      const startedAtMs = now();
      const controller = new AbortController();
      let finish!: () => void;
      const completion = new Promise<void>((resolve) => {
        finish = resolve;
      });
      const record: VideoGenerationTaskRecord = {
        controller,
        completion,
        startedAt: new Date(startedAtMs),
        startedAtMs,
        status: "running",
        taskId,
      };
      records.set(taskId, record);
      void run(controller.signal)
        .then(
          (outcome) => settle(record, outcome),
          (error: unknown) => settleError(record, error),
        )
        .finally(finish);
      return taskId;
    },
    get(taskId) {
      const record = records.get(taskId);
      return record ? snapshot(record) : undefined;
    },
    async wait(taskId, options = {}) {
      const record = records.get(taskId);
      if (!record) return undefined;
      if (isTerminal(record)) return snapshot(record);
      // 中断的是**等待**，不是任务：`signal` 在这里只让调用方早点拿回当前快照
      //（与后台 Bash 的 waitForBackgroundTask 同款：清理监听、不 abort 任务）。
      return await new Promise<VideoGenerationTaskSnapshot>((resolve) => {
        const signal = options.signal;
        const done = () => resolve(snapshot(record));
        const abort = () => done();
        if (signal?.aborted) {
          done();
          return;
        }
        signal?.addEventListener("abort", abort, { once: true });
        void record.completion.then(() => {
          signal?.removeEventListener("abort", abort);
          done();
        });
      });
    },
    cancel(taskId) {
      const record = records.get(taskId);
      if (!record) return undefined;
      if (!isTerminal(record)) {
        // 先落状态再 abort：abort 之后那次迟到结算不该把"用户停的"写成"provider 失败的"。
        finishCancelled(record);
        record.controller.abort(new Error(PROGRESS_CANCELLED));
      }
      return snapshot(record);
    },
  };
}

function isTerminal(record: VideoGenerationTaskRecord): boolean {
  return record.status !== "running";
}

/** 运行期的一行进度：说清"已经交出去了"与"等了多久"。 */
function runningProgress(record: VideoGenerationTaskRecord, nowMs: number): string {
  const elapsedSeconds = Math.max(0, Math.round((nowMs - record.startedAtMs) / 1_000));
  return `${PROGRESS_COMMITTED}，轮询中（已等待 ${elapsedSeconds} 秒）`;
}
