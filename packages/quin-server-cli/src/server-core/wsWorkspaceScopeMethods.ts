/**
 * `/ws` 连接的方法分类表（FR-4.4）。
 *
 * `IQuinTaskService` 的 68 个方法**逐个归类**，每一类对应一种过滤策略；这张表是
 * 「一个方法对受限连接意味着什么」的唯一出处，`wsWorkspaceScope.ts` 只负责执行。
 *
 * 分列的理由都来自 schema / 实现，不来自口味——改动这里之前先读对应实现：
 * - 集合的成员名必须与 `packages/services/src/session/quinTaskService.ts` 里的方法名一致；
 * - 新增方法若既不带 `workspacePath` 也不带 `taskId`，先确认它取不到跨工作区数据，
 *   否则会落进「原样透传」。
 */

/** 显式带 `workspacePath` 的**枚举**方法：不可见时返回空结果（语义是「你那里没有东西」）。 */
export const SCOPED_EMPTY_ARRAY_METHODS = new Set([
  "archiveStaleTasks",
  "archiveWorkspaceTasks",
  "listArchivedTasks",
  "listDeletedTaskIds",
  "listPinnedTasks",
  "listTasks",
]);

/** 不接收参数、却是全局枚举的方法：受限调用者一律得到空结果。 */
export const GLOBAL_EMPTY_ARRAY_METHODS = new Set(["listPinnedTaskIds"]);

/**
 * 收 `workspaceScopes` 的**只读结构查询**：与 `listTaskList` 同样只保留可见的那些。
 * 漏掉它的表现是「列表按范围过滤了，但分组视图结构仍按全量算」——分组标题与计数会露出来。
 */
export const SCOPED_STRUCTURE_METHODS = new Set(["listGroupedTaskViewStructure"]);

/**
 * 显式带 `workspacePath` 的**按 id 读取**方法：不可见时抛错而不是返回空。
 * 客户端不可能从自己的列表里知道越界 taskId，所以这属于越界请求；
 * 返回空/null 会被误读成「不存在」，让 ACL 在运维视角里隐身。
 *
 * `scanImportableClaudeSessions` 归这一列：它的 `workspacePath` 可选，省略时按服务器
 * 本机 `~/.claude/projects` 全量扫描（含别人工作区）。要求带上**自己可见的**工作区，
 * 正好把「全局扫描」这条路径对受限调用者关掉。
 */
export const SCOPED_READ_METHODS = new Set([
  "getTaskMeta",
  "getTaskSnapshot",
  "getTaskSnapshotBody",
  "getTaskSnapshotRef",
  "getTaskSnapshotToolCallsSlice",
  "getTaskSnapshotWithEtag",
  "scanImportableClaudeSessions",
]);

/**
 * 显式带 `workspacePath` 的**写入**方法：不可见时抛错（否则能在别人的工作区里建/归档数据）。
 *
 * `restartWorkspaceProcess` 重启的是目标工作区的运行时；`deleteArchivedTasks` 删的是目标
 * 工作区的归档会话（实现按 `params.workspacePath` 逐项构键，别人的 taskId 只会落空）；
 * `importClaudeSessions` 把导入结果写进目标工作区的数据目录。
 *
 * `importExternalSessions` 也归这一列：它的 `sessions[].workspacePath` 才是真正的写入目标，
 * 但顶层 `workspacePath`（当前 workspace）缺失时 `isAccessible` 一律拒绝——
 * 受限连接宁可被挡在门外，也不能靠"省略 scope"把会话写进别人的工作区。
 */
export const SCOPED_WRITE_METHODS = new Set([
  "createTask",
  "deleteArchivedTasks",
  "importClaudeSessions",
  "importExternalSessions",
  "initialize",
  "releaseWorkspacePreparation",
  "restartWorkspaceProcess",
]);

/**
 * **只带 `taskId`、不带工作区 scope** 的方法（FR-4.4）。
 *
 * 这批此前在受限连接上原样透传——授权层只凭 id 无法判断它属于谁，于是
 * `sendPrompt` 能往别人的会话里发消息、`setModel` 能改别人的模型、
 * `getModelTrajectory` 能读别人的模型输入输出、`getTaskTokenUsage` 能读别人的用量。
 * `respondPermission` / `respondElicitation` 最尖锐：那是**替别人的会话批准工具权限**。
 *
 * 判定的依据是 `resolveTaskWorkspace(taskId)`——**与这些操作自己用的同一份解析**。
 * 不再另建 id→工作区索引：两套索引必然漂移，而漂移的表现是「列表看不到、RPC 拿得到」。
 */
export const TASK_ID_ONLY_METHODS = new Set([
  "compactSession",
  "closeTask",
  "getModelTrajectory",
  "getTaskConfigOptions",
  "getTaskModelSelection",
  "getTaskNativeSessionLogFile",
  "getTaskSessionFilePath",
  "getTaskTokenUsage",
  "goalSession",
  "respondElicitation",
  "respondPermission",
  "resumeTask",
  "sendPrompt",
  "setAssistantMessageFeedback",
  "setAutomationSessionConfig",
  "setConfigOption",
  "setMode",
  "setModel",
  "stopGeneration",
]);

/**
 * **两个键都要过**的方法（FR-4.4）：`workspacePath` 属于调用者，且 `taskId` 解析出的
 * 工作区也属于调用者。
 *
 * 只看 `workspacePath` 挡不住「自己的工作区 + 别人的 taskId」这种**错配**：这些方法把
 * `workspacePath` 当路由提示、把 `taskId` 当真正的操作对象，两个键来自同一个参数对象，
 * 调用者可以各填一个。`enqueueTaskCommand` 最典型——错配就等于往别人的会话里投递指令。
 *
 * `branchTaskFromPrompt` 的会话键叫 `sourceTaskId`（读源的会话配置），`readTaskId` 一并认。
 */
export const WORKSPACE_AND_TASK_METHODS = new Set([
  "archiveTask",
  "branchTaskFromPrompt",
  "cancelTaskCommand",
  "deleteArchivedTask",
  "deleteTask",
  "enqueueTaskCommand",
  "promoteTaskCommand",
  "renameTask",
  "setTaskPinned",
  "setTaskUnread",
  "unarchiveTask",
]);

/**
 * **裸 `taskId` 的动态订阅**：判定必须延后到订阅之后，见 `wsWorkspaceScope.ts` 的 `gateTaskEvent`。
 *
 * `onDynamicStreamEvent(taskId)` 底层是 `getGlobalTaskEmitter(taskId)`——只按 taskId 建键，
 * 不校验工作区，订阅到别人的 taskId 就是拿到别人的整条流。但它**不能**像上面那批一样
 * 先 `await` 再返回：`ProxyChannel.listen` 会立刻调用返回值来订阅，返回 Promise 等于订阅失败。
 * 所以这三个走「先返回事件、判定放行后再订阅」，不放进上面任何一列。
 */
export const DYNAMIC_TASK_ID_METHODS = new Set([
  "onDynamicStreamEvent",
  "onDynamicTaskReady",
  "onDynamicTaskTerminalOutcome",
]);

/**
 * 受限调用者一律拒绝的方法（FR-4.4）。两类，理由都来自 schema / 实现而非口味：
 *
 * 1. **分组是全局对象**：`task_groups` 的主键只有 `group_id`（无 workspace 键），
 *    成员表才按 `(workspace_key, task_id)` 归属；`task_group_view_node_orders` 也是全局顺序。
 *    所以受限成员改名/改色/**删除**会动到安装级的共享元数据（删除还会级联成员），
 *    `applyGroupedTaskViewOrder` 写的也是全局视图顺序——都不是「按工作区隔离」能兜住的。
 *    要放开就得先做**按工作区分组命名空间**，那是产品决定，不是这一层能替代的。
 * 2. **legacy import 三个方法直接操作服务器本机文件系统**（`sourceDir` / `snapshotDir` /
 *    「源与目标必须不同」都在本机路径上），对远程受限调用者本就不该存在。
 */
export const RESTRICTED_DENIED_METHODS = new Set([
  "applyGroupedTaskViewOrder",
  "createTaskGroup",
  "deleteTaskGroup",
  "renameTaskGroup",
  "restoreLegacyImportSnapshot",
  "runLegacyImport",
  "resolveLegacyImportDefaults",
  "updateTaskGroupColor",
]);
