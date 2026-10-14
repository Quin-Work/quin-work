import assert from "node:assert/strict";
import test from "node:test";

import type { BackgroundWorkSummary } from "../src/quin-protocol-v4/snapshot.js";
import {
  SESSION_WORKFLOW_ACTIVITY_MAX_RUNS,
  deriveSessionWorkflowActivity,
  sessionWorkflowActivitySchema,
  sessionWorkflowPhaseSummarySchema,
  sessionWorkflowRunSummarySchema,
  type SessionWorkflowActivity,
  type SessionWorkflowRunSummary,
} from "../src/quin-protocol-v4/sessions-index-workflow-activity.js";
import {
  WORKFLOW_RUNS_LIMITS,
  type WorkflowRunActor,
  type WorkflowRunNode,
  type WorkflowRunState,
} from "../src/quin-protocol-v4/workflow-runs.js";

/**
 * 侧栏工作流摘要（`packages/shared/src/quin-protocol-v4/sessions-index-workflow-activity.ts`）
 * 的可观察契约。
 *
 * 这个模块是一个纯派生函数 + 一张 zod 词汇表，没有时钟也没有 IO，所以每条断言都能直接对着
 * 返回值写。四组不变量值得钉住，因为它们各自的翻车方式都不一样：
 *
 * 1. **选谁上线**：在跑的按启动序在前、已结束的按 `endedAt` 倒序（读不出 `endedAt` 时退化成
 *    `runs[]` 倒序），总数裁到 4。这是「侧栏此刻显示哪几条」的全部规则。
 * 2. **站点灯**：控制流给骨架（当前站 running / 已进入 done / 未到 pending），节点出生戳再补
 *    「这一站还有人在烧」。终态 run 一律没有燃烧站——失败词留给控制流。
 * 3. **并行的下标**：只有声明表那条路带 `alongside`，且引用必须落在表内、不能指向自己。
 * 4. **schema 是边界校验器**：数组界、数字界、枚举界一律「临界值合法、越界一格非法」。
 *    注意这一族 schema **不是** strict——未知键被剥离而不是被拒，见倒数第二组。
 *
 * 每个负例都配一份同结构的合法基准，并把被指责的字段也断言出来（`firstIssuePath`）：
 * 只断 `success === false` 的话，负例完全可能因为别的原因失败而假通过。
 */

function run(overrides: Partial<WorkflowRunState> = {}): WorkflowRunState {
  return {
    runId: "run-1",
    status: "running",
    usage: { spentTokens: 0, nodesUsed: 0 },
    actors: [],
    nodes: [],
    lastEventSequence: 1,
    ...overrides,
  };
}

function node(siteId: string, overrides: Partial<WorkflowRunNode> = {}): WorkflowRunNode {
  return { siteId, ordinal: 0, phase: "executing", ...overrides };
}

function actor(siteId: string, status: WorkflowRunActor["status"]): WorkflowRunActor {
  return { siteId, ordinal: 0, status };
}

function work(overrides: Partial<BackgroundWorkSummary> = {}): BackgroundWorkSummary {
  return {
    workId: "run-1",
    kind: "workflow",
    title: "发布流程",
    status: "running",
    startedAt: 1_000,
    anchorRowId: null,
    ...overrides,
  };
}

function derive(
  runs: readonly WorkflowRunState[],
  works: readonly BackgroundWorkSummary[] = [],
): SessionWorkflowActivity | undefined {
  return deriveSessionWorkflowActivity({
    workflowRuns: { revision: 1, runs: [...runs] },
    backgroundWorks: works,
  });
}

/** 基准样本必然产出摘要；拿不到就是被测契约破了，而不是断言写错。 */
function requireActivity(
  runs: readonly WorkflowRunState[],
  works: readonly BackgroundWorkSummary[] = [],
): SessionWorkflowActivity {
  const derived = derive(runs, works);
  if (derived === undefined) throw new Error("非空 runs 应产出摘要");
  return derived;
}

function onlyRun(activity: SessionWorkflowActivity): SessionWorkflowRunSummary {
  const summary = activity.runs[0];
  if (summary === undefined) throw new Error("摘要应至少有一条 run");
  return summary;
}

function runIds(activity: SessionWorkflowActivity): string[] {
  return activity.runs.map((summary) => summary.runId);
}

/** 站点灯压成 `名字:状态`，让断言读起来就是侧栏那一排灯。 */
function lights(summary: SessionWorkflowRunSummary): string[] {
  return summary.phases.map((phase) => `${phase.name}:${phase.status}`);
}

type ParseLike = {
  success: boolean;
  error?: { issues: { path: readonly PropertyKey[] }[] };
};

/** 失败时被指责的字段路径，用来把负例钉死在预期的失败上。 */
function firstIssuePath(result: ParseLike): string {
  return (result.error?.issues[0]?.path ?? []).join(".");
}

// ── 主路径：选谁上线 ──

test("没有 workflowRuns 或 runs 为空时整个摘要键缺席", () => {
  assert.equal(
    deriveSessionWorkflowActivity({ workflowRuns: undefined, backgroundWorks: [] }),
    undefined,
  );
  assert.equal(
    deriveSessionWorkflowActivity({ workflowRuns: { revision: 1, runs: [] }, backgroundWorks: [] }),
    undefined,
  );
});

test("合法基准样本能投影出通过自身 schema 的摘要", () => {
  const baseline = requireActivity(
    [
      run({
        runId: "run-1",
        toolCallId: "tool-call-1",
        phaseNames: ["plan", "build"],
        phaseAlongside: [[], [0]],
        phases: [{ name: "plan", rounds: 1 }],
        currentPhase: "build",
        actors: [actor("site-1", "running")],
      }),
      run({ runId: "run-2", status: "completed" }),
    ],
    [work({ workId: "run-1" }), work({ workId: "run-2", endedAt: 500 })],
  );

  const parsed = sessionWorkflowActivitySchema.parse(baseline);
  assert.deepEqual(parsed, baseline);
  assert.equal(parsed.runs.length, 2);
});

test("在跑的 run 按启动序在前，已结束的按 endedAt 倒序在后", () => {
  const derived = requireActivity(
    [
      run({ runId: "a", status: "completed" }),
      run({ runId: "b", status: "running" }),
      run({ runId: "c", status: "errored" }),
      run({ runId: "d", status: "stopped", stopReason: "user" }),
    ],
    [work({ workId: "a", endedAt: 10 }), work({ workId: "c", endedAt: 30 })],
  );

  assert.deepEqual(runIds(derived), ["b", "c", "a", "d"]);
});

test("已结束的 run 时间相同时更晚建的在前，读不出时间的排在最后", () => {
  const tie = requireActivity(
    [
      run({ runId: "first", status: "completed" }),
      run({ runId: "second", status: "completed" }),
      run({ runId: "third", status: "completed" }),
    ],
    [work({ workId: "first", endedAt: 7 }), work({ workId: "third", endedAt: 7 })],
  );
  assert.deepEqual(runIds(tie), ["third", "first", "second"]);

  const noWork = requireActivity([
    run({ runId: "first", status: "completed" }),
    run({ runId: "second", status: "completed" }),
    run({ runId: "third", status: "completed" }),
  ]);
  assert.deepEqual(runIds(noWork), ["third", "second", "first"]);
});

test("每会话最多下发 4 条，多出来的按同一优先级顺序裁掉", () => {
  assert.equal(SESSION_WORKFLOW_ACTIVITY_MAX_RUNS, 4);

  const mixed = requireActivity(
    Array.from({ length: 8 }, (_, index) =>
      run({ runId: `r${index}`, status: index < 2 ? "running" : "completed" }),
    ),
    Array.from({ length: 8 }, (_, index) => work({ workId: `r${index}`, endedAt: index })),
  );
  assert.deepEqual(runIds(mixed), ["r0", "r1", "r7", "r6"]);

  // 在跑的行自己就能占满预算时，一条已结束的也挤不进来。
  const liveHeavy = requireActivity(
    Array.from({ length: 6 }, (_, index) =>
      run({ runId: `l${index}`, status: index % 2 === 0 ? "running" : "completed" }),
    ),
    [
      work({ workId: "l1", endedAt: 1 }),
      work({ workId: "l3", endedAt: 2 }),
      work({ workId: "l5", endedAt: 3 }),
    ],
  );
  assert.deepEqual(runIds(liveHeavy), ["l0", "l2", "l4", "l5"]);

  const eightLive = requireActivity(
    Array.from({ length: 8 }, (_, index) => run({ runId: `r${index}`, status: "running" })),
  );
  assert.deepEqual(runIds(eightLive), ["r0", "r1", "r2", "r3"]);
});

test("后台工作的标题去空白后当 run 名，纯空白或没有工作则缺名", () => {
  const padded = requireActivity(
    [run({ runId: "a", toolCallId: "tool-call-9" })],
    [work({ workId: "a", title: "  发布流程  " })],
  );
  assert.equal(onlyRun(padded).name, "发布流程");
  assert.equal(onlyRun(padded).toolCallId, "tool-call-9");

  const blank = requireActivity([run({ runId: "a" })], [work({ workId: "a", title: "   " })]);
  assert.equal(Object.hasOwn(onlyRun(blank), "name"), false);

  const orphan = requireActivity([run({ runId: "a" })]);
  assert.equal(Object.hasOwn(onlyRun(orphan), "name"), false);
});

test("只有 kind 为 workflow 的后台工作参与关联，别的种类被忽略", () => {
  const matched = requireActivity([run({ runId: "a" })], [work({ workId: "a" })]);
  assert.equal(onlyRun(matched).name, "发布流程");
  assert.equal(onlyRun(matched).startedAt, 1_000);

  const bash = requireActivity(
    [run({ runId: "a" })],
    [work({ workId: "a", kind: "bash", title: "npm run build" })],
  );
  assert.equal(Object.hasOwn(onlyRun(bash), "name"), false);
  assert.equal(Object.hasOwn(onlyRun(bash), "startedAt"), false);
});

test("startedAt 与 stopReason 都只在场时才带出", () => {
  const withWork = requireActivity([run({ runId: "a" })], [work({ workId: "a" })]);
  assert.equal(onlyRun(withWork).startedAt, 1_000);

  const withoutWork = requireActivity([run({ runId: "a" })]);
  assert.equal(Object.hasOwn(onlyRun(withoutWork), "startedAt"), false);

  const stopped = requireActivity([run({ runId: "a", status: "stopped", stopReason: "user" })]);
  assert.equal(onlyRun(stopped).stopReason, "user");

  const running = requireActivity([run({ runId: "a" })]);
  assert.equal(Object.hasOwn(onlyRun(running), "stopReason"), false);
});

test("agentsWorking 只数处于 running 的 actor", () => {
  const derived = requireActivity([
    run({
      runId: "a",
      actors: [
        actor("site-1", "running"),
        actor("site-2", "waiting"),
        actor("site-3", "running"),
        actor("site-4", "completed"),
      ],
    }),
  ]);
  assert.equal(onlyRun(derived).agentsWorking, 2);

  assert.equal(onlyRun(requireActivity([run({ runId: "a" })])).agentsWorking, 0);
});

// ── 站点表与站点灯 ──

test("声明表在场时按声明序出站点，并行下标原样带出", () => {
  const derived = requireActivity([
    run({
      runId: "a",
      phaseNames: ["plan", "build", "ship"],
      phaseAlongside: [[], [0], [1]],
      phases: [
        { name: "plan", rounds: 1 },
        { name: "build", rounds: 1 },
      ],
      currentPhase: "build",
    }),
  ]);

  const summary = onlyRun(derived);
  assert.deepEqual(lights(summary), ["plan:done", "build:running", "ship:pending"]);
  assert.deepEqual(summary.phases[1]?.alongside, [0]);
  assert.deepEqual(summary.phases[2]?.alongside, [1]);
  assert.equal(Object.hasOwn(summary.phases[0] ?? {}, "alongside"), false);
});

test("声明表缺席时退化为已进入的 phase 加当前 phase，且不重复", () => {
  const degraded = requireActivity([
    run({ runId: "a", phases: [{ name: "plan", rounds: 1 }], currentPhase: "build" }),
  ]);
  assert.deepEqual(lights(onlyRun(degraded)), ["plan:done", "build:running"]);

  const covered = requireActivity([
    run({ runId: "a", phases: [{ name: "plan", rounds: 1 }], currentPhase: "plan" }),
  ]);
  assert.deepEqual(lights(onlyRun(covered)), ["plan:running"]);
});

test("两个阶段来源都没有时站点表为空，由 UI 画隐含站点", () => {
  assert.deepEqual(onlyRun(requireActivity([run({ runId: "a" })])).phases, []);
  assert.deepEqual(
    onlyRun(requireActivity([run({ runId: "a", phaseNames: [], phases: [] })])).phases,
    [],
  );
});

test("在跑的 run：当前站 running、已进入站 done、未到站 pending", () => {
  const derived = requireActivity([
    run({
      runId: "a",
      status: "running",
      phaseNames: ["plan", "build", "ship"],
      phases: [{ name: "plan", rounds: 1 }],
      currentPhase: "plan",
    }),
  ]);
  assert.deepEqual(lights(onlyRun(derived)), ["plan:running", "build:pending", "ship:pending"]);

  const queued = requireActivity([
    run({ runId: "a", status: "pending", phaseNames: ["plan", "build"], currentPhase: "plan" }),
  ]);
  assert.deepEqual(lights(onlyRun(queued)), ["plan:running", "build:pending"]);
});

test("终态 run 的站点灯：completed 已进入 done、errored 当前站 failed、stopped 当前站留空心灯", () => {
  const base = {
    phaseNames: ["plan", "build", "ship"],
    phases: [
      { name: "plan", rounds: 1 },
      { name: "build", rounds: 1 },
    ],
    currentPhase: "build",
  };

  const completed = requireActivity([run({ runId: "a", status: "completed", ...base })]);
  assert.deepEqual(lights(onlyRun(completed)), ["plan:done", "build:done", "ship:pending"]);

  const errored = requireActivity([run({ runId: "a", status: "errored", ...base })]);
  assert.deepEqual(lights(onlyRun(errored)), ["plan:done", "build:failed", "ship:pending"]);

  const stopped = requireActivity([run({ runId: "a", status: "stopped", ...base })]);
  assert.deepEqual(lights(onlyRun(stopped)), ["plan:done", "build:pending", "ship:pending"]);
});

test("出生在已过去的站、此刻仍在跑的节点把那一站重新点亮", () => {
  const derived = requireActivity([
    run({
      runId: "a",
      phaseNames: ["plan", "build"],
      phases: [
        { name: "plan", rounds: 1 },
        { name: "build", rounds: 1 },
      ],
      currentPhase: "build",
      nodes: [node("site-1", { phase: "executing", phaseName: "plan" })],
    }),
  ]);
  assert.deepEqual(lights(onlyRun(derived)), ["plan:running", "build:running"]);
});

test("repairing 与 nudged 也算在跑，dispatched 与 waiting 不算", () => {
  const repairing = requireActivity([
    run({
      runId: "a",
      phaseNames: ["plan", "build"],
      currentPhase: "build",
      nodes: [
        node("site-1", { phase: "repairing", phaseName: "plan" }),
        node("site-2", { phase: "nudged", phaseName: "plan" }),
      ],
    }),
  ]);
  assert.deepEqual(lights(onlyRun(repairing)), ["plan:running", "build:running"]);

  const idlePhases = ["queued", "dispatched", "waiting", "settled"] as const;
  const idle = requireActivity([
    run({
      runId: "a",
      phaseNames: ["plan", "build"],
      phases: [{ name: "plan", rounds: 1 }],
      currentPhase: "build",
      nodes: idlePhases.map((phase, index) =>
        node(`site-${index}`, { ordinal: index, phase, phaseName: "plan" }),
      ),
    }),
  ]);
  assert.deepEqual(lights(onlyRun(idle)), ["plan:done", "build:running"]);
});

test("run 到终态后没有任何站点还在烧，哪怕节点还挂着 executing", () => {
  const derived = requireActivity([
    run({
      runId: "a",
      status: "completed",
      phaseNames: ["plan", "build"],
      phases: [
        { name: "plan", rounds: 1 },
        { name: "build", rounds: 1 },
      ],
      currentPhase: "build",
      nodes: [node("site-1", { phase: "executing", phaseName: "plan" })],
    }),
  ]);
  assert.deepEqual(lights(onlyRun(derived)), ["plan:done", "build:done"]);
});

test("站名没顶到上界时不做前缀匹配，只有精确同名才点亮", () => {
  const exact = requireActivity([
    run({
      runId: "a",
      phaseNames: ["计划", "发布"],
      phases: [{ name: "计划", rounds: 1 }],
      currentPhase: "发布",
      nodes: [node("site-1", { phase: "executing", phaseName: "计划" })],
    }),
  ]);
  assert.deepEqual(lights(onlyRun(exact)), ["计划:running", "发布:running"]);

  const prefixOnly = requireActivity([
    run({
      runId: "a",
      phaseNames: ["计划", "发布"],
      phases: [{ name: "计划", rounds: 1 }],
      currentPhase: "发布",
      nodes: [node("site-1", { phase: "executing", phaseName: "计划修复" })],
    }),
  ]);
  assert.deepEqual(lights(onlyRun(prefixOnly)), ["计划:done", "发布:running"]);
});

test("当前 phase 不在声明表里时，在跑的 run 也没有任何站点显示在跑", () => {
  const derived = requireActivity([
    run({
      runId: "a",
      phaseNames: ["plan", "build"],
      phases: [{ name: "plan", rounds: 1 }],
      currentPhase: "ghost",
    }),
  ]);
  assert.deepEqual(lights(onlyRun(derived)), ["plan:done", "build:pending"]);

  // errored 的当前站仍然是 failed——失败词按名字对，不要求它先被进入过。
  const errored = requireActivity([
    run({
      runId: "a",
      status: "errored",
      phaseNames: ["plan", "ghost"],
      phases: [{ name: "plan", rounds: 1 }],
      currentPhase: "ghost",
    }),
  ]);
  assert.deepEqual(lights(onlyRun(errored)), ["plan:done", "ghost:failed"]);
});

test("站点表停在 maxPhases 上", () => {
  const names = Array.from({ length: WORKFLOW_RUNS_LIMITS.maxPhases }, (_, index) => `p${index}`);
  const summary = onlyRun(requireActivity([run({ runId: "a", phaseNames: names })]));
  assert.equal(summary.phases.length, WORKFLOW_RUNS_LIMITS.maxPhases);
  assert.equal(summary.phases.at(-1)?.name, `p${WORKFLOW_RUNS_LIMITS.maxPhases - 1}`);
});

// ── 并行下标 ──

test("并行下标指向自己或落在表外时被丢掉，剩空就不建键", () => {
  const trimmed = requireActivity([
    run({ runId: "a", phaseNames: ["plan", "build"], phaseAlongside: [[0, 1, 5], [1]] }),
  ]);
  assert.deepEqual(trimmed.runs[0]?.phases[0]?.alongside, [1]);
  assert.equal(Object.hasOwn(trimmed.runs[0]?.phases[1] ?? {}, "alongside"), false);

  const intact = requireActivity([
    run({ runId: "a", phaseNames: ["plan", "build"], phaseAlongside: [[1], [0]] }),
  ]);
  assert.deepEqual(intact.runs[0]?.phases[0]?.alongside, [1]);
  assert.deepEqual(intact.runs[0]?.phases[1]?.alongside, [0]);
});

test("并行下标只在声明表这条路带出，退化路的站点表整个不带", () => {
  const declared = requireActivity([
    run({ runId: "a", phaseNames: ["plan", "build"], phaseAlongside: [[1], [0]] }),
  ]);
  assert.deepEqual(declared.runs[0]?.phases[1]?.alongside, [0]);

  const degraded = requireActivity([
    run({
      runId: "a",
      phases: [{ name: "plan", rounds: 1 }],
      currentPhase: "build",
      phaseAlongside: [[0]],
    }),
  ]);
  assert.deepEqual(lights(onlyRun(degraded)), ["plan:done", "build:running"]);
  for (const phase of onlyRun(degraded).phases) {
    assert.equal(Object.hasOwn(phase, "alongside"), false);
  }
});

// ── schema 作为边界校验器 ──

test("活动 schema：runs 必填、上限 4，临界值合法越界一格非法", () => {
  assert.equal(sessionWorkflowActivitySchema.safeParse({ runs: [] }).success, true);

  const summary = (index: number) => ({
    runId: `r${index}`,
    status: "running",
    phases: [],
    agentsWorking: 0,
  });

  const four = {
    runs: Array.from({ length: SESSION_WORKFLOW_ACTIVITY_MAX_RUNS }, (_, index) => summary(index)),
  };
  assert.equal(sessionWorkflowActivitySchema.safeParse(four).success, true);

  const five = {
    runs: Array.from({ length: SESSION_WORKFLOW_ACTIVITY_MAX_RUNS + 1 }, (_, index) =>
      summary(index),
    ),
  };
  const over = sessionWorkflowActivitySchema.safeParse(five);
  assert.equal(over.success, false);
  assert.equal(firstIssuePath(over), "runs");

  const missing = sessionWorkflowActivitySchema.safeParse({});
  assert.equal(missing.success, false);
  assert.equal(firstIssuePath(missing), "runs");
});

test("run 摘要 schema：必填键、数字界与枚举界划在临界值上", () => {
  const baseline = { runId: "a", status: "running", phases: [], agentsWorking: 0 };
  assert.equal(sessionWorkflowRunSummarySchema.safeParse(baseline).success, true);
  assert.equal(
    sessionWorkflowRunSummarySchema.safeParse({ ...baseline, status: "errored" }).success,
    true,
  );
  assert.equal(
    sessionWorkflowRunSummarySchema.safeParse({ ...baseline, stopReason: "user" }).success,
    true,
  );

  const negative = sessionWorkflowRunSummarySchema.safeParse({ ...baseline, agentsWorking: -1 });
  assert.equal(negative.success, false);
  assert.equal(firstIssuePath(negative), "agentsWorking");

  const fractional = sessionWorkflowRunSummarySchema.safeParse({
    ...baseline,
    agentsWorking: 1.5,
  });
  assert.equal(fractional.success, false);
  assert.equal(firstIssuePath(fractional), "agentsWorking");

  const badStatus = sessionWorkflowRunSummarySchema.safeParse({ ...baseline, status: "bogus" });
  assert.equal(badStatus.success, false);
  assert.equal(firstIssuePath(badStatus), "status");

  const badStopReason = sessionWorkflowRunSummarySchema.safeParse({
    ...baseline,
    stopReason: "bogus",
  });
  assert.equal(badStopReason.success, false);
  assert.equal(firstIssuePath(badStopReason), "stopReason");

  const emptyRunId = sessionWorkflowRunSummarySchema.safeParse({ ...baseline, runId: "" });
  assert.equal(emptyRunId.success, false);
  assert.equal(firstIssuePath(emptyRunId), "runId");

  const nanStartedAt = sessionWorkflowRunSummarySchema.safeParse({
    ...baseline,
    startedAt: Number.NaN,
  });
  assert.equal(nanStartedAt.success, false);
  assert.equal(firstIssuePath(nanStartedAt), "startedAt");

  // phases 与 agentsWorking 都是必填：缺席不是「默认空表」，而是整帧读不出。
  assert.equal(
    sessionWorkflowRunSummarySchema.safeParse({ runId: "a", status: "running" }).success,
    false,
  );
  assert.equal(
    sessionWorkflowRunSummarySchema.safeParse({ runId: "a", status: "running", phases: [] })
      .success,
    false,
  );
});

test("run 摘要的站点数组停在 maxPhases，站点 schema 只认四态灯", () => {
  const baseline = { runId: "a", status: "running", agentsWorking: 0 };
  const phases = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ name: `p${index}`, status: "pending" }));

  const atLimit = sessionWorkflowRunSummarySchema.safeParse({
    ...baseline,
    phases: phases(WORKFLOW_RUNS_LIMITS.maxPhases),
  });
  assert.equal(atLimit.success, true);

  const overLimit = sessionWorkflowRunSummarySchema.safeParse({
    ...baseline,
    phases: phases(WORKFLOW_RUNS_LIMITS.maxPhases + 1),
  });
  assert.equal(overLimit.success, false);
  assert.equal(firstIssuePath(overLimit), "phases");

  assert.equal(
    sessionWorkflowPhaseSummarySchema.safeParse({ name: "plan", status: "pending" }).success,
    true,
  );
  assert.equal(
    sessionWorkflowPhaseSummarySchema.safeParse({ name: "plan", status: "failed" }).success,
    true,
  );

  const queued = sessionWorkflowPhaseSummarySchema.safeParse({ name: "plan", status: "queued" });
  assert.equal(queued.success, false);
  assert.equal(firstIssuePath(queued), "status");

  const emptyName = sessionWorkflowPhaseSummarySchema.safeParse({ name: "", status: "pending" });
  assert.equal(emptyName.success, false);
  assert.equal(firstIssuePath(emptyName), "name");
});

test("站点 schema：alongside 只收非负整数，空数组合法", () => {
  assert.equal(
    sessionWorkflowPhaseSummarySchema.safeParse({ name: "p", status: "pending", alongside: [] })
      .success,
    true,
  );
  assert.equal(
    sessionWorkflowPhaseSummarySchema.safeParse({ name: "p", status: "pending", alongside: [0, 2] })
      .success,
    true,
  );

  const negative = sessionWorkflowPhaseSummarySchema.safeParse({
    name: "p",
    status: "pending",
    alongside: [-1],
  });
  assert.equal(negative.success, false);
  assert.equal(firstIssuePath(negative), "alongside.0");

  const fractional = sessionWorkflowPhaseSummarySchema.safeParse({
    name: "p",
    status: "pending",
    alongside: [1.5],
  });
  assert.equal(fractional.success, false);
  assert.equal(firstIssuePath(fractional), "alongside.0");
});

test("这族 schema 是剥离而不是拒绝：未知键被静默丢掉", () => {
  const parsed = sessionWorkflowActivitySchema.parse({
    runs: [{ runId: "a", status: "running", phases: [], agentsWorking: 0, extra: 1 }],
    topLevelUnknown: true,
  });
  assert.deepEqual(parsed, {
    runs: [{ runId: "a", status: "running", phases: [], agentsWorking: 0 }],
  });
});

// ── 跨字段不变量 ──

test("派生的摘要在任何一条主路径上都满足自身 schema", () => {
  const samples = [
    requireActivity([run({ runId: "a" })]),
    requireActivity(
      [
        run({
          runId: "a",
          toolCallId: "tool-call-1",
          phaseNames: ["plan", "build"],
          phaseAlongside: [[1], [0]],
          phases: [{ name: "plan", rounds: 1 }],
          currentPhase: "build",
          actors: [actor("site-1", "running")],
          nodes: [node("site-2", { phase: "nudged", phaseName: "plan" })],
        }),
        run({ runId: "b", status: "stopped", stopReason: "interrupted" }),
        run({ runId: "c", status: "completed", phases: [{ name: "only", rounds: 2 }] }),
      ],
      [work({ workId: "b", endedAt: 40, title: "  备份  " })],
    ),
  ];

  for (const sample of samples) {
    for (const summary of sample.runs) {
      assert.equal(sessionWorkflowRunSummarySchema.safeParse(summary).success, true);
    }
    assert.equal(sessionWorkflowActivitySchema.safeParse(sample).success, true);
  }
});
