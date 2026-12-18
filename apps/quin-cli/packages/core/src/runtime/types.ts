import type { ProjectId, ToolSearchMode } from "@quin/contracts";
import type { ExecutionState, RequestVerificationReason } from "@quin/shared";
import type { GetAgentDefinitions, LoadAgentDefinitions } from "../subagent/definitions.js";
import type { SessionControlBinding } from "../tool/session-control/contract.js";
import type {
  PendingTurnAttachment,
  RuntimeInputPresentation,
  TurnExecutionModelFallbackReason,
} from "@quin/contracts";
/* eslint-disable max-lines -- Runtime 类型集中承载 core/runtime 对外结构，拆分需要单独迁移。 */
import { PermissionService, ToolScheduler } from "./deps.js";
import type {
  JsonSchema,
  BackgroundResultOriginMeta,
  ContextUsageBreakdownItem,
  CoordinatorResponsePort,
  ForkCommitBundle,
  ForkChildSessionMetadata,
  ModelRequestAuth,
  ModelRequestDependencies,
  ModelSelection,
  PluginReferenceCatalog,
  ResolvedUserInstructions,
  StableForkGoalBoundaryMetadata,
  StableForkTargetMetadata,
  WorkspaceHookBundleSnapshot,
  WorkspaceId,
} from "@quin/contracts";
import type { QuinProviderAccountAccess } from "@quin/shared";
import type { EffectiveModelSelectionResolver } from "@quin/shared/model-selection";
import type { CapabilityPricing } from "@quin/shared/model-pricing";
import type { UsageBudgetSettings } from "@quin/shared";
import type { RuntimeMessageEntry } from "../agent/message-history.js";
import type { ProviderToolRound } from "./provider-tool-rounds/contract.js";
import type {
  CompactPhase,
  CompactReason,
  CompactTrigger,
  CollaborationMode,
  EmbeddedSearchBackend,
  Logger,
  AttachmentStorageMetadata,
  MessageId,
  MessageVisibility,
  FilePartSource,
  ModelRequestAdmission,
  Model,
  ModelNetworkStatusEvent,
  ModelMessageContentBlock,
  ModelReasoningContentBlock,
  ModelStreamRecoveryStatus,
  ModelTextContentBlock,
  ModelToolCall,
  ModelToolContract,
  ModelUsage,
  ModelUsageSummary,
  ModelInputMessage,
  MessageWithParts,
  PendingTurnInput,
  TurnInputIntentMetadata,
  TurnSteerResult,
  PartId,
  PermissionBrokerPort,
  PermissionUpdate,
  QueryId,
  RewindScope,
  RewindStrategy,
  SessionEvent,
  SessionEventSink,
  SessionEventStorePort,
  SessionId,
  SessionTaskType,
  SessionMailboxPort,
  SessionProjection,
  SessionStorePort,
  ContextSourcePort,
  DynamicWorkflowRunPort,
  DynamicWorkflowSnippetPort,
  ModelCatalogPort,
  ExecutionPort,
  BrowserControlPort,
  ExecutionShellSelection,
  AutomationPort,
  OffPeakPort,
  TopicResourcePort,
  PluginDiscoveryPort,
  FileSystemPort,
  HttpClientPort,
  ImageProcessorPort,
  ImageGenerationPort,
  VideoGenerationPort,
  SpeechGenerationPort,
  TranscriptionPort,
  PdfDocumentPort,
  HooksRuntimeConfig,
  SkillPort,
  McpPort,
  McpConfigurationSource,
  McpServerConfig,
  McpToolCatalogPort,
  SubagentPort,
  ToolArtifactStorePort,
  ToolCallId,
  WorkflowPort,
  WorkflowEscalatePort,
  WorkflowWebSearchBudgetPort,
  WorkflowSubmitPort,
  TraceContext,
  TraceId,
  TurnId,
  CheckpointCreatedPayload,
  RewindTargetEvaluation,
  SessionHistoryHydrationResult,
  SyntheticUserMessageSource,
  HookRunner,
  ToolExecutionResult,
  ToolExecutor,
  ToolRegistry,
  ContextBuilder,
  EnvInfo,
  ProjectContext,
  UserInstructionsOptions,
  AutoCompactPolicyConfig,
  ModelAnomalyGuardConfig,
  AgentIdentityPromptConfig,
  OutputStylePromptConfig,
} from "./deps.js";
import type { AgentProfile } from "../subagent/profile.js";
import type { RuntimeTaskRegistry } from "../runtime-task/registry.js";
import type { BashTimeoutPolicy } from "../tool/bash-timeout-policy.js";
import type { PresentationSurface } from "../context/types.js";
import type { UserPersona } from "../context/types.js";
import type { WorkspaceHookRuntimeAdmissionPort } from "../hooks/workspace-hook-runtime-admission.js";

// -----------------------------------------------
// Agent Runtime
// -----------------------------------------------

export interface AgentRuntimeConfig {
  /** shared-host CUA request routing metadata; desktop is the safe default. */
  clientMode?: "desktop-continuous" | "web-remote-replayable";
  deliveryKind?: "desktop-continuous" | "web-remote-replayable";
  remoteSessionId?: string;
  bashTimeoutPolicy?: BashTimeoutPolicy;
  presentationSurface?: PresentationSurface;
  /** Execution Host's output root, independent of the working repository. */
  genUiOutputRoot?: string;
  mode?: CollaborationMode;
  planEnabled?: boolean;
  modelStreaming?: "off" | "on";
  streamingToolExecution?: "off" | "readOnly";
  /** Session 创建时固定；缺省使用共享的模型上下文预算默认策略。 */
  modelContextBudgetStrategy?: "legacy" | "preflight-v1";
  maxTurns?: number;
  permissionTimeoutMs?: number;
  compact?: AutoCompactPolicyConfig;
  targetCompletionVerification?: { enabled?: boolean };
  /** token 预算提醒；创建 runtime 时固定，缺省关闭（meta-user-context.md）。 */
  totalTokensReminder?: { enabled?: boolean };
  midConversationSystem?: {
    mode?: "auto" | "force";
  };
  /**
   * 工具延迟暴露策略。Quin 只支持 off/local；auto 解析为 local，native 被拒绝。
   * 缺省即 off，保持迁移前的工具面完全不变。
   */
  toolSearch?: {
    mode?: ToolSearchMode;
  };
  subagents?: {
    enabled?: boolean;
    /**
     * Agent 工具总在后台运行（模型可见输入没有 run_in_background）。缺省 true；只有 false 回到旧形态：
     * 可选 run_in_background，省略时前台。创建 runtime 时固定（07-subagent.md「上游当前实现」）。
     */
    alwaysBackground?: boolean;
    // foreground subagent 没有任何 child 事件的最大静默时间；默认对齐模型流 idle timeout。
    inactivityTimeoutMs?: number;
    autoBackgroundMs?: number;
    /** 后台子代理停滞提醒的首报阈值（缺省 15 分钟）；设很大即等于关掉提醒。 */
    backgroundStallNotifyMs?: number;
    /** 提醒间隔倍增的上限（缺省 4 小时）。 */
    backgroundStallMaxIntervalMs?: number;
    backgroundBashMaxMs?: number;
    maxTurns?: number;
    outputRootDir?: string;
    /**
     * 子代理由前台启动（缺省 true）：创建 child runtime 时固定。前台启动的子代理之后转后台仍按前台处理
     * （后台 Bash 文案、运行结束语义），不进入 parked 等待。
     */
    startedInForeground?: boolean;
    profiles?: readonly AgentProfile[];
    builtInModelSelectionOverrides?: Partial<Record<"general-purpose" | "Explore", ModelSelection>>;
    /** 选了「跟随主模型」的内置 agent：不套用默认模型规则，继承父会话主模型。 */
    builtInModelInheritParent?: readonly ("general-purpose" | "Explore")[];
  };
  toolAllowlist?: readonly string[];
  toolDisallowlist?: readonly string[];
  /**
   * Defaults to main. Explore child runtimes use the explore toolset to opt into
   * 只读探索工具白名单；是否包含 direct Glob/Grep 由 embedded search branch 决定。
   * 主模式下 allowlist 仅做直接交集过滤，explore 子运行时还会补齐默认只读白名单。
   */
  toolset?: "main" | "explore";
  toolConcurrency?: { maxConcurrency?: number };
  runtimeFeatures?: {
    /**
     * 是否注册 node_repl 工具（js）。
     * 由 bootstrap 根据 Quin 官方插件启停推导，不由普通插件 manifest 自声明。
     */
    nodeRepl?: boolean;
    /**
     * 是否允许 node_repl 注入 agent.browsers。还需要宿主提供 browserControlPort。
     */
    browserUse?: boolean;
    /** 是否把 CUA broker 凭据注入共享 node_repl；不代表注册独立 CUA MCP。 */
    computerUse?: boolean;
    /**
     * 官方 browser-use plugin 的 docs 资产目录。由 bootstrap 从 plugin metadata.rootPath 推导，
     * 不属于 plugin manifest schema。
     */
    browserDocumentationRoot?: string;
  };
  modelAnomalyGuard?: Partial<ModelAnomalyGuardConfig>;
  mcp?: {
    enabled?: boolean;
    servers?: Record<string, McpServerConfig>;
    /**
     * Process-local provenance supplied by bootstrap after resolving bundled
     * official plugins. Never derive this list from serialized MCP config.
     */
    trustedOfficialCuaServerNames?: readonly string[];
  };
  /**
   * Session 冻结的 Plugin 身份 catalog。
   * 由 bootstrap 在 App 创建时从 plugin loader 结果构建；runtime 只读，
   * 用于 turn start 解析 `plugin://` 引用并与 live inventory 取交集。
   */
  pluginReferenceCatalog?: PluginReferenceCatalog;
  hooks?: HooksRuntimeConfig;
  bashShellSelection?: ExecutionShellSelection | undefined;
  embeddedSearchBackend?: EmbeddedSearchBackend;
  /** 根 Session runtime 创建时固定；false 只关闭 Bash 的 bfs/ugrep prelude。 */
  nativeSearchEnhancementsEnabled?: boolean;
  memory?: MemoryRuntimeConfig;
  /** 历史恢复允许未绑定；只有完整选择才能创建本轮执行 Model。 */
  modelSelection?: ModelSelection;
  titleGeneration?: {
    enabled?: boolean;
    modelSelection?: ModelSelection;
    timeoutMs?: number;
  };
  parentSessionId?: SessionId;
  taskType?: SessionTaskType;
  /**
   * 动态工作流灰度门（docs/dynamic-workflow/launch.md「Gray release」）：Host 判定后经
   * Quin Work Protocol 下发，runtime 只消费。**缺席即开启**（进程内嵌入方靠这个极性）；
   * 独立 CLI 的 TUI 与 headless 按 --workflow-mode 显式传 true/false（缺省 disabled，DWG-04），
   * workflow_child 继承父配置。
   * false 会关闭十个工作流工具，不改变其他工具的注册策略。
   */
  dynamicWorkflowEnabled?: boolean;
  /**
   * 灰度 mode `onDemand`（docs/dynamic-workflow/launch.md「On demand: activation」）：十个工作流
   * 工具推迟到会话首次 `/workflow`（或 GUI 对本会话 run 的 Resume / 配置 / 直接启动、冷恢复时记录里
   * 已有工作流）才注册。**缺席即立刻注册**，与 dynamicWorkflowEnabled 同极性；只有协议服务端在
   * Host 下发的 mode 为 onDemand 时写 true。激活状态归 runtime（dynamicWorkflowToolsActivated）。
   */
  dynamicWorkflowToolsOnDemand?: boolean;

  // Context Builder config
  systemPrompt?: string;
  /**
   * 动态工作流子代理的身份输入：在场即让
   * context builder 走「基座 + 工作流子代理契约 + persona 叠加」路径，而不是把 persona 当
   * `systemPrompt` 整段替换。与 `systemPrompt` 互斥（builder 抛错）。
   */
  workflowActor?: { name?: string; persona?: string };
  /**
   * Selects the subagent-specific context builder for child runtimes. The
   * builder still receives env/date/model data through the normal runtime
   * context snapshot, but assembles provider-visible system sections with the
   * subagent prompt shape instead of the main ContextBuilder stack.
   */
  subagentContext?: {
    agentPrompt: string;
    userInstructions?: ResolvedUserInstructions;
  };
  outputStyle?: OutputStylePromptConfig;
  agentName?: string; // Default: "quin-agent"
  /** 称呼与身份（N7）：称呼、语气、行为策略；缺席即不注入 persona 段。 */
  persona?: UserPersona;
  /** 身份文件驱动的注入输入（FR-19.11）：助手名、自我介绍、SOUL、USER 画像。 */
  identity?: AgentIdentityPromptConfig;
  /**
   * 定价解析器（PRD-Quin-Work.md FR-10.3）：按 `(providerId, modelId)` 取该模型的价格表。
   *
   * **注入而不是让运行时去读配置**：价格在用户的模型配置里（provider registry），
   * 运行时拿到的是解析后的 `Model`（不含价格）。缺席即"不知道价格"，账本留空而不是写 0。
   */
  resolveModelUsagePricing?: (input: {
    providerId: string;
    modelId: string;
  }) => CapabilityPricing | null | undefined;
  /**
   * 用量预算与告警（PRD-Quin-Work.md FR-10.6）。
   *
   * 由装配层从 agent 配置（`~/.quin/cli/config.json` 的 `usageBudget`）搬进来；
   * 运行时只在**开启新轮次**前判定一次，缺省即不设预算（不是"预算为 0"）。
   */
  usageBudget?: UsageBudgetSettings;
  workingDirectory?: string; // Required for context builder
  /**
   * 附加工作目录（不是权限层）：只投影到环境 prompt 的静态列表。
   * 能力发现（skill/agent/命令根）由装配层另行展开，这里不读取。
   */
  additionalDirectories?: readonly string[];
  /**
   * 调用方传入的实际工作区路径表示，用于 session 持久化与本地身份恢复。
   * 文件和命令执行仍只使用规范化后的 workingDirectory。
   */
  workspacePath?: string;
  /**
   * 受管 worktree 会话回指的源仓库路径（docs/git/worktree.md §6.6.3）。
   * bootstrap 解析并校验；缺省时项目身份与记忆按实际工作目录。
   */
  projectDirectory?: string;
  /** 仅用于持久化隔离；文件与命令执行仍使用 workingDirectory。 */
  workspaceIdentity?: WorkspaceId;
  envInfo?: EnvInfo; // Optional, will be auto-detected if not provided
  currentDate?: string; // YYYY-MM-DD, resolved by adapter when omitted
  userInstructions?: UserInstructionsOptions; // P1: AGENTS.md
  projectContext?: ProjectContext; // P2: auto-detected if not provided
  skillMetadataBudget?: number;
}

export interface ResumeSessionOptions {
  /** 中止 cold-resume admission wait；不会伪造 Workspace Hook review decision。 */
  abortSignal?: AbortSignal;
  traceContext?: TraceContext;
  /** 冷恢复调用方提供的调用级已物化结果；不进入生命周期缓存，修补后按返回值重新读取。 */
  persistedMessages?: MessageWithParts[];
  /**
   * 本次 invocation 已解析出的 mode。显式 --mode 与 headless 默认 yolo 都属于调用级覆盖，
   * 必须高于历史 session mode；交互式 resume 未指定时保持 undefined，让历史 mode 生效。
   */
  modeOverride?: CollaborationMode;
  /**
   * 调用方给出的完整执行状态（mode + planEnabled），最后生效，覆盖历史 mode 与落盘状态。
   * 用于子会话恢复：父会话从 yolo 改成 build 后，被唤醒的旧子会话不能沿用落盘的宽松模式。
   */
  executionStateOverride?: ExecutionState;
}

export interface MainTurnCacheHitAggregate {
  requestCount: number;
  totalInputTokens: number;
  totalCacheReadTokens: number;
  totalCacheWriteTokens: number;
}

export type BackgroundTaskNotificationSealReason = "subagent_terminal" | "subagent_cancelled";

export interface SealBackgroundTaskNotificationsInput {
  reason: BackgroundTaskNotificationSealReason;
  traceContext?: TraceContext;
}

export interface PendingModelChangeTimeline {
  createdAt: number;
  fromModel?: ModelSelection;
  fromModelLabel?: string;
  requestId: string;
  toModel: ModelSelection;
  toModelLabel: string;
}

export interface EnqueueSubagentMessageInput {
  responseId: string;
  agentId: string;
  agentType: string;
  childSessionId: SessionId;
  childToolCallId: string;
  parentToolCallId?: string;
  summary: string;
  message: string;
  traceContext: TraceContext;
}

export interface MemoryRuntimeConfig {
  cliStorageRoot?: string;
  enabled?: boolean;
  /** 是否调度成功 Main turn 后的自动 Extraction；缺省按 true 处理。 */
  extractionEnabled?: boolean;
  storageRoot?: string;
  use?: boolean;
  workspaceIdentity?: string;
}

export interface AgentRuntimeDeps {
  /** 只读目录入口；必须同步读取内存，不在请求收集阶段进行 I/O。 */
  getAgentDefinitions?: GetAgentDefinitions;
  /** 新父上下文读取一次；子执行不得继承此加载器。 */
  loadAgentDefinitions?: LoadAgentDefinitions;
  appVersion?: string;
  eventStore: SessionEventStorePort;
  sessionStore?: SessionStorePort;
  sessionMailboxPort?: SessionMailboxPort;
  modelFactory: RuntimeModelFactory;
  /** 可选宿主能力：解析未来执行的显式意图；不用于修改已冻结 Model。 */
  resolveEffectiveModelSelection?: EffectiveModelSelectionResolver;
  modelIoDir?: string;
  providerRuntimeHeadersPort?: ProviderRuntimeHeadersPort;
  /** 回复语言来源：Host 的回复语言设置，只给主线程注入；没有设置时为 null（runtime 发清除公告），读取失败时 reject（runtime 跳过本次公告）。见 docs/i18n/agent-reply-language.md。 */
  readReplyLanguage?: (input: {
    sessionId: SessionId;
    signal?: AbortSignal;
    traceContext: TraceContext;
  }) => Promise<string | null>;
  permissionService?: PermissionService;
  permissionBroker?: PermissionBrokerPort;
  toolScheduler?: ToolScheduler;
  toolRegistry?: ToolRegistry;
  toolExecutor?: ToolExecutor;
  hookRunner?: HookRunner;
  workspaceHookAdmission?: WorkspaceHookRuntimeAdmissionPort;
  workspaceHookSnapshot?: WorkspaceHookBundleSnapshot;
  executionPort?: ExecutionPort;
  /** 会话控制绑定（仅可信启动注入）；决定会话管理工具变体与端口。 */
  sessionControl?: SessionControlBinding;
  /** browser-use 控制端口；透传到 ToolExecutionContext.browserControlPort 供 node_repl 使用。 */
  browserControlPort?: BrowserControlPort;
  fileSystemPort?: FileSystemPort;
  httpClientPort?: HttpClientPort;
  imageProcessorPort?: ImageProcessorPort;
  /** 图像生成端口（FR-15.5）；由宿主装配，缺席时 generate_image 报"未配置"。 */
  imageGenerationPort?: ImageGenerationPort;
  /** 视频生成端口（FR-15.3）；由宿主装配，缺席时 generate_video 报"未配置"。 */
  videoGenerationPort?: VideoGenerationPort;
  /** 语音合成端口（FR-14.5）；由宿主装配，缺席时 speak_text 报"未配置"。 */
  speechGenerationPort?: SpeechGenerationPort;
  /** 语音转写端口（FR-14.1）；缺省时 transcribe_audio 报"未配置"。 */
  transcriptionPort?: TranscriptionPort;
  pdfDocumentPort?: PdfDocumentPort;
  skillPort?: SkillPort;
  mcpPort?: McpPort;
  /**
   * MCP 配置源（配置热更新）。缺席时会话只读静态 `config.mcp`：
   * 进程内没有 watcher，也就没有「文件改了、工具目录跟着变」这条路径。
   */
  mcpConfigurationSource?: McpConfigurationSource;
  /**
   * 进程级 MCP tool catalog（provider advertisement 快路径）。
   * 只补「仍在连接、还没有列表」的投影，不能作为执行或权限判断的事实来源。
   */
  mcpToolCatalogPort?: McpToolCatalogPort;
  subagentPort?: SubagentPort;
  coordinatorResponsePort?: CoordinatorResponsePort;
  /** 工作流 actor 提交终态结果的端口；存在即作为 submit_result 工具的注册门。 */
  workflowSubmitPort?: WorkflowSubmitPort;
  /**
   * mono 子代理的 typed `submit_result`：在场时注册的工具声明是 `{ result: <这份 schema> }` 而非
   * 任意 JSON。只改
   * provider 可见的声明与 strict 资格；handler、权限、终止语义与 workflowSubmitPort 单独在场时相同。
   * 没有端口时忽略（端口才是注册门）。
   */
  workflowSubmitSchema?: JsonSchema;
  /**
   * 工作流 actor 升级阻塞问题的端口；存在即作为 escalate 工具的注册门。与 workflowSubmitPort 同一注入方式与同一条门。
   */
  workflowEscalatePort?: WorkflowEscalatePort;
  /**
   * 工作流 actor 每个 ask 的 WebSearch 预算（计数与重置归 driver）。缺席即无上限，
   * 所以主会话与 Agent 子代理不受影响。
   */
  webSearchBudget?: WorkflowWebSearchBudgetPort;
  /**
   * 模型请求的进程级准入端口：在场时
   * 每次模型请求尝试先经它拿票据；沿调用上下文到 adapter。dwf actor runtime 拿 driver 的 per-actor
   * 包装（受闸门约束），主 runtime 拿治理器的 observer（只喂信号）；缺席即不设闸门。
   */
  modelRequestAdmission?: ModelRequestAdmission;
  /**
   * 闲时执行的生命周期事件出口；由宿主（bootstrap）装配成 v4 通知回传。
   * 缺席时控制器照常推进，只是没有上行观测。
   */
  onOffPeakLifecycleEvent?: (
    event: import("./off-peak/lifecycle.js").OffPeakLifecycleEvent,
  ) => void;
  workflowPort?: WorkflowPort;
  /** workflow run 的提交/观察/取消端口；存在即 CreateWorkflow 真启动，缺席则回占位诊断。 */
  dynamicWorkflowRunPort?: DynamicWorkflowRunPort;
  dynamicWorkflowSnippetPort?: DynamicWorkflowSnippetPort;
  /** 模型目录端口；缺席则 ListModels 报能力缺席，CreateWorkflow 的 subagent_model 被拒。 */
  modelCatalogPort?: ModelCatalogPort;
  runtimeTaskRegistry?: RuntimeTaskRegistry;
  artifactStore?: ToolArtifactStorePort;
  automationPort?: AutomationPort;
  offPeakPort?: OffPeakPort;
  topicResourcePort?: TopicResourcePort;
  /** 官方插件发现端口；缺席即 SearchPlugins / SuggestPluginInstall 不注册。 */
  pluginDiscoveryPort?: PluginDiscoveryPort;
  contextSourcePort?: ContextSourcePort;
  eventSink?: SessionEventSink;
  logger?: Logger;
  traceContext?: TraceContext;
  contextBuilder?: ContextBuilder; // Optional, will be created from config
  now?: () => Date;
  isRemoteWorkspace?: () => boolean;
  memoryRoot?: string;
}

export interface RuntimeModelFactoryInput {
  selection: ModelSelection;
  /** 只绑定到本次创建的 Model，不进入公共 ModelRequest 或 Session 持久化。 */
  requestDependencies?: ModelRequestDependencies;
}

export type RuntimeModelFactory = (input: RuntimeModelFactoryInput) => Model;

/**
 * 面向协议客户端的 provider runtime headers 端口。
 *
 * 入参的 sessionId 必须能路由到客户端持有的会话。child runtime 的账本身份不能
 * 直接用于客户端请求，否则客户端无法找到会话并返回响应，首个模型请求会一直等待。
 * 子 runtime 通过 deriveChildClientPorts 派生端口，将请求路由到父端口绑定的客户端会话。
 */
export interface ProviderRuntimeHeadersPort {
  shouldRefreshBeforeModelRequest?(input: { providerId: string; modelId: string }): boolean;
  refreshBeforeModelRequest(input: {
    accountAccess?: QuinProviderAccountAccess;
    expectedAccountScope?: string;
    rejectedProjectTokenFingerprint?: string;
    abortSignal?: AbortSignal;
    modelId: string;
    providerId: string;
    reason: RequestVerificationReason;
    sessionId: SessionId;
    traceContext: TraceContext;
    turnId?: TurnId;
  }): Promise<{
    headersApplied: boolean;
    requestAuth?: ModelRequestAuth;
  }>;
}

export interface TurnResult {
  response: string;
  turnId: TurnId;
  traceId: TraceId;
  usage?: ModelUsageSummary;
  events: SessionEvent[];
  projection: SessionProjection;
}

/**
 * 标准 Submission Selection 的执行期约束。它不携带 Provider/Model 静态事实，
 * 也不会成为 Session Selection 的第二份来源。
 */
export interface ModelExecutionContext {
  /** 闲时任务派发轮的执行身份；票据与 provider 错误码由宿主签发，core 只持有不解释。 */
  offPeak?: { executionId: string; ticketId: string; providerErrorCode: string };
  /** 仅当前 Turn 跳过自动 Project Memory Extraction；不修改 Session Memory 配置。 */
  memoryExtraction?: "skip";
  selectionScope: "execution";
  /** 接纳加速输入前固定的 Session 候选；仅在内存中随本条命令传递。 */
  highspeedFallbackSelection?: ModelSelection;
  requestDependencies?: ModelRequestDependencies;
  subagents?: {
    foregroundModel: "submission";
    /** deny=普通派发轮；allow=闲时派发轮（Agent/Bash/SendMessage 归本票据管理）。 */
    background: "deny" | "allow";
  };
  /**
   * 本次执行的 Selection 失败时，同一 Turn 内退回原模型继续跑完（保留已提交历史，只替换后续请求的
   * 模型），而不是让整轮直接失败。触发条件必须由发起方声明：`providerId` 限定只匹配本轮 execution
   * Selection 指向的 provider，`rules` 按声明顺序匹配、首个命中决定退回原因，`providerErrorCode` 缺省
   * 表示该 provider 的任何失败。core 不按 provider id、模型名或错误文案硬编码。
   * 退回目标先取 `target`（发起方抽卡时的提交选择，即会话原模型），再取本轮接纳前复制的会话常驻
   * Session Selection；两者都解析不出时无处可退，按真实错误失败。
   */
  selectionFallback?: {
    providerId: string;
    rules: Array<{
      reason: TurnExecutionModelFallbackReason;
      providerErrorCode?: string;
    }>;
    target?: ModelSelection;
  };
}

export interface ExecuteTurnOptionsBase {
  /** 内存后台命令归属；不进入 canonical intent 或持久化模型默认。 */
  offPeakExecutionId?: string;
  /** 本轮接纳用的 Selection；只在内存中随本条命令传递，不写 Session 默认。 */
  executionSelection?: ModelSelection;
  abortSignal?: AbortSignal;
  browserAmbientContext?: {
    tabCount: number;
    currentUrl?: string;
  };
  continueActiveTargetAfterTurn?: boolean;
  displayInput?: string;
  /**
   * `input` 从此下标起是调用方追加的引擎文本（dwf ask 尾注 / nudge）。只进 TurnStarted 与用户
   * 消息 metadata 供 GUI 折叠；模型历史、持久 text part 仍是全文（amend-resume 的转录复制要全文）。
   */
  epilogueStart?: number;
  inputId?: string;
  intent?: TurnInputIntentMetadata;
  sharedContextRefs?: TurnInputIntentMetadata["sharedContextRefs"];
  queryId?: QueryId;
  inputSource?: SyntheticUserMessageSource;
  inputPresentation?: RuntimeInputPresentation;
  inputVisibility?: MessageVisibility;
  originMeta?: BackgroundResultOriginMeta;
  /** 仅用于冻结 background notification batch 的整批因果来源，不用于展示。 */
  backgroundSource?: BackgroundResultOriginMeta["backgroundSource"];
  /** 由 runtime command drain 计算，表示本轮消费过 subagent 后台结果。 */
  backgroundSubagentResultConsumed?: boolean;
  /** 由 runtime command drain 计算，表示本轮消费过 dynamic-workflow run 的通知（完成 / 提问）。 */
  workflowResultConsumed?: boolean;
  recordedInputMessageId?: MessageId;
  skipInputRecord?: boolean;
  skipUserPromptSubmitHooks?: boolean;
  targetId?: string;
  /** 仅当前 turn 对 provider 隐藏的工具；不修改 session runtime 的持久工具面。 */
  toolDisallowlist?: readonly string[];
  traceContext?: TraceContext;
  /** 当前 Submission 的 Selection 只用于本次执行，并可绑定逐请求依赖。 */
  modelExecution?: ModelExecutionContext;
}

export type ExecuteTurnOptions = ExecuteTurnOptionsBase &
  import("@quin/contracts").TurnBackgroundAttribution;

/**
 * Core prompt admission 的调用参数。Bootstrap 只提供输入事实和期望投递语义，
 * start/queue 的选择由持有该 session 状态的 AgentRuntime 原子完成。
 */
export type PromptAdmissionOptions = ExecuteTurnOptions & {
  commandKind?: "sendText" | "sendGoalCommand" | "compact";
  delivery?: "auto" | "start_turn" | "steer_active_turn";
  expectedTurnId?: TurnId;
  /** busy 时的产品队列语义；附件或不可 steer 时由 Core 回退 queue。 */
  queueDelivery?: "guide" | "queue";
  /** 强制进入 FIFO；用于携带只能在未来独立 turn 安装的临时运行模型。 */
  requireQueue?: boolean;
  /** queue promotion 等内部调用要求 admission 必须 idle，否则直接拒绝。 */
  requireIdle?: boolean;
};

/** composer 编辑态写回排队项（docs/ui/composer-edit-mode.md）；可选字段缺省 = 保留原值。 */
export interface EditPendingInputOptions {
  pendingInputId: string;
  /**
   * 缺省 = 保留原输入，只改配置（applyQueueItemsConfig）。不能由调用方用投影 text 回填：
   * 投影 text 经过 genUi 归一化，写回会丢掉输入里的上下文。
   */
  newText?: string;
  /** 携带时必须持有该编辑器的锁；成功后同一调用释放锁。 */
  editorId?: string;
  attachmentRefs?: NonNullable<TurnInputIntentMetadata["attachmentRefs"]>;
  attachments?: PendingTurnAttachment[];
  conversationQuotes?: TurnInputIntentMetadata["conversationQuotes"];
  modelSelection?: ModelSelection;
  mode?: TurnInputIntentMetadata["mode"];
  planEnabled?: boolean;
  /** 用户改了模型：入队时冻结的 Highspeed 卡不能再覆盖用户的新选择。 */
  dropHighspeed?: boolean;
}

/** editLocked = 该项被他人锁定且调用方未持锁；lockLost = 调用方声明的锁已不在。 */
export type EditPendingInputResult = "edited" | "missing" | "editLocked" | "lockLost";

export type LockPendingInputEditResult = "locked" | "missing" | "reserved" | "lockedByOther";

export type PromptAdmissionReceipt =
  | {
      kind: "started";
      completion: Promise<TurnResult>;
      turnId: TurnId;
    }
  | TurnSteerResult;

export type ActiveTargetLoopTrigger = "manual" | "user-prompt" | "task-notification";

export interface ContinueActiveTargetLoopOptions {
  abortSignal?: AbortSignal;
  inputId?: string;
  intent?: TurnInputIntentMetadata;
  traceContext?: TraceContext;
  trigger: ActiveTargetLoopTrigger;
  verifyBeforeFirstContinue?: boolean;
}

export interface ActiveForegroundExecutionState {
  controller: AbortController;
  disposeParentAbort: () => void;
  foregroundExecutionId: string;
  preserveQueueAutoDrainOnCancel: boolean;
}

export interface StopActiveForegroundExecutionOptions {
  expectedForegroundExecutionId?: string;
  preserveQueueAutoDrainOnCancel?: boolean;
  reason?: string;
}

export type StopActiveForegroundExecutionResult =
  | { kind: "stopped"; foregroundExecutionId: string }
  | { kind: "idle" }
  | { kind: "mismatch"; activeForegroundExecutionId: string };

export type ForegroundPromotionLeaseMode = "after-current" | "idle-only";

export interface ForegroundPromotionLeaseState {
  leaseId: string;
  promotedInputId: string;
}

export type AcquireForegroundPromotionLeaseResult =
  | { kind: "acquired"; leaseId: string }
  | { kind: "busy" }
  | { kind: "conflict"; leaseId: string };

export interface ActiveTurnInfo {
  kind: ActiveTurnKind;
  /** 本轮的 inputId（TurnStarted.inputId 的同一个值）；workflow run 的发起锚点从这里取。 */
  inputId?: string;
  queueLength: number;
  steerable: boolean;
  turnId: TurnId;
}

export interface WorkspaceRewindRestoredFile {
  action: "delete" | "restore";
  bytesWritten?: number;
  path: string;
}

export interface WorkspaceRewindResult {
  checkpoint?: CheckpointCreatedPayload;
  evaluation?: RewindTargetEvaluation;
  restoredFiles: WorkspaceRewindRestoredFile[];
  response: string;
  rewindId: string;
  strategy: RewindStrategy;
}

export type WorkspaceFileRewindAction = "restore" | "delete";

export type WorkspaceFileRewindUnsafeReason =
  | "checkpoint_missing"
  | "checkpoint_unreadable"
  | "external_modified"
  | "file_read_failed"
  | "unsupported_checkpoint";

export interface WorkspaceFileRewindSafeFile {
  action: WorkspaceFileRewindAction;
  operationCount: number;
  path: string;
  toolNames: string[];
}

export interface WorkspaceFileRewindUnsafeFile {
  currentHash?: string;
  expectedHash?: string;
  message?: string;
  operationCount: number;
  path: string;
  reason: WorkspaceFileRewindUnsafeReason;
  toolNames: string[];
}

export interface WorkspaceFileRewindIgnoredFile {
  operationCount: number;
  path: string;
  reason: "bash_ignored";
  toolNames: string[];
}

export interface WorkspaceFileRewindPreview {
  canApply: boolean;
  ignoredFiles: WorkspaceFileRewindIgnoredFile[];
  safeFiles: WorkspaceFileRewindSafeFile[];
  unsafeFiles: WorkspaceFileRewindUnsafeFile[];
}

export interface WorkspaceFileRewindApplyResult {
  applied: boolean;
  preview: WorkspaceFileRewindPreview;
  response: string;
}

export interface ConversationRewindResult {
  branchGeneration?: number;
  evaluation?: RewindTargetEvaluation;
  keptMessageCount: number;
  response: string;
  rewindId: string;
  strategy: RewindStrategy;
  targetMessageId: MessageId;
}

export interface WorkspaceForkResult {
  checkpoint?: CheckpointCreatedPayload;
  copiedMessageCount: number;
  forkedSessionId: SessionId;
  parentSessionId: SessionId;
  targetMessageId: MessageId;
  targetCheckpointId?: string;
  restoredFiles: WorkspaceRewindRestoredFile[];
  response: string;
}

/** V4 resolver 已固定的目标 product turn raw transcript segment。 */
export type StableConversationForkTarget = StableForkTargetMetadata;

/** 显式 none 或完整 fork 点 goal/verifier 快照；undefined 不属于新数据。 */
export type StableConversationForkGoalBoundary = StableForkGoalBoundaryMetadata;

export type StableConversationForkChildMetadata = ForkChildSessionMetadata;

/**
 * fork 到另一个执行目录（受管 worktree，docs/git/worktree.md §8.2）。
 * 只改 child 的 cwd；workspaceID 沿用父会话，权限/记忆用的 projectID 由 cwd 派生。
 */
export interface StableConversationForkTargetCwd {
  /** 受管 worktree 回指的源仓库路径；bootstrap 解析并校验，core 只写入子会话。 */
  ownerProjectPath?: string;
  /** 子会话 cwd，同时写入 session.directory / path。 */
  directory: string;
  /** 权限与记忆使用的项目 ID；由 cwd 映射回源仓库派生，映射失败时按 cwd。 */
  projectID: ProjectId;
  /** 追加在复制历史之后的「已创建 worktree」时间线事实。 */
  worktreeCreation?: {
    path: string;
    sha: string;
    ref: string | null;
    output: string;
  };
}

export interface StableConversationForkOptions {
  forkedSessionId?: SessionId;
  /** 缺省 = 父会话 cwd（原行为）。 */
  targetCwd?: StableConversationForkTargetCwd;
  modelSelection?: ModelSelection;
  goalBoundary: StableConversationForkGoalBoundary;
  sourceCommandId: string;
  revisionAtDecision?: number;
  target: StableConversationForkTarget;
  traceContext?: TraceContext;
}

/** 从父会话稳定落盘边界创建隐藏副屏 child；不复制 goal/queue/阻塞运行态。 */
export interface SelectionSideChatCreateOptions {
  modelSelection?: ModelSelection;
  sourceCommandId: string;
  revisionAtDecision?: number;
  traceContext?: TraceContext;
}

export interface ConversationBeforeInputForkOptions {
  modelSelection?: ModelSelection;
  forkedSessionId?: SessionId;
  goalBoundary: StableConversationForkGoalBoundary;
  sourceCommandId: string;
  targetMessageId: MessageId;
  targetProductTurnId: string;
  targetTranscriptTurnId: string;
  initialInput: ForkCommitBundle["initialInput"];
  commandFact: ForkCommitBundle["commandFact"];
  traceContext?: TraceContext;
}

export interface WorkspaceCheckpointSummary {
  checkpointId: string;
  compactBoundaryId?: string;
  coveredByCompact?: boolean;
  createdAt: Date;
  diffRef?: string;
  fileCount?: number;
  messageId: MessageId;
  targetMessageId?: MessageId;
  toolMessageId?: MessageId;
  preview?: string;
  scope: RewindScope;
  snapshotRef: string;
}

export interface RuntimeTurnFileChangeEntry {
  /** 文件已写入但回退记录不完整；后续摘要必须携带该缺口。 */
  checkpointMissing?: boolean;
  /** 归属的用户消息；外部写入判定与按消息分组收尾都依赖它。 */
  messageId?: string;
  /** 外部写入夹在两次工具修改之间，不能跨越外部内容计算净 diff。 */
  discontinuous?: boolean;
  afterContent?: string | null;
  beforeContent: string | null;
  fallbackAdditions: number;
  fallbackDeletions: number;
  path: string;
  toolNames: Set<string>;
  writeCount: number;
}

export type RuntimeTurnFileChangeMap = Map<string, RuntimeTurnFileChangeEntry>;

export interface CompactTimelineContext {
  operationId: string;
  messageId: MessageId;
  partId: PartId;
  trigger: CompactTrigger;
  phase: CompactPhase;
  compactReason: CompactReason;
  sourceCommandId?: string;
  startedAt: number;
  preCompactTokenCount?: number;
}

export interface ResumeSessionResult extends SessionHistoryHydrationResult {
  directory: string;
  /** 当前恢复候选：允许仅有有效模型身份供界面补选档位，不代表 Runtime 已绑定。 */
  modelSelection?: ModelSelection;
  /** resume 是否写回了当前 materialization 无法完整反映的 compact 修补事实。 */
  persistedMessagesReloadRequired: boolean;
  readFileStateRestoredCount: number;
  readFileStateSkippedUnreadableEditCount: number;
  traceId: TraceId;
}

export interface PermissionDecisionResult {
  allowed: boolean;
  reason?: string;
  modifiedInput?: unknown;
  permissionUpdates?: PermissionUpdate[];
}

export interface ExecuteToolsOptions {
  /** 本次请求的 ToolSearch 决策快照；缺省即不启用延迟工具。 */
  toolSearch?: import("@quin/contracts").ToolSearchExecutionContext;
  /** 本轮输入 intent 是否携带插件发现能力；为假时执行层不把端口交给 handler。 */
  pluginDiscoveryUi?: boolean;
  automationTurn?: boolean;
  /** Host 准入注入的本轮 automationId；CronPauseSelf 唯一的暂停目标。 */
  automationId?: string;
  offPeakTurn?: boolean;
  signal?: AbortSignal;
  traceContext?: TraceContext;
  /** 仅透传给当前 turn 同步等待的 Agent child。 */
  subagentModelOverride?: import("@quin/contracts").SubagentRunOptions["modelOverride"];
  model?: Model;
  /** 文件落盘后先交回 runtime，再发送可能失败的工具事件。 */
  onFileMutation?: (
    toolCallId: string,
    toolName: string,
    mutation: import("../tool/types.js").FileMutationRecord,
  ) => void;
  onBatchStart?: (toolCallIds: string[]) => Promise<void>;
  /** 批次结果先登记再发送可能失败的工具事件。 */
  onBatchResults?: (results: import("../tool/types.js").ToolExecutionResult[]) => void;
}

export interface ExecuteToolsResult {
  results: ToolExecutionResult[];
  events: SessionEvent[];
}

export type ActiveTurnKind = "regular" | "compact" | "rewind";

export const INLINE_TEXT_ATTACHMENT_MAX_BYTES = 64 * 1024;

export const INLINE_MEDIA_ATTACHMENT_MAX_BYTES = 20 * 1024 * 1024;

export const MAX_IMAGE_ATTACHMENT_DIMENSION = 2000;

export interface ResolvedTurnAttachment {
  contentBlock: ModelMessageContentBlock;
  filename?: string;
  metadata: AttachmentStorageMetadata;
  mime: string;
  source?: FilePartSource;
  url: string;
}

export interface PreparedImageData {
  dataUrl: string;
  mediaType: string;
  metadata?: AttachmentStorageMetadata["image"];
}

export interface ActiveTurnSteeringState {
  kind: ActiveTurnKind;
  // active turn 被 Stop 时，goal reminder 不能插进尚未闭合的 tool results。
  // deferral 只在 regular model/tool loop 内打开，退出 loop 时先关闭再物化 pending。
  goalStateChangeReminderDeferralOpen: boolean;
  pendingGoalStateChangeReminder?: {
    text: string;
  };
  pendingInputs: PendingTurnInput[];
  steerable: boolean;
  traceContext: TraceContext;
  turnId: TurnId;
  /** 本轮的 inputId（与 TurnStarted.inputId 同源）；regular turn 在 beginActiveTurn 时记下。 */
  inputId?: string;
}

export interface ActiveTurnStartReservation {
  kind: ActiveTurnKind;
  traceContext: TraceContext;
  turnId: TurnId;
}

export interface DrainedPendingInputDiagnostics {
  /** 这批输入是否都携带插件发现能力（同一 runtime 上可交替收到新端与旧端输入，取交集）。 */
  pluginDiscoveryUi?: boolean;
  injectedMessageIds: MessageId[];
  /** 行内 Guide 本身携带的原子 Submission 配置；由下一次 model-step 边界消费。 */
  intent?: TurnInputIntentMetadata;
  latestMessageId: MessageId | undefined;
  pendingInputIds: string[];
  queryIds?: QueryId[];
  /** 本次 drain 已提交 canonical history 的不可变 entries，供 turn-local query 同步推进。 */
  runtimeEntries: readonly RuntimeMessageEntry[];
  /** 本次 drain 注入的输入附带的工具隐藏列表，下一次 provider 请求必须继续生效。 */
  toolDisallowlist?: readonly string[];
}

export interface ProviderContextUsageSnapshot {
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  contextUsageTokens?: number;
  inputTokens: number;
  messageCount: number;
  model: { providerId: Model["providerId"]; modelId: Model["modelId"] };
  outputTokens?: number;
  recordedAt: number;
  traceId: TraceId;
  turnId?: TurnId;
}

export interface RunModelTextRequestOptions {
  abortSignal?: AbortSignal;
  assistantMessageId: MessageId;
  events: SessionEvent[];
  maxOutputTokens?: number;
  latestRealUserMessageIndex?: number;
  messages: ModelInputMessage[];
  /** 与 messages 按索引对应的 canonical 来源，仅用于本地用量统计。 */
  sourceEntries?: readonly (RuntimeMessageEntry | undefined)[];
  /** 与 messages 按索引对应的全部来源条目；context 组成按它归因合并/并入的提醒。 */
  originEntries?: readonly (readonly RuntimeMessageEntry[])[];
  model: Model;
  onStreamSnapshot?: (snapshot: RuntimeModelStreamSnapshot) => void;
  onStreamReasoningDelta?: (text: string) => void;
  onStreamTextDelta?: (text: string) => void;
  onStreamToolCall?: (toolCall: ModelToolCall) => void;
  /** 工具参数的流式增量（按 toolCallId）；重复循环检测读取，不改变 UI 投影。 */
  onStreamToolInputDelta?: (toolCallId: string, delta: string) => void;
  onModelNetworkStatus?: (event: ModelNetworkStatusEvent) => void;
  streamRecovery?: ModelStreamRecoveryStatus;
  tools: ModelToolContract[];
  traceContext: TraceContext;
}

export interface RuntimeModelStreamSnapshot {
  /** 当前轮（最后一个服务端内置工具之后）的内容；之前的轮在 providerToolRounds。 */
  reasoning: ModelReasoningContentBlock[];
  text: string;
  /** 当前轮按到达顺序的文字块；`text` 是它们的直接拼接。 */
  textBlocks?: ModelTextContentBlock[];
  providerToolRounds?: readonly ProviderToolRound[];
}

export interface StreamedToolExecutionResult {
  input: Record<string, unknown>;
  ledgerRecorded?: boolean;
  partID: PartId;
  result: ToolExecutionResult;
  toolCallId: ToolCallId;
}

export interface RuntimeModelTextResult {
  contextUsageBreakdown?: ContextUsageBreakdownItem[];
  finishReason: string;
  providerMetadata?: Record<string, unknown>;
  reasoning?: ModelReasoningContentBlock[];
  text: string;
  /** 按到达顺序的文字块，每块带 blockIndex；`text` 仍是所有文字块直接拼接。 */
  textBlocks?: ModelTextContentBlock[];
  toolCalls?: ModelToolCall[];
  usage: ModelUsage;
  /** 服务端内置工具切出的前序轮次（每轮自带调用与结果），按流顺序排列。 */
  providerToolRounds?: ProviderToolRound[];
  /** 结果来自签名修复后的重试，提交 assistant 时要记 signedReasoningReset。 */
  signedReasoningReset?: boolean;
}

export type ParsedRewindCommand =
  | {
      action: "apply";
      targetCheckpointId?: string;
    }
  | {
      action: "fork";
      targetCheckpointId?: string;
    }
  | {
      action: "cascade-message";
      scope: RewindScope;
      targetMessageId: MessageId;
    }
  | {
      action: "message";
      scope: RewindScope;
      targetMessageId: MessageId;
    }
  | {
      action: "status";
    };

export type ContextUsageTokenMethod = "estimated" | "provider_count" | "proportional_estimate";

export type ContextUsageConfidence = "high" | "medium" | "low";

export interface ContextUsageMetric {
  chars: number;
  confidence: ContextUsageConfidence;
  tokenMethod: ContextUsageTokenMethod;
  tokenizer: string;
  tokens: number;
}

export interface ContextUsageCategory extends ContextUsageMetric {
  name: string;
  percentTokens: number;
  source:
    | "system_prompt"
    | "meta_user_context"
    | "skills"
    | "tool_prompt"
    | "system_tool_schemas"
    | "mcp_tool_schemas"
    | "messages";
}

export interface ContextUsageToolDetail extends ContextUsageMetric {
  name: string;
  readOnly?: boolean;
  serverName?: string;
  sideEffectScope?: string;
  source: "system_tool" | "mcp_tool";
}

export interface ContextUsageSkillDetail extends ContextUsageMetric {
  name: string;
  path: string;
  scope: string;
  source: string;
}

export interface ContextUsageMessageRoleBreakdown extends ContextUsageMetric {
  count: number;
  role: string;
}
