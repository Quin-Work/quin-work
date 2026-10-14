import type { IQuinTaskService } from "@quin/services";

/**
 * 受限连接的假 task service（FR-4.4 测试用）。
 *
 * 每个方法都记一条调用流水，用来断言「被拒时一步都没触达底层」。
 *
 * 两条必须守住的约定：
 * 1. **方法与真实接口对齐**：缺一个，代理就会落到「非函数」分支把 `undefined` 当结果返回，
 *    断言退化成 `TypeError`，反而测不出规则本身（本文件从测试里拆出来就是为了这件事）。
 * 2. **动态事件返回函数**：`ProxyChannel.listen` 会立刻调用返回值来订阅，返回 Promise 等于订阅失败。
 */
export function fakeTaskService(
  calls: string[],
  // taskId → 工作区；不在表里表示"解析不到"（失败关闭路径）。
  taskWorkspaces: Record<string, { workspaceIdentity?: string; workspacePath: string }> = {},
) {
  const byTaskId = (name: string) => (params: { taskId: string }) => {
    calls.push(`${name}:${params.taskId}`);
    return Promise.resolve(undefined);
  };
  const byBothKeys =
    (name: string) =>
    (params: { workspacePath: string; taskId?: string; sourceTaskId?: string }) => {
      calls.push(`${name}:${params.workspacePath}:${params.taskId ?? params.sourceTaskId ?? ""}`);
      return Promise.resolve(undefined);
    };
  const byWorkspace =
    (name: string) =>
    (params: { workspacePath?: string } = {}) => {
      calls.push(`${name}:${params.workspacePath ?? ""}`);
      return Promise.resolve(undefined);
    };
  const event = (name: string) => (key: unknown) => {
    calls.push(`${name}:${typeof key === "string" ? key : JSON.stringify(key)}`);
    return () => ({ dispose: () => {} });
  };

  return {
    resolveTaskWorkspace: (params: { taskId: string }) => {
      calls.push(`resolveTaskWorkspace:${params.taskId}`);
      return Promise.resolve(taskWorkspaces[params.taskId]);
    },
    sendSessionMessageDeliveryResult: (result: { requestId: string }) => {
      calls.push(`sendSessionMessageDeliveryResult:${result.requestId}`);
      return Promise.resolve();
    },
    sendPrompt: (params: { taskId: string }) => {
      calls.push(`sendPrompt:${params.taskId}`);
      return Promise.resolve();
    },
    setModel: (params: { taskId: string }) => {
      calls.push(`setModel:${params.taskId}`);
      return Promise.resolve([]);
    },
    getModelTrajectory: (params: { taskId: string }) => {
      calls.push(`getModelTrajectory:${params.taskId}`);
      return Promise.resolve([]);
    },
    closeTask: (params: { taskId: string }) => {
      calls.push(`closeTask:${params.taskId}`);
      return Promise.resolve();
    },
    listGroupedTaskViewStructure: (params: {
      workspaceScopes: Array<{ workspacePath: string }>;
    }) => {
      calls.push(
        `listGroupedTaskViewStructure:${params.workspaceScopes.map((s) => s.workspacePath).join(",")}`,
      );
      return Promise.resolve({ groups: [] });
    },
    listTasks: (params: { workspacePath: string }) => {
      calls.push(`listTasks:${params.workspacePath}`);
      return Promise.resolve([{ taskId: `task-${params.workspacePath}` }]);
    },
    listPinnedTaskIds: () => {
      calls.push("listPinnedTaskIds");
      return Promise.resolve(["pinned-1"]);
    },
    listTaskList: (query: { workspaceScopes: Array<{ workspacePath: string }> }) => {
      calls.push(`listTaskList:${query.workspaceScopes.map((s) => s.workspacePath).join(",")}`);
      return Promise.resolve({ hasMore: false, items: [], total: query.workspaceScopes.length });
    },
    getTaskSnapshot: (params: { workspacePath: string }) => {
      calls.push(`getTaskSnapshot:${params.workspacePath}`);
      return Promise.resolve({ ok: true });
    },
    createTask: (params: { workspacePath: string }) => {
      calls.push(`createTask:${params.workspacePath}`);
      return Promise.resolve({ taskId: "new" });
    },

    // ---- 只带 taskId 的一批（按 resolveTaskWorkspace 判定） ----
    compactSession: byTaskId("compactSession"),
    getTaskNativeSessionLogFile: byTaskId("getTaskNativeSessionLogFile"),
    getTaskSessionFilePath: byTaskId("getTaskSessionFilePath"),
    getTaskTokenUsage: byTaskId("getTaskTokenUsage"),
    goalSession: byTaskId("goalSession"),
    respondElicitation: byTaskId("respondElicitation"),
    respondPermission: byTaskId("respondPermission"),
    resumeTask: byTaskId("resumeTask"),
    setAssistantMessageFeedback: byTaskId("setAssistantMessageFeedback"),
    stopGeneration: byTaskId("stopGeneration"),

    // ---- 两个键都要过的一批（路由键 + 归属） ----
    archiveTask: byBothKeys("archiveTask"),
    branchTaskFromPrompt: byBothKeys("branchTaskFromPrompt"),
    cancelTaskCommand: byBothKeys("cancelTaskCommand"),
    deleteArchivedTask: byBothKeys("deleteArchivedTask"),
    deleteTask: byBothKeys("deleteTask"),
    enqueueTaskCommand: byBothKeys("enqueueTaskCommand"),
    promoteTaskCommand: byBothKeys("promoteTaskCommand"),
    renameTask: byBothKeys("renameTask"),
    setTaskPinned: byBothKeys("setTaskPinned"),
    setTaskUnread: byBothKeys("setTaskUnread"),
    unarchiveTask: byBothKeys("unarchiveTask"),

    // ---- 只带 workspacePath 的一批 ----
    deleteArchivedTasks: byWorkspace("deleteArchivedTasks"),
    importClaudeSessions: byWorkspace("importClaudeSessions"),
    restartWorkspaceProcess: byWorkspace("restartWorkspaceProcess"),
    scanImportableClaudeSessions: byWorkspace("scanImportableClaudeSessions"),

    // ---- 动态订阅：返回 Event（函数），不是 Promise ----
    onDynamicStreamEvent: event("onDynamicStreamEvent"),
    onDynamicTaskReady: event("onDynamicTaskReady"),
    onDynamicTaskTerminalOutcome: event("onDynamicTaskTerminalOutcome"),
    onDynamicTaskEvent: event("onDynamicTaskEvent"),
    onDynamicWorkspaceEvent: event("onDynamicWorkspaceEvent"),

    // ---- 全域方法：受限连接一律被拒 ----
    createTaskGroup: (params: { title?: string } = {}) => {
      calls.push(`createTaskGroup:${params.title ?? ""}`);
      return Promise.resolve({ groupId: "g-new" });
    },
    renameTaskGroup: (params: { groupId: string }) => {
      calls.push(`renameTaskGroup:${params.groupId}`);
      return Promise.resolve();
    },
    updateTaskGroupColor: (params: { groupId: string }) => {
      calls.push(`updateTaskGroupColor:${params.groupId}`);
      return Promise.resolve();
    },
    deleteTaskGroup: (params: { groupId: string }) => {
      calls.push(`deleteTaskGroup:${params.groupId}`);
      return Promise.resolve();
    },
    applyGroupedTaskViewOrder: () => {
      calls.push("applyGroupedTaskViewOrder");
      return Promise.resolve({});
    },
    resolveLegacyImportDefaults: () => {
      calls.push("resolveLegacyImportDefaults");
      return Promise.resolve({});
    },
    runLegacyImport: () => {
      calls.push("runLegacyImport");
      return Promise.resolve({});
    },
    restoreLegacyImportSnapshot: (params: { snapshotDir: string }) => {
      calls.push(`restoreLegacyImportSnapshot:${params.snapshotDir}`);
      return Promise.resolve({ targetDir: "/tmp/x" });
    },
  } as unknown as IQuinTaskService;
}
