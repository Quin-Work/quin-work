import assert from "node:assert/strict";
import test from "node:test";
import type { IQuinTaskService } from "@quin/services";
import {
  WORKSPACE_NOT_ACCESSIBLE_ERROR,
  createWorkspaceScopedTaskService,
} from "../src/server-core/wsWorkspaceScope.js";
import { fakeTaskService } from "./helpers/fakeTaskService.js";

/**
 * `/ws` 的工作区授权范围（FR-4.4）：**执行侧**——按连接过滤的 task service。
 *
 * 范围解析（哪些工作区可见）在 `server-core-ws-workspace-scope.test.ts`；这里只关心
 * 「拿到范围之后，每个方法对受限连接意味着什么」。接口的 68 个方法逐个归类的表在
 * `../src/server-core/wsWorkspaceScopeMethods.ts`。
 */

// 假服务在 `./helpers/fakeTaskService.ts`：它必须与真实接口逐方法对齐，
// 缺一个就会落到代理的「非函数」分支，把断言退化成 TypeError（理由写在那个文件里）。

const RESTRICTED = { kind: "restricted", keys: new Set(["/mine"]) } as const;

/** 判定本身会调 `resolveTaskWorkspace`（那是授权依据）；除此之外不该有任何触达。 */
const touchBeyondResolve = (calls: string[]) =>
  calls.filter((call) => !call.startsWith("resolveTaskWorkspace:"));

test("不受限时原样返回服务对象（共享凭据路径零改动）", () => {
  const service = fakeTaskService([]);

  const scoped = createWorkspaceScopedTaskService(service, { kind: "all" });

  assert.equal(scoped, service);
});

test("受限连接枚举别人的工作区得到空结果，且不触达底层服务", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls), RESTRICTED);

  assert.deepEqual(await scoped.listTasks({ workspacePath: "/theirs" }), []);
  assert.deepEqual(await scoped.listPinnedTaskIds(), []);
  assert.deepEqual(calls, [], "越界请求不应落到真实实现上");
});

test("受限连接枚举自己的工作区照常放行", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls), RESTRICTED);

  const tasks = await scoped.listTasks({ workspacePath: "/mine" });

  assert.equal(tasks.length, 1);
  assert.deepEqual(calls, ["listTasks:/mine"]);
});

function createWorkspaceScopedServiceForReads(): IQuinTaskService {
  return createWorkspaceScopedTaskService(fakeTaskService([]), RESTRICTED);
}

test("受限连接按 id 读别人的工作区直接拒绝（不是静默返回空）", async () => {
  const scoped = createWorkspaceScopedServiceForReads();

  await assert.rejects(
    () => scoped.getTaskSnapshot({ taskId: "t", workspacePath: "/theirs" }),
    new RegExp(WORKSPACE_NOT_ACCESSIBLE_ERROR),
  );
});

test("受限连接不能在别人的工作区里建任务", async () => {
  const scoped = createWorkspaceScopedTaskService(fakeTaskService([]), RESTRICTED);

  await assert.rejects(
    () => scoped.createTask({ workspacePath: "/theirs" }),
    new RegExp(WORKSPACE_NOT_ACCESSIBLE_ERROR),
  );
});

test("多工作区查询只保留可见的那些；全不可见时返回空结果", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls), RESTRICTED);

  const mixed = await scoped.listTaskList({
    kind: "all",
    sortBy: "updatedAt",
    workspaceScopes: [{ workspacePath: "/mine" }, { workspacePath: "/theirs" }],
  } as never);
  assert.deepEqual(calls, ["listTaskList:/mine"], "只应把可见 scope 传下去");
  assert.equal((mixed as { total: number }).total, 1);

  calls.length = 0;
  const none = await scoped.listTaskList({
    kind: "all",
    sortBy: "updatedAt",
    workspaceScopes: [{ workspacePath: "/theirs" }],
  } as never);
  assert.deepEqual(none, { hasMore: false, items: [], total: 0 });
  assert.deepEqual(calls, []);
});

test("未登记在过滤表里的方法原样透传（不误伤其它能力）", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls), RESTRICTED);

  // 用一个**既不带工作区 scope、也不带 taskId** 的方法验证透传：
  // 这类方法（如投递回执）本身不触达工作区数据，授权层无从也无需判定。
  await scoped.sendSessionMessageDeliveryResult({ requestId: "r-1" } as never);

  assert.deepEqual(calls, ["sendSessionMessageDeliveryResult:r-1"]);
});

// ---------------------------------------------------------------------------
// 只带 taskId 的方法（FR-4.4）：判定依据是与操作同源的 resolveTaskWorkspace
// ---------------------------------------------------------------------------

const TASK_MAP = {
  "own-task": { workspacePath: "/mine" },
  "their-task": { workspacePath: "/theirs" },
};

test("只带 taskId 的方法：别人的会话被拒，自己的会话放行，且被拒时不触达底层方法", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls, TASK_MAP), RESTRICTED);

  await assert.rejects(
    () => scoped.sendPrompt({ queryId: "q-1", taskId: "their-task", traceId: "t-1" } as never),
    new RegExp(WORKSPACE_NOT_ACCESSIBLE_ERROR, "u"),
  );
  // 关键：拒绝发生在**调用底层之前**——否则「拒绝」只是句口号。
  assert.deepEqual(calls, ["resolveTaskWorkspace:their-task"]);

  calls.length = 0;
  await scoped.setModel({ modelSelection: {} as never, taskId: "own-task", traceId: "t-1" });
  assert.deepEqual(calls, ["resolveTaskWorkspace:own-task", "setModel:own-task"]);
});

test("解析不到 taskId 时失败关闭（不是放行、也不是上游故障）", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls, TASK_MAP), RESTRICTED);

  await assert.rejects(
    () => scoped.getModelTrajectory({ taskId: "unknown-task" }),
    new RegExp(WORKSPACE_NOT_ACCESSIBLE_ERROR, "u"),
  );
  await assert.rejects(
    () => scoped.closeTask({} as never),
    new RegExp(WORKSPACE_NOT_ACCESSIBLE_ERROR, "u"),
  );
  assert.deepEqual(calls, ["resolveTaskWorkspace:unknown-task"]);
});

test("事件订阅（裸字符串 taskId）：判定放行才订阅底层，拒绝与退订都不留流", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls, TASK_MAP), RESTRICTED);

  // 别人的 taskId：事件照给（`listen` 是同步调用），但判定之后**不会**订阅底层 emitter。
  const denied = scoped.onDynamicStreamEvent("their-task") as unknown as {
    (listener: (event: unknown) => void): { dispose(): void };
  };
  assert.equal(typeof denied, "function");
  const deniedDisposable = denied(() => {});
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(calls, ["resolveTaskWorkspace:their-task"]);
  deniedDisposable.dispose();

  // 自己的 taskId：判定放行 → 订阅底层；同一个 id 再来一次直接用缓存，不再解析。
  calls.length = 0;
  scoped.onDynamicStreamEvent("own-task")(() => {});
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(calls, ["resolveTaskWorkspace:own-task", "onDynamicStreamEvent:own-task"]);

  calls.length = 0;
  scoped.onDynamicStreamEvent("own-task")(() => {});
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(calls, ["onDynamicStreamEvent:own-task"]);

  // 判定还没回来就退订：判定结果再放行也不订阅（不留没人收的流）。
  calls.length = 0;
  scoped
    .onDynamicStreamEvent("own-task")(() => {})
    .dispose();
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(calls, []);
});

test("解析结果本身也不外泄：受限调用者拿不到不可见工作区的映射", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls, TASK_MAP), RESTRICTED);

  // 自己的：如实返回（上层还需要它做展示）
  assert.deepEqual(await scoped.resolveTaskWorkspace({ taskId: "own-task" }), {
    workspacePath: "/mine",
  });
  // 别人的：返回 undefined，不暴露路径
  assert.equal(await scoped.resolveTaskWorkspace({ taskId: "their-task" }), undefined);
  // 解析不到：同样是 undefined
  assert.equal(await scoped.resolveTaskWorkspace({ taskId: "unknown" }), undefined);
});

test("分组视图结构：只按可见 workspaces 求结构，全不可见时给空 scopes", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls, TASK_MAP), RESTRICTED);

  await scoped.listGroupedTaskViewStructure({
    workspaceScopes: [{ workspacePath: "/theirs" }, { workspacePath: "/mine" }],
  } as never);
  assert.deepEqual(calls, ["listGroupedTaskViewStructure:/mine"]);
});

test("工作区/会话事件订阅：别人的发空事件，自己的放行（同步，不能返回 Promise）", () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls, TASK_MAP), RESTRICTED);

  // `ProxyChannel.listen` 立刻调用返回值来订阅：返回 Promise 等于订阅失败，
  // 所以拒绝信号只能是空事件。这里同时钉住「返回的是函数」。
  const denied = scoped.onDynamicWorkspaceEvent({ workspacePath: "/theirs" } as never, {} as never);
  assert.equal(typeof denied, "function");
  assert.deepEqual(calls, []);

  const theirs = scoped.onDynamicTaskEvent({
    workspacePath: "/theirs",
    taskId: "their-task",
  } as never);
  assert.equal(typeof theirs, "function");
  assert.deepEqual(calls, []);

  const mine = scoped.onDynamicWorkspaceEvent({ workspacePath: "/mine" } as never, {} as never);
  assert.equal(typeof mine, "function");
  assert.deepEqual(calls, ['onDynamicWorkspaceEvent:{"workspacePath":"/mine"}']);

  const own = scoped.onDynamicTaskEvent({ workspacePath: "/mine", taskId: "own-task" } as never);
  assert.equal(typeof own, "function");
  assert.deepEqual(
    calls.at(-1),
    'onDynamicTaskEvent:{"workspacePath":"/mine","taskId":"own-task"}',
  );
});

test("两个键都要过：错配（自己的工作区 + 别人的 taskId）一律被拒", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls, TASK_MAP), RESTRICTED);

  for (const call of [
    () => scoped.enqueueTaskCommand({ workspacePath: "/mine", taskId: "their-task" } as never),
    () => scoped.cancelTaskCommand({ workspacePath: "/mine", taskId: "their-task" } as never),
    () => scoped.deleteTask({ workspacePath: "/mine", taskId: "their-task" } as never),
    () => scoped.renameTask({ workspacePath: "/mine", taskId: "their-task" } as never),
    () =>
      scoped.branchTaskFromPrompt({ workspacePath: "/mine", sourceTaskId: "their-task" } as never),
  ]) {
    await assert.rejects(call, new RegExp(WORKSPACE_NOT_ACCESSIBLE_ERROR, "u"));
  }
  // 一个都不能真的触达底层（`resolveTaskWorkspace` 是判定依据，不算触达）。
  assert.deepEqual(touchBeyondResolve(calls), []);

  // 两个键都属于自己：放行。
  calls.length = 0;
  await scoped.deleteTask({ workspacePath: "/mine", taskId: "own-task" } as never);
  assert.deepEqual(calls, ["resolveTaskWorkspace:own-task", "deleteTask:/mine:own-task"]);
});

test("新增的按 taskId 方法与工作区读写：别人一律被拒，自己放行", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls, TASK_MAP), RESTRICTED);

  for (const call of [
    () => scoped.respondPermission({ taskId: "their-task" } as never),
    () => scoped.respondElicitation({ taskId: "their-task" } as never),
    () => scoped.stopGeneration({ taskId: "their-task" } as never),
    () => scoped.getTaskTokenUsage({ taskId: "their-task" } as never),
    () => scoped.getTaskSessionFilePath({ taskId: "their-task" } as never),
    () => scoped.restartWorkspaceProcess({ workspacePath: "/theirs" } as never),
    () => scoped.deleteArchivedTasks({ workspacePath: "/theirs" } as never),
    () => scoped.importClaudeSessions({ workspacePath: "/theirs" } as never),
    // scan 的 workspacePath 可选：省略即「按服务器本机全量扫描」，对受限调用者同样拒绝。
    () => scoped.scanImportableClaudeSessions({} as never),
  ]) {
    await assert.rejects(call, new RegExp(WORKSPACE_NOT_ACCESSIBLE_ERROR, "u"));
  }
  assert.deepEqual(touchBeyondResolve(calls), []);

  calls.length = 0;
  await scoped.respondPermission({ taskId: "own-task" } as never);
  await scoped.restartWorkspaceProcess({ workspacePath: "/mine" } as never);
  await scoped.scanImportableClaudeSessions({ workspacePath: "/mine" } as never);
  assert.deepEqual(calls, [
    "resolveTaskWorkspace:own-task",
    "respondPermission:own-task",
    "restartWorkspaceProcess:/mine",
    "scanImportableClaudeSessions:/mine",
  ]);
});

test("全局元数据与本机导入：受限连接一律被拒（理由见实现注释）", async () => {
  const calls: string[] = [];
  const scoped = createWorkspaceScopedTaskService(fakeTaskService(calls, TASK_MAP), RESTRICTED);

  // 分组是全局对象（schema：task_groups 只有 group_id），删除还会级联成员。
  for (const call of [
    () => scoped.createTaskGroup({ title: "新分组" } as never),
    () => scoped.renameTaskGroup({ groupId: "g-1", title: "改名" } as never),
    () => scoped.updateTaskGroupColor({ color: "gray", groupId: "g-1" } as never),
    () => scoped.deleteTaskGroup({ groupId: "g-1" } as never),
    () => scoped.applyGroupedTaskViewOrder({} as never),
  ]) {
    await assert.rejects(call, new RegExp(WORKSPACE_NOT_ACCESSIBLE_ERROR, "u"));
  }

  // legacy import 直接读写服务器本机文件系统。
  for (const call of [
    () => scoped.resolveLegacyImportDefaults({} as never),
    () => scoped.runLegacyImport({} as never),
    () => scoped.restoreLegacyImportSnapshot({ snapshotDir: "/tmp/x" } as never),
  ]) {
    await assert.rejects(call, new RegExp(WORKSPACE_NOT_ACCESSIBLE_ERROR, "u"));
  }

  // 一个都不能真的触达底层。
  assert.deepEqual(calls, []);
});

test("共享凭据路径不受这些新规则影响（原样返回）", () => {
  const service = fakeTaskService([]);

  assert.equal(createWorkspaceScopedTaskService(service, { kind: "all" }), service);
});
