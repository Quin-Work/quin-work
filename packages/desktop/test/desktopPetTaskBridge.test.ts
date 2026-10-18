import assert from "node:assert/strict";
import test from "node:test";
import {
  DISMISS_TTL_MS,
  createTaskBridgeState,
  dismissTask,
  mergeTaskSnapshot,
  removeTaskSender,
  resolveTaskSender,
  runningCount,
} from "../src/main/desktopPet/desktopPetTaskBridge.js";

test("跨窗口按 threadId 合并，某个窗口清空不影响其他窗口", () => {
  const state = createTaskBridgeState();
  mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "窗口一", status: "running" }]);
  mergeTaskSnapshot(state, 2, [{ threadId: "b", title: "窗口二", status: "attention" }]);
  assert.deepEqual(
    state.tasks.map((task) => task.threadId),
    ["b", "a"],
  );

  mergeTaskSnapshot(state, 1, []);
  assert.deepEqual(
    state.tasks.map((task) => task.threadId),
    ["b"],
  );
  assert.equal(state.tasksBySender.get(1)?.has("a"), false);
});

test("同一 threadId 由两个 sender 报告，A 清空后 B 仍保留", () => {
  const state = createTaskBridgeState();
  mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
  mergeTaskSnapshot(state, 2, [{ threadId: "a", title: "任务", status: "running" }]);
  assert.equal(state.tasks.length, 1);

  mergeTaskSnapshot(state, 1, []);
  assert.equal(state.tasksBySender.get(1)?.size, 0);
  assert.equal(state.tasksBySender.get(2)?.has("a"), true);
  assert.deepEqual(
    state.tasks.map((task) => task.threadId),
    ["a"],
  );
});

test("移除 sender 桶后重算聚合任务，缺失 sender 返回 false", () => {
  const state = createTaskBridgeState();
  mergeTaskSnapshot(state, 1, [
    { threadId: "a1", title: "窗口一任务", status: "running" },
    { threadId: "shared", title: "共享任务", status: "attention" },
  ]);
  mergeTaskSnapshot(state, 2, [
    { threadId: "b1", title: "窗口二任务", status: "error" },
    { threadId: "shared", title: "共享任务", status: "error" },
  ]);

  assert.equal(removeTaskSender(state, 1), true);
  assert.equal(state.tasksBySender.has(1), false);
  assert.equal(state.reportSeqBySender.has(1), false);
  assert.deepEqual(
    state.tasks.map((task) => task.threadId),
    ["b1", "shared"],
  );
  // shared 在 sender2 中也有上报：删除 sender1 后应保留 sender2 的版本。
  assert.equal(state.tasks.find((task) => task.threadId === "shared")?.status, "error");

  const before = state.tasks;
  assert.equal(removeTaskSender(state, 99), false);
  assert.equal(state.tasks, before);
});

test("同一 threadId 以最近一次上报为准，并触发完成边沿 token", () => {
  const state = createTaskBridgeState();
  mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
  const merged = mergeTaskSnapshot(state, 2, [
    { threadId: "a", title: "任务", status: "completed" },
  ]);
  assert.equal(merged.tasks[0]?.status, "completed");
  assert.equal(merged.completionToken, 1);
  assert.equal(state.tasksBySender.get(2)?.get("a")?.status, "completed");

  // 连续上报 completed 不再重复计数。
  const repeated = mergeTaskSnapshot(state, 2, [
    { threadId: "a", title: "任务", status: "completed" },
  ]);
  assert.equal(repeated.completionToken, 1);
});

test("attention → completed 也计完成边沿，error 切换不计数", () => {
  const state = createTaskBridgeState();
  mergeTaskSnapshot(state, 1, [{ threadId: "ask", title: "等待", status: "attention" }]);
  assert.equal(state.completionToken, 0);

  mergeTaskSnapshot(state, 1, [{ threadId: "ask", title: "等待", status: "completed" }]);
  assert.equal(state.completionToken, 1);

  mergeTaskSnapshot(state, 1, [
    { threadId: "ask", title: "等待", status: "completed" },
    { threadId: "run", title: "运行", status: "running" },
  ]);
  mergeTaskSnapshot(state, 1, [
    { threadId: "ask", title: "等待", status: "completed" },
    { threadId: "run", title: "运行", status: "error" },
  ]);
  assert.equal(state.completionToken, 1);
});

test("状态排序：attention → error → running → completed", () => {
  const state = createTaskBridgeState();
  mergeTaskSnapshot(state, 1, [
    { threadId: "done", title: "完成", status: "completed" },
    { threadId: "run", title: "运行", status: "running" },
    { threadId: "err", title: "失败", status: "error" },
    { threadId: "ask", title: "等待", status: "attention" },
  ]);
  assert.deepEqual(
    state.tasks.map((task) => task.threadId),
    ["ask", "err", "run", "done"],
  );
});

test("多窗口按最近上报合并：后上报的 completed 覆盖先上报的 running", () => {
  const state = createTaskBridgeState();
  const originalNow = Date.now;
  let now = 1_000_000;
  Date.now = () => now;
  try {
    // A 先报 running，B 后报 completed。
    mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
    now += 10;
    mergeTaskSnapshot(state, 2, [{ threadId: "a", title: "任务", status: "completed" }]);
    assert.equal(state.tasks[0]?.status, "completed");
    assert.equal(resolveTaskSender(state, "a"), 2);

    // B 再次上报（reportedAt 更新）后触发重算：A 桶里的陈旧 running 不能覆盖新状态。
    now += 10;
    mergeTaskSnapshot(state, 2, [{ threadId: "a", title: "任务", status: "completed" }]);
    now += 10;
    mergeTaskSnapshot(state, 3, []);
    assert.equal(state.tasks[0]?.status, "completed");
    assert.equal(resolveTaskSender(state, "a"), 2);
  } finally {
    Date.now = originalNow;
  }
});

test("sender 再次上报后应重新成为最近版本，不受 Map 插入顺序影响", () => {
  const state = createTaskBridgeState();
  // sender 1 先报 running，sender 2 后报 completed，随后 sender 1 又报 running。
  // 按“最近上报优先”，最终状态应回到 sender 1 的 running；
  // 旧的按 Map 插入顺序合并会让后插入的 sender 2 的 completed 错误胜出。
  mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
  mergeTaskSnapshot(state, 2, [{ threadId: "a", title: "任务", status: "completed" }]);
  mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);

  assert.equal(state.tasks[0]?.status, "running");
  assert.equal(resolveTaskSender(state, "a"), 1);
});

test("同状态任务按 sender 最近上报时间倒序", () => {
  const state = createTaskBridgeState();
  const originalNow = Date.now;
  let now = 1_000_000;
  Date.now = () => now;
  try {
    mergeTaskSnapshot(state, 1, [{ threadId: "older", title: "较早", status: "running" }]);
    now += 10;
    mergeTaskSnapshot(state, 2, [{ threadId: "newer", title: "较新", status: "running" }]);
    assert.deepEqual(
      state.tasks.map((task) => task.threadId),
      ["newer", "older"],
    );
  } finally {
    Date.now = originalNow;
  }
});

test("resolveTaskSender 找不到包含该任务的 sender 时返回 undefined", () => {
  const state = createTaskBridgeState();
  mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
  assert.equal(resolveTaskSender(state, "missing"), undefined);
});

test("dismiss 后在 TTL 内拒绝重新上报，过期后恢复", () => {
  const state = createTaskBridgeState();
  const originalNow = Date.now;
  const now = 1_000_000;
  Date.now = () => now;
  try {
    mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
    dismissTask(state, "a");
    assert.deepEqual(state.tasks, []);
    assert.equal(state.tasksBySender.get(1)?.has("a"), false);

    mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
    assert.deepEqual(state.tasks, []);

    Date.now = () => now + DISMISS_TTL_MS;
    mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
    assert.equal(state.tasks.length, 1);
  } finally {
    Date.now = originalNow;
  }
});

test("首次快照只含 completed 历史会话时不产生完成边沿", () => {
  const state = createTaskBridgeState();
  const first = mergeTaskSnapshot(state, 1, [
    { threadId: "old-1", title: "历史完成一", status: "completed" },
    { threadId: "old-2", title: "历史完成二", status: "completed" },
  ]);
  assert.equal(first.completionToken, 0);

  // 后续快照仍只有 completed 也不重复触发。
  const repeated = mergeTaskSnapshot(state, 1, [
    { threadId: "old-1", title: "历史完成一", status: "completed" },
  ]);
  assert.equal(repeated.completionToken, 0);

  // 先出现非 completed 前态、再变为 completed 才算完成边沿。
  mergeTaskSnapshot(state, 1, [
    { threadId: "old-1", title: "历史完成一", status: "running" },
  ]);
  const finished = mergeTaskSnapshot(state, 1, [
    { threadId: "old-1", title: "历史完成一", status: "completed" },
  ]);
  assert.equal(finished.completionToken, 1);
});

test("dismiss 后同状态快照仍被过滤", () => {
  const state = createTaskBridgeState();
  const originalNow = Date.now;
  const now = 1_000_000;
  Date.now = () => now;
  try {
    mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
    dismissTask(state, "a");
    assert.equal(state.dismissed.get("a")?.status, "running");

    const same = mergeTaskSnapshot(state, 1, [
      { threadId: "a", title: "任务", status: "running" },
    ]);
    assert.deepEqual(same.tasks, []);
    assert.equal(state.dismissed.has("a"), true);
  } finally {
    Date.now = originalNow;
  }
});

test("dismiss 后任务状态变化时重新出现", () => {
  const state = createTaskBridgeState();
  const originalNow = Date.now;
  const now = 1_000_000;
  Date.now = () => now;
  try {
    mergeTaskSnapshot(state, 1, [{ threadId: "a", title: "任务", status: "running" }]);
    dismissTask(state, "a");
    assert.deepEqual(state.tasks, []);

    // running → attention：状态推进，dismiss 记录被清除，任务重新出现。
    const attention = mergeTaskSnapshot(state, 1, [
      { threadId: "a", title: "任务", status: "attention" },
    ]);
    assert.deepEqual(
      attention.tasks.map((task) => task.status),
      ["attention"],
    );
    assert.equal(state.dismissed.has("a"), false);
  } finally {
    Date.now = originalNow;
  }
});

test("dismiss 已完成的会话后，重新运行为 running 时重新出现", () => {
  const state = createTaskBridgeState();
  const originalNow = Date.now;
  const now = 1_000_000;
  Date.now = () => now;
  try {
    mergeTaskSnapshot(state, 1, [{ threadId: "done", title: "任务", status: "running" }]);
    mergeTaskSnapshot(state, 1, [{ threadId: "done", title: "任务", status: "completed" }]);
    dismissTask(state, "done");
    assert.equal(state.dismissed.get("done")?.status, "completed");

    const rerun = mergeTaskSnapshot(state, 1, [
      { threadId: "done", title: "任务", status: "running" },
    ]);
    assert.deepEqual(
      rerun.tasks.map((task) => task.status),
      ["running"],
    );
    assert.equal(state.dismissed.has("done"), false);
  } finally {
    Date.now = originalNow;
  }
});

test("清洗非法任务并截断超长字段", () => {
  const state = createTaskBridgeState();
  mergeTaskSnapshot(state, 1, [
    { threadId: "ok", title: "x".repeat(500), status: "running" },
    { threadId: "bad", title: "非法状态", status: "streaming" },
    null,
    "not-a-task",
  ]);
  assert.equal(state.tasks.length, 1);
  assert.equal(state.tasks[0]?.title.length, 200);
  assert.equal(state.tasks[0]?.threadId, "ok");
});

test("运行计数只包含 running 与 attention", () => {
  const state = createTaskBridgeState();
  mergeTaskSnapshot(state, 1, [
    { threadId: "run", title: "运行", status: "running" },
    { threadId: "ask", title: "等待", status: "attention" },
    { threadId: "done", title: "完成", status: "completed" },
    { threadId: "err", title: "失败", status: "error" },
  ]);
  assert.equal(runningCount(state.tasks), 2);
});
