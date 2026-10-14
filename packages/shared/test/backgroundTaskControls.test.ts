import assert from "node:assert/strict";
import test from "node:test";
import {
  collectVisibleQuinBackgroundTaskControlItems,
  getQuinBackgroundTaskControlItemElapsedMs,
  isActiveQuinBackgroundTaskControlItem,
  parseQuinBackgroundTaskControlItems,
  resolveQuinBackgroundTaskControlKind,
} from "../src/background-task-controls.js";

/**
 * 后台任务控件的**宽松解析**与可见性判定。
 *
 * 这里的数据来自 agent 的另一套命名（camelCase / snake_case 混用、状态词五花八门），
 * 所以解析是"尽力而为"的：认不出来的条目**丢弃**而不是猜。三条关键：
 *
 * 1. **jobId 优先取显式 id**：取消入口按 taskId 查 runtime 记录，落到 toolCallId
 *    会变成 `background_task_not_found`（原文注释点名过）；
 * 2. **状态词归一**：`done`/`succeeded`/`success` 都是 completed，不能只认一个；
 * 3. **只显示"活跃且够久"的任务**：刚起的任务一闪而过比不显示更糟。
 */

function withCommand(command: string, extra: Record<string, unknown> = {}) {
  return { command, ...extra };
}

test("kind：规范值只有 agent / bash；各种别名都收敛过去，认不出则 undefined", () => {
  assert.equal(resolveQuinBackgroundTaskControlKind({ taskKind: "agent" }), "agent");
  assert.equal(resolveQuinBackgroundTaskControlKind({ taskKind: "bash" }), "bash");
  // 别名收敛：历史记录里 shell / terminal / local_bash 都指同一种任务。
  for (const alias of ["shell", "terminal", "local_bash", "background_bash", "background_shell"]) {
    assert.equal(resolveQuinBackgroundTaskControlKind({ taskKind: alias }), "bash", alias);
  }
  for (const alias of ["local_agent", "subagent", "background_agent"]) {
    assert.equal(resolveQuinBackgroundTaskControlKind({ taskKind: alias }), "agent", alias);
  }
  // 非对象与未知值一律 undefined（不猜）。
  assert.equal(resolveQuinBackgroundTaskControlKind({ taskKind: "something-else" }), undefined);
  assert.equal(resolveQuinBackgroundTaskControlKind(null), undefined);
  assert.equal(resolveQuinBackgroundTaskControlKind("agent"), undefined);
  assert.equal(resolveQuinBackgroundTaskControlKind([]), undefined);
});

test("解析：非数组输入返回空数组（不抛错）", () => {
  assert.deepEqual(parseQuinBackgroundTaskControlItems(null), []);
  assert.deepEqual(parseQuinBackgroundTaskControlItems({}), []);
  assert.deepEqual(parseQuinBackgroundTaskControlItems("x"), []);
});

test("解析：认不出 kind 或没有命令/描述的条目被丢弃", () => {
  const parsed = parseQuinBackgroundTaskControlItems([
    { taskKind: "agent" },
    { command: "npm run dev" },
    withCommand("npm run dev", { taskKind: "bash" }),
  ]);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0]?.command, "npm run dev");
});

test("解析：agent 类优先用描述当展示文案，bash 类优先用命令", () => {
  const [agentTask] = parseQuinBackgroundTaskControlItems([
    withCommand("echo hi", { description: "分析仓库", taskKind: "agent" }),
  ]);
  assert.equal(agentTask?.command, "分析仓库");

  const [shellTask] = parseQuinBackgroundTaskControlItems([
    withCommand("npm run dev", { description: "开发服务器", taskKind: "bash" }),
  ]);
  assert.equal(shellTask?.command, "npm run dev");
});

test("解析：jobId 优先取显式 id（落到 toolCallId 会让取消入口找不到 runtime 记录）", () => {
  const [byTaskId] = parseQuinBackgroundTaskControlItems([
    withCommand("npm run dev", { taskKind: "bash", taskId: "task-1", toolCallId: "call-1" }),
  ]);
  assert.equal(byTaskId?.jobId, "task-1");
  assert.equal(byTaskId?.toolCallId, "call-1");

  // snake_case 变体同样认。
  const [bySnake] = parseQuinBackgroundTaskControlItems([
    withCommand("npm run dev", { background_task_id: "task-2", taskKind: "bash" }),
  ]);
  assert.equal(bySnake?.jobId, "task-2");
});

test("解析：没有显式 id 时合成一个稳定 jobId（同输入同结果）", () => {
  const input = [
    withCommand("npm run dev", { pid: 42, startedAt: 1_700_000_000_000, taskKind: "bash" }),
  ];
  const first = parseQuinBackgroundTaskControlItems(input)[0]?.jobId;
  const second = parseQuinBackgroundTaskControlItems(input)[0]?.jobId;
  assert.equal(first, second);
  assert.equal(first?.startsWith("background-task:42:"), true);
});

test("解析：同 jobId 的重复条目后者覆盖前者（Map 语义，避免列表里出现两行同一任务）", () => {
  const parsed = parseQuinBackgroundTaskControlItems([
    withCommand("npm run dev", { status: "running", taskId: "t", taskKind: "bash" }),
    withCommand("npm run dev", { status: "completed", taskId: "t", taskKind: "bash" }),
  ]);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0]?.status, "completed");
});

test("状态归一：同义词都收敛到六个规范状态", () => {
  const statusOf = (status: string) =>
    parseQuinBackgroundTaskControlItems([withCommand("x", { status, taskKind: "bash" })])[0]
      ?.status;

  for (const synonym of ["queued", "scheduled", "starting", "pending"]) {
    assert.equal(statusOf(synonym), "pending", synonym);
  }
  for (const synonym of ["running", "in_progress", "started", "active"]) {
    assert.equal(statusOf(synonym), "running", synonym);
  }
  for (const synonym of ["completed", "complete", "success", "succeeded", "done"]) {
    assert.equal(statusOf(synonym), "completed", synonym);
  }
  for (const synonym of ["failed", "failure", "error", "spawn_error"]) {
    assert.equal(statusOf(synonym), "failed", synonym);
  }
  for (const synonym of ["killed", "cancelled", "canceled", "stopped", "terminated", "timeout"]) {
    assert.equal(statusOf(synonym), "killed", synonym);
  }
  for (const synonym of ["lost", "unknown"]) {
    assert.equal(statusOf(synonym), "lost", synonym);
  }
});

test("状态归一：认不出的状态**默认按 running 处理**（刻意的保守选择）", () => {
  const statusOf = (status: string) =>
    parseQuinBackgroundTaskControlItems([withCommand("x", { status, taskKind: "bash" })])[0]
      ?.status;
  // 这不是"漏了分支"，而是刻意：未知状态当成还在跑，用户至少还能看到并取消它；
  // 反过来当成"已完成"会让一个真的还在跑的任务从面板上消失。
  assert.equal(statusOf("weird-state"), "running");
  assert.equal(statusOf(""), "running");
});

test("状态归一：大小写、连字符与空格变体同样命中", () => {
  const statusOf = (status: string) =>
    parseQuinBackgroundTaskControlItems([withCommand("x", { status, taskKind: "bash" })])[0]
      ?.status;
  assert.equal(statusOf("IN_PROGRESS"), "running");
  assert.equal(statusOf("Completed"), "completed");
  assert.equal(statusOf("in-progress"), "running");
  assert.equal(statusOf("  in progress  "), "running");
  assert.equal(statusOf("TIMED_OUT"), "killed");
});

test("活跃判定：只有 running 算活跃（pending 不算——队列里还没开始跑）", () => {
  const make = (status: string) =>
    parseQuinBackgroundTaskControlItems([withCommand("x", { status, taskKind: "bash" })])[0]!;
  assert.equal(isActiveQuinBackgroundTaskControlItem(make("running")), true);
  // 这是刻意的收窄：面板是"正在跑的任务"，排队中的任务没有可控制的对象。
  assert.equal(isActiveQuinBackgroundTaskControlItem(make("pending")), false);
  assert.equal(isActiveQuinBackgroundTaskControlItem(make("completed")), false);
  assert.equal(isActiveQuinBackgroundTaskControlItem(make("failed")), false);
  assert.equal(isActiveQuinBackgroundTaskControlItem(make("killed")), false);
  assert.equal(isActiveQuinBackgroundTaskControlItem(make("lost")), false);
});

test("耗时：取「从开始到现在」与「自报耗时」的较大者，且不为负", () => {
  const base = { command: "x", jobId: "j", status: "running", taskKind: "bash" } as const;

  assert.equal(
    getQuinBackgroundTaskControlItemElapsedMs({ ...base, startedAt: 1_000 }, 5_000),
    4_000,
  );
  // 自报耗时更大时用它（远端时钟可能与本机不同步）。
  assert.equal(
    getQuinBackgroundTaskControlItemElapsedMs(
      { ...base, elapsedMs: 9_000, startedAt: 1_000 },
      5_000,
    ),
    9_000,
  );
  // now 早于 startedAt（时钟回拨）时夹到 0，不出现负耗时。
  assert.equal(getQuinBackgroundTaskControlItemElapsedMs({ ...base, startedAt: 9_000 }, 5_000), 0);
});

test("可见列表：只留活跃且超过阈值的任务，并按耗时从长到短", () => {
  const parsed = parseQuinBackgroundTaskControlItems([
    withCommand("a", { startedAt: 0, status: "running", taskId: "a", taskKind: "bash" }),
    withCommand("b", { startedAt: 0, status: "running", taskId: "b", taskKind: "bash" }),
    withCommand("c", { startedAt: 0, status: "completed", taskId: "c", taskKind: "bash" }),
  ]);
  const now = 100_000;
  const visible = collectVisibleQuinBackgroundTaskControlItems(parsed, now, 30_000);

  assert.deepEqual(
    visible.map((job) => job.jobId),
    ["a", "b"],
  );
  // 已完成的任务即使很久也不显示（它不是"正在跑"）。
  assert.equal(
    visible.some((job) => job.jobId === "c"),
    false,
  );
  // 每个条目都带上了算好的耗时。
  assert.equal(visible[0]?.elapsedMs, now);
});

test("可见列表：未达阈值的任务不显示（一闪而过比不显示更糟）", () => {
  const parsed = parseQuinBackgroundTaskControlItems([
    withCommand("a", { startedAt: 95_000, status: "running", taskId: "a", taskKind: "bash" }),
  ]);
  assert.deepEqual(collectVisibleQuinBackgroundTaskControlItems(parsed, 100_000, 30_000), []);
  // 阈值刚好达到时显示（是 >= 而不是 >）。
  assert.equal(collectVisibleQuinBackgroundTaskControlItems(parsed, 125_000, 30_000).length, 1);
});
