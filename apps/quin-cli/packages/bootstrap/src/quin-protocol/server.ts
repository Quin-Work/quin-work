import { querySessionDebug } from "./session-debug.js";
import { resolve } from "node:path";
import { resolveWorkspaceHookTrustIdentityForWorkspace } from "@quin/adapters/config";
import { createNodeNetworkCapture } from "@quin/shared/node";
import { networkCaptureControlSchema, quinProtocolNotifications } from "@quin/shared";
import {
  offPeakControlParamsSchema,
  offPeakControlResultSchema,
  quinPluginsCancelOperationParamsSchema,
  quinProtocolMethods,
  quinRuntimeCapabilitiesParamsSchema,
  quinWorkspaceCancelGenerateTextParamsSchema,
  quinWorkspaceHookTrustGrantParamsSchema,
  sessionLifecycleActivationParamsSchema,
  sessionLifecycleParamsSchema,
  sessionLifecycleSnapshotSchema,
} from "@quin/shared";
import type { QuinWorkspaceRef } from "@quin/shared";
import type { BrowserControlPort } from "@quin/contracts";
import type {
  McpElicitationRequest,
  McpElicitationResult,
  McpServerNotification,
} from "@quin/contracts";
import { requestMcpElicitation } from "./interaction-broker.js";
import { InMemoryWorkspaceHookPolicyProvider } from "@quin/core";
import {
  V4_METHODS,
  V4_NOTIFICATIONS,
  parseConversationTopic,
  parseSessionsIndexTopic,
  parseWorkspaceConfigTopic,
} from "@quin/shared/quin-protocol-v4";
import type {
  QuinProtocolError,
  QuinProtocolMessage,
  QuinProtocolMethod,
  QuinProtocolNotification,
  QuinProtocolRequest,
  QuinProtocolRequestId,
  QuinProtocolResponse,
} from "@quin/shared";
import {
  cancelBackgroundTask,
  closeSession,
  releaseSessionsUnderDirectory,
  compactSession,
  createSession,
  forkSession,
  generateWorkspaceText,
  goalSession,
  getSessionUsageDetail,
  getTaskTokenUsage,
  getUsageStats,
  listSessions,
  listSessionSubagents,
  readEvents,
  readMessages,
  exportUsage,
  readSession,
  recostUsage,
  resumeSession,
  sendPrompt,
  setMode,
  setModel,
  setThoughtLevel,
  stopSession,
  subscribeSession,
} from "./server-operations.js";
import {
  executeSessionDeletion,
  previewSessionDeletion,
  previewSessionDeletions,
} from "./session-data/permanent-deletion.js";
import { getSessionLifecycle, shutdownSessionRuntime } from "./session-residency.js";
import { listChildProcesses } from "./process-child-processes.js";
import { ProtocolRuntimeResources } from "./runtime-resources.js";
import {
  discoverProviderModels,
  readWorkspacePresentation,
  testProviderModelConnectivity,
} from "./workspace-model-runtime.js";
import {
  addPluginMarketplace,
  configurePlugin,
  describePlugin,
  getPluginsOverview,
  installPlugin,
  listPlugins,
  removePluginMarketplace,
  resetPluginConfig,
  restoreBuiltinPlugin,
  setPluginEnabled,
  setPluginHookTrust,
  setPluginWorkspaceTrust,
  uninstallPlugin,
  updatePlugin,
  updatePluginMarketplace,
  validatePlugin,
} from "./plugins.js";
import {
  getPluginReferenceCatalog,
  resolveSuggestedPluginReference,
} from "./plugin-reference-catalog.js";
import { getPluginMentionItems } from "./plugin-mention-items.js";
import { readPluginUserOptions } from "./plugin-user-options.js";
import { getConversationContextComposition } from "./context-composition/index.js";
import { getSkillReferenceCatalog } from "./skill-reference-catalog.js";
import {
  deleteSavedWorkflowOp,
  getSavedWorkflowOp,
  listSavedWorkflowRunsOp,
  listSavedWorkflowsOp,
  moveSavedWorkflowOp,
  updateSavedWorkflowMetaOp,
} from "./saved-workflows.js";
import { findSavedWorkflowForRunOp, saveSavedWorkflowFromRunOp } from "./saved-workflows-run.js";
import {
  inspectWorkspaceMcpTrust,
  listMcpServers,
  setWorkspaceMcpTrust,
} from "./mcp.js";
import {
  callMcpUiTool,
  sampleMcpUi,
  cancelMcpUiSampling,
  cancelMcpUiToolCall,
  listMcpUiResourceTemplates,
  listMcpUiResources,
  claimMcpUiAppToolCall,
  registerMcpUiAppTools,
  resolveMcpUiAppToolCall,
  unregisterMcpUiAppTools,
  readMcpUiResource,
  readMcpUiResourceForUi,
  routeMcpServerNotification,
  subscribeMcpUiResource,
  unsubscribeMcpUiResource,
} from "./mcp-ui/index.js";
import { listPluginUiSurfaces } from "./plugin-ui-surfaces.js";
import { updateInteractionPreferences } from "./interaction-preferences.js";
import { updateAccountProviderConfig } from "./account-provider-config.js";
import { updateModelIoPreferences } from "./model-io-preferences.js";
import { updateOffPeakToolPolicy } from "./off-peak-tool-policy.js";
import { updateDynamicWorkflowPolicy } from "./dynamic-workflow-policy.js";
import { grantWorkspaceHookTrustForProtocol } from "./workspace-hook-trust.js";
import {
  V4InteractionRegistry,
  resolveV4InteractionRegistryOptionsFromEnv,
} from "../quin-protocol-v4/interaction-registry.js";
import { createConversationV4Gateway } from "./v4-bridge.js";
import {
  ConversationInputPredictionHandler,
  createInputPredictionSessionLoader,
} from "./input-prediction-handler.js";
import { createSessionResidentPoolHost } from "./session-residency.js";
import {
  DEFAULT_SESSION_RESIDENT_HIGH_WATER_COUNT,
  SessionResidentPool,
} from "./session-resident-pool.js";
import { createProtocolBrowserControlBroker } from "./browser-control-broker.js";
import {
  createProtocolLogger,
  isErrorResponse,
  isNotification,
  isRequest,
  isResponse,
  PROTOCOL_CLIENT_REQUEST_ERROR_CODES,
  ProtocolRequestError,
  type ParamsSchema,
  parseParams,
  toProtocolError,
  type QuinProtocolClientRequestOptions,
  type QuinProtocolAgentDependencies,
  type QuinProtocolAgentServerContext,
  type QuinProtocolSessionRecord,
} from "./server-types.js";
import { createInMemorySessionEventStore } from "@quin/contracts";

export type { QuinProtocolAgentDependencies, QuinProtocolSessionRecord };

import { closeMcpUiInstance, openMcpUiInstance, validateMcpUiInstance } from "./mcp-ui/index.js";
const MAX_CLIENT_REQUEST_REANNOUNCE_INTERVAL_MS = 10_000;

type QuinProtocolOutboundMessage = QuinProtocolNotification | QuinProtocolRequest;

/**
 * Trust store 落盘后各 session 的 coordinator
 * 内存镜像（仅创建时 load）不会自动更新，已信任 Hook 继续被拒、banner pendingCount
 * 停留旧值。pretrust 授权成功后按 workspaceKey 通知所有匹配的活跃 session 重载。
 * 独立导出为纯调度函数（不触网、不发事件），便于回归测试直接构造 sessions Map。
 */
export async function notifyWorkspaceHookTrustGrantSessions(input: {
  grantedWorkspace?: QuinWorkspaceRef;
  sessions: Map<string, QuinProtocolSessionRecord>;
}): Promise<void> {
  if (!input.grantedWorkspace) return;
  // Trust record 按 Trust identity 共享（D23）：源仓库授予后，同进程内它的受管 worktree
  // session 也必须重载；按 workspaceKey 过滤会漏掉 worktree。跨进程的通知由 Host 负责。
  const trustIdentityOf = (workspace: QuinWorkspaceRef) =>
    resolveWorkspaceHookTrustIdentityForWorkspace({
      workspacePath: resolve(workspace.workspacePath),
      ...(workspace.workspaceIdentity?.trim()
        ? { workspaceIdentity: workspace.workspaceIdentity.trim() }
        : {}),
    });
  const granted = await trustIdentityOf(input.grantedWorkspace);
  const records = [...input.sessions.values()];
  const identities = await Promise.all(records.map((record) => trustIdentityOf(record.workspace)));
  await Promise.all(
    records
      .filter((_record, index) => identities[index] === granted)
      .map((record) => record.app.reloadWorkspaceHookTrust()),
  );
}

function collectResidencySessionIds(params: unknown): string[] {
  if (!params || typeof params !== "object") return [];
  const candidate = params as {
    commands?: unknown;
    sessionId?: unknown;
    topic?: unknown;
  };
  const sessionIds = new Set<string>();
  if (typeof candidate.sessionId === "string" && candidate.sessionId.length > 0) {
    sessionIds.add(candidate.sessionId);
  }
  if (typeof candidate.topic === "string") {
    const topicSessionId = parseConversationTopic(candidate.topic);
    if (topicSessionId) sessionIds.add(topicSessionId);
  }
  if (Array.isArray(candidate.commands)) {
    for (const command of candidate.commands) {
      if (!command || typeof command !== "object") continue;
      const sessionId = (command as { sessionId?: unknown }).sessionId;
      if (typeof sessionId === "string" && sessionId.length > 0) {
        sessionIds.add(sessionId);
      }
    }
  }
  return [...sessionIds];
}

function getPluginOperationId(params: unknown): string | undefined {
  if (!params || typeof params !== "object") return undefined;
  const operationId = (params as { operationId?: unknown }).operationId;
  return typeof operationId === "string" && operationId.trim().length > 0
    ? operationId.trim()
    : undefined;
}

function getOperationId(params: unknown): string | undefined {
  if (!params || typeof params !== "object") return undefined;
  const operationId = (params as { operationId?: unknown }).operationId;
  return typeof operationId === "string" && operationId.trim().length > 0
    ? operationId.trim()
    : undefined;
}

export interface QuinProtocolPostResponseBatch {
  readonly messages: readonly QuinProtocolOutboundMessage[];
  commit(): boolean;
}

interface PendingClientRequest<T> {
  method: string;
  reject: (error: Error) => void;
  resolve: (value: T) => void;
  resultSchema: ParamsSchema<T>;
  requestKeys: Set<string>;
  signal?: AbortSignal;
  timeout?: ReturnType<typeof setTimeout>;
  reannounceTimer?: ReturnType<typeof setTimeout>;
  abortHandler?: () => void;
}

export class QuinProtocolAgentServer {
  private readonly networkCapture = createNodeNetworkCapture("cli", (batch) => {
    this.messageSink?.({
      method: quinProtocolNotifications.processNetworkRequests,
      params: batch,
    });
  });
  private readonly runtimeResources: ProtocolRuntimeResources;
  private shutdownPromise?: Promise<void>;
  readonly browserControlPort: BrowserControlPort;
  /**
   * 官方 MCP 身份头端口所需的最小上下文。
   * MCP 连接池的构造早于 server，需要在 server 就绪后回填闭包持有的引用——
   * 与 v4Gateway 同样的构造顺序收口方式。只暴露 requestClient，不外泄整个 context。
   */
  /** MCP server 发起的 elicitation/create → 用户提问。 */
  requestMcpElicitation(
    request: McpElicitationRequest,
    options?: { signal?: AbortSignal },
  ): Promise<McpElicitationResult> {
    return requestMcpElicitation(this.context, request, options);
  }

  /** MCP server 通知 → 会话 live 事件 / agent 日志。 */
  handleMcpNotification(notification: McpServerNotification): void {
    routeMcpServerNotification(this.context, notification);
  }

  get officialMcpAuthRequestContext(): Pick<QuinProtocolAgentServerContext, "requestClient"> {
    return this.context;
  }

  private messageSink?: (message: QuinProtocolOutboundMessage) => void;
  private clientDisconnectError?: Error;
  private readonly context: QuinProtocolAgentServerContext;
  private readonly logger;
  private readonly pendingClientRequests = new Map<string, PendingClientRequest<unknown>>();
  private readonly pluginOperationControllers = new Map<string, AbortController>();
  private readonly workspaceGenerateTextControllers = new Map<string, AbortController>();
  /**
   * 手机远控输入预测。挂在这里而不是 context 上：它持有跨请求的 in-flight 与缓存，
   * 生命周期必须跟 server 一致（连接断开即 dispose），不是会话/连接的可选项。
   */
  private readonly inputPrediction: ConversationInputPredictionHandler;
  /**
   * subscribe initial frame 按 JSON-RPC request id 隔离。connection 必须先 take，
   * 再写 response line，最后按数组顺序写 notification，不能靠 microtask 猜时序。
   */
  private readonly postResponseOutbox = new Map<
    QuinProtocolRequestId,
    QuinProtocolPostResponseBatch
  >();
  private nextClientRequestId = 1;

  constructor(deps: QuinProtocolAgentDependencies) {
    this.runtimeResources = new ProtocolRuntimeResources(deps.createQuinApp);
    const resolvedDeps = {
      ...deps,
      createQuinApp: this.runtimeResources.create,
      // 默认 turn 窗口保留策略。
      createSessionEventStore:
        deps.createSessionEventStore ?? (() => createInMemorySessionEventStore()),
      workspaceHookPolicyProvider:
        deps.workspaceHookPolicyProvider ?? new InMemoryWorkspaceHookPolicyProvider(),
    };
    this.logger = createProtocolLogger(resolvedDeps);
    this.context = {
      assertServing: () => this.runtimeResources.assertServing(),
      deps: resolvedDeps,
      logger: this.logger,
      appRuntimePreferences: {
        askUserQuestionAutoResolutionEnabled: true,
        modelIoFullRetentionEnabled: false,
        modelIoPersistEnabled: false,
        offPeakToolEnabled: false,
        // 动态工作流灰度门 fail-closed：Host 必须显式 workspace/updateDynamicWorkflowPolicy
        // 才开启。
        dynamicWorkflowEnabled: false,
      },
      notify: (notification) => this.messageSink?.(notification),
      requestClient: (method, params, resultSchema, options) =>
        this.requestClient(method, params, resultSchema, options),
      sessions: new Map<string, QuinProtocolSessionRecord>(),
      // 交互应答登记表（broker 反向请求 × v4 resolveInteraction 命令的汇合点）。
      v4Interactions: new V4InteractionRegistry(
        resolveV4InteractionRegistryOptionsFromEnv(deps.env ?? process.env),
      ),
    };
    // v4 通道：gateway 闭包持有 context 做帧出口与命令副作用，构造完立即挂回。
    this.context.v4Gateway = createConversationV4Gateway(this.context);
    // 输入预测只在驻留会话上工作：loader 读 context.sessions，不在内存就回 suppress_no_context，
    // 绝不为了预测冷恢复一个 runtime。
    this.inputPrediction = new ConversationInputPredictionHandler({
      loadSession: createInputPredictionSessionLoader({
        sessions: this.context.sessions,
        sessionStore: resolvedDeps.sessionStore,
      }),
      logger: this.logger,
    });
    this.browserControlPort = createProtocolBrowserControlBroker(this.context);
    const sessionResidentTargetCount =
      deps.sessionResidentPoolOptions?.targetCount ?? deps.sessionResidentTargetCount;
    const sessionResidentHighWaterCount =
      deps.sessionResidentPoolOptions?.highWaterCount ??
      (sessionResidentTargetCount === undefined
        ? undefined
        : Math.max(DEFAULT_SESSION_RESIDENT_HIGH_WATER_COUNT, sessionResidentTargetCount));
    // 单 CLI resident session 池：协议 request release 主动收敛，资源 sampler 只作兜底。
    this.context.sessionResidentPool = new SessionResidentPool(
      createSessionResidentPoolHost(this.context),
      {
        ...deps.sessionResidentPoolOptions,
        // legacy target 曾同时覆盖 high/low，导致迟滞窗口塌为 0；只覆盖 low。
        // 仅配置 target 且超过默认 high 时抬升隐式 high，显式非法组合仍由 pool 拒绝。
        highWaterCount: sessionResidentHighWaterCount,
        targetCount: sessionResidentTargetCount,
      },
    );
  }

  /** 低频 sampler 兜底入口；正常收敛由每个协议 request 的 operation lease 释放触发。 */
  rebalanceResidentSessions(): void {
    this.context.sessionResidentPool?.rebalance();
  }

  /**
   * 借同一 60s 节拍做 event store 的时间兜底淘汰：
   * subagent 子 session 只有一个 turn，等不到下一个 turn_started，只能按时间清。返回淘汰条数。
   */
  pruneSessionEventStores(nowMs: number = Date.now()): number {
    let evicted = 0;
    for (const record of this.context.sessions.values()) {
      evicted += record.eventStore.pruneTransientEvents?.(nowMs) ?? 0;
    }
    return evicted;
  }

  /** 同一 60s 节拍：释放已终态、无订阅者、无 record 的 detached subagent child publisher。 */
  pruneDetachedChildPublishers(nowMs: number = Date.now()): number {
    return this.context.v4Gateway?.pruneDetachedChildPublishers(nowMs) ?? 0;
  }

  /**
   * 内存诊断计数器，随 60s 资源采样写本地日志。
   * 只读 Map.size / 数组长度，不触碰 session 状态；持久化 event store 不提供 getStats 时计 0。
   */
  collectMemoryDiagnostics(): Record<string, number> {
    let eventRows = 0;
    let eventEvicted = 0;
    let eventTransientRetained = 0;
    for (const record of this.context.sessions.values()) {
      const stats = record.eventStore.getStats?.();
      eventRows += stats?.events ?? 0;
      eventEvicted += stats?.evictedEvents ?? 0;
      eventTransientRetained += stats?.retainedTransient ?? 0;
    }
    const counters: Record<string, number> = {
      sessions: this.context.sessions.size,
      eventRows,
      eventEvicted,
      eventTransientRetained,
    };
    const v4 = this.context.v4Gateway?.collectMemoryDiagnostics();
    if (v4) {
      for (const [key, value] of Object.entries(v4)) {
        counters[`v4.${key}`] = value;
      }
    }
    return counters;
  }

  setNotificationSink(sink: (message: QuinProtocolOutboundMessage) => void): void {
    this.runtimeResources.assertServing();
    this.clientDisconnectError = undefined;
    this.messageSink = sink;
  }

  disconnectClient(error: Error): void {
    this.networkCapture.setCaptureId(null);
    this.clientDisconnectError = error;
    // 连接关闭后反向请求已不可能收到响应，必须先结束 pending，
    // 否则正在物化 Session 的 handler 会阻塞 connection 的关闭流程。
    const pendingRequests = new Set(this.pendingClientRequests.values());
    for (const pending of pendingRequests) {
      this.cleanupClientRequest(pending);
      pending.reject(error);
    }
    // 协议 owner 消失就没人接收 ghost hint：中止进行中的预测并丢弃缓存，
    // 否则被放弃的模型调用会继续占着 provider 配额。
    this.inputPrediction.dispose(error);
  }

  /** 进程资源关闭，不使用会删除产品会话/发布 session.removed 的 session/close。 */
  shutdown(): Promise<void> {
    if (this.shutdownPromise) return this.shutdownPromise;
    // abort listener 可以同步重入；在通知任何 owner 前先占有同一个关闭结果。
    const shutdown = Promise.withResolvers<void>();
    this.shutdownPromise = shutdown.promise;
    const closingResources = this.runtimeResources.close();
    const closingSessions: Promise<void>[] = [];
    const error = new Error("Quin Protocol runtime stopping");
    this.disconnectClient(error);
    this.messageSink = undefined;
    this.clearPostResponseMessages();
    for (const controller of this.pluginOperationControllers.values()) controller.abort(error);
    for (const controller of this.workspaceGenerateTextControllers.values())
      controller.abort(error);
    for (const record of this.context.sessions.values()) {
      record.activeAbortController?.abort(error);
      if (getSessionLifecycle(this.context).isReady(record.app.sessionId)) {
        closingSessions.push(shutdownSessionRuntime(this.context, record.app.sessionId));
        continue;
      }
      try {
        record.unsubscribe?.();
      } catch {
        this.logger?.warn("Session unsubscribe failed during protocol shutdown", {
          event: "quin_protocol.session.unsubscribe.failed",
        });
      }
    }
    void Promise.allSettled([closingResources, ...closingSessions]).then((results) => {
      const errors = results.flatMap((result) =>
        result.status === "rejected" ? [result.reason] : [],
      );
      if (errors.length)
        shutdown.reject(new AggregateError(errors, "Protocol runtime shutdown failed"));
      else shutdown.resolve();
    });
    return this.shutdownPromise;
  }

  /** app drain 有界结束后释放投影；即使某个 app.close 挂起也必须执行。 */
  disposeProjections(): void {
    this.context.v4Gateway?.dispose();
    this.context.sessions.clear();
  }

  /** 一次性取走某 request 的 post-response messages；重复 take 返回空数组。 */
  takePostResponseMessages(requestId: QuinProtocolRequestId): QuinProtocolOutboundMessage[] {
    const batch = this.takePostResponseBatch(requestId);
    batch?.commit();
    return [...(batch?.messages ?? [])];
  }

  /** production NDJSON 取完整 batch；只有全部 write 成功后才调 commit。 */
  takePostResponseBatch(requestId: QuinProtocolRequestId): QuinProtocolPostResponseBatch | null {
    const batch = this.postResponseOutbox.get(requestId) ?? null;
    this.postResponseOutbox.delete(requestId);
    return batch;
  }

  /** connection close / server dispose 时释放尚未写出的 initial frame 引用。 */
  clearPostResponseMessages(): void {
    this.postResponseOutbox.clear();
  }

  async handleMessage(
    message: QuinProtocolMessage,
  ): Promise<QuinProtocolError | QuinProtocolResponse | undefined> {
    this.runtimeResources.assertServing();
    if (isResponse(message)) {
      this.resolveClientRequest(message.id, message.result);
      return undefined;
    }
    if (isErrorResponse(message)) {
      this.rejectClientRequest(
        message.id,
        new ProtocolRequestError(message.error.code, message.error.message, message.error.data),
      );
      return undefined;
    }
    if (isRequest(message)) {
      return await this.handleRequest(message);
    }
    if (isNotification(message)) {
      if (message.method === quinProtocolMethods.processNetworkCapture) {
        const control = networkCaptureControlSchema.safeParse(message.params);
        if (control.success) this.networkCapture.setCaptureId(control.data.captureId);
        return undefined;
      }
      this.logger?.debug("Quin Protocol notification ignored", {
        event: "quin_protocol.notification.ignored",
        method: message.method,
        module: "bootstrap.quin_protocol",
      });
    }
    return undefined;
  }

  private async handleRequest(
    request: QuinProtocolRequest,
  ): Promise<QuinProtocolError | QuinProtocolResponse> {
    // request id 可在前一请求完成后复用；新请求不能继承未消费的旧 outbox。
    this.postResponseOutbox.delete(request.id);
    let releaseResidencyOperation: (() => void) | undefined;
    try {
      // subscribe hydration、workspace 配置与 resume 都可能跨 await。若只看
      // session 当前状态，sampler 会在 handler 持有旧 record 时把它关闭。进程级 lease
      // 覆盖整个 request；能识别的 sessionIds 额外用于冷恢复闸门与 LRU touch。
      const lifecycleQuery = request.method === quinProtocolMethods.sessionLifecycleGetState;
      const lifecycleMutation =
        request.method === quinProtocolMethods.sessionLifecycleEnsureReady ||
        request.method === quinProtocolMethods.sessionLifecycleStop ||
        request.method === quinProtocolMethods.sessionLifecycleRestart;
      // 查询不能续期或触发回收。生命周期变更使用进程 lease，按 session 的互斥由 owner 管理。
      if (!lifecycleQuery)
        releaseResidencyOperation = await this.context.sessionResidentPool?.acquireOperation(
          lifecycleMutation ? undefined : collectResidencySessionIds(request.params),
        );
      const result = await this.dispatchRequest(request);
      return this.ok(request.id, result);
    } catch (error) {
      this.postResponseOutbox.delete(request.id);
      const protocolError = toProtocolError(error);
      return this.fail(request.id, protocolError.code, protocolError.message, protocolError.data);
    } finally {
      releaseResidencyOperation?.();
    }
  }

  private async dispatchRequest(request: QuinProtocolRequest) {
    switch (request.method) {
      // ── v4 conversation 通道（竖切，与旧 session/* 并存）──
      case V4_METHODS.connectionFlow: {
        this.requireV4Gateway().setConnectionFlowState(request.params);
        return {};
      }
      case V4_METHODS.conversationSubscribe: {
        // 同一 subscribe 方法按 topic 前缀分派：
        // sessions-index/* → 列表订阅；workspace-config/* → 配置目录订阅；否则 conversation。
        const gateway = this.requireV4Gateway();
        const topic = (request.params as { topic?: unknown } | null)?.topic;
        let dispatch;
        if (typeof topic === "string" && parseSessionsIndexTopic(topic) !== null) {
          dispatch = await gateway.subscribeSessionsIndexReserved(request.params);
        } else if (typeof topic === "string" && parseWorkspaceConfigTopic(topic) !== null) {
          dispatch = await gateway.subscribeWorkspaceConfigReserved(request.params);
        } else {
          dispatch = await gateway.subscribeReserved(request.params);
        }
        if (dispatch.initialWires.length > 0) {
          this.postResponseOutbox.set(request.id, {
            messages: dispatch.initialWires.map((wire) => ({
              method: V4_NOTIFICATIONS.conversationFrame,
              params: wire,
            })),
            commit: dispatch.commit,
          });
        }
        return { ack: dispatch.ack };
      }
      case V4_METHODS.conversationResync: {
        // same-sub recovery 与 subscribe 共用确定性 post-response outbox；公共
        // response 仍 strict ACK-only，physical recovery 只能在 ACK line 后发送。
        const dispatch = this.requireV4Gateway().resyncReserved(request.params);
        if (dispatch.initialWires.length > 0) {
          this.postResponseOutbox.set(request.id, {
            messages: dispatch.initialWires.map((wire) => ({
              method: V4_NOTIFICATIONS.conversationFrame,
              params: wire,
            })),
            commit: dispatch.commit,
          });
        }
        return { ack: dispatch.ack };
      }
      case V4_METHODS.conversationUnsubscribe: {
        // topic + subscriptionId + connectionId 精确命中唯一 publisher；禁止按裸
        // subId 对 conversation/sessions-index/workspace-config 广撒网。
        this.requireV4Gateway().unsubscribe(request.params);
        return {};
      }
      // ── 行分页 query（独立分支，便于与帧分派改动合并）──
      case V4_METHODS.conversationRowsRange:
        return await this.requireV4Gateway().rowsRange(request.params);
      case V4_METHODS.conversationPlans:
        return await this.requireV4Gateway().plans(request.params);
      // 手机输入预测：只读、无状态；同会话新请求替代旧请求。
      case V4_METHODS.conversationInputPrediction:
        return await this.inputPrediction.handle(request.params);
      case V4_METHODS.backgroundBashOutput:
        return await this.requireV4Gateway().backgroundBashOutput(request.params);
      case V4_METHODS.offPeakControl: {
        const params = offPeakControlParamsSchema.parse(request.params);
        const record = this.context.sessions.get(params.sessionId);
        // 生命周期只存在于驻留 runtime；换票不能恢复冷会话或重放原始输入。
        return offPeakControlResultSchema.parse(
          record ? await record.app.runtime.controlOffPeakExecution(params) : { accepted: false },
        );
      }
      case V4_METHODS.conversationFileChanges:
        return await this.requireV4Gateway().fileChanges(request.params);
      // 当前模型请求的 context 组成（只读、无状态、超时重发安全）。
      // existing-only：会话不在内存或 runtime 还没实现测量能力时回 { composition: null }。
      case V4_METHODS.conversationContextComposition:
        return await getConversationContextComposition(this.context, request.params);
      case V4_METHODS.conversationFileRewindPreview:
        return await this.requireV4Gateway().fileRewindPreview(request.params);
      // workflow run 事件日志分页（只读、无状态、超时重发安全；新方法天然偏斜安全）。
      case V4_METHODS.conversationWorkflowRunEvents:
        return await this.requireV4Gateway().workflowRunEvents(request.params);
      // dwf run 枚举（重启后的发现查询）。
      case V4_METHODS.conversationWorkflowRuns:
        return await this.requireV4Gateway().workflowRuns(request.params);
      // dwf 用户面产物的三个读面。同族：只读、无状态、
      // 超时重发安全；ArtifactRead 的授权在宿主端口侧，网关只校参数与分块。
      case V4_METHODS.conversationWorkflowRunArtifacts:
        return await this.requireV4Gateway().workflowRunArtifacts(request.params);
      case V4_METHODS.conversationWorkflowRunArtifactData:
        return await this.requireV4Gateway().workflowRunArtifactData(request.params);
      case V4_METHODS.conversationWorkflowRunArtifactRead:
        return await this.requireV4Gateway().workflowRunArtifactRead(request.params);
      // dwf 工作区 transcript 的两个读面。同族。
      case V4_METHODS.conversationWorkflowRunWorkspace:
        return await this.requireV4Gateway().workflowRunWorkspace(request.params);
      case V4_METHODS.conversationWorkflowRunNodeResult:
        return await this.requireV4Gateway().workflowRunNodeResult(request.params);
      // 附件只能走小 RPC transaction，禁止 full-data attachment/put 单行。
      case V4_METHODS.attachmentBegin:
        return await this.requireV4Gateway().attachmentBegin(request.params);
      case V4_METHODS.attachmentChunk:
        return await this.requireV4Gateway().attachmentChunk(request.params);
      case V4_METHODS.attachmentCommit:
        return await this.requireV4Gateway().attachmentCommit(request.params);
      case V4_METHODS.attachmentAbort:
        await this.requireV4Gateway().attachmentAbort(request.params);
        return {};
      case V4_METHODS.attachmentRead:
        return await this.requireV4Gateway().attachmentRead(request.params);
      case V4_METHODS.conversationAttachmentRead:
        return await this.requireV4Gateway().conversationAttachmentRead(request.params);
      case V4_METHODS.conversationAttachmentStat:
        return await this.requireV4Gateway().conversationAttachmentStat(request.params);
      case V4_METHODS.attachmentPreviewSource:
        return await this.requireV4Gateway().attachmentPreviewSource(request.params);
      // ── usage query（additive）：与旧 usage/stats、session/usage 同一数据访问
      // 层（usage store 聚合），仅换 v4 名字空间——不经 v4Gateway（无会话投影依赖），
      // 也不经旧 op 分派（无桥）。旧 case 保留到旧词删除（老 host 版本兼容）。──
      case V4_METHODS.usageStats:
        return await getUsageStats(this.context, request.params);
      case V4_METHODS.conversationUsage:
        return await getTaskTokenUsage(this.context, request.params);
      // 单会话用量明细（状态栏「会话」格，方案 B）：同层只读查询，不经 v4Gateway。
      case V4_METHODS.usageSessionDetail:
        return await getSessionUsageDetail(this.context, request.params);
      // 历史成本重算（FR-10.4）：usage 族唯一的写方法，与只读查询同层（不经 v4Gateway）。
      case V4_METHODS.usageRecost:
        return await recostUsage(this.context, request.params);
      case V4_METHODS.usageExport:
        return await exportUsage(this.context, request.params);
      // 归档会话永久删除：不经 v4Gateway 会话投影，直接操作本进程的 store 与会话注册表。
      case V4_METHODS.sessionDeletionPreview:
        return await previewSessionDeletion(this.context, request.params);
      // 批量预检：整批共用一次引用扫描；旧 CLI 无此方法，Host 收到 method-not-found 时回退逐项预检。
      case V4_METHODS.sessionDeletionPreviewBatch:
        return await previewSessionDeletions(this.context, request.params);
      case V4_METHODS.sessionDeletionExecute:
        return await executeSessionDeletion(this.context, request.params);
      case V4_METHODS.command:
        return this.requireV4Gateway().handleCommand(request.params);
      case V4_METHODS.commandsQuery:
        return this.requireV4Gateway().queryCommands(request.params);
      case quinProtocolMethods.sessionCreate:
        return await createSession(this.context, request.params, request.trace);
      case quinProtocolMethods.sessionLifecycleGetState: {
        const { sessionId } = parseParams(sessionLifecycleParamsSchema, request.params);
        return sessionLifecycleSnapshotSchema.parse(
          await getSessionLifecycle(this.context).getState(sessionId),
        );
      }
      case quinProtocolMethods.sessionLifecycleStop: {
        const { sessionId } = parseParams(sessionLifecycleParamsSchema, request.params);
        await getSessionLifecycle(this.context).stop(sessionId);
        return { completed: true as const };
      }
      case quinProtocolMethods.sessionLifecycleEnsureReady:
      case quinProtocolMethods.sessionLifecycleRestart: {
        const { sessionId, workspace } = parseParams(
          sessionLifecycleActivationParamsSchema,
          request.params,
        );
        const lifecycle = getSessionLifecycle(this.context);
        if (request.method === quinProtocolMethods.sessionLifecycleEnsureReady)
          await lifecycle.ensureReady(sessionId, workspace);
        else await lifecycle.restart(sessionId, workspace);
        return { completed: true as const };
      }
      case quinProtocolMethods.sessionResume:
        return await resumeSession(this.context, request.params);
      case quinProtocolMethods.sessionList:
        return await listSessions(this.context, request.params);
      case quinProtocolMethods.sessionSubagents:
        return await listSessionSubagents(this.context, request.params);
      case quinProtocolMethods.sessionRead:
        return await readSession(this.context, request.params);
      case quinProtocolMethods.sessionMessages:
        return await readMessages(this.context, request.params);
      case quinProtocolMethods.sessionEvents:
        return await readEvents(this.context, request.params);
      case quinProtocolMethods.sessionSubscribe:
        return await subscribeSession(this.context, request.params);
      case quinProtocolMethods.sessionSend:
        return await sendPrompt(this.context, request.params);
      case quinProtocolMethods.sessionStop:
        return await stopSession(this.context, request.params);
      case quinProtocolMethods.sessionCancelBackgroundTask:
        return await cancelBackgroundTask(this.context, request.params);
      case quinProtocolMethods.sessionFork:
        return await forkSession(this.context, request.params);
      case quinProtocolMethods.sessionCompact:
        return await compactSession(this.context, request.params);
      case quinProtocolMethods.sessionGoal:
        return await goalSession(this.context, request.params);
      case quinProtocolMethods.sessionSetModel:
        return await setModel(this.context, request.params);
      case quinProtocolMethods.sessionSetThoughtLevel:
        return await setThoughtLevel(this.context, request.params);
      case quinProtocolMethods.sessionSetMode:
        return await setMode(this.context, request.params);
      case quinProtocolMethods.sessionClose:
        return await closeSession(this.context, request.params);
      case quinProtocolMethods.sessionReleaseUnderDirectory:
        return await releaseSessionsUnderDirectory(this.context, request.params);
      case quinProtocolMethods.workspaceReadPresentation:
        return await readWorkspacePresentation(this.context, request.params);
      case quinProtocolMethods.workspaceHookTrustGrant: {
        const grantResult = await grantWorkspaceHookTrustForProtocol(request.params, {
          appVersion: this.context.deps.version,
          policyProvider: this.context.deps.workspaceHookPolicyProvider,
        });
        if (grantResult.accepted) {
          await notifyWorkspaceHookTrustGrantSessions({
            // dispatch 层的 params 是弱类型；grant 内部已用同一 schema parse 过，这里
            // safeParse 只为取出 workspace 做匹配，失败即跳过通知（防御，正常必成功）。
            grantedWorkspace: quinWorkspaceHookTrustGrantParamsSchema.safeParse(request.params)
              .success
              ? quinWorkspaceHookTrustGrantParamsSchema.parse(request.params).workspace
              : undefined,
            sessions: this.context.sessions,
          });
        }
        return grantResult;
      }
      // 工作区 MCP 信任闸门的用户授权入口。inspect 只读；set 落盘后不在这里连接，
      // 连接由随后的 mcp/list 与执行面 guard 复查（授权即时生效，无需重启会话）。
      case quinProtocolMethods.workspaceMcpTrustInspect:
        return await inspectWorkspaceMcpTrust(this.context, request.params);
      case quinProtocolMethods.workspaceMcpTrustSet:
        return await setWorkspaceMcpTrust(this.context, request.params);
      case quinProtocolMethods.providerUpdateAccountConfig:
        return await updateAccountProviderConfig(this.context, request.params);
      case quinProtocolMethods.workspaceUpdateInteractionPreferences:
        return await updateInteractionPreferences(this.context, request.params);
      case quinProtocolMethods.workspaceUpdateModelIoPreferences:
        return await updateModelIoPreferences(this.context, request.params);
      case quinProtocolMethods.workspaceUpdateOffPeakToolPolicy:
        return await updateOffPeakToolPolicy(this.context, request.params);
      case quinProtocolMethods.workspaceUpdateDynamicWorkflowPolicy:
        return await updateDynamicWorkflowPolicy(this.context, request.params);
      case quinProtocolMethods.workspaceGenerateText:
        return await this.withWorkspaceGenerateTextSignal(request, (signal) =>
          generateWorkspaceText(this.context, request.params, signal),
        );
      case quinProtocolMethods.workspaceCancelGenerateText:
        return this.cancelWorkspaceGenerateText(request.params);
      case quinProtocolMethods.providerTestModelConnectivity:
        return await testProviderModelConnectivity(this.context, request.params);
      case quinProtocolMethods.providerDiscoverModels:
        return await discoverProviderModels(this.context, request.params);
      case quinProtocolMethods.mcpList:
        return await listMcpServers(this.context, request.params);
      case quinProtocolMethods.mcpReadResource:
        return await readMcpUiResource(this.context, request.params);
      case quinProtocolMethods.mcpUiOpenInstance:
        return openMcpUiInstance(this.context, request.params);
      case quinProtocolMethods.mcpUiValidateInstance:
        return validateMcpUiInstance(this.context, request.params);
      case quinProtocolMethods.mcpUiCloseInstance:
        return closeMcpUiInstance(this.context, request.params);
      case quinProtocolMethods.mcpUiSampling:
        return sampleMcpUi(this.context, request.params);
      case quinProtocolMethods.mcpUiCancelSampling:
        return cancelMcpUiSampling(this.context, request.params);
      case quinProtocolMethods.mcpUiCallTool:
        return await callMcpUiTool(this.context, request.params);
      case quinProtocolMethods.mcpUiCancelCall:
        return await cancelMcpUiToolCall(this.context, request.params);
      case quinProtocolMethods.mcpUiReadResource:
        return await readMcpUiResourceForUi(this.context, request.params);
      case quinProtocolMethods.mcpUiListResources:
        return await listMcpUiResources(this.context, request.params);
      case quinProtocolMethods.mcpUiListResourceTemplates:
        return await listMcpUiResourceTemplates(this.context, request.params);
      case quinProtocolMethods.mcpUiSubscribeResource:
        return await subscribeMcpUiResource(this.context, request.params);
      case quinProtocolMethods.mcpUiUnsubscribeResource:
        return await unsubscribeMcpUiResource(this.context, request.params);
      case quinProtocolMethods.mcpUiRegisterAppTools:
        return await registerMcpUiAppTools(this.context, request.params);
      case quinProtocolMethods.mcpUiUnregisterAppTools:
        return await unregisterMcpUiAppTools(this.context, request.params);
      case quinProtocolMethods.mcpUiClaimAppToolCall:
        return await claimMcpUiAppToolCall(this.context, request.params);
      case quinProtocolMethods.mcpUiResolveAppToolCall:
        return await resolveMcpUiAppToolCall(this.context, request.params);
      case quinProtocolMethods.pluginsList:
        return await listPlugins(this.context, request.params);
      // 扩展进程 P2 的两个只读查询（plugin-host-queries）：旧 Host 不认识就收 -32601。
      // readUserOptions 含敏感值、mentionItems 走会话的 MCP App 授权链，两者都不缓存、不记值。
      case quinProtocolMethods.pluginsReadUserOptions:
        return await readPluginUserOptions(this.context, request.params);
      case quinProtocolMethods.pluginsMentionItems:
        return await getPluginMentionItems(this.context, request.params);
      case quinProtocolMethods.pluginsReferenceCatalogWithCategory:
        return await getPluginReferenceCatalog(this.context, request.params, true);
      case quinProtocolMethods.pluginsReferenceCatalog:
        return await getPluginReferenceCatalog(this.context, request.params);
      case quinProtocolMethods.pluginsListUiSurfaces:
        return await listPluginUiSurfaces(this.context, request.params);
      case quinProtocolMethods.skillsReferenceCatalog:
        return await getSkillReferenceCatalog(this.context, request.params);
      case quinProtocolMethods.workflowsList:
        return await listSavedWorkflowsOp(this.context, request.params);
      case quinProtocolMethods.workflowsGet:
        return await getSavedWorkflowOp(this.context, request.params);
      case quinProtocolMethods.workflowsUpdateMeta:
        return await updateSavedWorkflowMetaOp(this.context, request.params);
      case quinProtocolMethods.workflowsDelete:
        return await deleteSavedWorkflowOp(this.context, request.params);
      case quinProtocolMethods.workflowsRuns:
        return await listSavedWorkflowRunsOp(this.context, request.params);
      case quinProtocolMethods.workflowsMove:
        return await moveSavedWorkflowOp(this.context, request.params);
      case quinProtocolMethods.workflowsSave:
        return await saveSavedWorkflowFromRunOp(this.context, request.params);
      case quinProtocolMethods.workflowsForRun:
        return await findSavedWorkflowForRunOp(this.context, request.params);
      case quinProtocolMethods.pluginsResolveSuggestedReference:
        return await this.withPluginOperationSignal(request, (signal) =>
          resolveSuggestedPluginReference(this.context, request.params, signal),
        );
      case quinProtocolMethods.pluginsSetEnabled:
        return await this.withPluginOperationSignal(request, (signal) =>
          setPluginEnabled(this.context, request.params, signal),
        );
      case quinProtocolMethods.pluginsSetHookTrust:
        return await this.withPluginOperationSignal(request, (signal) =>
          setPluginHookTrust(this.context, request.params, signal),
        );
      case quinProtocolMethods.pluginsWorkspaceTrust:
        // 信任写入是用户域的独立文件，与会话插件组装无关，不走插件操作信号。
        return await setPluginWorkspaceTrust(this.context, request.params);
      case quinProtocolMethods.pluginsOverview:
        return await getPluginsOverview(this.context, request.params);
      case quinProtocolMethods.processChildProcesses:
        return listChildProcesses(this.context.deps.mcpProcessRegistry?.listProcesses() ?? []);
      case quinProtocolMethods.runtimeCapabilities: {
        const params = quinRuntimeCapabilitiesParamsSchema.parse(request.params ?? {});
        // 旧 Host 的严格 schema 不接收新增字段：先协商，再发布目录来源。
        // 未协商时 sessionDirectorySourceEnabled 维持缺席，列表/预检/偏好一律按旧合同走。
        this.context.sessionDirectorySourceEnabled ||=
          params.hostCapabilities?.sessionDirectorySource === true;
        // worktree cwd 同样先协商再发布：旧 Host 的严格 schema 不接受未知字段。
        this.context.worktreeCwdEnabled ||= params.hostCapabilities?.worktreeCwd === true;
        return {
          independentPlanState: true,
          // CLI 认识信封的 pluginDiscoveryUi，并把插件发现工具接到端口上；Host 见到 true
          // 才会在该连接的输入上注入这个键（协商方向与 workflowRunDeltas 相同）。
          pluginDiscoveryUi: true,
          sessionDirectorySource: true,
          ...(this.context.worktreeCwdEnabled ? { worktreeCwd: true } : {}),
        };
      }
      case quinProtocolMethods.pluginsMarketplaceAdd:
        return await this.withPluginOperationSignal(request, (signal) =>
          addPluginMarketplace(this.context, request.params, signal),
        );
      case quinProtocolMethods.pluginsMarketplaceRemove:
        return await removePluginMarketplace(this.context, request.params);
      case quinProtocolMethods.pluginsMarketplaceUpdate:
        return await this.withPluginOperationSignal(request, (signal) =>
          updatePluginMarketplace(this.context, request.params, signal),
        );
      case quinProtocolMethods.pluginsInstall:
        return await this.withPluginOperationSignal(request, (signal) =>
          installPlugin(this.context, request.params, signal),
        );
      case quinProtocolMethods.pluginsCancelOperation:
        return this.cancelPluginOperation(request.params);
      case quinProtocolMethods.pluginsUninstall:
        return await uninstallPlugin(this.context, request.params);
      case quinProtocolMethods.pluginsUpdate:
        return await updatePlugin(this.context, request.params);
      case quinProtocolMethods.pluginsRestoreBuiltin:
        return await restoreBuiltinPlugin(this.context, request.params);
      case quinProtocolMethods.pluginsConfigure:
        return await configurePlugin(this.context, request.params);
      case quinProtocolMethods.pluginsResetConfig:
        return await resetPluginConfig(this.context, request.params);
      case quinProtocolMethods.pluginsValidate:
        return await validatePlugin(this.context, request.params);
      case quinProtocolMethods.pluginsDescribe:
        return await describePlugin(this.context, request.params);
      case quinProtocolMethods.usageStats:
        return await getUsageStats(this.context, request.params);
      case quinProtocolMethods.sessionDebug:
        return querySessionDebug(this.context, request.params);
      case quinProtocolMethods.sessionUsage:
        return await getTaskTokenUsage(this.context, request.params);
      default:
        throw new ProtocolRequestError(-32601, `Method not found: ${request.method}`);
    }
  }

  private requireV4Gateway() {
    if (!this.context.v4Gateway) {
      throw new ProtocolRequestError(-32603, "v4 gateway is not initialized");
    }
    return this.context.v4Gateway;
  }

  private async withPluginOperationSignal<T>(
    request: QuinProtocolRequest,
    run: (signal?: AbortSignal) => Promise<T>,
  ): Promise<T> {
    const operationId = getPluginOperationId(request.params);
    if (!operationId) return await run();

    const controller = new AbortController();
    this.pluginOperationControllers.set(operationId, controller);
    try {
      return await run(controller.signal);
    } finally {
      if (this.pluginOperationControllers.get(operationId) === controller) {
        this.pluginOperationControllers.delete(operationId);
      }
    }
  }

  private cancelPluginOperation(rawParams: unknown) {
    const params = parseParams(quinPluginsCancelOperationParamsSchema, rawParams);
    const controller = this.pluginOperationControllers.get(params.operationId);
    if (!controller) return { operationId: params.operationId, cancelled: false };
    // 插件同步的可取消能力必须保留在 V4 server；仅按 operationId 中止对应链路。
    controller.abort();
    this.pluginOperationControllers.delete(params.operationId);
    return { operationId: params.operationId, cancelled: true };
  }

  private async withWorkspaceGenerateTextSignal<T>(
    request: QuinProtocolRequest,
    run: (signal?: AbortSignal) => Promise<T>,
  ): Promise<T> {
    const operationId = getOperationId(request.params);
    if (!operationId) return await run();

    if (this.workspaceGenerateTextControllers.has(operationId)) {
      // 重复 operationId 会覆盖首个请求的 AbortController，导致首个请求失去取消能力。
      // 活跃 operationId 必须保持唯一；请求结束后 finally 会释放，之后才允许复用。
      throw new ProtocolRequestError(
        -32600,
        `Workspace generate operation is already active: ${operationId}`,
      );
    }

    const controller = new AbortController();
    this.workspaceGenerateTextControllers.set(operationId, controller);
    try {
      return await run(controller.signal);
    } finally {
      if (this.workspaceGenerateTextControllers.get(operationId) === controller) {
        this.workspaceGenerateTextControllers.delete(operationId);
      }
    }
  }

  private cancelWorkspaceGenerateText(rawParams: unknown) {
    const params = parseParams(quinWorkspaceCancelGenerateTextParamsSchema, rawParams);
    const controller = this.workspaceGenerateTextControllers.get(params.operationId);
    if (!controller) return { operationId: params.operationId, cancelled: false };
    controller.abort(new DOMException("Workspace model request cancelled", "AbortError"));
    this.workspaceGenerateTextControllers.delete(params.operationId);
    return { operationId: params.operationId, cancelled: true };
  }

  private ok(id: QuinProtocolRequestId, result: unknown): QuinProtocolResponse {
    return { id, result };
  }

  private fail(
    id: QuinProtocolRequestId,
    code: number,
    message: string,
    data?: unknown,
  ): QuinProtocolError {
    return { error: { code, data, message }, id };
  }

  private requestClient<T>(
    method: QuinProtocolMethod,
    params: unknown,
    resultSchema: ParamsSchema<T>,
    options?: QuinProtocolClientRequestOptions,
  ): Promise<T> {
    if (this.clientDisconnectError) {
      throw this.clientDisconnectError;
    }
    if (!this.messageSink) {
      throw new ProtocolRequestError(
        PROTOCOL_CLIENT_REQUEST_ERROR_CODES.noClientAttached,
        `No Quin Work Protocol client is attached for ${method}`,
      );
    }

    return new Promise<T>((resolve, reject) => {
      let active = true;
      const pending: PendingClientRequest<T> = {
        method,
        reject,
        resolve,
        resultSchema,
        requestKeys: new Set(),
        signal: options?.signal,
      };
      const cleanup = () => {
        active = false;
        this.cleanupClientRequest(pending);
      };
      pending.abortHandler = () => {
        cleanup();
        reject(
          new ProtocolRequestError(
            PROTOCOL_CLIENT_REQUEST_ERROR_CODES.cancelled,
            `Client request cancelled: ${method}`,
          ),
        );
      };
      if (options?.signal?.aborted) {
        pending.abortHandler();
        return;
      }
      if (options?.timeoutMs !== undefined) {
        pending.timeout = setTimeout(() => {
          cleanup();
          reject(
            new ProtocolRequestError(
              PROTOCOL_CLIENT_REQUEST_ERROR_CODES.timedOut,
              `Client request timed out: ${method}`,
              {
                timeoutMs: options.timeoutMs,
              },
            ),
          );
        }, options.timeoutMs);
      }
      options?.signal?.addEventListener("abort", pending.abortHandler, { once: true });
      const sendClientRequest = () => {
        if (!active) {
          return;
        }
        const id = `server-${this.nextClientRequestId++}`;
        const key = String(id);
        pending.requestKeys.add(key);
        this.pendingClientRequests.set(key, pending as PendingClientRequest<unknown>);
        this.messageSink?.({
          id,
          method,
          params,
          ...(options?.trace ? { trace: options.trace } : {}),
        });
      };
      sendClientRequest();
      const reannounceIntervalMs =
        options?.reannounceIntervalMs !== undefined &&
        Number.isFinite(options.reannounceIntervalMs) &&
        options.reannounceIntervalMs > 0
          ? Math.floor(options.reannounceIntervalMs)
          : undefined;
      if (reannounceIntervalMs !== undefined) {
        let nextReannounceIntervalMs = reannounceIntervalMs;
        const scheduleReannounce = () => {
          pending.reannounceTimer = setTimeout(() => {
            if (!active) {
              return;
            }
            sendClientRequest();
            nextReannounceIntervalMs = Math.min(
              nextReannounceIntervalMs * 2,
              MAX_CLIENT_REQUEST_REANNOUNCE_INTERVAL_MS,
            );
            scheduleReannounce();
          }, nextReannounceIntervalMs);
        };
        scheduleReannounce();
      }
    });
  }

  private resolveClientRequest(id: QuinProtocolRequestId, result: unknown): void {
    const key = String(id);
    const pending = this.pendingClientRequests.get(key);
    if (!pending) {
      return;
    }
    this.cleanupClientRequest(pending);
    try {
      pending.resolve(pending.resultSchema.parse(result));
    } catch (error) {
      pending.reject(
        error instanceof Error ? error : new Error(`Invalid response: ${pending.method}`),
      );
    }
  }

  private rejectClientRequest(id: QuinProtocolRequestId, error: Error): void {
    const key = String(id);
    const pending = this.pendingClientRequests.get(key);
    if (!pending) {
      return;
    }
    this.cleanupClientRequest(pending);
    pending.reject(error);
  }

  private cleanupClientRequest<T>(pending: PendingClientRequest<T>): void {
    if (pending.timeout) {
      clearTimeout(pending.timeout);
    }
    if (pending.reannounceTimer) {
      clearTimeout(pending.reannounceTimer);
    }
    if (pending.abortHandler) {
      pending.signal?.removeEventListener("abort", pending.abortHandler);
    }
    for (const requestKey of pending.requestKeys) {
      this.pendingClientRequests.delete(requestKey);
    }
    pending.requestKeys.clear();
  }
}
