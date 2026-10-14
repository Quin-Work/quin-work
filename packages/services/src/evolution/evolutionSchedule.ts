import { readEvolutionCycleRuns, type EvolutionCycleRun } from "@quin/shared/evolution";

/**
 * 自动进化的**周期调度语义**（PRD FR-18.E9「可配置周期自动跑一轮」/ E11「用户可关闭自动进化」）。
 *
 * 与记忆巡检同一套骨架（`memorySweepSchedule`），因为要守的语义完全一致：
 * **到期才跑、不重入、失败只留日志**。放在服务层而不是调度器进程，
 * 是因为 `packages/desktop` 没有测试入口，而这三条恰恰最该被测。
 *
 * 四条刻意的取舍：
 * - **默认每周**（168 小时）：进化的产物是"资产修订"，日更会让审批队列变成负担
 *   （PRD 的原文举例也是"如每周"）；用户可以调快调慢，**设为 0 就是关闭**；
 * - **"上次跑过"以周期留痕为准**：不额外维护一份状态——`<workspace>/.evolution/cycles/`
 *   里的记录就是事实，少一处能漂移的地方（与记忆巡检读留痕文件同一条理由）；
 * - **按 workspace 判到期**：进化是 workspace 级资产（skill / 规则 / 工作流都在工作区里），
 *   全局一个"上次跑过"会让活跃工作区饿着、闲置工作区被反复扫描；
 * - **绝不自动应用**（N3）：这一层只负责"该跑了"，候选依旧排队等人工审批。
 */

/** 默认周期：每周一次。 */
export const EVOLUTION_AUTO_CYCLE_DEFAULT_INTERVAL_HOURS = 168;

/** 设置的归一化：缺失/非法一律当"关闭"，不猜默认值出来（与记忆巡检同一口径）。 */
export function resolveEvolutionAutoCycleIntervalHours(settings: {
  evolutionAutoCycleIntervalHours?: number;
}): number {
  const value = settings.evolutionAutoCycleIntervalHours;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
  return value;
}

/** 到期判定：纯函数，时间推进留给测试。 */
export function isEvolutionCycleDue(params: {
  intervalHours: number;
  lastRunAtMs?: number;
  nowMs: number;
}): boolean {
  if (!Number.isFinite(params.intervalHours) || params.intervalHours <= 0) return false;
  if (params.lastRunAtMs === undefined) return true;
  return params.nowMs - params.lastRunAtMs >= params.intervalHours * 60 * 60 * 1000;
}

/** 读某个工作区最近一轮周期记录（没有留痕 = 从未跑过）。 */
export async function readLastEvolutionCycleRun(
  workspacePath: string,
): Promise<EvolutionCycleRun | undefined> {
  const runs = await readEvolutionCycleRuns(workspacePath);
  let latest: EvolutionCycleRun | undefined;
  let latestAt = Number.NEGATIVE_INFINITY;
  for (const run of runs) {
    const at = Date.parse(run.startedAt);
    if (!Number.isFinite(at) || at <= latestAt) continue;
    latest = run;
    latestAt = at;
  }
  return latest;
}

/** 读某个工作区最近一次周期的时间（没有留痕 = 从未跑过）。 */
export async function readLastEvolutionCycleAtMs(
  workspacePath: string,
): Promise<number | undefined> {
  const latest = await readLastEvolutionCycleRun(workspacePath);
  if (latest === undefined) return undefined;
  const at = Date.parse(latest.startedAt);
  return Number.isFinite(at) ? at : undefined;
}

export interface EvolutionCycleSchedulerDeps {
  /** 读设置里的间隔（小时）；0 = 关闭。 */
  readonly readIntervalHours: () => Promise<number>;
  /** 列出要考虑的工作区。 */
  readonly listWorkspacePaths: () => Promise<readonly string[]>;
  /** 读某个工作区上次跑周期的时间（缺省表示从未跑过）。 */
  readonly readLastRunAtMs: (workspacePath: string) => Promise<number | undefined>;
  /**
   * 真的跑一轮（信号采集 → 候选 → 回放 → 排队审批）。
   * 返回排队了几条提案，供日志说清"这一轮到底有没有产出"。
   */
  readonly runOnce: (
    workspacePath: string,
    nowMs: number,
  ) => Promise<{ queuedProposalCount: number }>;
  readonly logger?: { info(message: string): void; warn(message: string, error?: unknown): void };
}

export interface EvolutionCycleScheduler {
  /** 每次 tick 调一次：逐工作区判到期，到点才真跑。 */
  check(nowMs: number): Promise<void>;
}

export function createEvolutionCycleScheduler(
  deps: EvolutionCycleSchedulerDeps,
): EvolutionCycleScheduler {
  let running = false;
  return {
    async check(nowMs: number): Promise<void> {
      // 单飞：一轮周期可能要跑几分钟（含模型生成与回放），
      // 允许重入就会同时在同一个工作区里写提案。
      if (running) return;
      running = true;
      try {
        const intervalHours = await deps.readIntervalHours();
        if (intervalHours <= 0) return;
        const workspacePaths = await deps.listWorkspacePaths();
        for (const workspacePath of workspacePaths) {
          const lastRunAtMs = await deps.readLastRunAtMs(workspacePath);
          if (!isEvolutionCycleDue({ intervalHours, lastRunAtMs, nowMs })) continue;
          const { queuedProposalCount } = await deps.runOnce(workspacePath, nowMs);
          deps.logger?.info(
            `自动进化跑完一轮（候选已排队等审批，未自动应用）：排入 ${queuedProposalCount} 条`,
          );
        }
      } catch (error) {
        // 后台能力：失败只留日志，绝不影响宿主的其它职责（与记忆巡检同一口径）。
        deps.logger?.warn("自动进化失败", error);
      } finally {
        running = false;
      }
    },
  };
}
