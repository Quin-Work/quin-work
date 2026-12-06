import {
  createRootTraceContext,
  createTraceId,
  type Logger,
  type LoggerFactory,
  type McpPort,
  type SessionEventStorePort,
  type SessionId,
  type SessionTaskType,
  type SessionStorePort,
  type TraceContext,
} from "@quin/contracts";
import type { McpProcessRegistry } from "@quin/adapters";
import type { WorkspaceHookPolicyProvider } from "@quin/core";
import type { AccountProviderConfigSnapshot } from "@quin/provider";
import type { CapabilityPricing } from "@quin/shared/model-pricing";
import {
  quinProtocolErrorCodes,
  type QuinAutomationBotDeliveryTarget,
  type QuinDeliveryKind,
  type ModelSelection,
  type QuinModelContextBudgetStrategy,
  type QuinProtocolMessage,
  type QuinProtocolMethod,
  type QuinProtocolNotification,
  type QuinProtocolRequest,
  type QuinProtocolRequestId,
  type QuinProtocolTrace,
  type QuinSessionMode,
  type QuinSessionPersistence,
  type QuinWorkspaceRef,
} from "@quin/shared";
import type { QuinApp, QuinAppOptions } from "../app/types.js";
import type { V4InteractionRegistry } from "../quin-protocol-v4/interaction-registry.js";
import type { ConversationV4Gateway } from "../quin-protocol-v4/v4-gateway.js";
import type { WorkspaceMcpTrustContract } from "../workspace-mcp-trust/contract.js";
import type { SessionResidentPool, SessionResidentPoolOptions } from "./session-resident-pool.js";
import type { DynamicWorkflowMode } from "@quin/shared";
import type { AppToolSearchMode } from "@quin/shared";

export interface ParamsSchema<T> {
  parse(input: unknown): T;
}

export interface QuinProtocolAgentDependencies {
  createQuinApp(options?: Omit<QuinAppOptions, "providerRegistry">): QuinApp | Promise<QuinApp>;
  /**
   * 每个 session record 的内存 event store 工厂。
   * 默认 turn 窗口保留策略；测试可注入 spy 或 unbounded 实现做对照。
   */
  createSessionEventStore?(sessionId: string): SessionEventStorePort;
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  loggerFactory?: LoggerFactory;
  mcpPort?: McpPort;
  /** 资源管理器：`process/childProcesses` 读取 MCP 子进程 pid 与插件归属 */
  mcpProcessRegistry?: Pick<McpProcessRegistry, "listProcesses">;
  platform?: NodeJS.Platform | string;
  /** 仅用于构造单个 CLI/app-server 的混合 resident 策略；生产默认值由 pool 定义。 */
  sessionResidentPoolOptions?: SessionResidentPoolOptions;
  /** 兼容旧测试/嵌入调用；新代码应通过 sessionResidentPoolOptions 设置 low-water。 */
  sessionResidentTargetCount?: number;
  sessionStore?: SessionStorePort;
  /** 会话数据文件（artifact / 执行日志 / model-io）：归档会话永久删除时清盘用。 */
  sessionDataFiles?: import("@quin/adapters/storage").SessionDataFilesPort;
  version?: string;
  /** 受信 Host 管理的 Hook policy；workspace/project 配置不得覆盖。 */
  workspaceHookPolicyProvider?: WorkspaceHookPolicyProvider;
  /**
   * 工作区 MCP 信任 authority 工厂：`mcp/list` 用它判定哪些工作区声明仍待确认。
   *
   * 缺省按进程环境解析真实用户存储（`~/.quin/security/workspace-mcp-trust-v1.json`）；
   * 测试注入临时存储，避免授权记录落进真实用户目录。
   */
  workspaceMcpTrustFactory?: (input: {
    workingDirectory: string;
    workspaceIdentity?: string;
  }) => WorkspaceMcpTrustContract;
  /** 把 Host 账号状态形成的第三层 Config Overlay 同步给进程 Registry。 */
  syncAccountProviderConfig?: (snapshot: AccountProviderConfigSnapshot) => Promise<boolean>;
  /** 连接测试前主动重读当前进程的 Config Source 并等待 Registry 发布。 */
  refreshProviderRegistry?: (reason: string) => Promise<void>;
  /**
   * 历史成本重算要用的定价来源（FR-10.4）：进程 registry 里用户给每个模型填的价格。
   *
   * 与 create-app 写入账本时用的是同一个表达式（`getModel(...)?.config.pricing`），
   * 因此"写入时算的价"与"重算时的价"不会来自两处。缺省时 recost 明确报错，
   * 不退回任何猜测价格。
   */
  resolveModelPricing?: (query: {
    providerId: string;
    modelId: string;
  }) => CapabilityPricing | null | undefined;
}

export type QuinProtocolAgentResolvedDependencies = QuinProtocolAgentDependencies & {
  createSessionEventStore(sessionId: string): SessionEventStorePort;
  workspaceHookPolicyProvider: WorkspaceHookPolicyProvider;
};

export interface QuinProtocolEventSequenceState {
  lastSeq: number;
  seqBySourceEventKey: Map<string, number>;
}

export interface QuinProtocolToolInputTransmissionState {
  streamedToolCallIdsWithInput: Set<string>;
}

export interface QuinProtocolSessionRecord {
  app: QuinApp;
  subagentRuntimeConfigEnabled?: boolean;
  memoryEnabled: boolean;
  nativeSearchEnhancementsEnabled: boolean;
  /** Session 创建/冷恢复时冻结的工具搜索模式；子 Session 继承父值。 */
  toolSearchMode: AppToolSearchMode;
  /** token 预算提醒；创建或冷恢复时从 Host 读一次，fork 与旁路会话沿用父记录。 */
  totalTokensReminderEnabled: boolean;
  /** Agent 是否总在后台运行；创建或冷恢复时从 Host 读一次，fork 与旁路会话沿用父记录。 */
  agentAlwaysBackgroundEnabled: boolean;
  modelContextBudgetStrategy: QuinModelContextBudgetStrategy;
  createdAt: number;
  deliveryKind?: QuinDeliveryKind;
  /**
   * 旧 session/subscribe 没有 unsubscribe RPC；只在真正 subscribe 时置位，不能用
   * 会被 session/read 写入的 deliveryKind 代替。连接结束会销毁整个 CLI 进程。
   */
  legacyStreamSubscribed?: boolean;
  eventStore: SessionEventStorePort;
  parentSessionId?: SessionId;
  persistence: QuinSessionPersistence;
  protocolEventSequences: Map<string, QuinProtocolEventSequenceState>;
  protocolToolInputTransmissions: Map<string, QuinProtocolToolInputTransmissionState>;
  stateRevision: number;
  taskType?: SessionTaskType;
  traceContext: TraceContext;
  unsubscribe?: () => void;
  updatedAt: number;
  workspace: QuinWorkspaceRef;
  activeAbortController?: AbortController;
  /** background runner 释放 ready lock 后，持久化/snapshot/broadcast 尚未完成的引用计数。 */
  residencyFinalizationCount?: number;
  /** 当前正在执行的 automation 派发 turn；只在 turn 运行期间存在，禁止递归 CronCreate。 */
  activeAutomationId?: string;
  /** 当前正在执行的闲时派发 turn；只在 turn 运行期间存在，禁止递归 OffPeakCreate。 */
  activeOffPeakTaskId?: string;
  /** 当前 Bot 入站 turn 的稳定回推地址；只允许 CronCreate 在本轮读取。 */
  activeBotDeliveryTarget?: QuinAutomationBotDeliveryTarget;
  restoreWarning?: { message: string; type: string };
  /** 冷恢复候选只供初始投影；新的选模事件立即清除，不能替代 Runtime 执行绑定。 */
  restoredModelSelection?: ModelSelection;
}

export interface QuinProtocolClientRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  trace?: QuinProtocolTrace;
  reannounceIntervalMs?: number;
}

export interface QuinProtocolAgentServerContext {
  /** 进程退出期间，迟到的异步物化不能重新登记 session。 */
  assertServing?: () => void;
  deps: QuinProtocolAgentResolvedDependencies;
  /**
   * 允许按「持久化 directory」识别会话归属（旧 WSL / 规范化路径）。
   * 只影响预检与列表的归属判定，不改写任何持久事实。
   */
  sessionDirectorySourceEnabled?: boolean;
  /**
   * Host 已协商「会话 cwd 与 workspace 不同」（worktreeCwd）。未协商时 CLI 不回报该能力，
   * `createSession.cwd` / `forkAssistant.targetCwd` 仍会被 schema 接受，但 Host 不会发送。
   */
  worktreeCwdEnabled?: boolean;
  logger?: Logger;
  appRuntimePreferences: {
    askUserQuestionAutoResolutionEnabled: boolean;
    modelIoFullRetentionEnabled: boolean;
    modelIoPersistEnabled: boolean;
    /** host 同步的 Off-Peak 工具面门禁；缺省 false（fail-closed），供 v4 冷恢复等无 host 参数的路径读取。 */
    offPeakToolEnabled: boolean;
    /**
     * host 同步的动态工作流灰度门。
     * 缺省 false（fail-closed）：不认识该方法的旧 Host 或还没来得及同步的启动窗口里，
     * 工作流工具面、`/workflow` 与 dynamic-workflows 技能一律不露出。
     */
    dynamicWorkflowEnabled: boolean;
    /**
     * 与 dynamicWorkflowEnabled 同行到达的灰度 mode（launch.md「On demand: activation」）。
     * 缺席（旧 Host 只发布尔）= alwaysOn；`onDemand` 让 createRecord 写 runtimeConfig.dynamicWorkflowToolsOnDemand。
     */
    dynamicWorkflowMode?: DynamicWorkflowMode;
  };
  // 竖切：v4 conversation 通道（订阅/帧/命令），与旧 session/* 方法并存。
  // 构造顺序问题（gateway 闭包持有 context）用可选字段收口，server 构造完立即赋值。
  v4Gateway?: ConversationV4Gateway;
  // v4 前向命令 resolveInteraction 与反向请求（permission/AskUserQuestion）的汇合点。
  // broker 注册 deferred、v4 命令面投递应答（同一实例经 binder 注入 V4CommandCoreHost）。
  v4Interactions: V4InteractionRegistry;
  // 单 CLI resident session 池。冷恢复入口经 waitForDeactivation 等待旧 app.close 收尾，
  // 协议请求则持有 operation lease，禁止异步 handler 与容量回收交错。
  sessionResidentPool?: SessionResidentPool;
  /** 会话运行实例生命周期（懒建，见 session-residency 的 getSessionLifecycle）。 */
  sessionLifecycle?: import("../session-lifecycle/index.js").SessionLifecycleController;
  /**
   * context 组成修订号的唯一 owner（context-composition/tracker.ts），首次使用时创建。
   * 挂在 context 上而不是 session record 上：runtime 重建（冷恢复）不能让修订号回退。
   */
  contextCompositionTracker?: import("./context-composition/tracker.js").ContextCompositionRevisionTracker;
  /** 创建中已占用的 sessionId；并发 create 不能物化同一个 runtime。 */
  sessionCreationIds?: Set<string>;
  sessions: Map<string, QuinProtocolSessionRecord>;
  notify(notification: QuinProtocolNotification): void;
  requestClient<T>(
    method: QuinProtocolMethod,
    params: unknown,
    resultSchema: ParamsSchema<T>,
    options?: QuinProtocolClientRequestOptions,
  ): Promise<T>;
}

/** server → client 请求失败的协议错误码；server.ts 抛出，适配层按码翻译，不在业务逻辑中散落字面量。 */
export const PROTOCOL_CLIENT_REQUEST_ERROR_CODES = {
  /** 没有 Quin Work Protocol client 挂载，无法投递请求。 */
  noClientAttached: -32020,
  /** 请求在收到应答前被取消。 */
  cancelled: -32021,
  /** 请求等待应答超时。 */
  timedOut: -32022,
} as const;

export class ProtocolRequestError extends Error {
  constructor(
    readonly code: number,
    message: string,
    readonly data?: unknown,
  ) {
    super(message);
    this.name = "ProtocolRequestError";
  }
}

export function isRequest(message: QuinProtocolMessage): message is QuinProtocolRequest {
  return "method" in message && "id" in message;
}

export function isNotification(message: QuinProtocolMessage): message is QuinProtocolNotification {
  return "method" in message && !("id" in message);
}

export function isResponse(
  message: QuinProtocolMessage,
): message is { id: QuinProtocolRequestId; result: unknown } {
  return "id" in message && "result" in message;
}

export function isErrorResponse(message: QuinProtocolMessage): message is {
  id: QuinProtocolRequestId;
  error: { code: number; message: string; data?: unknown };
} {
  return "id" in message && "error" in message;
}

/**
 * 从 zod（或类 zod）校验错误里提炼可读的字段级摘要，附到 "Invalid params" 消息里。
 * 原来只回 "Invalid params" 不说哪个字段错，模型（如 browser evaluate 误传函数、
 * 坐标为 NaN 等）无从自纠、会反复瞎试。这里用鸭子类型读 ZodError.issues（不引 zod 依赖），
 * 拼成 `expression: Expected string, received function` 这类可操作提示。
 */
function summarizeParamsError(error: unknown): string | undefined {
  const issues = (error as { issues?: Array<{ path?: unknown[]; message?: string }> })?.issues;
  if (!Array.isArray(issues) || issues.length === 0) {
    return undefined;
  }
  const parts = issues.slice(0, 5).map((issue) => {
    const path =
      Array.isArray(issue.path) && issue.path.length > 0 ? issue.path.join(".") : "(root)";
    return `${path}: ${issue.message ?? "invalid"}`;
  });
  const more = issues.length > 5 ? ` (+${issues.length - 5} more)` : "";
  return parts.join("; ") + more;
}

export function parseParams<T>(schema: ParamsSchema<T>, params: unknown): T {
  try {
    return schema.parse(params);
  } catch (error) {
    const detail = summarizeParamsError(error);
    throw new ProtocolRequestError(
      -32602,
      detail ? `Invalid params — ${detail}` : "Invalid params",
      error,
    );
  }
}

export function assertExpectedRevision(
  record: QuinProtocolSessionRecord,
  expectedRevision: number | undefined,
): void {
  if (expectedRevision !== undefined && expectedRevision !== record.stateRevision) {
    throw new ProtocolRequestError(-32009, "Session state revision mismatch", {
      actualRevision: record.stateRevision,
      expectedRevision,
    });
  }
}

export function toProtocolError(error: unknown): {
  code: number;
  data?: unknown;
  message: string;
} {
  if (error instanceof ProtocolRequestError) {
    return { code: error.code, data: error.data, message: error.message };
  }
  if (error instanceof Error) {
    const businessCode = "code" in error && typeof error.code === "string" ? error.code : undefined;
    return {
      code: -32603,
      // ModelProtocolError 等业务错误的 code 需要跨 JSON-RPC 保留给 UI。
      // 外层仍是 JSON-RPC internal error，稳定业务 code 放在 data.code 供横幅本地化。
      // 不透传 error.context：上游上下文不保证 JSON-safe，错误响应不能因诊断信息二次失败。
      data: {
        name: error.name,
        stack: error.stack,
        ...(businessCode ? { code: businessCode } : {}),
      },
      message: error.message,
    };
  }
  return {
    code: -32603,
    message: String(error),
  };
}

export function createProtocolTraceId(_sessionId: SessionId): TraceContext["traceId"] {
  // Bugfix: traceId 是 session 之上的观测链路，不应由 sessionId 拼出来。
  // 这里复用 agent/contracts 的 UUID 算法，保证 app 和 agent 两端 trace 格式一致。
  return createTraceId();
}

export function createProtocolRootTraceContext(
  sessionId: SessionId,
  trace?: QuinProtocolTrace,
): TraceContext {
  const context = createRootTraceContext({
    sessionId,
    traceId: (trace?.traceId ?? createProtocolTraceId(sessionId)) as TraceContext["traceId"],
  });
  if (trace?.spanId) {
    context.spanId = trace.spanId;
  }
  if (trace?.parentId) {
    context.parentId = trace.parentId;
    context.parentSpanId = trace.parentId;
  }
  return context;
}

export function protocolTraceFromTraceContext(context: TraceContext): QuinProtocolTrace {
  return {
    traceId: context.traceId,
    ...(context.spanId ? { spanId: context.spanId } : {}),
    ...((context.parentId ?? context.parentSpanId)
      ? { parentId: context.parentId ?? context.parentSpanId }
      : {}),
  };
}

export function requireSession(
  context: QuinProtocolAgentServerContext,
  sessionId: string,
  options: { deliveryKind?: QuinDeliveryKind; operation?: string } = {},
): QuinProtocolSessionRecord {
  if (context.sessionLifecycle && !context.sessionLifecycle.isReady(sessionId)) {
    throw new ProtocolRequestError(
      quinProtocolErrorCodes.sessionUnavailable,
      "Session runtime is not ready",
      { code: "runtimeNotReady" },
    );
  }
  const record = context.sessions.get(sessionId);
  if (!record) {
    // 诊断：readSession 只读取活跃 runtime；记录缺失时要区分“冷会话尚未恢复”和“ID 已失效”，
    // 不能只留下相同的错误文本，否则无法判断 UI 是读早了还是 task index 带来了脏引用。
    context.logger?.warn("Quin Protocol session runtime missing", {
      activeSessionCount: context.sessions.size,
      event: "quin_protocol.session.require_missing",
      hasSessionStore: Boolean(context.deps.sessionStore),
      module: "bootstrap.quin_protocol",
      operation: options.operation ?? "unknown",
      ...(options.deliveryKind ? { deliveryKind: options.deliveryKind } : {}),
      sessionId,
    });
    throw new ProtocolRequestError(
      quinProtocolErrorCodes.sessionUnavailable,
      `Session is not active: ${sessionId}`,
    );
  }
  return record;
}

export function createProtocolLogger(deps: QuinProtocolAgentDependencies): Logger | undefined {
  return deps.loggerFactory?.createLogger("quin").child({
    module: "bootstrap.quin_protocol",
  });
}
