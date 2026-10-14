import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  appendMemorySweepJournal,
  createMemorySweepScheduler,
  isMemorySweepDue,
  readMemorySweepJournal,
  resolveMemorySweepIntervalHours,
  runMemorySweepReport,
} from "../src/memory/memorySweepSchedule.js";
import type { IMemoryService, ProjectMemoryWorkspaceSummary } from "../src/memory/memory.js";

/**
 * 记忆巡检的定时调度（PRD-Luan-Work.md FR-18.M3）。
 *
 * 三条必须钉住的边界：
 * ① **只出报告，绝不删除**；② 留痕是追加式 NDJSON 且半截行不致命；
 * ③ 到期判定是纯函数（`0` = 关闭，从未跑过 = 立刻到期）。
 */

const NOW = Date.parse("2026-09-22T12:00:00.000Z");

function memoryOf(overrides: {
  confidence?: number;
  expiresAtMs?: number;
  invalidated?: boolean;
  name: string;
  pinned?: boolean;
  text: string;
  updatedAt?: number;
}): {
  content: string;
  name: string;
  summary: ProjectMemoryWorkspaceSummary["files"][number];
} {
  const frontmatter = [
    "---",
    "metadata:",
    `  type: project`,
    ...(overrides.confidence === undefined ? [] : [`  confidence: ${overrides.confidence}`]),
    ...(overrides.expiresAtMs === undefined
      ? []
      : [`  expiresAt: ${new Date(overrides.expiresAtMs).toISOString()}`]),
    ...(overrides.invalidated ? ["  invalidated: true"] : []),
    ...(overrides.pinned ? ["  pinned: true"] : []),
    "---",
    "",
  ].join("\n");
  return {
    content: `${frontmatter}${overrides.text}`,
    name: overrides.name,
    summary: {
      ignored: false,
      kind: "item",
      name: overrides.name,
      path: `/tmp/${overrides.name}`,
      pinned: overrides.pinned === true,
      size: overrides.text.length,
      updatedAt: overrides.updatedAt ?? NOW,
      ...(overrides.confidence === undefined ? {} : { confidence: overrides.confidence }),
      ...(overrides.expiresAtMs === undefined ? {} : { expiresAtMs: overrides.expiresAtMs }),
      ...(overrides.invalidated ? { invalidated: true } : {}),
    },
  };
}

/**
 * 假服务：**故意不实现任何删除方法**——巡检要是想删也删不了（编译期就挡住）。
 */
function createService(
  workspaces: {
    files: {
      content: string;
      name: string;
      summary: ProjectMemoryWorkspaceSummary["files"][number];
    }[];
    id: string;
    label?: string;
  }[],
): { deletes: string[]; reads: string[]; service: IMemoryService } {
  const deletes: string[] = [];
  const reads: string[] = [];
  const service = {
    async listProjectMemories(): Promise<ProjectMemoryWorkspaceSummary[]> {
      return workspaces.map((workspace) => ({
        files: workspace.files.map((file) => file.summary),
        id: workspace.id,
        label: workspace.label ?? workspace.id,
        updatedAt: NOW,
      }));
    },
    async readProjectMemoryFile(params: { fileName: string; workspaceId: string }) {
      reads.push(`${params.workspaceId}/${params.fileName}`);
      const file = workspaces
        .find((workspace) => workspace.id === params.workspaceId)
        ?.files.find((candidate) => candidate.name === params.fileName);
      if (!file) throw Object.assign(new Error("not found"), { code: "ENOENT" });
      return { content: file.content, metadata: { ignored: false, pinned: false }, updatedAt: NOW };
    },
    async deleteProjectMemoryFile(params: { fileName: string }) {
      deletes.push(params.fileName);
    },
  } as unknown as IMemoryService;
  return { deletes, reads, service };
}

test("巡检只出报告：把过期/失效/低置信算出来，但一条都不删", async () => {
  const expired = memoryOf({
    expiresAtMs: NOW - 60_000,
    name: "expired.md",
    text: "已经过期的记忆",
  });
  const invalidated = memoryOf({
    invalidated: true,
    name: "invalidated.md",
    text: "被新事实推翻的记忆",
  });
  const low = memoryOf({ confidence: 0.1, name: "low.md", text: "低置信度的记忆" });
  const healthy = memoryOf({ confidence: 0.9, name: "healthy.md", text: "好记忆" });
  const index = {
    content: "# 索引",
    name: "MEMORY.md",
    summary: { ...healthy.summary, kind: "index" as const, name: "MEMORY.md" },
  };
  const { deletes, service } = createService([
    { files: [index, expired, invalidated, low, healthy], id: "ws-1", label: "工作区一" },
  ]);

  const report = await runMemorySweepReport({ memoryService: service, nowMs: NOW });

  assert.equal(report.decisionCount, 3);
  assert.deepEqual(
    report.workspaces[0]?.decisions.map((decision) => [decision.id, decision.reason]).sort(),
    [
      ["expired.md", "expired"],
      ["invalidated.md", "invalidated"],
      ["low.md", "low-confidence"],
    ],
  );
  assert.equal(report.trigger, "manual");
  assert.equal(report.atMs, NOW);
  assert.deepEqual(deletes, [], "巡检绝不能删除任何东西");
});

test("索引不进评估（它是派生文件）；没有建议的 workspace 不占报告位置", async () => {
  const healthy = memoryOf({ confidence: 0.9, name: "ok.md", text: "好记忆" });
  const index = {
    content: "# 索引",
    name: "MEMORY.md",
    summary: { ...healthy.summary, kind: "index" as const, name: "MEMORY.md" },
  };
  const { service } = createService([{ files: [index, healthy], id: "ws-clean" }]);

  const report = await runMemorySweepReport({ memoryService: service, nowMs: NOW });

  assert.equal(report.decisionCount, 0);
  assert.deepEqual(report.workspaces, []);
});

test("固定的条目不淘汰（不可破规则之一）", async () => {
  const pinnedButExpired = memoryOf({
    expiresAtMs: NOW - 60_000,
    name: "pinned.md",
    pinned: true,
    text: "用户固定过，即使过期也不该建议淘汰",
  });
  const { service } = createService([{ files: [pinnedButExpired], id: "ws-pinned" }]);

  const report = await runMemorySweepReport({ memoryService: service, nowMs: NOW });

  assert.equal(report.decisionCount, 0);
});

test("单个文件读失败只跳过那一条，不让整次巡检失败", async () => {
  const broken = memoryOf({ name: "broken.md", text: "读不出来" });
  const expired = memoryOf({ expiresAtMs: NOW - 1, name: "expired.md", text: "过期了" });
  const { service } = createService([{ files: [broken, expired], id: "ws-partial" }]);
  const original = service.readProjectMemoryFile.bind(service);
  (service as { readProjectMemoryFile: unknown }).readProjectMemoryFile = async (params: {
    fileName: string;
    workspaceId: string;
  }) => {
    if (params.fileName === "broken.md") throw new Error("EACCES");
    return await original(params);
  };

  const report = await runMemorySweepReport({ memoryService: service, nowMs: NOW });

  assert.equal(report.decisionCount, 1);
  assert.equal(report.workspaces[0]?.decisions[0]?.id, "expired.md");
});

test("留痕：NDJSON 追加（不覆盖），读回时新的在前，半截行跳过", async () => {
  const dir = await mkdtemp(join(tmpdir(), "luan-sweep-"));
  try {
    const journalPath = join(dir, "sweep-journal.jsonl");
    const first = {
      atIso: "2026-09-20T00:00:00.000Z",
      atMs: Date.parse("2026-09-20T00:00:00.000Z"),
      decisionCount: 1,
      trigger: "scheduled" as const,
      workspaces: [],
    };
    const second = {
      ...first,
      atIso: "2026-09-21T00:00:00.000Z",
      atMs: Date.parse("2026-09-21T00:00:00.000Z"),
      decisionCount: 2,
    };

    await appendMemorySweepJournal(first, journalPath);
    await appendMemorySweepJournal(second, journalPath);

    // 模拟"崩在写入中途"：手工塞一行半截 JSON
    await writeFile(journalPath, `${await readFile(journalPath, "utf-8")}{"atMs": 123`, "utf-8");

    const reports = await readMemorySweepJournal({ journalPath });
    assert.deepEqual(
      reports.map((report) => report.decisionCount),
      [2, 1],
      "新的在前，且半截行被跳过",
    );
    assert.equal(reports.length, 2);
    assert.equal((await readFile(journalPath, "utf-8")).split("\n").filter(Boolean).length, 3);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});

test("读不存在的留痕返回空数组，不抛错", async () => {
  assert.deepEqual(
    await readMemorySweepJournal({ journalPath: join(tmpdir(), "no-such-journal.jsonl") }),
    [],
  );
});

test("到期判定：0 = 关闭、从未跑过 = 立刻到期、按小时比较", () => {
  const hour = 60 * 60 * 1000;
  assert.equal(isMemorySweepDue({ intervalHours: 0, nowMs: NOW }), false, "0 表示关闭");
  assert.equal(isMemorySweepDue({ intervalHours: -1, nowMs: NOW }), false);
  assert.equal(isMemorySweepDue({ intervalHours: 24, nowMs: NOW }), true, "从未跑过就该跑");
  assert.equal(
    isMemorySweepDue({ intervalHours: 24, lastRunAtMs: NOW - 23 * hour, nowMs: NOW }),
    false,
  );
  assert.equal(
    isMemorySweepDue({ intervalHours: 24, lastRunAtMs: NOW - 24 * hour, nowMs: NOW }),
    true,
  );
});

test("设置值归一化：缺失/非法/非正一律当关闭", () => {
  assert.equal(resolveMemorySweepIntervalHours({}), 0);
  assert.equal(resolveMemorySweepIntervalHours({ memorySweepIntervalHours: 0 }), 0);
  assert.equal(resolveMemorySweepIntervalHours({ memorySweepIntervalHours: -3 }), 0);
  assert.equal(resolveMemorySweepIntervalHours({ memorySweepIntervalHours: Number.NaN }), 0);
  assert.equal(resolveMemorySweepIntervalHours({ memorySweepIntervalHours: 12 }), 12);
});

/**
 * 周期巡检的循环语义（`createMemorySweepScheduler`）。
 *
 * 放在这里而不是 `packages/desktop`：那个包没有测试入口，而这三条语义（到点才跑、
 * 单飞、失败只留日志）恰恰最该被测。
 */

const HOUR_MS = 60 * 60 * 1000;
const SCHED_NOW = Date.parse("2026-09-22T12:00:00.000Z");

function createSchedulerHarness(
  options: {
    intervalHours?: number;
    lastRunAtMs?: number;
    runOnce?: (nowMs: number) => Promise<{ decisionCount: number }>;
  } = {},
) {
  const runs: number[] = [];
  const infos: string[] = [];
  const warnings: string[] = [];
  const scheduler = createMemorySweepScheduler({
    logger: {
      info: (message) => infos.push(message),
      warn: (message, error) =>
        warnings.push(`${message}: ${error instanceof Error ? error.message : String(error)}`),
    },
    readIntervalHours: async () => options.intervalHours ?? 24,
    readLastRunAtMs: async () => options.lastRunAtMs,
    runOnce: async (nowMs) => {
      runs.push(nowMs);
      return options.runOnce ? await options.runOnce(nowMs) : { decisionCount: 3 };
    },
  });
  return { infos, runs, scheduler, warnings };
}

test("巡检调度：到点才跑，未到期不动", async () => {
  const fresh = createSchedulerHarness({ lastRunAtMs: SCHED_NOW - 1 * HOUR_MS });
  await fresh.scheduler.check(SCHED_NOW);
  assert.deepEqual(fresh.runs, [], "未到期不该跑");

  const due = createSchedulerHarness({ lastRunAtMs: SCHED_NOW - 25 * HOUR_MS });
  await due.scheduler.check(SCHED_NOW);
  assert.deepEqual(due.runs, [SCHED_NOW]);
  assert.match(due.infos.join("\n"), /建议淘汰 3 条/u);
});

test("巡检调度：从未跑过就立刻跑（首次安装后第一次 tick 就会巡检）", async () => {
  const harness = createSchedulerHarness({ lastRunAtMs: undefined });
  await harness.scheduler.check(SCHED_NOW);
  assert.deepEqual(harness.runs, [SCHED_NOW]);
});

test("巡检调度：间隔为 0 = 关闭，一次都不跑", async () => {
  const harness = createSchedulerHarness({
    intervalHours: 0,
    lastRunAtMs: SCHED_NOW - 100 * HOUR_MS,
  });
  await harness.scheduler.check(SCHED_NOW);
  assert.deepEqual(harness.runs, []);
  assert.deepEqual(harness.infos, []);
});

test("巡检调度：单飞 —— 上一轮没跑完时第二次 check 不重入", async () => {
  let release: (() => void) | null = null;
  const harness = createSchedulerHarness({
    runOnce: async () => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return { decisionCount: 1 };
    },
  });

  const first = harness.scheduler.check(SCHED_NOW);
  // 让 first 真的跑到 runOnce 里挂起那一步，再发第二次 check——否则 release 还没被赋值，
  // 这句就成了空操作，Promise.all 会一直等下去（这条竞态是自己踩过才加上的注释）。
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
  const second = harness.scheduler.check(SCHED_NOW);
  release?.();
  await Promise.all([first, second]);

  assert.equal(harness.runs.length, 1, "同一时间只该跑一次");
});

test("巡检调度：失败只留日志，不把宿主的 tick 拖垮，且下次仍可跑", async () => {
  let attempts = 0;
  const harness = createSchedulerHarness({
    runOnce: async () => {
      attempts += 1;
      throw new Error("磁盘满了");
    },
  });

  await harness.scheduler.check(SCHED_NOW);
  assert.match(harness.warnings.join("\n"), /磁盘满了/u);
  assert.deepEqual(harness.infos, [], "失败不算完成");

  await harness.scheduler.check(SCHED_NOW);
  assert.equal(attempts, 2, "失败之后仍可重试（不因一次失败永久卡住）");
});
