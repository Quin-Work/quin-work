/**
 * 视频生成端口（PRD-Quin-Work.md FR-15.3 / FR-15.6）。
 *
 * 与图像端口同构（见 image-generation.port.ts），差别只在**时长**：视频天生是长任务，
 * 端口内部要走"提交任务 → 轮询到终态"，于是它必须接受一个取消信号——
 * 用户按停止时不该还等 provider 把片跑完。
 *
 * 契约里同样**没有字节**：产物落在 artifact store，工具层只拿到引用与元数据。
 *
 * FR-15.6 之后这个端口多承担一件事：**任务状态的所有者**。`generate` 是同步形态（一次等到出片），
 * 后台形态是 `startBackground` + `getTask` / `waitForTask` / `cancelTask` 四件套——工具调用只拿
 * 句柄，进度与结果都从端口读，再经后台追踪器写进 runtime task registry（TaskOutput 读的就是它）。
 * 状态刻意住在端口而不是工具层：只有端口知道 provider 提交到哪一步了。
 */

export interface VideoGenerationRequest {
  prompt: string;
  /** 指定 provider；缺省走能力路由的默认视频 provider。 */
  providerId?: string;
  /** 目标时长（秒）；缺省由端口按 provider 默认值决定。 */
  seconds?: number;
  /** 形如 `1280x720`；缺省由端口按 provider 默认值决定。 */
  size?: string;
  /** 取消信号：工具被中断时立即停止轮询。 */
  signal?: AbortSignal;
  /** 产物落盘用的工具调用 id；由工具层给出（见图像端口的同名字段）。 */
  toolCallId?: string;
}

export interface GeneratedVideoRef {
  artifactId: string;
  byteSize: number;
  mimeType: string;
  modelId?: string;
  providerId: string;
  /** provider 回显或按请求计的目标时长；缺省表示未知。 */
  seconds?: number;
}

/** 成本要么算得出来，要么明确标记为未知——不允许悄悄写 0。 */
export type VideoGenerationCost = { amount: number } | { unknown: true };

export type VideoGenerationOutcome =
  | {
      cost: VideoGenerationCost;
      ok: true;
      videos: readonly GeneratedVideoRef[];
      /**
       * 实际出图的 provider 与降级事实（PRD-Quin-Work.md FR-10.8）。
       * optional：旧调用方与旧 host 都不带这个字段。
       */
      routing?: {
        readonly providerId: string;
        readonly downgraded: boolean;
        readonly attempted: readonly string[];
      };
    }
  | { message: string; ok: false };

export interface VideoGenerationPort {
  generate(input: VideoGenerationRequest): Promise<VideoGenerationOutcome>;
  /**
   * 后台形态（FR-15.6）：返回任务句柄，出片在后台继续跑。
   *
   * **只做能立刻判定的事**（不触网的预检 + 登记），所以句柄是毫秒级返回的：预检判定
   * "这次一定成不了"（没有任何候选 provider、宿主没有 artifact 写入能力、点名了一个不能出片的
   * provider）时回业务失败——与同步路径的失败同形，调用方看到的是同一句可执行文案，而不是一个
   * 注定失败的任务。剩下的失败（上游拒绝、等超时、被取消）落在任务终态上，经 `getTask` 读。
   *
   * `request.signal` 只覆盖**句柄返回前**这一段：句柄一旦交出，任务就与发起它的那次工具调用
   * 脱钩（与后台 Bash 的进程同款纪律），停止动作走 {@link cancelTask}。
   */
  startBackground?(input: VideoGenerationRequest): Promise<VideoGenerationBackgroundStart>;
  /** 任务快照（进度 / 终态）。未知 taskId 回 undefined。 */
  getTask?(taskId: string): Promise<VideoGenerationTaskSnapshot | undefined>;
  /** 等到终态；`signal` 中断等待本身（不取消任务）。 */
  waitForTask?(
    taskId: string,
    options?: { signal?: AbortSignal },
  ): Promise<VideoGenerationTaskSnapshot | undefined>;
  /**
   * 取消：abort 传给 provider 的那个信号（轮询立刻停，不再占额度），任务结算成 `cancelled`。
   * 未知 taskId 回 undefined（调用方据此区分"没这个任务"与"停掉了"）。
   */
  cancelTask?(taskId: string): Promise<VideoGenerationTaskSnapshot | undefined>;
}

/**
 * `startBackground` 的结果。成功只有 `taskId`：它同时是 `backgroundTaskId`（后台追踪器）、
 * TaskOutput 的 `task_id` 与 TaskStop / `cancelBackgroundWork` 的 `workId`——一个身份，
 * 没有映射表（与 workflow run 的 runId 恒等式同款）。
 */
export type VideoGenerationBackgroundStart =
  | { ok: true; taskId: string }
  | { message: string; ok: false };

export type VideoGenerationTaskStatus = "cancelled" | "completed" | "failed" | "running";

/**
 * 后台视频任务的快照。
 *
 * `progress` 是**一行给人和模型看的状态**（"已提交，轮询中（已等待 12 秒）" / "完成：已生成 1 段视频"），
 * 后台追踪器每秒轮询一次并把它写进 runtime task registry：TaskOutput 运行期读到的就是它。
 */
export interface VideoGenerationTaskSnapshot {
  taskId: string;
  status: VideoGenerationTaskStatus;
  progress: string;
  startedAt: Date;
  completedAt?: Date;
  /** 终态才有：这次生成的成功 / 失败结果，形状与同步 `generate()` 的返回值完全一致。 */
  outcome?: VideoGenerationOutcome;
  /** 失败与取消时的一句话（与 `outcome.message` 同源），供 TaskOutput 的 `<error>` 读。 */
  error?: string;
}
