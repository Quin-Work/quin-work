import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  advanceEvolutionCycle,
  createEvolutionCycleRun,
  formatEvolutionCycleSummary,
  nextEvolutionCycleStep,
  readEvolutionCycleRun,
  readEvolutionCycleRuns,
  resetEvolutionCycleSteps,
  writeEvolutionCycleRun,
  EVOLUTION_CYCLE_STEPS,
} from "../src/evolution/index.js";

/**
 * 进化周期的编排记录（PRD-Luan-Work.md FR-18.E8 / E9 / E11 的编排层）。
 *
 * 这一层不判断"提案好不好"，只保证**每一步都留痕、中断后知道从哪继续**。
 * 断言因此集中在两件事：步序与状态语义、以及落盘之后能不能原样读回。
 */

const WINDOW = { days: 7, since: 1_000, until: 2_000 };
const FIXED_NOW = () => new Date("2026-04-07T08:09:10.000Z");

test("新周期：五步齐全且都是 pending，下一步是 signals", () => {
  const run = createEvolutionCycleRun({ now: FIXED_NOW, window: WINDOW });

  assert.deepEqual(
    run.steps.map((record) => record.step),
    [...EVOLUTION_CYCLE_STEPS],
  );
  assert.ok(run.steps.every((record) => record.status === "pending"));
  assert.equal(nextEvolutionCycleStep(run), "signals");
  assert.deepEqual(run.window, WINDOW);
  assert.deepEqual(run.proposalIds, []);
});

test("推进是纯函数：返回新记录，不改入参（并发下要能人工复核旧版）", () => {
  const run = createEvolutionCycleRun({ now: FIXED_NOW, window: WINDOW });
  const advanced = advanceEvolutionCycle({
    detail: "turns=3 failed=1",
    now: FIXED_NOW,
    run,
    status: "completed",
    step: "signals",
  });

  assert.notEqual(advanced, run);
  assert.equal(run.steps[0]?.status, "pending", "原记录必须保持 pending");
  assert.equal(advanced.steps[0]?.status, "completed");
  assert.equal(advanced.steps[0]?.detail, "turns=3 failed=1");
  assert.equal(nextEvolutionCycleStep(advanced), "candidates");
});

test("skipped 与 completed 一样算「已处理」：下一步不会卡在没意义的重跑上", () => {
  const run = createEvolutionCycleRun({ now: FIXED_NOW, window: WINDOW });
  const skipped = advanceEvolutionCycle({
    detail: "没有模型回应（--response），本轮不生成提案",
    now: FIXED_NOW,
    run,
    status: "skipped",
    step: "signals",
  });

  assert.equal(nextEvolutionCycleStep(skipped), "candidates");
});

test("failed 会挡住后续步骤：下一步仍然是它（续跑从失败那步重来）", () => {
  const run = createEvolutionCycleRun({ now: FIXED_NOW, window: WINDOW });
  const failed = advanceEvolutionCycle({
    detail: "读取失败",
    now: FIXED_NOW,
    run,
    status: "failed",
    step: "signals",
  });

  assert.equal(nextEvolutionCycleStep(failed), "signals");
});

test("续跑补齐：把 skipped 的生成链重新打开，否则续跑会一路跳过", () => {
  let run = createEvolutionCycleRun({ now: FIXED_NOW, window: WINDOW });
  for (const step of ["signals", "candidates", "generation", "replay", "queue"] as const) {
    run = advanceEvolutionCycle({
      detail: step === "generation" ? "没有模型回应（--response），本轮不生成提案" : "ok",
      now: FIXED_NOW,
      run,
      status: step === "signals" || step === "candidates" ? "completed" : "skipped",
      step,
    });
  }
  assert.equal(nextEvolutionCycleStep(run), undefined, "全部跳过时视为跑完");

  const reopened = resetEvolutionCycleSteps({
    detail: "续跑补齐：本轮带上了模型回应",
    now: FIXED_NOW,
    run,
    steps: ["generation", "replay", "queue"],
  });

  assert.equal(nextEvolutionCycleStep(reopened), "generation");
  assert.equal(reopened.steps[0]?.status, "completed", "已完成的步骤不该被重置");
  assert.equal(reopened.steps[2]?.status, "pending");
});

test("落盘与读回：按 runId 分文件，摘要含每步状态与待审批提案", async () => {
  const rootDir = await mkdtemp(join(tmpdir(), "luan-evolution-cycle-"));
  try {
    const run = advanceEvolutionCycle({
      candidateIds: ["turn-failure:provider/rate_limit"],
      detail: "signals ok",
      now: FIXED_NOW,
      proposalIds: ["prop-1"],
      run: createEvolutionCycleRun({ now: FIXED_NOW, runId: "run-1", window: WINDOW }),
      status: "completed",
      step: "signals",
    });
    await writeEvolutionCycleRun({ rootDir, run });

    const readBack = await readEvolutionCycleRun(rootDir, "run-1");
    assert.equal(readBack?.runId, "run-1");
    assert.deepEqual(readBack?.candidateIds, ["turn-failure:provider/rate_limit"]);
    assert.deepEqual(readBack?.proposalIds, ["prop-1"]);
    assert.equal((await readEvolutionCycleRuns(rootDir)).length, 1);

    const summary = formatEvolutionCycleSummary(run);
    assert.match(summary, /evolution cycle run-1/u);
    assert.match(summary, /\[completed\] signals: signals ok/u);
    assert.match(summary, /待审批提案：prop-1/u);
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
});

test("读不存在的 runId 返回 undefined（命令层据此报「找不到这一轮」）", async () => {
  const rootDir = await mkdtemp(join(tmpdir(), "luan-evolution-cycle-missing-"));
  try {
    assert.equal(await readEvolutionCycleRun(rootDir, "nope"), undefined);
    assert.deepEqual(await readEvolutionCycleRuns(rootDir), [], "没有 runs 目录时返回空而不是报错");
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
});
