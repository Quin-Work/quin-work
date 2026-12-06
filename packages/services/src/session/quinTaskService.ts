/* eslint-disable max-lines -- Quin task wrapper service 接口集中承载 app/runtime API，拆散会让替换阶段更难追踪。 */
import type { Event } from "@quin/rpc";
import { ServiceChannels } from "@quin/shared";
import type { CommandPayloadMap } from "@quin/shared/quin-protocol-v4";
import type { ImportConflictMode, ImportReport } from "@quin/shared/legacy-import";
import { createServiceDescriptor } from "#src/descriptors.js";
import type {
  ExternalImportedSession,
  ExternalImportSessionReport,
  QuinImportSessionsResult,
  QuinImportableSessionCandidate,
  QuinSessionCompactResult,
  QuinSessionGoalAction,
  QuinSessionGoalResult,
  QuinCodexConnectivityCheckResult,
  QuinSwitchAgentResult,
  QuinSyncTaskSessionBindingResult,
  QuinTaskCreateResult,
  QuinTaskMeta,
  QuinStreamEvent,
  QuinTaskMode,
  QuinConfigOption,
  QuinError,
  QuinAssistantMessageFeedback,
  QuinPromptAttachment,
  QuinProvider,
  QuinWorkspaceEvent,
  TraceId,
  QuinSessionFile,
  QuinAgentMcpServer,
  QuinTaskSnapshot,
  QuinTaskSnapshotBody,
  QuinTaskSnapshotToolCallsSlice,
  QuinTaskSnapshotRefContent,
  QuinEnqueueTaskCommandResult,
  QuinCancelTaskCommandResult,
  QuinTaskClientMode,
  QuinTaskTokenUsageResult,
  QuinPermissionResponse,
  ModelSelection,
  QuinBackgroundTurnAttribution,
  QuinAutomationBotDeliveryTarget,
} from "@quin/shared";
import type {
  SessionMessageDeliveryResult,
  SessionMessageSendRequested,
} from "#src/session/sessionMailbox.js";
import type {
  QuinTaskListQuery,
  QuinTaskListResult,
  QuinTaskListSortBy,
  QuinTaskListWorkspaceScope,
  QuinWorkspaceEventSubscriptionParams,
  QuinGroupedTaskView,
  QuinGroupedTaskViewOrderInput,
  QuinGroupedTaskViewQuery,
  QuinGroupedTaskViewStructure,
  QuinTaskGroup,
  QuinTaskGroupColor,
} from "#src/session/quinTaskListTypes.js";

export interface QuinTaskSnapshotWithEtagResult {
  snapshot: QuinTaskSnapshot | null;
  etag?: string;
  notModified?: boolean;
}

/** 同一 workspace 的固定归档删除集合；每个去重后的目标恰好属于一种结果。 */
export interface QuinArchivedTaskDeletionResult {
  deletedTaskIds: string[];
  skippedTaskIds: string[];
  failedTaskIds: string[];
}

/** 一次模型请求里出现的消息内容片段（文本 / 工具调用 / 工具结果 / 其他原始结构）。 */
export type QuinModelTrajectoryContentPart =
  | { kind: "text"; text: string }
  | { kind: "reasoning"; text: string }
  | { kind: "tool-call"; toolCallId?: string; toolName: string; input?: unknown }
  | { kind: "tool-result"; toolCallId?: string; toolName?: string; output?: unknown }
  | { kind: "image"; mediaType?: string }
  | { kind: "unknown"; raw: unknown };

/** 单条对话消息（system / user / assistant / tool）。 */
export interface QuinModelTrajectoryMessage {
  role: string;
  parts: QuinModelTrajectoryContentPart[];
}

/** model_io 记录里归一化出来的 token 用量。 */
export interface QuinModelTrajectoryUsage {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  cacheReadTokens?: number;
  reasoningTokens?: number;
}

export type QuinModelTrajectoryCallSourceKind =
  | "main"
  | "sidecar"
  | "subagent"
  | "compact"
  | "unknown";

export interface QuinModelTrajectoryCallSource {
  kind: QuinModelTrajectoryCallSourceKind;
  querySource?: string;
}

/**
 * 一次模型调用（一条 model_io 记录）。轨迹按时间顺序由多条调用组成。
 * request.messages 是该次请求发送给模型的完整上下文（随轮次增长），
 * response 是这次调用模型产出的新内容。
 */
export interface QuinModelTrajectoryRecord {
  requestId: string;
  attempt: number;
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  turnId?: string;
  traceId?: string;
  callSource?: QuinModelTrajectoryCallSource;
  model: {
    modelId?: string;
    providerId?: string;
    role?: string;
    source?: string;
  };
  request: {
    messages: QuinModelTrajectoryMessage[];
    toolNames: string[];
  };
  response?: {
    finishReason?: string;
    text?: string;
    reasoningText?: string;
    toolCalls: QuinModelTrajectoryContentPart[];
    usage?: QuinModelTrajectoryUsage;
    responseId?: string;
    modelId?: string;
  };
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

/** 某个 task/session 的完整模型调用轨迹。 */
export interface QuinModelTrajectory {
  taskId: string;
  /** runtime 是否支持读取 model-io 轨迹（仅 Quin Agent 落盘 model-io）。 */
  available: boolean;
  records: QuinModelTrajectoryRecord[];
  /** 命中的源文件绝对路径，便于排查。 */
  sourceFiles: string[];
  /** 是否因为超出上限而截断（只保留最近 N 条）。 */
  truncated: boolean;
}

export type {
  QuinTaskListKind,
  QuinTaskListQuery,
  QuinTaskListResult,
  QuinTaskListSortBy,
  QuinTaskListWorkspaceScope,
  QuinWorkspaceEventSubscriptionParams,
  QuinGroupedTaskRef,
  QuinGroupedTaskView,
  QuinGroupedTaskViewNode,
  QuinGroupedTaskViewOrderInput,
  QuinGroupedTaskViewQuery,
  QuinGroupedTaskViewStructure,
  QuinGroupedTaskViewStructureMember,
  QuinGroupedTaskViewStructureTopOrder,
  QuinGroupedTaskViewTopLevelNodeRef,
  QuinTaskGroup,
  QuinTaskGroupColor,
} from "#src/session/quinTaskListTypes.js";

/** 一个 task 输入轮次的终态结果，供后台派发（定时任务）回写运行结果。 */
export interface QuinTaskTerminalOutcome {
  taskId: string;
  /** 对应的输入轮次 id（= sendPrompt 的 traceId/inputId），用于精确匹配某次派发。 */
  inputId?: string;
  outcome: "succeeded" | "failed" | "stopped";
  /** 失败时的错误信息。 */
  error?: string;
}

/** 一次输入轮次已经真正收口，session 可以安全接受下一条输入。 */
export interface QuinTaskReadyOutcome {
  taskId: string;
  reason: "prompt_completed" | "prompt_failed";
}

/**
 * IQuinTaskService — Quin task wrapper API 服务接口
 *
 * UI、remote controller 通过这层访问 task wrapper 状态；核心 session 状态由
 * Quin Agent server 维护，新功能应优先走 IQuinSessionService。
 */
export interface IQuinTaskService {
  // ---- 生命周期 ----

  /** 检查 agent runtime 是否可用 */
  initialize(params: { workspacePath: string }): Promise<{ available: boolean; version?: string }>;

  /** 释放仅用于预热的空闲 workspace 会话，避免切走 tab 后继续空转 */
  releaseWorkspacePreparation(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    provider?: QuinProvider;
  }): Promise<void>;

  /** Codex 草稿态预热前的网络检查，用于提前提醒 chatgpt.com 不可达 */
  checkCodexConnectivity(): Promise<QuinCodexConnectivityCheckResult>;

  // ---- Task/Session 管理 ----

  /** 创建 Quin session 并同步 task 索引。 */
  createTask(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    provider?: QuinProvider;
    mode?: QuinTaskMode;
    /** 正式模型选择；产品提交边界固定后不再拆成 model/thoughtLevel。 */
    modelSelection?: ModelSelection;
    /** @deprecated 仅供尚未迁移的旧调用边界读取。 */
    model?: string;
    /** @deprecated 仅供尚未迁移的旧调用边界读取。 */
    thoughtLevel?: string;
    draftSessionId?: string;
    forkedFromTaskId?: string;
    mcpServers?: QuinAgentMcpServer[];
    /** 定时任务派发时标记所属 automation，落 tasks-index 的 cron_automation_id 并归入 cron 分组。 */
    automationId?: string;
    /** 闲时任务派发时标记所属 off-peak 任务，落 tasks-index 的 off_peak_task_id。 */
    offPeakTaskId?: string;
    /**
     * 无界面派发会先创建空 session，再立即发送首条 V4 输入。此时使用 deferred，
     * 让输入 admission 在写 session_input 外键账本前先统一持久化 session 主记录。
     */
    deferPersistenceUntilFirstPrompt?: boolean;
    /** Bot/host 使用 v4 原生 createSession 建立 draft，再配置并发送。 */
    v4Create?: boolean;
    permissionScope?: "session";
  }): Promise<QuinTaskCreateResult>;

  readBotTopicSummaries?(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    remoteSessionId?: string;
  }): Promise<Array<{ checkpoint: string; text: string }>>;

  invalidateBotTopicInputs?(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    remoteSessionId?: string;
  }): Promise<void>;
  readBotTopicExecution?(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    remoteSessionId?: string;
  }): Promise<{ executionId: string; sourceCommandId?: string } | undefined>;
  stopBotTopicExecution?(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    remoteSessionId?: string;
    executionId: string;
  }): Promise<void>;

  /** 从 CLI 权威快照读取群任务切换的阻塞原因；空闲时返回 null。 */
  getBotGroupTaskBlockReason?(params: {
    taskId: string;
    remoteSessionId?: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<"running" | "queued" | "interaction" | null>;
  cancelBotGroupInput?(params: {
    workspacePath?: string;
    workspaceIdentity?: string;
    taskId: string;
    remoteSessionId?: string;
    commandId: string;
    sourceCommandId: string;
    actorId: string;
    ownerId: string;
    botId: string;
    chatId: string;
  }): Promise<import("@quin/shared/quin-protocol-v4").CommandAck>;
  submitBotGroupInput?(params: {
    workspacePath?: string;
    workspaceIdentity?: string;
    taskId: string;
    remoteSessionId?: string;
    commandId: string;
    content: string;
    conversationQuotes?: import("@quin/shared").ConversationSelectionText[];
    attachments?: QuinPromptAttachment[];
    source: import("@quin/shared").BotGroupInputSource;
  }): Promise<import("@quin/shared/quin-protocol-v4").CommandAck>;

  /** 发送 prompt 到指定 task */
  sendPrompt(
    params: {
      taskId: string;
      remoteSessionId?: string;
      traceId: TraceId;
      queryId?: string;
      messageId?: string;
      content: string;
      attachments?: QuinPromptAttachment[];
      clientId?: string;
      clientLabel?: string;
      clientMode?: QuinTaskClientMode;
      /** 当前 turn 额外隐藏的工具；与 session/automation 自带的工具隔离规则合并。 */
      toolDenylist?: string[];
      /** Bot 来源 turn 的稳定回推地址；由 BotsService 注入，模型不可控。 */
      botDeliveryTarget?: QuinAutomationBotDeliveryTarget;
      /** 标准模型选择；闲时任务同样经 Registry / ModelFactory 创建 Model。 */
      modelSelection?: CommandPayloadMap["sendText"]["modelSelection"];
      /** 单次执行约束与动态鉴权；仅 idle start-now 接受，不进入普通队列。 */
      modelExecution?: CommandPayloadMap["sendText"]["modelExecution"];
    } & QuinBackgroundTurnAttribution,
  ): Promise<void>;

  deliverSessionMessage(
    request: SessionMessageSendRequested,
  ): Promise<SessionMessageDeliveryResult>;

  sendSessionMessageDeliveryResult(result: SessionMessageDeliveryResult): Promise<void>;

  /** 把 task runtime command 提交给 host；返回后代表 owner host 已接收。 */
  enqueueTaskCommand(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    commandId: string;
    traceId: TraceId;
    queryId?: string;
    type: "send_prompt";
    content: string;
    attachments?: QuinPromptAttachment[];
    clientId?: string;
    clientLabel?: string;
    /** 定时任务派发经 host command queue 延后执行时也必须保留 automation 上下文。 */
    automationId?: string;
    ownerRunId?: TraceId;
  }): Promise<QuinEnqueueTaskCommandResult>;

  promoteTaskCommand(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    commandId: string;
    ownerRunId: TraceId;
    clientMode: QuinTaskClientMode;
  }): Promise<QuinEnqueueTaskCommandResult>;

  cancelTaskCommand(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    commandId: string;
    ownerRunId?: TraceId;
    clientMode: QuinTaskClientMode;
  }): Promise<QuinCancelTaskCommandResult>;

  /** 停止当前正在进行的生成 */
  stopGeneration(params: {
    taskId: string;
    workspacePath?: string;
    workspaceIdentity?: string;
    runId?: TraceId;
    /** CLI activeWorks 中观察到的执行身份，防止迟到停止误杀新轮。 */
    expectedForegroundExecutionId?: string;
  }): Promise<void>;

  /** 执行 agent 内建 /compact 命令；手机 replayable 仍经 shared host 路由。 */
  compactSession(params: {
    taskId: string;
    workspacePath?: string;
    workspaceIdentity?: string;
    inputId?: string;
    instructions?: string;
    expectedRevision?: number;
  }): Promise<QuinSessionCompactResult>;

  /** 执行 agent 内建 /goal 命令；不要把 /goal 当普通正文 prompt 发送。 */
  goalSession(params: {
    taskId: string;
    workspacePath?: string;
    workspaceIdentity?: string;
    inputId?: string;
    action: QuinSessionGoalAction;
    objective?: string;
    expectedRevision?: number;
  }): Promise<QuinSessionGoalResult>;

  /** 响应权限请求 */
  respondPermission(params: {
    taskId: string;
    workspacePath?: string;
    workspaceIdentity?: string;
    runId?: TraceId;
    requestId: string;
    optionId: string;
    response: QuinPermissionResponse;
  }): Promise<boolean>;

  /** 响应用户问答请求（Elicitation） */
  respondElicitation(params: {
    taskId: string;
    workspacePath?: string;
    workspaceIdentity?: string;
    runId?: TraceId;
    requestId: string;
    action: "accept" | "decline" | "cancel";
    content?: Record<string, unknown>;
    clientMode?: QuinTaskClientMode;
  }): Promise<boolean>;

  /** 关闭 task（优先 session/close；当 workspace 下最后一个 task 结束时再回收共享进程） */
  closeTask(params: { taskId: string }): Promise<void>;

  /** 恢复已有 task（复用 workspace 级 agent 进程，如无则创建，再执行 session/load） */
  resumeTask(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    mode?: QuinTaskMode;
    model?: string;
    thoughtLevel?: string;
    /** 定时任务派发时恢复已有 targetTaskId，沿用 automation 工具面隔离。 */
    automationId?: string;
    /** 闲时续跑恢复 pre-会话时补写 off-peak 标记（新会话在 createTask 已盖章）。 */
    offPeakTaskId?: string;
    mcpServers?: QuinAgentMcpServer[];
  }): Promise<QuinTaskMeta>;

  /** 列出 workspace 下所有已持久化的 task */
  listTasks(params: { workspacePath: string; workspaceIdentity?: string }): Promise<QuinTaskMeta[]>;

  /** 读取全局 pinned task id 列表，真相源为 tasks-index.sqlite */
  listPinnedTaskIds(): Promise<string[]>;

  /** 按 tasks-index.sqlite 中的 pinned 状态列出当前 workspace 下所有 pinned task */
  listPinnedTasks(params: {
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<QuinTaskMeta[]>;

  /** 读取 workspace 下已删除 task id；用于 sessions-index 列表的持久负向 membership join */
  listDeletedTaskIds(params: {
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<string[]>;

  /**
   * 按当前打开的 workspace scopes 聚合查询任务列表，真相源为 tasks-index.sqlite。
   * 消费面：全文搜索（searchable_text/snippets）与 remoteTimelineTaskStore 补充链路；
   * 无搜索列表行走 listTasks/listPinnedTasks/listArchivedTasks，workspace 行由
   * 客户端用各 endpoint 的 task 行 + session detail 构建（多端收敛）。
   */
  listTaskList(params: QuinTaskListQuery): Promise<QuinTaskListResult>;

  /** 创建最小 task group；完整 delete 后续由 group 管理功能补齐 */
  createTaskGroup(params?: { title?: string; color?: QuinTaskGroupColor }): Promise<QuinTaskGroup>;

  /** 重命名 task group；workspaceScopes 只用于通知当前可见 grouped 视图刷新 */
  renameTaskGroup(params: {
    groupId: string;
    title: string;
    workspaceScopes?: QuinTaskListWorkspaceScope[];
  }): Promise<QuinTaskGroup>;

  /** 更新 task group 颜色；workspaceScopes 只用于通知当前可见 grouped 视图刷新 */
  updateTaskGroupColor(params: {
    groupId: string;
    color: QuinTaskGroupColor;
    workspaceScopes?: QuinTaskListWorkspaceScope[];
  }): Promise<QuinTaskGroup>;

  /** 删除 task group；调用方应先把组内 task 移回顶层 root */
  deleteTaskGroup(params: {
    groupId: string;
    workspaceScopes?: QuinTaskListWorkspaceScope[];
  }): Promise<void>;

  // 服务端 grouped 查询只回原始结构（不 join tasks 表），
  // renderer 用 task 行分区 + session detail 统一投影。

  /**
   * 查询 Grouped 视图原始结构（group/member/顶层排序，不 join tasks 表）。
   * 客户端以 task 行分区为左表 join 本结构，sessions-index 只补充实时 detail。
   */
  listGroupedTaskViewStructure(params: {
    workspaceScopes: QuinTaskListWorkspaceScope[];
  }): Promise<QuinGroupedTaskViewStructure>;

  /** 一次性提交 grouped 视图最终排序和 membership，服务层用 sqlite transaction 落库 */
  applyGroupedTaskViewOrder(params: QuinGroupedTaskViewOrderInput): Promise<QuinGroupedTaskView>;

  /** 列出 workspace 下所有已归档 task */
  listArchivedTasks(params: {
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<QuinTaskMeta[]>;

  /** 批量归档超期旧任务；仅归档已完成、无未读、非 pinned 且当前未打开的 task */
  archiveStaleTasks(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    olderThanDays: number;
  }): Promise<QuinTaskMeta[]>;

  /** 移除 workspace 时批量归档该 workspace 下所有未归档 task，包含 pinned task */
  archiveWorkspaceTasks(params: {
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<QuinTaskMeta[]>;

  /** 读取单个 task 的本地持久化快照，用于历史任务首屏展示 */
  getTaskSnapshot(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    messageLimit?: number;
    byteBudget?: number;
    toolLimit?: number;
    clientMode?: QuinTaskClientMode;
    resumeModelPolicy?: "task-index" | "ui-resolved-only";
    model?: string;
    thoughtLevel?: string;
  }): Promise<QuinTaskSnapshot | null>;

  /** 读取 task 快照并携带 ETag，支持 if-none-match 语义减少重复大包传输。 */
  getTaskSnapshotWithEtag(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    messageLimit?: number;
    ifNoneMatch?: string;
    byteBudget?: number;
    toolLimit?: number;
    clientMode?: QuinTaskClientMode;
    resumeModelPolicy?: "task-index" | "ui-resolved-only";
    model?: string;
    thoughtLevel?: string;
  }): Promise<QuinTaskSnapshotWithEtagResult>;

  /** 按 bodyRef 读取被首屏预算裁剪的大消息完整正文。 */
  getTaskSnapshotBody(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    refId: string;
  }): Promise<QuinTaskSnapshotBody | null>;

  /** 按 ref 读取被首屏预算裁剪的工具或文件变更完整字段。 */
  getTaskSnapshotRef(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    refId: string;
  }): Promise<QuinTaskSnapshotRefContent | null>;

  /** 按 message + 下标范围补拉 tools 切片，用于远控首屏按条数裁剪后的增量加载。 */
  getTaskSnapshotToolCallsSlice(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    messageIndex: number;
    startToolIndex: number;
    limit: number;
  }): Promise<QuinTaskSnapshotToolCallsSlice | null>;

  /** 读取单个 task 的轻量 meta（不包含 messages/fileChanges），用于标题/provider 等展示兜底 */
  getTaskMeta(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<QuinTaskMeta | null>;

  /**
   * 按 `taskId` 反解它属于哪个工作区（PRD-Quin-Work.md FR-4.4）。
   *
   * 存在的理由：有一批方法（`sendPrompt`、`setModel`、`setMode`、`getModelTrajectory`、
   * `onDynamic*` 订阅……）**只带 taskId**，授权层无法只凭 id 判断它属于谁，于是受限连接
   * 能按 id 触达别人的会话。这里把「操作本身已经在用的那份解析」暴露出来，而不是让授权层
   * 另建一套 id→工作区 索引——两套索引必然漂移，而漂移的表现是「列表看不到、RPC 拿得到」。
   *
   * **解析不到时返回 `undefined` 而不是抛错**：授权层要把「解析不到」当作不可访问
   * （失败关闭），而不是上游故障；抛错会让这条路径变成 500，掩盖掉真正的语义。
   */
  resolveTaskWorkspace(params: {
    taskId: string;
  }): Promise<{ workspaceIdentity?: string; workspacePath: string } | undefined>;

  /** 读取当前 active task 内存态的配置选项，不做 workspace 预热兜底 */
  getTaskConfigOptions(params: { taskId: string }): Promise<QuinConfigOption[]>;

  /** 读取绑定 Session 的原模型选择；不从候选菜单反推，不做有效解析或写入。 */
  getTaskModelSelection(params: { taskId: string }): Promise<ModelSelection | null>;

  /** 持久化用户对 assistant 回复的本地反馈；不会注入 provider 上下文。 */
  setAssistantMessageFeedback(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    turnIndex: number;
    feedback: QuinAssistantMessageFeedback | null;
  }): Promise<QuinSessionFile>;

  /**
   * 补齐 task 已存在的 provider session，使其覆盖当前 canonical task 的完整对话边界。
   * 这里只负责补齐原生日志，不负责切换当前 active provider。
   */
  syncTaskSessionBinding(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    provider: QuinProvider;
    validate?: boolean;
  }): Promise<QuinSyncTaskSessionBindingResult>;

  /**
   * 在同一个 task 内切换当前 active provider。
   * 当前支持 `claude` / `codex` / `gemini` 作为切换目标。
   */
  switchAgent(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    provider: QuinProvider;
  }): Promise<QuinSwitchAgentResult>;

  /** 扫描可导入的 Claude 原生 session；可选按 workspace 过滤。 */
  scanImportableClaudeSessions(params: {
    workspacePath?: string;
    workspaceIdentity?: string;
    modifiedSince?: number;
    limit?: number;
  }): Promise<QuinImportableSessionCandidate[]>;

  /** 导入选中的 Claude 原生 session，并反向生成最小 task snapshot；不传 workspacePath 时按原始 workspace 导入。 */
  importClaudeSessions(params: {
    workspacePath?: string;
    workspaceIdentity?: string;
    sessionIds: string[];
  }): Promise<QuinImportSessionsResult>;

  /**
   * 落库「数据导入 → 从应用导入」解析出的外部来源会话。
   *
   * 解析在 Desktop main（要读其它应用的家目录），这里只负责把结果落成真实 Quin session +
   * task index 行。`sessions[].workspacePath` 是调用方**已经解析好的目标工作区**：
   * 先按来源会话原路径匹配 Quin 已有工作区，匹配不到时用用户指定的目标工作区覆盖。
   */
  importExternalSessions(params: {
    sessions: ExternalImportedSession[];
    workspacePath?: string;
    workspaceIdentity?: string;
  }): Promise<ExternalImportSessionReport>;

  /**
   * 旧数据目录一次性导入（PRD 3.8）的默认路径与源可用性；供设置页预填并提示。
   * `sourceIssue` 为 null 表示源目录看起来可导入。
   */
  resolveLegacyImportDefaults(params?: { sourceDir?: string }): Promise<{
    sourceDir: string;
    targetDir: string;
    sourceIssue: string | null;
  }>;

  /**
   * 执行旧数据目录一次性导入（PRD 3.8）。`dryRun` 只出计划、不写盘、不建快照。
   * 源不可用或源与目标相同会抛错；逐项失败通过返回报告里的 failed 表达。
   */
  runLegacyImport(params: {
    sourceDir?: string;
    includeCredentials?: boolean;
    conflictMode?: ImportConflictMode;
    dryRun?: boolean;
  }): Promise<ImportReport>;

  /**
   * 用导入前建的快照把目标目录覆盖回去（PRD 3.8 的回滚）。
   * 这是破坏性操作，调用方负责二次确认；快照路径由 `runLegacyImport` 的报告给出。
   */
  restoreLegacyImportSnapshot(params: { snapshotDir: string }): Promise<{ targetDir: string }>;

  /** 切换 task 模式 */
  setMode(params: { taskId: string; mode: QuinTaskMode }): Promise<void>;

  /** 切换 configOption（模型、思考级别等），返回更新后的完整 configOptions 列表 */
  setConfigOption(params: {
    taskId: string;
    traceId: TraceId;
    configId: string;
    value: string;
  }): Promise<QuinConfigOption[]>;

  /** 切换模型，返回服务端 authoritative configOptions */
  setModel(params: {
    taskId: string;
    traceId: TraceId;
    modelSelection: ModelSelection;
  }): Promise<QuinConfigOption[]>;

  /** 定时任务派发专用：收敛模型、Think 和权限模式，并让 V4 conversation 投影同步更新。 */
  setAutomationSessionConfig(params: {
    taskId: string;
    traceId: TraceId;
    modelSelection: ModelSelection;
    thoughtLevel?: string;
    mode?: QuinTaskMode;
  }): Promise<QuinConfigOption[]>;

  /** 获取 workspace + provider 对应的主配置文件路径 */
  getWorkspaceProviderConfigFile(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    provider?: QuinProvider;
  }): Promise<{
    provider: QuinProvider;
    path: string;
    exists: boolean;
  }>;

  /** 获取 Quin Agent 当前结构化日志文件路径。 */
  getTaskNativeSessionLogFile(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<{
    provider: QuinProvider | null;
    path: string | null;
    exists: boolean;
  }>;

  /**
   * 读取 task 对应的模型调用轨迹（来自 ~/.quin/cli/{debug,rollout} 的 model-io JSONL）。
   * taskId 即 Quin Agent 的 sessionId，按 sessionId 匹配 model-io 记录。
   */
  getModelTrajectory(params: {
    taskId: string;
    /** 最多返回的调用条数（按时间倒序保留最近 N 条），默认 200。 */
    limit?: number;
  }): Promise<QuinModelTrajectory>;

  /** 从 agent usage 数据库读取某个 task/session 的累计模型 token 用量。 */
  getTaskTokenUsage(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<QuinTaskTokenUsageResult>;

  /** 获取 task 持久化快照文件路径（统一为 {taskId}.json，软删除例外为 .deleted.json） */
  getTaskSessionFilePath(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<{
    path: string;
    exists: boolean;
  }>;

  /**
   * 重启指定 workspace 的 Quin Agent 共享进程。
   * 配置变更需要重新读取进程环境时使用。
   * 可选传入 resumeTaskId 在重启后立即续接当前聊天会话。
   */
  restartWorkspaceProcess(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    provider?: QuinProvider;
    resumeTaskId?: string;
    bumpRuntimeEpoch?: boolean;
  }): Promise<void>;

  /** 将已持久化 task 标记为列表不可见；CLI session 内容继续保留 */
  deleteTask(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<void>;

  /** 仅删除写入时仍归档的任务；已恢复、已删除或不存在时返回 false，不清理 CLI 会话。 */
  /** 归档任务永久删除预检：三段明细 + revision（只读）。 */
  previewArchivedTaskDeletion(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionPreview>;
  /** 批量预检，结果按 tasks 顺序；未归档判定与单项 previewArchivedTaskDeletion 一致。 */
  previewArchivedTaskDeletions(params: {
    tasks: Array<{ taskId: string; workspacePath: string; workspaceIdentity?: string }>;
  }): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionPreviewBatchResult>;

  /** 执行永久删除：按 operationId 幂等；失败保留凭据供重试。 */
  permanentlyDeleteArchivedTask(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    revision: string;
    operationId: string;
  }): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionResult>;

  deleteArchivedTask(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<boolean>;

  /** 逐项执行归档条件删除，批次结束后统一通知列表；不清理 CLI 会话。 */
  deleteArchivedTasks(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskIds: string[];
  }): Promise<QuinArchivedTaskDeletionResult>;

  /** 重命名已持久化的 task */
  renameTask(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    title: string;
  }): Promise<QuinTaskMeta>;

  /** 更新 task 置顶状态 */
  setTaskPinned(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    pinned: boolean;
  }): Promise<QuinTaskMeta>;

  /** 更新 task 未读状态 */
  setTaskUnread(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    unread: boolean;
    /** 仅用于已读 compare-and-clear；缺省时保持既有无条件写入语义。 */
    expectedUnreadAt?: number;
  }): Promise<QuinTaskMeta>;

  /** 归档 task，使其从默认任务列表中隐藏 */
  archiveTask(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<QuinTaskMeta>;

  /** 取消归档 task，使其重新回到默认任务列表 */
  unarchiveTask(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
  }): Promise<QuinTaskMeta>;

  /** 基于 source task 的会话配置新建一个空白分支，用于重新编辑某条用户输入。 */
  branchTaskFromPrompt(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    sourceTaskId: string;
  }): Promise<QuinTaskCreateResult>;

  // ---- 流式事件 ----

  /** 订阅指定 task 的流式更新（ProxyChannel 动态事件） */
  onDynamicStreamEvent(taskId: string): Event<QuinStreamEvent>;

  /**
   * 订阅指定 task 的终态结果（succeeded / failed / stopped）。
   * 基于 task index 的常开 session 订阅，不依赖 renderer 是否正在观看该 task，
   * 因此后台派发（如定时任务）也能可靠拿到终态。用于回写 automation_runs.outcome。
   */
  onDynamicTaskTerminalOutcome(taskId: string): Event<QuinTaskTerminalOutcome>;

  /**
   * 订阅指定 task 的输入就绪边界。sendPrompt 只返回远端 ACK，不能用它判断 Agent 已空闲；
   * Host runtime 回收必须等本事件，避免关闭 workspace 时中断仍在运行的 Agent。
   */
  onDynamicTaskReady(taskId: string): Event<QuinTaskReadyOutcome>;

  /** 订阅指定 workspace + task 的流式更新，用于避免同 taskId 跨 workspace 串流。 */
  onDynamicTaskEvent(params: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    clientId?: string;
    deliveryKind?: "continuous" | "bot-channel-continuous" | "replayable" | "mixed";
  }): Event<QuinStreamEvent>;

  /**
   * 订阅 workspace 级别的异步通知（如预热阶段 Agent 推送的 slash commands、configOptions）。
   * 覆盖 task 创建前的空档期，UI 收到后可实时更新草稿态的工具栏和命令列表。
   * 命名遵循 ProxyChannel 的 onDynamic 前缀约定，使 RPC 代理自动识别为动态事件。
   */
  onDynamicWorkspaceEvent(
    workspace: string | QuinWorkspaceEventSubscriptionParams,
  ): Event<QuinWorkspaceEvent>;

  /** 全局错误事件 */
  onError: Event<QuinError>;
}

export const IQuinTaskService = createServiceDescriptor<IQuinTaskService>(ServiceChannels.QuinTask);
