import {
  appendMemorySweepJournal,
  createMemoryService,
  createMemorySweepScheduler,
  createSettingServiceWithMigrations,
  readMemorySweepJournal,
  resolveDefaultMemorySweepJournalPath,
  resolveMemorySweepIntervalHours,
  runMemorySweepReport,
  type MemorySweepScheduler,
} from "@luan/services/node";

/**
 * 记忆巡检的**接线**（PRD-Luan-Work.md FR-18.M3 的定时调度）。
 *
 * 这里只做一件事：把三个依赖接到真实实现上——读设置、读上次执行时间、跑一次巡检。
 * **循环语义（到期判定 / 单飞 / 失败隔离）在服务层的 `createMemorySweepScheduler` 里**，
 * 因为 `packages/desktop` 没有测试入口，而这三条恰恰最该被测。
 *
 * 为什么放在 scheduler 进程：它已经是"常驻 + 轮询 + 只碰本机数据"的那一个进程，
 * 而记忆根本来就是全局的（`<data>/.luan/cli/memories/projects`，与 workspace 无关）。
 */

export interface MemorySweepTaskLogger {
  info(message: string): void;
  warn(message: string, error?: unknown): void;
}

async function readIntervalHours(): Promise<number> {
  // 设置目录跟随 HOME（`~/.luan/v2/setting.json`），记忆根跟随 LUAN_DATA_BASE_DIR；
  // 两者不同源，但本进程都够得着。
  const { service } = createSettingServiceWithMigrations();
  return resolveMemorySweepIntervalHours(await service.get());
}

async function readLastRunAtMs(): Promise<number | undefined> {
  // 不额外维护一份"上次跑过没有"的状态：留痕文件就是那个状态，少一处能漂移的地方。
  const [latest] = await readMemorySweepJournal({
    journalPath: resolveDefaultMemorySweepJournalPath(),
    limit: 1,
  });
  return latest?.atMs;
}

async function runOnce(nowMs: number): Promise<{ decisionCount: number }> {
  const report = await runMemorySweepReport({
    memoryService: createMemoryService(),
    nowMs,
    trigger: "scheduled",
  });
  await appendMemorySweepJournal(report, resolveDefaultMemorySweepJournalPath());
  return { decisionCount: report.decisionCount };
}

export function createDesktopMemorySweepScheduler(
  logger: MemorySweepTaskLogger,
): MemorySweepScheduler {
  return createMemorySweepScheduler({
    logger: {
      info: (message) => logger.info(message),
      warn: (message, error) => logger.warn(message, error),
    },
    readIntervalHours,
    readLastRunAtMs,
    runOnce,
  });
}
