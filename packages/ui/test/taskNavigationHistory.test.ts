import assert from "node:assert/strict";
import test from "node:test";
import {
  canGoBack,
  canGoForward,
  createTaskNavigationHistory,
  goBack,
  goForward,
  isAutomationsNavEntry,
  isPluginStoreNavEntry,
  isSettingsNavEntry,
  isWorkspaceHomeNavEntry,
  pushAutomationsNavEntry,
  pushNavEntry,
  pushPluginStoreNavEntry,
  pushSettingsNavEntry,
  pushWorkspaceHomeNavEntry,
  removeTaskFromHistory,
  type TaskNavigationHistory,
  type WorkspaceNavEntry,
} from "../src/lib/taskNavigationHistory.js";

/**
 * Workspace 导航历史（浏览器式前进/后退栈）。
 *
 * 这层是纯数据 + 不可变更新，所以断言分三类：确定性映射（推入 → entries/cursor）、
 * 不变量（相邻去重、50 条上限、cursor 不越界、传入的 history 永不被改写）、
 * 以及删除任务的清理语义（automations / plugin-store 不属于 task 生命周期）。
 */

const entryAt = (history: TaskNavigationHistory, index: number): WorkspaceNavEntry => {
  const entry = history.entries[index];
  if (!entry) throw new Error(`历史里没有第 ${index} 条条目`);
  return entry;
};

const taskIdsOf = (history: TaskNavigationHistory): string[] =>
  history.entries.flatMap((entry) => (entry.kind === "task" ? [entry.taskId] : []));

const buildTaskHistory = (...taskIds: string[]): TaskNavigationHistory =>
  taskIds.reduce(
    (history, taskId) => pushNavEntry(history, "/w", taskId),
    createTaskNavigationHistory(),
  );

const expectBack = (
  history: TaskNavigationHistory,
): { history: TaskNavigationHistory; entry: WorkspaceNavEntry } => {
  const result = goBack(history);
  if (!result) throw new Error("期望还能后退一步");
  return result;
};

const expectForward = (
  history: TaskNavigationHistory,
): { history: TaskNavigationHistory; entry: WorkspaceNavEntry } => {
  const result = goForward(history);
  if (!result) throw new Error("期望还能前进一步");
  return result;
};

test("新建历史是空栈：entries 为空且 cursor 为 -1", () => {
  assert.deepEqual(createTaskNavigationHistory(), { entries: [], cursor: -1 });
});

test("三种导航目标依次入栈，cursor 停在栈顶", () => {
  let history = createTaskNavigationHistory();
  history = pushNavEntry(history, "/w", "t1");
  history = pushAutomationsNavEntry(history, "/w", undefined, "auto1", "workflow");
  history = pushPluginStoreNavEntry(history, "/w");

  assert.equal(history.entries.length, 3);
  assert.equal(history.cursor, 2);
  assert.deepEqual(history.entries, [
    { kind: "task", taskId: "t1", workspacePath: "/w" },
    { automationId: "auto1", automationTab: "workflow", kind: "automations", workspacePath: "/w" },
    { kind: "plugin-store", workspacePath: "/w" },
  ]);
  assert.equal(isAutomationsNavEntry(entryAt(history, 1)), true);
  assert.equal(isPluginStoreNavEntry(entryAt(history, 2)), true);
});

test("相邻去重：连续打开同一目标不入栈，换成别的目标才新增", () => {
  let history = pushNavEntry(createTaskNavigationHistory(), "/w", "t1");

  // 基准：目标确实换了 —— 必须新增一条
  history = pushNavEntry(history, "/w", "t2");
  assert.equal(history.entries.length, 2);
  assert.equal(history.cursor, 1);

  // 目标与栈顶相同 —— 不新增，且返回同一个引用（调用方可据此跳过状态广播）
  const again = pushNavEntry(history, "/w", "t2");
  assert.equal(again, history);
  assert.equal(again.entries.length, 2);
  assert.equal(again.cursor, 1);
});

test("去重只比较栈顶：A → B → A 会留下三条", () => {
  const history = buildTaskHistory("a", "b", "a");

  assert.deepEqual(taskIdsOf(history), ["a", "b", "a"]);
  assert.equal(history.cursor, 2);
  assert.equal(canGoBack(history), true);
});

test("同一路径不同 workspaceIdentity 是两个条目，空字符串身份等于没给", () => {
  let history = pushNavEntry(createTaskNavigationHistory(), "/w", "t1");
  history = pushNavEntry(history, "/w", "t1");
  assert.equal(history.entries.length, 1);

  history = pushNavEntry(history, "/w", "t1", "remote-1");
  assert.equal(history.entries.length, 2);
  assert.deepEqual(history.entries[1], {
    kind: "task",
    taskId: "t1",
    workspaceIdentity: "remote-1",
    workspacePath: "/w",
  });

  history = pushNavEntry(history, "/w", "t1", "remote-2");
  assert.equal(history.entries.length, 3);

  // 空字符串被当作「没有身份」：与不传身份产生的条目完全一致（连 key 都不落）
  assert.deepEqual(
    pushNavEntry(createTaskNavigationHistory(), "/w", "t1", ""),
    pushNavEntry(createTaskNavigationHistory(), "/w", "t1"),
  );
});

test("automations 条目按 automationId + 标签区分，回到主视图也是新条目", () => {
  let history = pushAutomationsNavEntry(createTaskNavigationHistory(), "/w");
  assert.equal(pushAutomationsNavEntry(history, "/w"), history);

  history = pushAutomationsNavEntry(history, "/w", undefined, "auto1");
  history = pushAutomationsNavEntry(history, "/w", undefined, "auto1", "scheduled");
  history = pushAutomationsNavEntry(history, "/w", undefined, "auto1", "workflow");
  assert.equal(history.entries.length, 4);

  const sameTabAgain = pushAutomationsNavEntry(history, "/w", undefined, "auto1", "workflow");
  assert.equal(sameTabAgain, history);

  // 从工作流详情退回自动化主视图：id/标签都不同，必须记一条
  const mainView = pushAutomationsNavEntry(history, "/w");
  assert.equal(mainView.entries.length, 5);
  assert.deepEqual(entryAt(mainView, 4), { kind: "automations", workspacePath: "/w" });
});

test("plugin-store 同样相邻去重，身份不同则新增", () => {
  let history = pushPluginStoreNavEntry(createTaskNavigationHistory(), "/w");
  assert.equal(pushPluginStoreNavEntry(history, "/w"), history);

  history = pushPluginStoreNavEntry(history, "/w", "id2");
  assert.equal(history.entries.length, 2);
  assert.deepEqual(entryAt(history, 1), {
    kind: "plugin-store",
    workspaceIdentity: "id2",
    workspacePath: "/w",
  });
});

test("后退前进按 cursor 移动，且不改写传入的 history", () => {
  const history = buildTaskHistory("a", "b", "c");
  assert.equal(canGoBack(history), true);
  assert.equal(canGoForward(history), false);

  const back = expectBack(history);
  assert.equal(back.history.cursor, 1);
  assert.equal(back.entry, history.entries[1]);
  assert.equal(history.cursor, 2);
  assert.equal(canGoForward(back.history), true);
  assert.equal(canGoForward(history), false);

  const forward = expectForward(back.history);
  assert.equal(forward.history.cursor, 2);
  assert.equal(forward.entry, history.entries[2]);
  // 已经在栈顶，再前进没有目标
  assert.equal(goForward(forward.history), null);
});

test("后退保留 workspaceIdentity，前进/后退到底都返回 null", () => {
  let history = pushNavEntry(createTaskNavigationHistory(), "/w", "a", "remote-9");
  history = pushNavEntry(history, "/w", "b", "remote-9");

  const back = expectBack(history);
  assert.deepEqual(back.entry, {
    kind: "task",
    taskId: "a",
    workspaceIdentity: "remote-9",
    workspacePath: "/w",
  });
  assert.equal(goBack(back.history), null);
});

test("空历史与单条历史：两端都动不了", () => {
  const empty = createTaskNavigationHistory();
  assert.equal(canGoBack(empty), false);
  assert.equal(canGoForward(empty), false);
  assert.equal(goBack(empty), null);
  assert.equal(goForward(empty), null);

  const single = pushNavEntry(empty, "/w", "solo");
  assert.equal(single.entries.length, 1);
  assert.equal(canGoBack(single), false);
  assert.equal(canGoForward(single), false);
  assert.equal(goBack(single), null);
  assert.equal(goForward(single), null);
});

test("上限 50 条：第 51 次入栈丢掉最旧的一条，cursor 仍在栈顶", () => {
  let history = createTaskNavigationHistory();
  for (let index = 0; index < 50; index += 1) {
    history = pushNavEntry(history, "/w", `t${index}`);
  }
  assert.equal(history.entries.length, 50);
  assert.equal(history.cursor, 49);
  assert.equal(taskIdsOf(history)[0], "t0");

  history = pushNavEntry(history, "/w", "t50");
  assert.equal(history.entries.length, 50);
  assert.equal(history.cursor, 49);
  assert.equal(taskIdsOf(history)[0], "t1");
  assert.equal(taskIdsOf(history)[49], "t50");
  assert.equal(canGoBack(history), true);
  assert.equal(canGoForward(history), false);
});

test("后退后再打开别的目标：cursor 之后的前进历史被截断", () => {
  const history = buildTaskHistory("a", "b", "c");
  const back = expectBack(history);

  const pushed = pushNavEntry(back.history, "/w", "z");
  assert.deepEqual(taskIdsOf(pushed), ["a", "b", "z"]);
  assert.equal(pushed.cursor, 2);
  assert.equal(canGoForward(pushed), false);
});

test("后退后重复选中当前条目：去重提前返回，前进历史原样保留", () => {
  const history = buildTaskHistory("a", "b", "c");
  const back = expectBack(history);

  const same = pushNavEntry(back.history, "/w", "b");
  assert.equal(same, back.history);
  assert.deepEqual(taskIdsOf(same), ["a", "b", "c"]);
  assert.equal(same.cursor, 1);
  assert.equal(canGoForward(same), true);
});

test("按 taskId 清理：命中的删除，未命中的原样返回同一个对象", () => {
  const history = buildTaskHistory("t1", "t2");

  assert.equal(removeTaskFromHistory(history, "other"), history);

  const removed = removeTaskFromHistory(history, "t1");
  assert.notEqual(removed, history);
  assert.deepEqual(taskIdsOf(removed), ["t2"]);
  assert.equal(removed.cursor, 0);
});

test("删除 task 会清掉该 taskId 的全部条目，含非相邻重复", () => {
  const history = buildTaskHistory("t1", "t2", "t1");
  const removed = removeTaskFromHistory(history, "t1");

  assert.deepEqual(taskIdsOf(removed), ["t2"]);
  assert.equal(removed.cursor, 0);
  assert.equal(canGoBack(removed), false);
});

test("删除清理按 taskId 而非路径：跨 workspace 的同名 taskId 一起删掉", () => {
  let history = pushNavEntry(createTaskNavigationHistory(), "/w1", "t1");
  history = pushNavEntry(history, "/w2", "t1");
  assert.equal(history.entries.length, 2);

  assert.deepEqual(removeTaskFromHistory(history, "t1"), { entries: [], cursor: -1 });
});

test("删除非当前条目：cursor 跟随原来那条，而不是停在原下标", () => {
  let history = createTaskNavigationHistory();
  history = pushNavEntry(history, "/w", "x");
  history = pushAutomationsNavEntry(history, "/w", undefined, "auto1", "workflow");
  history = pushNavEntry(history, "/w", "y");
  history = pushPluginStoreNavEntry(history, "/w");
  assert.equal(history.cursor, 3);

  const removed = removeTaskFromHistory(history, "x");
  assert.equal(removed.entries.length, 3);
  assert.equal(removed.cursor, 2);
  assert.equal(isPluginStoreNavEntry(entryAt(removed, removed.cursor)), true);
  assert.deepEqual(
    removed.entries.map((entry) => entry.kind),
    ["automations", "task", "plugin-store"],
  );
});

test("删除当前停留的 task：cursor 落到顶上来的那条，末尾则退到新的栈顶", () => {
  const history = buildTaskHistory("a", "b", "c");
  const atB = expectBack(history).history;
  assert.equal(atB.cursor, 1);

  const removedCurrent = removeTaskFromHistory(atB, "b");
  assert.deepEqual(taskIdsOf(removedCurrent), ["a", "c"]);
  assert.equal(taskIdsOf(removedCurrent)[removedCurrent.cursor], "c");

  const removedTail = removeTaskFromHistory(history, "c");
  assert.deepEqual(taskIdsOf(removedTail), ["a", "b"]);
  assert.equal(removedTail.cursor, 1);
  assert.equal(taskIdsOf(removedTail)[removedTail.cursor], "b");
});

test("只剩非 task 条目时不清空历史，task 全删才回到空栈", () => {
  let history = pushNavEntry(createTaskNavigationHistory(), "/w", "x");
  history = pushAutomationsNavEntry(history, "/w", undefined, "auto1", "scheduled");
  history = pushPluginStoreNavEntry(history, "/w");

  const stripped = removeTaskFromHistory(history, "x");
  assert.deepEqual(
    stripped.entries.map((entry) => entry.kind),
    ["automations", "plugin-store"],
  );
  assert.equal(stripped.cursor, 1);
  assert.equal(isPluginStoreNavEntry(entryAt(stripped, stripped.cursor)), true);

  const onlyTask = pushNavEntry(createTaskNavigationHistory(), "/w", "solo");
  const emptied = removeTaskFromHistory(onlyTask, "solo");
  assert.deepEqual(emptied, { entries: [], cursor: -1 });
  assert.equal(canGoBack(emptied), false);
  assert.equal(goBack(emptied), null);
});

test("删除 task 不会误伤 automations：automationId 与 taskId 同名也照样保留", () => {
  let history = pushNavEntry(createTaskNavigationHistory(), "/w", "shared");
  history = pushAutomationsNavEntry(history, "/w", undefined, "shared");
  history = pushPluginStoreNavEntry(history, "/w");

  // 基准：id 对不上时一条都不删，说明过滤是按 id 命中的
  assert.equal(removeTaskFromHistory(history, "other"), history);

  const removed = removeTaskFromHistory(history, "shared");
  assert.equal(removed.entries.length, 2);
  assert.deepEqual(
    removed.entries.map((entry) => entry.kind),
    ["automations", "plugin-store"],
  );
});


test("设置页与工作区占位条目参与前进/后退，并做相邻去重", () => {
  let history = createTaskNavigationHistory();
  history = pushNavEntry(history, "/w", "task-1");
  history = pushWorkspaceHomeNavEntry(history, "/w");
  history = pushSettingsNavEntry(history, "/w");

  assert.equal(history.entries.length, 3);
  assert.equal(canGoBack(history), true);
  assert.equal(canGoForward(history), false);

  const back = goBack(history);
  assert.ok(back);
  assert.equal(isWorkspaceHomeNavEntry(back.entry), true);
  assert.equal(canGoForward(back.history), true);

  const back2 = goBack(back.history);
  assert.ok(back2);
  assert.equal(isSettingsNavEntry(back2.entry), false);
  assert.equal(back2.entry.kind, "task");

  // 同一设置页连续入栈不会重复。
  let duplicate = pushSettingsNavEntry(createTaskNavigationHistory(), "/w");
  duplicate = pushSettingsNavEntry(duplicate, "/w");
  assert.equal(duplicate.entries.length, 1);
});
