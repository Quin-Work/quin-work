import { planMemorySweep, type MemoryLifecycleEntry } from "@quin/shared";
import {
  appendMemorySweepJournal as appendJournal,
  readMemorySweepJournal as readJournal,
  resolveMemorySweepJournalPath as resolveMemorySweepJournalPathFromRoot,
  type MemorySweepReport,
  type MemorySweepReportWorkspace,
} from "@quin/shared/memory/sweep-journal";

import { getProjectMemoriesRoot } from "./memoryFileAccess.js";
import type { IMemoryService } from "./memory.js";
import { createServiceLogger } from "../logger/serviceLogger.js";

/**
 * 记忆生命周期的**定时巡检**（PRD-Quin-Work.md FR-18.M3 的最后一块缺口）。
 *
 * 三条刻意的边界（都写在类型与用例里）：
 *
 * 1. **只出报告，绝不删**（N3「默认人工审批」）：定时任务在用户看不见的时候删记忆，
 *    是这类功能最容易失去信任的做法。它只算"该淘汰哪些"、留一份留痕，删除动作始终由人触发；
 * 2. **留痕复用仓库既有的追加式惯例**（进化 journal 同一套：NDJSON、一行一事件、读时跳过半截行），
 *    路径在记忆根旁边（`<data>/cli/memories/sweep-journal.jsonl`），因为是"全局巡检"而不是某个 workspace 的资产；
 * 3. **到期判定是纯函数**（`isMemorySweepDue`）：调度器只问"现在该不该跑"，时间推进留给测试。
 */

const log = createServiceLogger("memory-sweep");

export type {
  MemorySweepReport,
  MemorySweepReportWorkspace,
} from "@quin/shared/memory/sweep-journal";

/** 默认留痕路径：与记忆根同级（读写实现都在 `@quin/shared`，CLI 也要读同一份）。 */
export function resolveDefaultMemorySweepJournalPath(): string {
  return resolveMemorySweepJournalPathFromRoot(getProjectMemoriesRoot());
}

export interface MemorySweepReportOptions {
  minConfidence?: number;
  duplicateSimilarity?: number;
  staleAfterMs?: number;
}

/**
 * 算一份巡检报告：逐个 workspace 读**非索引**条目（索引是派生文件，本身没有元数据），
 * 用与召回/CLI 同一个 `planMemorySweep` 判定。**不删除任何东西**。
 */
export async function runMemorySweepReport(params: {
  memoryService: IMemoryService;
  nowMs?: number;
  options?: MemorySweepReportOptions;
  trigger?: "manual" | "scheduled";
}): Promise<MemorySweepReport> {
  const nowMs = params.nowMs ?? Date.now();
  const workspaces = await params.memoryService.listProjectMemories();
  const reported: MemorySweepReportWorkspace[] = [];

  for (const workspace of workspaces) {
    const items = workspace.files.filter((file) => file.kind === "item");
    if (items.length === 0) continue;
    const entries: MemoryLifecycleEntry[] = [];
    for (const file of items) {
      let content = "";
      try {
        const read = await params.memoryService.readProjectMemoryFile({
          fileName: file.name,
          workspaceId: workspace.id,
        });
        content = read.content;
      } catch (error) {
        // 单个文件读失败（并发删除、权限）不该让整次巡检失败：它这次只是"没被评估"。
        log.warn(
          undefined,
          `巡检时读记忆失败，跳过该条 workspaceId=${workspace.id} file=${file.name}`,
          error,
        );
        continue;
      }
      entries.push({
        id: file.name,
        metadata: {
          ...(file.confidence === undefined ? {} : { confidence: file.confidence }),
          ...(file.expiresAtMs === undefined ? {} : { expiresAtMs: file.expiresAtMs }),
          ...(file.invalidated === undefined ? {} : { invalidated: file.invalidated }),
          ignored: file.ignored,
          pinned: file.pinned,
        },
        text: content,
        ...(file.updatedAt === undefined ? {} : { updatedAtMs: file.updatedAt }),
      });
    }
    if (entries.length === 0) continue;
    const plan = planMemorySweep(entries, { nowMs, ...params.options });
    if (plan.decisions.length === 0) continue;
    reported.push({
      decisions: plan.decisions,
      keep: plan.keep,
      label: workspace.label,
      workspaceId: workspace.id,
    });
  }

  const report: MemorySweepReport = {
    atIso: new Date(nowMs).toISOString(),
    atMs: nowMs,
    decisionCount: reported.reduce((sum, entry) => sum + entry.decisions.length, 0),
    trigger: params.trigger ?? "manual",
    workspaces: reported,
  };
  if (report.decisionCount > 0) {
    log.info(
      undefined,
      `记忆巡检完成（仅建议，不删除）trigger=${report.trigger} decisionCount=${report.decisionCount} workspaceCount=${report.workspaces.length}`,
    );
  }
  return report;
}

/** 追加一条留痕（默认写到记忆根同级的 journal；路径可覆盖以便测试）。 */
export async function appendMemorySweepJournal(
  report: MemorySweepReport,
  journalPath = resolveDefaultMemorySweepJournalPath(),
): Promise<void> {
  await appendJournal(report, journalPath);
}

/** 读留痕（新的在前）。CLI 侧直接读同一份文件（`@quin/shared` 的实现）。 */
export async function readMemorySweepJournal(
  options: { journalPath?: string; limit?: number } = {},
): Promise<MemorySweepReport[]> {
  return await readJournal({
    journalPath: options.journalPath ?? resolveDefaultMemorySweepJournalPath(),
    ...(options.limit === undefined ? {} : { limit: options.limit }),
  });
}

/**
 * 到期判定：**纯函数**。`intervalHours <= 0` 表示关闭；从未跑过则立刻到期。
 * 调度器只问这一句，时间推进留在测试里。
 */
export function isMemorySweepDue(params: {
  intervalHours: number;
  lastRunAtMs?: number;
  nowMs: number;
}): boolean {
  if (!Number.isFinite(params.intervalHours) || params.intervalHours <= 0) return false;
  if (params.lastRunAtMs === undefined) return true;
  return params.nowMs - params.lastRunAtMs >= params.intervalHours * 60 * 60 * 1000;
}

/** 设置值的归一化：缺失/非法一律当"关闭"，不猜一个默认值出来。 */
export function resolveMemorySweepIntervalHours(settings: {
  memorySweepIntervalHours?: number;
}): number {
  const value = settings.memorySweepIntervalHours;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
  return value;
}

export interface MemorySweepSchedulerDeps {
  /** 读设置里的间隔（小时）。 */
  readIntervalHours: () => Promise<number>;
  /** 读上次执行时间；缺省表示从未跑过。 */
  readLastRunAtMs: () => Promise<number | undefined>;
  /** 执行一次：默认实现是"跑报告 + 追写留痕"，测试里替换成计数器即可。 */
  runOnce: (nowMs: number) => Promise<{ decisionCount: number }>;
  logger?: { info(message: string): void; warn(message: string, error?: unknown): void };
}

export interface MemorySweepScheduler {
  /** 每次 tick 调一次：到点才真跑。 */
  check(nowMs: number): Promise<void>;
}

/**
 * 周期巡检的**循环语义**（到期判定 + 单飞 + 失败隔离）。
 *
 * 放在服务层而不是调度器进程里，是因为这个仓库的 `packages/desktop` 没有测试入口，
 * 而这三条语义恰恰是最该被测的（"到点才跑""不重入""失败不拖垮别人"）。
 * 调度器那边只剩"把三个依赖接到真实实现"这一件事。
 */
export function createMemorySweepScheduler(deps: MemorySweepSchedulerDeps): MemorySweepScheduler {
  let running = false;
  return {
    async check(nowMs: number): Promise<void> {
      if (running) return;
      running = true;
      try {
        const intervalHours = await deps.readIntervalHours();
        if (intervalHours <= 0) return;
        const lastRunAtMs = await deps.readLastRunAtMs();
        if (!isMemorySweepDue({ intervalHours, lastRunAtMs, nowMs })) return;
        const { decisionCount } = await deps.runOnce(nowMs);
        deps.logger?.info(`记忆巡检完成（仅建议，不删除）：建议淘汰 ${decisionCount} 条`);
      } catch (error) {
        // 后台辅助任务：失败只留日志，绝不影响宿主的其它职责。
        deps.logger?.warn("记忆巡检失败", error);
      } finally {
        running = false;
      }
    },
  };
}
