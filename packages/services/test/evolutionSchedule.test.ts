import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  EVOLUTION_AUTO_CYCLE_DEFAULT_INTERVAL_HOURS,
  createEvolutionCycleScheduler,
  isEvolutionCycleDue,
  readLastEvolutionCycleAtMs,
  resolveEvolutionAutoCycleIntervalHours,
} from "../src/evolution/evolutionSchedule.js";

/**
 * 自动进化的周期调度（PRD FR-18.E9 / E11）。
 *
 * 要守的四条：**到期才跑**、**不重入**、**失败只留日志**、**关闭就是关闭**（值为 0 时一次都不跑）。
 * 这组用例全用注入依赖，因此不需要真的跑一轮进化（那要模型与工作区）。
 */

const hours = (value: number): number => value * 60 * 60 * 1000;

test("默认与归一化：缺失/非法一律当关闭，0 也是关闭（不猜用户想要自动进化）", () => {
  assert.equal(EVOLUTION_AUTO_CYCLE_DEFAULT_INTERVAL_HOURS, 168);
  assert.equal(resolveEvolutionAutoCycleIntervalHours({}), 0);
  assert.equal(resolveEvolutionAutoCycleIntervalHours({ evolutionAutoCycleIntervalHours: 0 }), 0);
  assert.equal(resolveEvolutionAutoCycleIntervalHours({ evolutionAutoCycleIntervalHours: -1 }), 0);
  assert.equal(
    resolveEvolutionAutoCycleIntervalHours({ evolutionAutoCycleIntervalHours: Number.NaN }),
    0,
  );
  assert.equal(resolveEvolutionAutoCycleIntervalHours({ evolutionAutoCycleIntervalHours: 24 }), 24);
});

test("到期判定：关闭时永不到期；没跑过就算到期；没到间隔不算", () => {
  const nowMs = 1_000_000_000;
  assert.equal(isEvolutionCycleDue({ intervalHours: 0, nowMs }), false);
  assert.equal(isEvolutionCycleDue({ intervalHours: 168, lastRunAtMs: undefined, nowMs }), true);
  assert.equal(
    isEvolutionCycleDue({ intervalHours: 168, lastRunAtMs: nowMs - hours(167), nowMs }),
    false,
  );
  assert.equal(
    isEvolutionCycleDue({ intervalHours: 168, lastRunAtMs: nowMs - hours(168), nowMs }),
    true,
    "整点到期必须算到期（边界不能差一毫秒）",
  );
});

test("调度：关闭时不跑；到期的每个工作区各跑一次；没到期的不跑", async () => {
  const ran: string[] = [];
  const scheduler = createEvolutionCycleScheduler({
    listWorkspacePaths: async () => ["/w/a", "/w/b"],
    readIntervalHours: async () => 168,
    readLastRunAtMs: async (workspacePath) =>
      workspacePath === "/w/a" ? Date.now() - hours(200) : Date.now() - hours(2),
    runOnce: async (workspacePath) => {
      ran.push(workspacePath);
      return { queuedProposalCount: 2 };
    },
  });

  await scheduler.check(Date.now());

  assert.deepEqual(ran, ["/w/a"], "只有到期的工作区该跑");
});

test("调度：关闭（间隔 0）时一个工作区都不碰", async () => {
  let called = 0;
  const scheduler = createEvolutionCycleScheduler({
    listWorkspacePaths: async () => ["/w/a"],
    readIntervalHours: async () => 0,
    readLastRunAtMs: async () => undefined,
    runOnce: async () => {
      called += 1;
      return { queuedProposalCount: 0 };
    },
  });

  await scheduler.check(Date.now());

  assert.equal(called, 0, "关掉自动进化就不该有任何动作");
});

test("调度：不重入（上一轮还没跑完时，这次 tick 立刻返回）", async () => {
  let running = 0;
  let maxConcurrent = 0;
  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const scheduler = createEvolutionCycleScheduler({
    listWorkspacePaths: async () => ["/w/a"],
    readIntervalHours: async () => 1,
    readLastRunAtMs: async () => undefined,
    runOnce: async () => {
      running += 1;
      maxConcurrent = Math.max(maxConcurrent, running);
      await gate;
      running -= 1;
      return { queuedProposalCount: 0 };
    },
  });

  const first = scheduler.check(Date.now());
  await scheduler.check(Date.now());
  release?.();
  await first;

  assert.equal(maxConcurrent, 1, "同一个工作区不能同时跑两轮");
});

test("调度：跑失败只留日志（后台能力不该把宿主拖下水）", async () => {
  const warnings: string[] = [];
  const scheduler = createEvolutionCycleScheduler({
    listWorkspacePaths: async () => ["/w/a"],
    readIntervalHours: async () => 1,
    readLastRunAtMs: async () => undefined,
    runOnce: async () => {
      throw new Error("模型没配好");
    },
    logger: { info: () => {}, warn: (message) => void warnings.push(message) },
  });

  await assert.doesNotReject(() => scheduler.check(Date.now()));
  assert.deepEqual(warnings, ["自动进化失败"]);
});

test("上次跑过没有：读周期留痕里最新的一条（没有留痕就是从未跑过）", async () => {
  const workspacePath = await mkdtemp(join(tmpdir(), "quin-evolution-schedule-"));
  assert.equal(await readLastEvolutionCycleAtMs(workspacePath), undefined);

  // 周期留痕在 `<workspace>/.evolution/runs/`（与 CLI 侧的读写实现同一份约定）。
  const cyclesDir = join(workspacePath, ".evolution", "runs");
  await mkdir(cyclesDir, { recursive: true });
  await writeFile(
    join(cyclesDir, "run-1.json"),
    JSON.stringify({
      candidateIds: [],
      proposalIds: [],
      runId: "run-1",
      startedAt: "2026-09-01T00:00:00.000Z",
      steps: [],
      updatedAt: "2026-09-01T00:00:00.000Z",
      window: { days: 7, since: 0, until: 1 },
    }),
    "utf8",
  );
  await writeFile(
    join(cyclesDir, "run-2.json"),
    JSON.stringify({
      candidateIds: [],
      proposalIds: [],
      runId: "run-2",
      startedAt: "2026-09-20T00:00:00.000Z",
      steps: [],
      updatedAt: "2026-09-20T00:00:00.000Z",
      window: { days: 7, since: 0, until: 1 },
    }),
    "utf8",
  );

  assert.equal(
    await readLastEvolutionCycleAtMs(workspacePath),
    Date.parse("2026-09-20T00:00:00.000Z"),
    "要取最新那一轮，取错会让相邻两轮贴在一起跑",
  );
});
