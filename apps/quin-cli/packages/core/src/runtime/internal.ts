import { PermissionService, ToolScheduler } from "./deps.js";
import type { PendingInputEditLock } from "@quin/contracts";
import type { McpSession, McpServerClass } from "../mcp/runtime/session.js";

/**
 * 本 step 的 MCP 状态事实：谁在连、谁要授权、谁失败了，以及每个 server 的当前分类。
 *
 * 只在每步准备时刷新一次；重试、续写看到同一份事实，模型侧的工具列表与报错文案因此一致。
 */
export interface McpServerStatusFacts {
  pending: string[];
  needsAuth: string[];
  failed: Array<{ name: string; errorCode?: string; error?: string }>;
  /** server 名 → 当前分类；未注册工具的原因文本只读它。 */
  sources: Record<string, McpServerClass>;
  /** 被 allow/deny 或官方 CUA 门挡掉的工具名（公告与诊断共用）。 */
  deniedTools?: string[];
}
import type {
  Logger,
  ModelSelection,
  EventReducer,
  MessageId,
  TurnId,
  ModelToolContract,
  PermissionBrokerPort,
  SessionEventSink,
  SessionEventStorePort,
  SessionId,
  SessionMailboxPort,
  SessionStorePort,
  ContextSourcePort,
  ContextSourceSnapshot,
  ExecutionPort,
  FileSystemPort,
  HookRunner,
  ImageProcessorPort,
  PdfDocumentPort,
  McpConnectionSnapshot,
  SkillLoadOutcome,
  SkillPort,
  McpPort,
  DynamicWorkflowRunPort,
  ModelCatalogPort,
  SubagentPort,
  ToolArtifactStorePort,
  TraceContext,
  MessageHistory,
  ReadFileStateMap,
  ToolExecutor,
  ToolRegistry,
  VideoGenerationPort,
  ContextBuilder,
  ContextBuildResult,
} from "./deps.js";
import type {
  ActiveTurnSteeringState,
  ActiveTurnStartReservation,
  ActiveForegroundExecutionState,
  ForegroundPromotionLeaseState,
  AgentRuntimeConfig,
  AgentRuntimeDeps,
  BackgroundTaskNotificationSealReason,
  PendingModelChangeTimeline,
  ProviderRuntimeHeadersPort,
  MainTurnCacheHitAggregate,
  RuntimeTurnFileChangeMap,
} from "./types.js";
import type { RuntimeCommandQueue } from "./command-queue.js";
import type { RuntimeTaskRegistry } from "../runtime-task/registry.js";
import type { DynamicWorkflowActivationSource } from "./methods/dynamic-workflow-activation.js";
import type { AgentRuntimeCoreMethods } from "./internal-methods.js";
import type { AgentRuntimeTurnMethods } from "./internal-turn-methods.js";
import type { AgentRuntimeHookMethods } from "./internal-hook-methods.js";
import type { MemoryRecallState } from "../memory/recall/index.js";
import type { ProjectMemoryRecallPrefetch } from "./helpers/project-memory-recall.js";
import type { TotalTokensBudgetState } from "./helpers/total-tokens-budget.js";
import type { ProjectMemoryExtractionScheduler } from "./helpers/project-memory-extraction.js";
import type { ProjectMemoryUpdate } from "./helpers/project-memory-dream.js";
import type { PromptSnapshot } from "./helpers/prompt-snapshot.js";
import type { WorkflowBlockedReminderClock } from "../runtime-task/workflow-blocked-reminder.js";
import type { WorkspaceHookRuntimeAdmissionPort } from "../hooks/workspace-hook-runtime-admission.js";

export interface AgentRuntimeInternal
  extends AgentRuntimeCoreMethods, AgentRuntimeTurnMethods, AgentRuntimeHookMethods {
  sessionId: SessionId;
  turnNumber: number;
  config: AgentRuntimeConfig;
  permissionService: PermissionService;
  permissionBroker: PermissionBrokerPort;
  toolScheduler: ToolScheduler;
  eventReducer: EventReducer;
  eventStore: SessionEventStorePort;
  rootTraceContext: TraceContext;
  appVersion: string;
  logger?: Logger;
  eventSinks: Set<SessionEventSink>;
  now: () => Date;
  isRemoteWorkspace: () => boolean;
  registry: ToolRegistry;
  executor: ToolExecutor;
  hookRunner?: HookRunner;
  workspaceHookAdmission?: WorkspaceHookRuntimeAdmissionPort;
  modelFactory: AgentRuntimeDeps["modelFactory"];
  modelIoDir?: string;
  providerRuntimeHeadersPort?: ProviderRuntimeHeadersPort;
  readReplyLanguage?: AgentRuntimeDeps["readReplyLanguage"];
  browserControlPort?: AgentRuntimeDeps["browserControlPort"];
  modelRequestAdmission?: AgentRuntimeDeps["modelRequestAdmission"];
  sessionModelSelection: ModelSelection | undefined;
  messageHistory: MessageHistory;
  readFileState: ReadFileStateMap;
  cachedTools: ModelToolContract[] | null;
  /** 工作流工具面是否已注册（launch.md「On demand: activation」）；非 onDemand 会话出生即 true。 */
  dynamicWorkflowToolsActivated: boolean;
  dynamicWorkflowActivationSource?: DynamicWorkflowActivationSource;
  contextBuilder: ContextBuilder | null;
  contextInitialized: boolean;
  contextSourceSnapshot?: ContextSourceSnapshot;
  latestContextBuildResult?: ContextBuildResult;
  /** 主会话的 prompt 快照（helpers/prompt-snapshot.ts 是唯一写入方）；undefined 没有，null 已清掉。 */
  promptSnapshot?: PromptSnapshot | null;
  memoryRoot?: string;
  memoryIndexContent?: string;
  /** 每轮刷新的检索片段（FR-18.M2）；在场时替代 `memoryIndexContent` 注入。 */
  memoryRecall?: string;
  /** 会话初始化时扫出的「已忽略」记忆文件名（FR-18.M3），供兜底注入索引时过滤。 */
  ignoredMemoryFileNames?: readonly string[];
  memoryRecallState: MemoryRecallState;
  memoryRecallPrefetch?: ProjectMemoryRecallPrefetch;
  memoryExtractionScheduler?: ProjectMemoryExtractionScheduler;
  memoryDreamLastScanAtMs: number;
  pendingMemoryUpdate?: ProjectMemoryUpdate;
  contextSourcePort?: ContextSourcePort;
  skillPort?: SkillPort;
  mcpPort?: McpPort;
  /** 会话持有的 MCP 配置 / 连接 / 工具目录所有者；没有端口时不存在。 */
  mcpSession?: McpSession;
  mcpStartupPromise?: Promise<McpConnectionSnapshot>;
  residencyBlockingWorkCount: number;
  /** 常驻工作变化订阅者（见 onResidencyWorkChanged）；只在计数释放与 turn 队列排空时通知。 */
  workChanged: Set<() => void>;
  /** 初始化 / 上次刷新时注册的 MCP 工具名与集合签名。 */
  registeredMcpToolNames?: string[];
  mcpToolsSignature?: string;
  mcpToolListRevision?: number;
  /** 本 step 的 MCP 状态事实（每步准备时刷新一次）。 */
  mcpServerStatusFacts?: McpServerStatusFacts;
  /** 工具名 → 所属 server 名：本会话**提供过**的 MCP 工具，未注册工具的原因文本只认它。 */
  offeredMcpTools: Map<string, string>;
  /** 主 agent 本轮的 provider 工具列表里已经出现过 WaitForMcpServers（锁存，避免工具面抖动）。 */
  mcpServerWaitDeclared?: boolean;
  /** 未注册 MCP 工具「首次连接等待」的预算账本：回复/轮次 → 已用毫秒（有界，见 `METHODS` 注释）。 */
  mcpPendingToolWaitByResponse: Map<string, number>;
  /** 某次连接已经用尽等待预算的 server → 这次连接的标识；之后不再为它等待。 */
  mcpPendingToolWaitExhausted: Map<string, string>;
  subagentPort?: SubagentPort;
  getAgentDefinitions: NonNullable<AgentRuntimeDeps["getAgentDefinitions"]>;
  prepareAgentDefinitions: (input: {
    signal: AbortSignal;
    traceContext: TraceContext;
  }) => Promise<void>;

  dynamicWorkflowRunPort?: DynamicWorkflowRunPort;
  /** 视频生成端口（FR-15.6）：后台任务的快照 / 等待 / 取消都从这里取（与工具上下文同一个实例）。 */
  videoGenerationPort?: VideoGenerationPort;
  modelCatalogPort?: ModelCatalogPort;
  runtimeTaskRegistry: RuntimeTaskRegistry;
  branchGeneration: number;
  artifactStore?: ToolArtifactStorePort;
  executionPort?: ExecutionPort;
  fileSystemPort?: FileSystemPort;
  imageProcessorPort?: ImageProcessorPort;
  pdfDocumentPort?: PdfDocumentPort;
  skillLoadOutcome?: SkillLoadOutcome;
  workingDirectory: string;
  workspaceRoot: string;
  sessionStore?: SessionStorePort;
  sessionMailboxPort?: SessionMailboxPort;
  sessionPersisted: boolean;
  needsPlanModeExitReminder: boolean;
  latestConversationMessageId?: MessageId;
  latestAssistantMessageId?: MessageId;
  latestAssistantTurnId?: TurnId;
  mainTurnCacheHitAggregate: MainTurnCacheHitAggregate;
  /** token 预算倒数的计数器；只在内存，resume 时重新开始。 */
  totalTokensBudget: TotalTokensBudgetState;
  currentTurnFileChanges: RuntimeTurnFileChangeMap;
  lastAssistantCompletedAtMs?: number;
  lastEmittedLocalDate?: string;
  autoCompactConsecutiveFailures: number;
  lastAutoCompactedTokenCount: number | undefined;
  runtimeCommandQueue: RuntimeCommandQueue;
  runtimeCommandDrainActive: boolean;
  activeForegroundExecution?: ActiveForegroundExecutionState;
  foregroundPromotionLease?: ForegroundPromotionLeaseState;
  activeTurn?: ActiveTurnSteeringState;
  activeTurnStartReservation?: ActiveTurnStartReservation;
  pendingInputSequence: number;
  pendingInputReservations: Map<string, string>;
  /** composer 编辑态冻结锁；只活在当前 CLI 进程。 */
  pendingInputEditLocks: Map<string, PendingInputEditLock>;
  permissionFullAccessPending?: boolean;
  pendingInputDrains?: number;
  lastPermissionGrantId?: string;
  /** 可信启动绑定的会话工具变体（cli / app）；缺席即不注册会话管理工具。 */
  sessionControlKind?: "cli" | "app";
  queueAutoDrain: boolean;
  queueExternalDrainActive: boolean;
  shuttingDown: boolean;
  backgroundTaskNotificationsSealed: boolean;
  backgroundTaskNotificationSealReason?: BackgroundTaskNotificationSealReason;
  pendingModelChangeTimeline?: PendingModelChangeTimeline;
  pendingWorktreeCreation?: import("@quin/contracts").WorktreeCreationFact;
  sessionStartHookRan: boolean;
  sessionTitleGenerationAttempted: boolean;
  /**
   * 「run 还欠着决定、主代理闲着」的提醒钟（methods/dynamic-workflow-blocked-reminder.ts）。真实 runtime 上
   * 构造时创建；测试替身可以缺席，缺席时所有接线点都是 no-op。
   */
  workflowBlockedReminder?: WorkflowBlockedReminderClock;
}
