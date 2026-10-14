import {
  createEvolutionCycleScheduler,
  createSettingServiceWithMigrations,
  readLastEvolutionCycleAtMs,
  resolveDefaultLuanAgentCommand,
  resolveEvolutionAutoCycleIntervalHours,
  runEvolutionProposeOnce,
  type EvolutionCycleScheduler,
} from "@luan/services/node";

/**
 * 自动进化的**接线**（PRD FR-18.E9：可配置周期自动跑一轮）。
 *
 * 这里只做接线：读设置、列出要考虑的工作区、读上次跑过的时间、把一轮周期交给 agent 的命令行。
 * **循环语义（到期判定 / 单飞 / 失败隔离）在服务层的 `createEvolutionCycleScheduler` 里**——
 * `packages/desktop` 没有测试入口，而那三条恰恰最该被测。
 *
 * 三条刻意的取舍：
 * - **跑 CLI 而不是在宿主里重写一遍**：生成候选要模型，而那套编排（含 headless prompt 与凭据）在 agent 侧
 *   （`luan evolution propose --via-agent`）。宿主与 agent 是两个独立打包单元，照搬一份只会得到两份会漂移的实现；
 *   注：`evolution cycle` 自己**不发**模型请求（要 `--response`），本地对真 CLI 验过，所以这里用 `propose`；
 * - **候选工作区取"最近打开过的项目"**：进化是工作区级资产，而"哪些工作区值得看"最可靠的信号
 *   就是用户最近用过哪些（设置里的 `recentProjects`）。只取前若干个，避免一次 tick 扫穿磁盘；
 * - **绝不自动应用**（N3）：这里只把候选**排进审批队列**，改资产始终由人在面板上点。
 */

export interface EvolutionCycleTaskLogger {
  info(message: string): void;
  warn(message: string, error?: unknown): void;
}

/** 一次 tick 最多考虑多少个工作区：周期是后台能力，不该把磁盘扫穿。 */
const MAX_WORKSPACES_PER_TICK = 5;

async function readIntervalHours(): Promise<number> {
  const { service } = createSettingServiceWithMigrations();
  return resolveEvolutionAutoCycleIntervalHours(await service.get());
}

async function listWorkspacePaths(): Promise<readonly string[]> {
  const { service } = createSettingServiceWithMigrations();
  const settings = await service.get();
  const recent = Array.isArray(settings.recentProjects) ? settings.recentProjects : [];
  const unique = [...new Set(recent.map((entry) => entry.trim()).filter((entry) => entry !== ""))];
  return unique.slice(0, MAX_WORKSPACES_PER_TICK);
}

async function runOnce(
  workspacePath: string,
  logger: EvolutionCycleTaskLogger,
): Promise<{ queuedProposalCount: number }> {
  const command = resolveDefaultLuanAgentCommand({
    presentationSurface: "desktop",
    workspaceKey: workspacePath,
    workspacePath,
  });
  if (command === null) {
    // 找不到 agent 命令时如实报，不当成"跑了但没产出"。
    throw new Error("找不到 Luan Agent 命令，无法跑进化周期");
  }
  const outcome = await runEvolutionProposeOnce({ command, input: { workspacePath } });
  if (!outcome.ok) {
    logger.warn(`自动进化一轮失败：${outcome.detail ?? `退出码 ${String(outcome.exitCode)}`}`);
    return { queuedProposalCount: 0 };
  }
  return { queuedProposalCount: outcome.writtenProposalCount ?? 0 };
}

export function createDesktopEvolutionCycleScheduler(
  logger: EvolutionCycleTaskLogger,
): EvolutionCycleScheduler {
  return createEvolutionCycleScheduler({
    listWorkspacePaths,
    logger: {
      info: (message) => logger.info(message),
      warn: (message, error) => logger.warn(message, error),
    },
    readIntervalHours,
    readLastRunAtMs: (workspacePath) => readLastEvolutionCycleAtMs(workspacePath),
    runOnce: (workspacePath) => runOnce(workspacePath, logger),
  });
}
