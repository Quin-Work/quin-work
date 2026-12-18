/* eslint-disable max-lines -- Host 入口集中编排 local/remote service wiring，本次退出保护需要在同一处桥接 host 上报。 */
/* eslint-disable max-lines -- host process 入口集中维护 local/remote 初始化和资源回收，realtime bridge 接入后先保持同文件收口。 */
/**
 * Host Process 入口 —— 每个窗口对应一个独立的 host process
 *
 * 同一窗口的 Renderer 和手机 都 attachment 到这个 Host：
 *   Renderer / Mobile ←MessagePort→ Window Host
 *                                      ├─ local services
 *                                      └─ remote connection registry
 *
 * 启动流程：
 * 1. main 进程通过 Electron `utilityProcess.fork()` 创建本进程
 * 2. main 进程只发送一次 init-local 初始化窗口 Host
 * 3. 后续远端 connect / scoped attachment 都由同一 Host 处理
 */
import { createHostDatabaseStartup } from "./hostDatabaseStartup.js";
import { createHostNetworkCapture } from "./hostNetworkCapture.js";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { createPluginSandboxRegistrationBridge } from "./pluginSandbox/index.js";
import { createWindowTopicResourceRelay } from "./windowTopicResourceRelay.js";
import {
  MessagePortProtocol,
  ChannelServer,
  type IChannelServer,
  type IDisposable,
  LoggingChannelServer,
} from "@quin/rpc";
import { createBrowserControlMainBridge } from "./browserControlMainBridge.js";
import { materializeBrowserRecordingArtifact } from "./browserRecordingArtifactMaterializer.js";
import {
  createAppControlNavigationBridge,
  createAppControlDiscoverySourceResolver,
  appNavigationResultMessageSchema,
} from "#src/app-control-navigation/host.js";
import {
  ServiceCollection,
  IBotsService,
  IBroadcastService,
  IFileService,
  IClientConfigService,
  IMediaPreviewService,
  IOffPeakTaskService,
  IModelSelectionService,
  ISettingService,
  ICredentialService,
  IRemoteProjectService,
  ISourceServerManagementService,
  IDeviceSyncStateService,
  IProviderSettingsService,
  IProviderProvisioningStatusService,
  IOnboardingRecordService,
  IWindowControllerService,
  IConversationShareService,
  IQuinAgentService,
  IQuinTaskService,
  IQuinSessionService,
  ICuaPipSessionService,
  IExtensionsService,
  IExtensionViewsService,
  IExtensionGrantsService,
  IManagedWorktreeService,
  IPluginManagementService,
  IProjectService,
  createQuinAgentConnectionScope,
  createWebRemoteProjectTreeActivityBridge,
  type IServiceAccessor,
  type QuinAgentV4ClientMode,
  type RemoteProjectHost,
} from "@quin/services";
import {
  createLocalServices,
  getOffPeakRequestAuthBuilder,
  disposeServiceResources,
  disposeServiceResourcesAndWait,
  AutomationRepo,
  OffPeakTaskRepo,
  OffPeakTaskService,
  createServiceLogger,
  buildTaskChangeSummary,
  createHostApiNetworkTransport,
  createSettingServiceWithMigrations,
  createFileAuditLog,
  AUDIT_LOG_DIRECTORY_NAME,
  getAppConfigDir,
  OffPeakModelUnavailableError,
  OffPeakPermanentDispatchError,
  type HostApiNetworkTransport,
  type OffPeakRequestAuthBuilder,
  resolveHostNetworkPolicyOptions,
  prepareRemoteServerConnection,
  bindRemoteProjectIdentities,
  createRemoteIdentityRegistrationCache,
  createProjectWorkspaceNavigation,
  createDeviceSyncStateService,
  createHostProviderProvisioningStatus,
  createWindowHostExtensions,
  getPluginUserOptionsReader,
  createManagedWorktreeRouter,
  type AppControlServiceHandle,
  type ManagedWorktreeRouter,
  type WindowHostExtensions,
} from "@quin/services/node";
import { createHostResourceUsageResponder } from "./hostResourceUsage.js";
import {
  assertBoundSessionDispatchable,
  resolveOffPeakDispatchKind,
} from "./offPeakDispatchPlan.js";
import {
  HostMessageTypes,
  HostResponseTypes,
  QUIN_VERSION,
  DATA_BASE_DIR_FORBIDDEN_WINDOWS_INSTALL_DIR_ERROR_CODE,
  dataBaseDirRecoveryReplySchema,
  formatLogPrefix,
  formatQuinHostProcessName,
  formatZodError,
  getDataBaseDirMigrationErrorCode,
  isDataBaseDirForbiddenWindowsInstallDirError,
  buildRemoteWorkspaceIdentity,
  buildRemoteHostWorkspaceIdentity,
  buildServerRemoteWorkspaceIdentity,
  parseRemoteWorkspaceIdentity,
  remoteHostIdFromWorkspaceIdentity,
  REMOTE_BIND_CANCELED_ERROR_CODE,
  REMOTE_WORKSPACE_BIND_SESSION_MISSING_ERROR_CODE,
  buildRemoteEnvironmentKey,
  isOffPeakTicketExpiredError,
  isRemoteWorkspaceIdentity,
  resolveWorkspaceKey,
  formatModelPickerValue,
  type ConnectionProfile,
  type QuinPromptAttachment,
  type QuinStreamEvent,
  type QuinTaskMeta,
  type TaskStreamMirrorableEvent,
  type TraceId,
  type QuinTaskMode,
  type WindowHostAttachmentScope,
  type SourceServerArtifactPolicy,
  type QuinAutomation,
  type QuinAutomationRun,
  type QuinAutomationRunOutcome,
  type ModelSelection,
  type BrowserBackendDescriptor,
} from "@quin/shared";
import { createCredentialCipherBridge } from "@quin/shared/credential-security";
import {
  handleLauncherSubmitTask,
  handleLauncherTranscribeVoice,
  handleLauncherTranscriptionReady,
  handleScreenshotOcrRemote,
  type LauncherMediaCapability,
  type LauncherResolvedProvider,
} from "./launcherHostHandlers.js";
import {
  parseHostIncomingMessageEvent,
  rejectUnavailableAttachedServicePort,
} from "./hostMessagePortGuard.js";
// remote backend 相关模块延迟加载：ssh2 的 CJS 依赖链（asn1 等）在 asar 打包后路径断裂，
// 静态 import 会导致 local 模式的 host process 也崩溃。
// 改为动态 import，仅 remote 模式时才加载。
import type {
  ConnectOptions,
  DeployLockMode,
  IRemoteBackend,
  RemoteRuntimeNetworkOptions,
  RemoteAssetNetworkPort,
  RemoteConnection,
} from "@quin/server/remote";
import type { RemoteTarget } from "@quin/shared";
import { mainToExtensionWindowMessageSchema } from "@quin/shared/extension-host";
import { wrapElectronPort } from "./electronPort.js";
import { createTaskRealtimeBridgeForHostInit } from "./taskRealtimeBridge.js";
import { resolveRpcLogLevel } from "./rpcLogLevel.js";
import { createHostWorkspaceTaskTracker } from "./hostWorkspaceTaskTracker.js";
import { createFileWatchWorkerStarter } from "./fileWatchWorkerStarter.js";
import {
  createRemoteMediaPreviewProxy,
  type RemoteMediaPreviewProxy,
} from "./remoteMediaPreviewProxy.js";
import { watchCronRunBotDelivery } from "./cronBotDelivery.js";
import { createHostRemoteWorkspaceProxyState } from "./hostRemoteWorkspaceProxyState.js";
import {
  createRemoteWorkspaceServiceCollection,
  createServerRemoteWorkspaceServiceCollection,
} from "./remoteWorkspaceServiceCollection.js";
import { getRemoteProviderProvisioningExecutor } from "./remoteProviderProvisioningService.js";
import { createRemotePromptAttachmentTransferService } from "./promptAttachmentTransferService.js";
import { shouldReportHostConsoleError, stringifyHostLogArg } from "./hostLog.js";
import { flushHostE2ECoverage } from "./e2eCoverage.js";
import { runHostShutdownPhases, type HostShutdownResult } from "./hostShutdownPhases.js";
import { initializeHostApiNetworkTransportOwner } from "./hostInitialization.js";
import { createHostUncaughtExceptionHandler } from "./hostUncaughtExceptionGuard.js";
import {
  recordCronRunOutcomeBestEffort,
  startManualClaimHeartbeat,
  settleCronRunTerminalOutcome,
  settleManualDispatchFailureBestEffort,
} from "./cronRunLifecycle.js";
import {
  createRemotePromptAttachmentSessionService,
  createRemotePromptAttachmentTaskService,
  materializeRemotePromptAttachments,
} from "./remotePromptAttachments.js";
import { connectServerRemote, type ServerRemoteConnection } from "./serverRemoteConnection.js";
import { bindBotGroupTaskScope } from "./botGroupTaskScope.js";
import { createWindowHostAttachmentRegistry } from "./windowHostAttachmentRegistry.js";
import {
  createSourceSettingsServiceCollection,
  shouldDetachSourceSettingsAttachment,
} from "./sourceSettingsServiceCollection.js";
import { exposeWindowHostAttachmentServices } from "./windowHostAttachmentRpcPolicy.js";
import { startMobileRelayServer, type MobileRelayHandle } from "./mobileRelayServer.js";
import { SourceServerDirectory } from "./sourceServerDirectory.js";
import { resolveBotRemoteWorkspace } from "./botRemoteWorkspaceResolver.js";
import { SourceServerConnectionManager } from "./sourceServerConnectionManager.js";
import { createSourceServerManagementService, type SourceServerManagementService } from "./sourceServerManagementService.js";
import { connectSourceServerTarget } from "./connectSourceServerTarget.js";
import { createSourceServerRecoveryCloseEvent } from "./sourceServerRecoveryPolicy.js";
import { scopeConversationShareServiceForAttachment } from "./conversationShareAttachmentService.js";
import {
  createWindowRemoteConnectionRegistry,
  type WindowRemoteConnectionCloseEvent,
  type WindowRemoteConnectionHandle,
} from "./windowRemoteConnectionRegistry.js";
import { pushDynamicWorkflowUserModeToRemoteHosts } from "./remoteDynamicWorkflowUserMode.js";
import { createWindowHostControllerRuntime } from "./windowHostControllerService.js";
import { resolveAutomationSubmissionModelSelection } from "./automationModelSelection.js";
import { createRemoteConnectionProgressContext } from "@quin/server/remote/remoteConnectionProgressContext.js";
import { resolveSourceServerReleaseAsset } from "./sourceServerReleaseResolver.js";
import { prepareRemoteWorkspaceIdentity } from "./remoteWorkspacePreparation.js";
type RemoteBackendHostConnection = RemoteConnection & {
  backend: IRemoteBackend;
};
type HostRemoteConnection = RemoteBackendHostConnection | ServerRemoteConnection;
interface HostRemoteConnectionCapabilities {
  browserRecordingUploader?: Pick<IRemoteBackend, "upload">;
  remoteMediaPreviewFactory?: (
    scope: Extract<WindowHostAttachmentScope, { kind: "remote" }>,
  ) => RemoteMediaPreviewProxy;
  /** Source 连接的附件传输走 Host file transfer，而不是某个具体 backend。 */
  promptAttachmentTransferFactory?: (
    scope: Extract<WindowHostAttachmentScope, { kind: "remote" }>,
  ) => ReturnType<
    typeof import("./promptAttachmentTransferService.js").createRemotePromptAttachmentTransferService
  >;
  /** R3：该连接归属的 Source Server 设备；直连 server 时就是 serverInfo.serverId。 */
  sourceServerId?: string;
  /** 物理连接由 SourceServerConnectionManager 持有，logical handle 只做 lease。 */
  persistentSourceConnection?: boolean;
  /** 当前底层服务实例标识，用于判断 wrapper 换代而非物理连接换代。 */
  physicalOwner?: () => object;
  /** 当前物理连接的项目能力；只读发现不接受旧 Server 的兼容项目代理。 */
  readonly virtualProjects?: boolean;
  profileId?: string;
  recordWorkspaceOpen?: (input: {
    workspacePath: string;
    workspaceIdentity: string;
    workspacePurpose?: import("@quin/shared").WorkspacePurpose;
    legacyWorkspaceIdentity?: string;
    signal?: AbortSignal;
  }) => Promise<void>;
  bindWorkspaceIdentity?: (input: {
    workspacePath: string;
    stableWorkspaceIdentity: string;
    legacyRouteHint?: string;
    signal?: AbortSignal;
  }) => Promise<void>;
}

let activeRemoteMediaRequests = 0;
const hostRemoteMediaRequestLimiter = {
  tryAcquire: () => {
    if (activeRemoteMediaRequests >= 4) return false;
    activeRemoteMediaRequests += 1;
    return true;
  },
  release: () => {
    activeRemoteMediaRequests = Math.max(0, activeRemoteMediaRequests - 1);
  },
  getState: () => ({ active: activeRemoteMediaRequests, limit: 4 }),
};
const remoteMediaRangePreviewEnabled =
  process.env["QUIN_REMOTE_MEDIA_RANGE_PREVIEW_ENABLED"] !== "0";

type RemoteAssetDirs = Pick<
  ConnectOptions,
  "mockCdnDir" | "remoteCdnBaseUrl" | "remoteCdnBaseUrls" | "remoteCacheDir"
>;

const { parentPort } = process;
// 凭据加解密一律委托给 Main：系统主密钥不进入 Host 进程，也不进入任何消息载荷。
// 桥在下面四个生命周期出口与 Dispose 时一并 dispose，等待项不会被永久挂起。
const credentialCipherBridge = createCredentialCipherBridge(
  (request) => {
    if (!parentPort) throw new Error("parentPort unavailable");
    parentPort.postMessage({ type: HostResponseTypes.CredentialCipherRequest, ...request });
  },
);
const hostNetworkCapture = createHostNetworkCapture(parentPort);
// 数据同步页的「模型提供商」分类：请求经 Host → Main 协调器，应答按 requestId 回到这里。
// 必须放在模块级：消息循环与 InitLocal 的服务注册都要用同一个实例。
const hostProviderProvisioningStatus = createHostProviderProvisioningStatus((message) => {
  if (!parentPort) throw new Error("parentPort unavailable");
  parentPort.postMessage(message);
});
// 手机远控的 Host 侧 relay：`@quin/server` 通过 loopback WS 代理到这里，
// 手机因此与桌面共用同一份会话与 agent，而不是 server 另起一套。
let mobileRelayHandle: MobileRelayHandle | null = null;

// 进程检索体验优化：host 由 utilityProcess 拉起时外壳仍是 Electron Helper，
// 这里根据 main 传入的窗口 label 补一层稳定的 quin-* title，方便系统进程列表过滤。
process.title = formatQuinHostProcessName(process.env["QUIN_PROCESS_LABEL"]);

type HostLogLevel = "info" | "warn" | "error";

interface PendingFeedbackLogArchiveRequest {
  resolve: (archive: { path: string; size: number }) => void;
  reject: (error: Error) => void;
  onProgress?: (event: { processedBytes: number; totalBytes: number }) => void;
}

interface PendingLocalMediaPreviewPathAuthorization {
  resolve: (path: string) => void;
  reject: (error: Error) => void;
}

const pendingFeedbackLogArchiveRequests = new Map<string, PendingFeedbackLogArchiveRequest>();
let nextFeedbackLogArchiveRequestSeq = 0;
const pendingLocalMediaPreviewPathAuthorizations = new Map<
  string,
  PendingLocalMediaPreviewPathAuthorization
>();

function authorizeLocalMediaPreviewPath(path: string): Promise<string> {
  if (!parentPort) {
    return Promise.reject(new Error("parentPort unavailable"));
  }
  const requestId = randomUUID();
  return new Promise<string>((resolve, reject) => {
    pendingLocalMediaPreviewPathAuthorizations.set(requestId, { resolve, reject });
    try {
      parentPort.postMessage({
        type: HostResponseTypes.LocalMediaPreviewPathAuthorizeRequest,
        requestId,
        path,
      });
    } catch (error) {
      pendingLocalMediaPreviewPathAuthorizations.delete(requestId);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

const pluginSandboxRegistrationBridge = createPluginSandboxRegistrationBridge({
  send: (message) => {
    if (!parentPort) throw new Error("parentPort unavailable");
    parentPort.postMessage(message);
  },
});

// App 显式会话导航桥：只关联在途导航请求与回执，项目授权与会话事实仍由 AppControlService 校验。
// parentPort 为空（不应发生于 host 进程）时 post 抛错，bridge 自身返回 transport-unavailable。
const appControlNavigation = createAppControlNavigationBridge({
  post: (message) => {
    if (!parentPort) throw new Error("parentPort unavailable");
    parentPort.postMessage(message);
  },
});

// browser-use host↔main 桥：把 agent 的 browser 命令经 parentPort 转给 main（WebContentsView+CDP）。
// parentPort 为空（不应发生于 host 进程）时 postToMain 抛错，bridge 自身返回 backend_unavailable。
// Chrome 扩展 backend 的最新快照；Main 是唯一事实源，这里只缓存 init 与变更消息带来的值。
let browserExtensionBackends: BrowserBackendDescriptor[] = [];
const browserControlMainBridge = createBrowserControlMainBridge({
  getExtensionBackends: () => browserExtensionBackends,
  getDefaultBrowser: async () =>
    (await activeServices?.get(ISettingService).get())?.browserUseDefaultBrowser,
  postToMain: (message) => {
    if (!parentPort) {
      throw new Error("parentPort unavailable");
    }
    parentPort.postMessage(message);
  },
  materializeRecording: (input) => {
    let remoteBackend: Pick<IRemoteBackend, "upload"> | undefined;
    if (input.remoteSessionId) {
      const workspaceIdentity = input.workspaceIdentity;
      if (!workspaceIdentity?.trim()) {
        throw new Error("remote Browser recording materialization requires workspaceIdentity");
      }
      // Window Host 重构后同一进程可同时持有多个远端连接，旧的进程级
      // remoteConnection 会串 session。必须用完整 scope 从 registry 的权威 entry 取 uploader。
      remoteBackend = windowRemoteConnectionRegistry.resolveScopedCapabilities({
        kind: "remote",
        remoteSessionId: input.remoteSessionId,
        workspacePath: input.workspacePath,
        workspaceIdentity,
      })?.browserRecordingUploader;
    }
    return materializeBrowserRecordingArtifact({
      ...input,
      ...(remoteBackend ? { remoteBackend } : {}),
    });
  },
});

function reportHostLog(level: HostLogLevel, args: unknown[]): void {
  if (!parentPort) {
    return;
  }

  try {
    parentPort.postMessage({
      type: HostResponseTypes.Log,
      level,
      source: "host",
      message: args.map((arg) => stringifyHostLogArg(arg)).join(" "),
    });
  } catch {
    // 日志上报失败不应影响 host 主流程。
  }
}

const rawConsole = {
  log: console.log.bind(console),
  warn: console.warn.bind(console),
  error: console.error.bind(console),
};

const remoteConnectionProgressContext = createRemoteConnectionProgressContext({
  emit: ({ requestId, level, args }) => {
    if (!parentPort) {
      return;
    }
    try {
      parentPort.postMessage({
        type: HostResponseTypes.RemoteWorkspaceConnectionLog,
        requestId,
        level,
        message: args.map((arg) => stringifyHostLogArg(arg)).join(" "),
      });
    } catch {
      // 连接进度上报失败不应中断 SSH/WSL/Docker 的真实连接流程。
    }
  },
});

function writeHostLog(level: HostLogLevel, ...args: unknown[]): void {
  const prefix = formatLogPrefix("quin-host", process.pid);
  const consoleFn =
    level === "error" ? rawConsole.error : level === "warn" ? rawConsole.warn : rawConsole.log;
  consoleFn(prefix, ...args);
  reportHostLog(level, [prefix, ...args]);
}

function createFullFeedbackLogArchiveViaMain(
  sourceDir: string,
  options?: {
    onProgress?: (event: { processedBytes: number; totalBytes: number }) => void;
  },
): Promise<{ path: string; size: number }> {
  const requestId = `feedback-log-archive-${Date.now()}-${nextFeedbackLogArchiveRequestSeq++}`;
  options?.onProgress?.({ processedBytes: 0, totalBytes: 0 });

  return new Promise((resolve, reject) => {
    pendingFeedbackLogArchiveRequests.set(requestId, {
      resolve,
      reject,
      onProgress: options?.onProgress,
    });
    // 问题反馈以前在 host service 内走 compactLogArchive 的 full fallback，
    // 收集范围和“导出日志”不一致，缺少 quin-cli 日志、rollout/debug 以及导出链路脱敏。
    // 这里把完整日志打包委托给 main process 的导出日志同源逻辑，host 只拿 zip 路径继续上传。
    try {
      parentPort.postMessage({
        type: HostResponseTypes.FeedbackLogArchiveRequest,
        requestId,
        sourceDir,
      });
    } catch (error) {
      pendingFeedbackLogArchiveRequests.delete(requestId);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

const logger = {
  info: (...args: unknown[]) => writeHostLog("info", ...args),
  warn: (...args: unknown[]) => writeHostLog("warn", ...args),
  error: (...args: unknown[]) => writeHostLog("error", ...args),
};

const cronAutomationRepo = new AutomationRepo();
const cronRunSubscriptions = new Map<string, { dispose(): void }>();

// ---- 闲时任务（off-peak）派发：与 cron 并行的独立链路（表/消息/常量互不复用）----
const offPeakTaskRepo = new OffPeakTaskRepo();
const offPeakRunSubscriptions = new Map<string, { dispose(): void }>();
/**
 * 续跑提示词（"实现时定"的落地）：3h 时间盒到期 / app 重启恢复后 resume 同一
 * session 续发。不重发原始 prompt（会让模型从头再做一遍），而是指示接续未完成的工作。
 */
const OFF_PEAK_RESUME_PROMPT =
  "Continue the previous task from where it left off. The run was interrupted " +
  "(app restart or execution window expired). Do not start over; review what has " +
  "already been done and complete the remaining work.";

// ---- off-peak 运行时装配（server client + 进程内 mock 网关 + 编排服务，host 域属主）----
// ⚠ 多窗口=多 host 会各自跑一份 sync 轮询（批量接口幂等、写入同库同数据，重复仅多耗请求）；
// mock 网关用固定端口单实例共享票据状态。若多窗口轮询放大成本，再加跨 host 选主。
interface OffPeakRuntime {
  service: OffPeakTaskService;
  /** 派发时按本段票据构造逐请求鉴权；静态模型事实由 CLI Built-in Config 提供。 */
  buildRequestAuth: OffPeakRequestAuthBuilder;
  validateSelection: (selection: {
    providerId: string;
    modelId: string;
    options?: { reasoningLevel?: string };
  }) => Promise<boolean>;
}
let offPeakRuntime: OffPeakRuntime | null = null;

async function ensureOffPeakRuntime(): Promise<OffPeakRuntime | null> {
  if (offPeakRuntime) return offPeakRuntime;
  const services = activeServices;
  if (!services) return null;
  const service = services.getOptional(IOffPeakTaskService);
  const buildRequestAuth = getOffPeakRequestAuthBuilder(services);
  if (!service || !buildRequestAuth) {
    logger.warn("off-peak runtime unavailable: missing host services");
    return null;
  }
  offPeakRuntime = {
    service: service as OffPeakTaskService,
    buildRequestAuth,
    validateSelection: (selection) =>
      (service as OffPeakTaskService).validateDispatchModelSelection(selection),
  };
  logger.info("off-peak runtime ready (service from local collection)");
  return offPeakRuntime;
}

function disposeOffPeakRuntime(): void {
  if (!offPeakRuntime) return;
  offPeakRuntime = null;
}

interface OffPeakRunDispatchRequest {
  offPeakTaskId: string;
  prompt: string;
  permissionMode: string;
  modelSelection: ModelSelection;
  conversationId?: string;
  sessionId?: string;
  serverTicketId?: string;
  workspacePath: string;
  workspaceIdentity?: string;
}

function offPeakRunSubscriptionKey(taskId: string, traceId: TraceId): string {
  return `${taskId}\u0000${traceId}`;
}

function disposeOffPeakRunSubscription(key: string): void {
  const disposable = offPeakRunSubscriptions.get(key);
  if (!disposable) return;
  offPeakRunSubscriptions.delete(key);
  disposable.dispose();
}

/** 终态回填 files_changed：复用现有 task diff 汇总（工具写盘型统计，Bash 改动不计入，接受）。 */
async function resolveOffPeakFilesChanged(params: {
  quinTaskService: IQuinTaskService;
  taskId: string;
  workspacePath: string;
  workspaceIdentity?: string;
}): Promise<number | undefined> {
  try {
    const snapshot = await params.quinTaskService.getTaskSnapshot({
      taskId: params.taskId,
      workspacePath: params.workspacePath,
      ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
    });
    const fileChanges = snapshot?.fileChanges;
    if (!fileChanges) return undefined;
    // 汇总为空（无文件改动）按 0 计——"改了 0 个文件"对完成通知是真实信息。
    return buildTaskChangeSummary(fileChanges)?.fileCount ?? 0;
  } catch (error) {
    logger.warn("off-peak files_changed 汇总失败（不阻塞终态落库）:", error);
    return undefined;
  }
}

/** loop 终态 → off_peak_tasks 终态：succeeded→completed、stopped→cancelled（用户手动停止）、其余→failed。 */
async function finalizeOffPeakRun(params: {
  quinTaskService: IQuinTaskService;
  offPeakTaskId: string;
  taskId: string;
  workspacePath: string;
  workspaceIdentity?: string;
  outcome: QuinAutomationRunOutcome;
  error?: string;
}): Promise<void> {
  // 自动续跑：票据过期（active 3h 到期 / ready 废票）不是失败——
  // 同 task_id 重取号回 queued，等下一个 ready 再 resume 同 session 续跑。
  if (params.outcome === "failed" && isOffPeakTicketExpiredError(params.error)) {
    const runtime = await ensureOffPeakRuntime();
    if (runtime) {
      await runtime.service.handleTicketExpiredDuringRun(params.offPeakTaskId);
      logger.info(
        `off-peak segment expired, requeued for continuation task=${params.offPeakTaskId}`,
      );
      return;
    }
    // 运行时不可用（服务缺失）时按普通失败落库，避免任务卡在 running。
  }
  const status =
    params.outcome === "succeeded"
      ? ("completed" as const)
      : params.outcome === "stopped"
        ? ("cancelled" as const)
        : ("failed" as const);
  const filesChanged = await resolveOffPeakFilesChanged(params);
  const updated = await offPeakTaskRepo.markTerminal(params.offPeakTaskId, {
    status,
    endedAt: Date.now(),
    ...(params.error ? { failureReason: params.error } : {}),
    ...(filesChanged !== undefined ? { filesChanged } : {}),
  });
  if (!updated) {
    // 终态不可逆出：任务已被用户先一步取消/删除等，丢弃迟到回写（幂等兜底）。
    logger.info(
      `off-peak terminal writeback dropped (already terminal) task=${params.offPeakTaskId}`,
    );
    return;
  }
  logger.info(
    `off-peak run finished task=${params.offPeakTaskId} status=${status} filesChanged=${filesChanged ?? "n/a"}`,
  );
  // 后台完成统一置未读，打开 task 时由导航链路清除（与 cron 同款）。
  void params.quinTaskService.setTaskUnread({
    taskId: params.taskId,
    workspacePath: params.workspacePath,
    ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
    unread: true,
  });
}

function trackOffPeakRunOutcome(params: {
  quinTaskService: IQuinTaskService;
  offPeakTaskId: string;
  taskId: string;
  traceId: TraceId;
  workspacePath: string;
  workspaceIdentity?: string;
}): void {
  const key = offPeakRunSubscriptionKey(params.taskId, params.traceId);
  disposeOffPeakRunSubscription(key);
  const disposable = params.quinTaskService.onDynamicTaskTerminalOutcome(params.taskId)(
    (result) => {
      if (result.inputId !== params.traceId) return;
      disposeOffPeakRunSubscription(key);
      void finalizeOffPeakRun({
        quinTaskService: params.quinTaskService,
        offPeakTaskId: params.offPeakTaskId,
        taskId: params.taskId,
        workspacePath: params.workspacePath,
        ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
        outcome: result.outcome,
        ...(result.error ? { error: result.error } : {}),
      }).catch((error) => logger.warn("off-peak 终态回写失败:", error));
    },
  );
  offPeakRunSubscriptions.set(key, disposable);
}

/**
 * 把一次闲时任务派发提交给当前 host 的 V4 task service。
 * 首跑（无 conversationId）createTask 新建专属 session；续跑/中断恢复 resume
 * 同一会话并以续跑提示词继续。闲时完整 Selection/鉴权仅注入本次执行。
 */
async function dispatchOffPeakRun(request: OffPeakRunDispatchRequest): Promise<{
  conversationId: string;
  sessionId: string;
}> {
  const quinTaskService = activeServices?.getOptional(IQuinTaskService);
  if (!quinTaskService) {
    throw new Error("Quin task service is not initialized.");
  }
  const runtime = await ensureOffPeakRuntime();
  if (!runtime) {
    throw new Error("off-peak runtime is not available");
  }
  if (!request.serverTicketId) {
    // schedulable 必然已取号；无票派发说明快照失序，按 transient 回执等下轮（轮询会补票）。
    throw new Error("off-peak dispatch without server ticket");
  }
  // idle plan 使用普通 Selection；单次执行约束保证它不写入 Session Selection。
  const idleSelection = request.modelSelection;
  if (!(await runtime.validateSelection(idleSelection))) {
    throw new OffPeakModelUnavailableError("idlePlan");
  }
  const requestAuth = await runtime.buildRequestAuth(request.serverTicketId);
  // 首次派发与复用会话的恢复派发需要在轮次事实中可区分；该字段只描述
  // 当前自动 turn 的调度阶段，不改变稳定 task ID、独立 message ID 或手动消息语义。
  const dispatchKind = resolveOffPeakDispatchKind(request);
  const offPeakRunType = dispatchKind === "resume" ? "resume" : "init";
  let trackedKey: string | null = null;
  try {
    let taskId: string;
    let traceId: TraceId;
    let promptContent = request.prompt;
    if (dispatchKind === "bound-first-run") {
      // 绑定首跑：会话内创建的任务在创建它的会话里执行（对齐 dispatchCronRun 的 targetTaskId 路径）。
      // 先探测再写配置：绑定的是用户的工作会话，忙碌时直接 transient 交给调度器退避，
      // 不能先 setMode 再被 session/send 以 -32010 拒绝（那会悄悄改掉用户会话的权限模式）。
      taskId = request.sessionId!;
      traceId = `${request.offPeakTaskId}:bound:${randomUUID()}` as TraceId;
      const workspaceScope = {
        workspacePath: request.workspacePath,
        workspaceIdentity: request.workspaceIdentity,
      };
      const [deletedIds, tasks] = await Promise.all([
        quinTaskService.listDeletedTaskIds(workspaceScope),
        quinTaskService.listTasks(workspaceScope),
      ]);
      assertBoundSessionDispatchable({
        sessionId: taskId,
        deleted: deletedIds.includes(taskId),
        running: tasks.find((task) => task.taskId === taskId)?.status === "running",
      });
      await quinTaskService.resumeTask({
        ...workspaceScope,
        taskId,
        // 绑定会话首次盖章归属标记，侧栏归入闲时分组（机制同 cron targetTaskId）。
        offPeakTaskId: request.offPeakTaskId,
      });
      await quinTaskService.setConfigOption({
        taskId,
        traceId,
        configId: "mode",
        value: request.permissionMode,
      });
    } else if (dispatchKind === "resume") {
      // 续跑段：resume 同一 session（冷恢复水合历史；send 前必须先 resume）。
      taskId = request.conversationId!;
      // 原因：offPeakTaskId 只用于跨 talk 关联；每次自动轮必须生成独立消息身份，
      // 不能复用 task ID，也不能依赖同毫秒时间戳避免碰撞。
      traceId = `${request.offPeakTaskId}:resume:${randomUUID()}` as TraceId;
      promptContent = OFF_PEAK_RESUME_PROMPT;
      await quinTaskService.resumeTask({
        taskId,
        workspacePath: request.workspacePath,
        workspaceIdentity: request.workspaceIdentity,
        // pre-打点会话续跑时补写归属标记（bootstrap 回填之外的双保险）。
        offPeakTaskId: request.offPeakTaskId,
      });
      // 权限模式随派发下发（resume 后显式设置，幂等）。
      await quinTaskService.setConfigOption({
        taskId,
        traceId,
        configId: "mode",
        value: request.permissionMode,
      });
      // 档位是 idle Selection 的一部分，只在 sendPrompt 注入；单独写档位会污染用户会话。
    } else {
      const task = await quinTaskService.createTask({
        workspacePath: request.workspacePath,
        workspaceIdentity: request.workspaceIdentity,
        // 空 Session 沿用普通初始化；idle Selection 只在下方执行中注入。
        // 在此写入会让闲时轮结束后的普通消息继续使用无票的隐藏 Provider。
        mode: request.permissionMode as QuinTaskMode,
        // 闲时任务是无界面的 createTask + sendPrompt 连续派发；空 session 必须在首条
        // V4 admission 内先持久化，否则 session_input 外键会先于 session 主记录写入。
        deferPersistenceUntilFirstPrompt: true,
        // 创建时即盖章持久归属标记（月亮图标/后续系统分组只看该标记，不再反查 store）。
        offPeakTaskId: request.offPeakTaskId,
      });
      taskId = task.taskId;
      traceId = task.traceId;
    }
    trackedKey = offPeakRunSubscriptionKey(taskId, traceId);
    trackOffPeakRunOutcome({
      quinTaskService,
      offPeakTaskId: request.offPeakTaskId,
      taskId,
      traceId,
      workspacePath: request.workspacePath,
      ...(request.workspaceIdentity ? { workspaceIdentity: request.workspaceIdentity } : {}),
    });
    await quinTaskService.sendPrompt({
      taskId,
      traceId,
      content: promptContent,
      clientMode: "desktop-continuous",
      // Bug 原因：闲时自动 turn 以前只注入 idle plan，没有限制工具面，模型可在后台创建
      // 持久化定时任务。首跑与续跑在此收敛，显式隐藏 CronCreate 且不伪造 cron automation 归属。
      // 闲时轮同时隐藏 OffPeakCreate，OffPeakList 只读保留。
      toolDenylist: ["CronCreate", "OffPeakCreate"],
      modelSelection: idleSelection,
      modelExecution: {
        // 闲时执行凭据只服务主 Turn；完成后不再派生自动 Memory 请求。
        memoryExtraction: "skip",
        selectionScope: "execution",
        requestAuth,
        subagents: {
          foregroundModel: "submission",
          background: "deny",
        },
      },
      offPeakTaskId: request.offPeakTaskId,
      offPeakRunType,
    });
    return { conversationId: taskId, sessionId: taskId };
  } catch (error) {
    if (trackedKey) {
      disposeOffPeakRunSubscription(trackedKey);
    }
    throw error;
  }
}

interface CronRunDispatchRequest {
  automationId: string;
  runId: string;
  prompt: string;
  targetTaskId?: string;
  modelSelection?: ModelSelection;
  mode?: QuinTaskMode;
  workspacePath: string;
  workspaceIdentity?: string;
}

function resolveAutomationTargetServices(request: {
  workspacePath: string;
  workspaceIdentity?: string;
}): ServiceCollection {
  const remoteSession = windowRemoteConnectionRegistry.findSessionForWorkspace(request);
  if (remoteSession) {
    if (!remoteSession.workspaceIdentity) {
      throw new Error("Automation 目标 Remote Host 缺少 workspaceIdentity");
    }
    return windowRemoteConnectionRegistry.resolveScopedServices({
      kind: "remote",
      remoteSessionId: remoteSession.remoteSessionId,
      workspacePath: request.workspacePath,
      workspaceIdentity: remoteSession.workspaceIdentity,
    });
  }
  // 远程 Automation 找不到目标 logical session 时，旧派发会静默落到 Local Host，
  // 从而使用本地模型首选与 Registry。远程身份只能失败，不能跨 Environment fallback。
  if (request.workspaceIdentity && isRemoteWorkspaceIdentity(request.workspaceIdentity)) {
    throw new Error("Automation 目标 Remote Host 当前不可用");
  }
  if (!activeServices) {
    throw new Error("Local Host services are not initialized.");
  }
  return activeServices;
}

function cronRunSubscriptionKey(taskId: string, traceId: TraceId): string {
  return `${taskId}\u0000${traceId}`;
}

function parseCronRunScheduledAt(runId: string, automationId: string): number | null {
  const prefix = `${automationId}:`;
  if (!runId.startsWith(prefix)) return null;
  const value = Number(runId.slice(prefix.length).split(":")[0]);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function markCronRunOutcome(params: {
  runId: string;
  automationId: string;
  workspaceKey: string;
  scheduledAt: number | null;
  trigger: "schedule" | "manual";
  outcome: QuinAutomationRunOutcome;
  error?: string;
}): void {
  void recordCronRunOutcomeBestEffort({
    ...params,
    repo: cronAutomationRepo,
    logWarn: (message, error) => logger.warn(message, error),
  });
}

function disposeCronRunSubscription(key: string): void {
  const disposable = cronRunSubscriptions.get(key);
  if (!disposable) return;
  cronRunSubscriptions.delete(key);
  disposable.dispose();
}

async function applyCronRunConfigToExistingTask(params: {
  quinTaskService: IQuinTaskService;
  taskId: string;
  traceId: TraceId;
  modelSelection?: ModelSelection;
  mode?: string;
}): Promise<void> {
  let thoughtAppliedWithModel = false;
  let modeAppliedWithModel = false;
  if (params.modelSelection) {
    await params.quinTaskService.setAutomationSessionConfig({
      taskId: params.taskId,
      traceId: params.traceId,
      modelSelection: params.modelSelection,
      thoughtLevel: params.modelSelection.options?.reasoningLevel,
      mode: params.mode?.trim() as QuinTaskMode | undefined,
    });
    thoughtAppliedWithModel = true;
    modeAppliedWithModel = true;
  }
  if (!modeAppliedWithModel && params.mode?.trim()) {
    await params.quinTaskService.setConfigOption({
      taskId: params.taskId,
      traceId: params.traceId,
      configId: "mode",
      value: params.mode.trim(),
    });
  }
  if (!thoughtAppliedWithModel && params.modelSelection?.options?.reasoningLevel) {
    await params.quinTaskService.setConfigOption({
      taskId: params.taskId,
      traceId: params.traceId,
      configId: "thought_level",
      value: params.modelSelection.options.reasoningLevel,
    });
  }
}

function trackCronRunOutcome(params: {
  quinTaskService: IQuinTaskService;
  taskId: string;
  traceId: TraceId;
  workspacePath: string;
  workspaceIdentity?: string;
  runId: string;
  automationId: string;
  workspaceKey: string;
  scheduledAt: number | null;
  trigger: "schedule" | "manual";
}): void {
  const key = cronRunSubscriptionKey(params.taskId, params.traceId);
  disposeCronRunSubscription(key);
  markCronRunOutcome({ ...params, outcome: "running" });
  const disposable = params.quinTaskService.onDynamicTaskTerminalOutcome(params.taskId)(
    (result) => {
      if (result.inputId !== params.traceId) return;
      void settleCronRunTerminalOutcome({
        ...params,
        outcome: result.outcome,
        error: result.error,
        repo: cronAutomationRepo,
        logWarn: (message, error) => logger.warn(message, error),
      });
      // 定时任务在后台完成后统一置为未读，真正打开 task 时再由导航链路清除。
      void params.quinTaskService.setTaskUnread({
        taskId: params.taskId,
        workspacePath: params.workspacePath,
        ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
        unread: true,
      });
      disposeCronRunSubscription(key);
    },
  );
  const claimHeartbeat =
    params.trigger === "manual"
      ? startManualClaimHeartbeat({
          ...params,
          repo: cronAutomationRepo,
          logWarn: (message, error) => logger.warn(message, error),
        })
      : null;
  cronRunSubscriptions.set(key, {
    dispose() {
      claimHeartbeat?.dispose();
      disposable.dispose();
    },
  });
}

/**
 * 把一次 cron/manual run 直接提交给当前 host 的 V4 task service。
 * 会话内 automation 可能绑定到未激活 session，必须先恢复再应用保存的运行参数。
 */
async function dispatchCronRun(request: CronRunDispatchRequest): Promise<{
  taskId: string;
  sessionId: string;
}> {
  const targetServices = resolveAutomationTargetServices(request);
  const quinTaskService = targetServices.getOptional(IQuinTaskService);
  if (!quinTaskService) {
    throw new Error("Quin task service is not initialized.");
  }
  const modelSelectionService = targetServices.getOptional(IModelSelectionService);
  if (!modelSelectionService) {
    throw new Error("目标 Host Model Selection service is not initialized.");
  }
  // 长期配置是原意图；首次派发在目标 Host 解析后固定。已有 run 必须直接复用，
  // 不能因账号变化或本次 Registry 读取失败重新解释历史执行选择。
  const existingRun = await cronAutomationRepo.getRun(request.runId);
  const resolvedSubmissionModelSelection = await resolveAutomationSubmissionModelSelection({
    selection: request.modelSelection,
    fixedSelection: existingRun?.modelSelection,
    modelSelectionService,
    // Repo 已在读取前完成离线导入；不再为迁移绕行 Agent/账号服务。
    // 未迁入或损坏的新值仍由此入口明确拒绝，不能当成跟随 Workspace。
    readSelection: () =>
      cronAutomationRepo.getModelSelectionForDispatch(
        request.automationId,
        resolveWorkspaceKey(request),
      ),
  });
  const submissionModelSelection = await cronAutomationRepo.fixRunModelSelection(
    request.runId,
    resolvedSubmissionModelSelection,
  );
  let trackedKey: string | null = null;
  const workspaceKey = resolveWorkspaceKey(request);
  const trigger = request.runId.includes(":manual:") ? "manual" : "schedule";
  const scheduledAt = parseCronRunScheduledAt(request.runId, request.automationId);
  try {
    const task = request.targetTaskId
      ? { taskId: request.targetTaskId }
      : await quinTaskService.createTask({
          workspacePath: request.workspacePath,
          workspaceIdentity: request.workspaceIdentity,
          model: formatModelPickerValue(submissionModelSelection),
          mode: request.mode,
          thoughtLevel: submissionModelSelection.options?.reasoningLevel,
          automationId: request.automationId,
        });
    // 未绑定会话时不能沿用 createTask 的 session trace 作为首条 prompt trace：
    // CLI 无法从 inputId 还原 manual/schedule admission。
    // 建会话 trace 与执行 runId 是两种身份；两条派发路径的 prompt 都必须统一使用 runId。
    const promptTraceId = request.runId as TraceId;
    if (request.targetTaskId) {
      // 绑定会话在 app 重启或切换 workspace 后通常不处于 active；旧实现直接
      // setConfig/sendPrompt 会立即报 Session is not active，看起来像「立即运行」没有触发。
      await quinTaskService.resumeTask({
        taskId: task.taskId,
        workspacePath: request.workspacePath,
        workspaceIdentity: request.workspaceIdentity,
        model: formatModelPickerValue(submissionModelSelection),
        thoughtLevel: submissionModelSelection.options?.reasoningLevel,
        automationId: request.automationId,
      });
      await applyCronRunConfigToExistingTask({
        quinTaskService,
        taskId: task.taskId,
        traceId: promptTraceId,
        modelSelection: submissionModelSelection,
        mode: request.mode,
      });
    }
    const botsService = targetServices.getOptional(IBotsService);
    if (botsService) {
      try {
        await watchCronRunBotDelivery({
          automationId: request.automationId,
          runId: promptTraceId,
          workspaceKey,
          workspacePath: request.workspacePath,
          ...(request.workspaceIdentity ? { workspaceIdentity: request.workspaceIdentity } : {}),
          taskId: task.taskId,
          repo: cronAutomationRepo,
          botsService,
        });
      } catch (error) {
        // Bot 回推是 best-effort 辅助通道；配置/凭据/订阅失败不能阻断 automation 派发与结算。
        logger.warn(
          `automation Bot delivery subscription failed automation=${request.automationId} provider=unknown`,
          error,
        );
      }
    }
    trackedKey = cronRunSubscriptionKey(task.taskId, promptTraceId);
    trackCronRunOutcome({
      quinTaskService,
      taskId: task.taskId,
      traceId: promptTraceId,
      workspacePath: request.workspacePath,
      workspaceIdentity: request.workspaceIdentity,
      runId: request.runId,
      automationId: request.automationId,
      workspaceKey,
      scheduledAt,
      trigger,
    });
    await quinTaskService.sendPrompt({
      taskId: task.taskId,
      traceId: promptTraceId,
      content: request.prompt,
      clientMode: "desktop-continuous",
      automationId: request.automationId,
    });
    return { taskId: task.taskId, sessionId: task.taskId };
  } catch (error) {
    if (trackedKey) {
      disposeCronRunSubscription(trackedKey);
    }
    markCronRunOutcome({
      runId: request.runId,
      automationId: request.automationId,
      workspaceKey,
      scheduledAt,
      trigger,
      outcome: "failed",
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

async function dispatchManualAutomationRun(params: {
  automation: QuinAutomation;
  run: QuinAutomationRun;
}): Promise<void> {
  logger.info(
    `direct manual automation dispatch started automation=${params.automation.automationId} runId=${params.run.runId}`,
  );
  let result: Awaited<ReturnType<typeof dispatchCronRun>>;
  try {
    result = await dispatchCronRun({
      automationId: params.automation.automationId,
      runId: params.run.runId,
      prompt: params.automation.prompt,
      targetTaskId: params.automation.targetTaskId,
      modelSelection: params.run.modelSelection ?? params.automation.modelSelection,
      mode: params.automation.mode,
      workspacePath: params.automation.workspacePath,
      workspaceIdentity: params.automation.workspaceIdentity,
    });
  } catch (error) {
    logger.warn(
      `direct manual automation dispatch failed automation=${params.automation.automationId} runId=${params.run.runId}:`,
      error,
    );
    await settleManualDispatchFailureBestEffort({
      repo: cronAutomationRepo,
      automationId: params.automation.automationId,
      runId: params.run.runId,
      workspaceKey: params.automation.workspaceKey,
      scheduledAt: params.run.scheduledAt ?? null,
      trigger: "manual",
      dispatchError: error,
      logWarn: (message, releaseError) => logger.warn(message, releaseError),
    });
    throw error;
  }

  try {
    await cronAutomationRepo.markManualRunDispatched({
      runId: params.run.runId,
      sessionId: result.sessionId,
      dispatchedAt: Date.now(),
    });
  } catch (error) {
    // prompt 已经 accepted/queued，台账和累计次数回写失败不能伪装成派发失败并提前释放锁；
    // 真实终态仍由 trackCronRunOutcome 收口，避免同一 automation 重复排队。
    logger.warn(
      `回写 manual automation dispatched 状态与运行次数失败 automation=${params.automation.automationId} runId=${params.run.runId}`,
      error,
    );
  }
  // sendPrompt ACK 可能只表示进入 busy queue；manual claim 必须保留到对应 turn 终态。
  logger.info(
    `direct manual automation dispatch accepted automation=${params.automation.automationId} runId=${params.run.runId} taskId=${result.taskId}`,
  );
}

// Node warning 不是远端连接失败，改成结构化 warn，避免默认 stderr 被误染成 error。
process.on("warning", (warning) => logger.warn(`${warning.name}: ${warning.message}`));

const runtimeProcessLifecycleReporter = {
  onSpawn(event) {
    if (!parentPort) {
      return;
    }

    parentPort.postMessage({
      type: HostResponseTypes.AgentProcessSpawned,
      ...event,
    });
  },
  onReady(event) {
    if (!parentPort) {
      return;
    }

    parentPort.postMessage({
      type: HostResponseTypes.AgentProcessReady,
      ...event,
    });
  },
  onExit(event) {
    if (!parentPort) {
      return;
    }

    parentPort.postMessage({
      type: HostResponseTypes.AgentProcessExited,
      ...event,
      signal: event.signal ?? null,
    });
  },
  onError(event) {
    if (!parentPort) {
      return;
    }

    parentPort.postMessage({
      type: HostResponseTypes.AgentProcessError,
      ...event,
    });
  },
  onException(event) {
    parentPort?.postMessage({ type: HostResponseTypes.AgentProcessException, ...event });
  },
} satisfies NonNullable<Parameters<typeof createLocalServices>[0]>["processLifecycleReporter"];

let activeV4SessionCount = 0;
let legacyRuntimeTaskCount = 0;
const runtimeTaskReporter = {
  onActiveSessionCountChanged(event: { runningTaskCount: number }) {
    activeV4SessionCount = event.runningTaskCount;
    reportHostRunningTaskCount();
  },
  onRunningTaskCountChanged(event) {
    legacyRuntimeTaskCount = event.runningTaskCount;
    reportHostRunningTaskCount();
  },
} satisfies NonNullable<Parameters<typeof createLocalServices>[0]>["taskRuntimeReporter"];

const cuaOperationStateReporter = {
  onStateChanged(event) {
    if (!parentPort) {
      return;
    }
    parentPort.postMessage({
      type: HostResponseTypes.CuaOperationState,
      ...event,
    });
  },
} satisfies NonNullable<Parameters<typeof createLocalServices>[0]>["cuaOperationStateReporter"];

// 受管 worktree 的创建与删除都属于"关闭会中断且不可恢复"的事项；按类型计数，main 汇总后决定是否拦退出。
const worktreeActivityReporter = {
  onDidChangeWorktreeActivities(activities) {
    const blockers = (["worktree-creating", "worktree-removing"] as const)
      .map((kind) => ({ kind, count: activities.filter((item) => item.kind === kind).length }))
      .filter((blocker) => blocker.count > 0);
    parentPort?.postMessage({ type: HostResponseTypes.QuitBlockersChanged, blockers });
  },
} satisfies NonNullable<Parameters<typeof createLocalServices>[0]>["worktreeActivityReporter"];

let untrackedPromptRpcCount = 0;
function reportHostRunningTaskCount(): void {
  // v4 会话与旧代理分别报告，统一出口避免旧 ready 归零覆盖仍在执行的后台工作。
  parentPort?.postMessage({
    type: HostResponseTypes.AgentRunningTaskCountChanged,
    runningTaskCount:
      activeV4SessionCount +
      legacyRuntimeTaskCount +
      workspaceTaskTracker.getTotalRunningTaskCount() +
      untrackedPromptRpcCount,
  });
}

const workspaceTaskTracker = createHostWorkspaceTaskTracker((event) => {
  parentPort?.postMessage({
    type: HostResponseTypes.WorkspaceRunningTaskCountChanged,
    ...event,
  });
  windowRemoteConnectionRegistry.setWorkspaceRunningTaskCount(event);
  reportHostRunningTaskCount();
});

function isQuinTaskMeta(value: unknown): value is QuinTaskMeta {
  return (
    typeof value === "object" &&
    value !== null &&
    "taskId" in value &&
    "workspacePath" in value &&
    "traceId" in value &&
    typeof (value as { taskId?: unknown }).taskId === "string" &&
    typeof (value as { workspacePath?: unknown }).workspacePath === "string" &&
    typeof (value as { traceId?: unknown }).traceId === "string"
  );
}

function isRemoteMirrorableStreamEvent(event: QuinStreamEvent): event is TaskStreamMirrorableEvent {
  return event.type !== "task_stream_mirror_batch" && event.type !== "task_snapshot_updated";
}

function createReportingRemoteQuinTaskService<T extends object>(
  service: T,
  options?: {
    reportRunningPromptCount?: boolean;
    taskRealtimePort?: ReturnType<typeof createTaskRealtimeBridgeForHostInit>;
    materializePromptAttachments?: (params: {
      taskId: string;
      traceId: TraceId;
      content: string;
      attachments?: QuinPromptAttachment[];
    }) => Promise<{ content: string; attachments?: QuinPromptAttachment[] }>;
  },
): T {
  const workspaceProxyState = createHostRemoteWorkspaceProxyState();

  function forwardSessionMessageRequest(request: unknown): void {
    parentPort?.postMessage({
      type: HostResponseTypes.SessionMessageSendRequested,
      request,
    });
  }

  function subscribeSessionMessageRequests(target: T, meta: QuinTaskMeta): void {
    const onDynamicWorkspaceEvent = Reflect.get(target, "onDynamicWorkspaceEvent");
    if (typeof onDynamicWorkspaceEvent !== "function") {
      return;
    }
    const subscribe = onDynamicWorkspaceEvent.call(target, {
      workspacePath: meta.workspacePath,
      ...(meta.workspaceIdentity ? { workspaceIdentity: meta.workspaceIdentity } : {}),
    });
    if (typeof subscribe !== "function") {
      return;
    }
    workspaceProxyState.ensureWorkspaceSubscription(meta, () =>
      subscribe((event: unknown) => {
        if (
          typeof event === "object" &&
          event !== null &&
          (event as { type?: unknown }).type === "workspace_session_message_send_requested"
        ) {
          forwardSessionMessageRequest((event as { request?: unknown }).request);
        }
      }),
    );
  }

  function rememberTaskMeta(result: unknown): void {
    if (isQuinTaskMeta(result)) {
      workspaceProxyState.rememberTaskMeta(result);
      subscribeSessionMessageRequests(service, result);
      parentPort?.postMessage({
        type: HostResponseTypes.SessionRouteAnnounce,
        route: {
          sessionId: result.taskId,
        },
      });
    }
  }

  function rememberTaskMetasFromResult(result: unknown): void {
    if (Array.isArray(result)) {
      for (const item of result) {
        rememberTaskMetasFromResult(item);
      }
      return;
    }
    rememberTaskMeta(result);
    if (typeof result !== "object" || result === null) {
      return;
    }
    const items = (result as { items?: unknown }).items;
    if (Array.isArray(items)) {
      for (const item of items) {
        rememberTaskMeta(item);
      }
    }
    const snapshot = (result as { snapshot?: unknown }).snapshot;
    if (typeof snapshot === "object" && snapshot !== null) {
      rememberTaskMeta((snapshot as { meta?: unknown }).meta);
    }
    rememberTaskMeta((result as { meta?: unknown }).meta);
  }

  async function prepareRemotePromptParams(params: {
    taskId: string;
    traceId: TraceId;
    content: string;
    attachments?: QuinPromptAttachment[];
  }): Promise<{
    taskId: string;
    traceId: TraceId;
    content: string;
    attachments?: QuinPromptAttachment[];
  }> {
    if (!options?.materializePromptAttachments) {
      return params;
    }
    return {
      ...params,
      ...(await options.materializePromptAttachments(params)),
    };
  }

  async function mirrorRemotePrompt(
    target: T,
    sendPrompt: (...args: unknown[]) => Promise<unknown>,
    params: {
      taskId: string;
      traceId: TraceId;
      content: string;
      attachments?: QuinPromptAttachment[];
    },
  ): Promise<unknown> {
    const taskRealtimePort = options?.taskRealtimePort;
    const meta = workspaceProxyState.getTaskMeta(params.taskId);
    if (!taskRealtimePort || !meta) {
      return sendPrompt.call(target, params);
    }

    const mirrorTarget = {
      workspacePath: meta.workspacePath,
      workspaceIdentity: meta.workspaceIdentity,
      workspaceKey: resolveWorkspaceKey(meta),
      taskId: params.taskId,
      runId: params.traceId,
      traceId: params.traceId,
    };
    const leaseResult = await taskRealtimePort
      .acquireTaskRunLease(mirrorTarget)
      .catch((error: unknown) => {
        logger.warn("Bot remote runtime realtime lease failed:", error);
        return null;
      });
    if (!leaseResult?.acquired) {
      return sendPrompt.call(target, params);
    }

    taskRealtimePort.publishStreamOp(mirrorTarget, {
      kind: "user_message",
      messageId: `user-${params.traceId}`,
      content: params.content,
      attachments: params.attachments,
      timestamp: Date.now(),
    });

    // 写路径（send/stop/交互回执）已收敛 v4 命令面；本镜像属**读路径**——
    // taskRealtimePort → 手机 relay → 手机端
    // quinSessionStore 的整条消费链词表都是 QuinStreamEvent。两个方案的评估结论：
    // a) relay 直接转发 v4 帧、手机端消费 v4 store（正解）：需要重做 relay stream-op
    //    协议 + 手机端 store；
    // b) 帧→QuinStreamEvent 薄映射：等价复刻 adapter mapSessionEvent，
    //    否决。
    // 结论：本镜像保持 legacy 源不动。
    const dynamicStreamEvent = Reflect.get(target, "onDynamicStreamEvent");
    const streamDisposable =
      typeof dynamicStreamEvent === "function"
        ? dynamicStreamEvent.call(
            target,
            params.taskId,
          )((event: QuinStreamEvent) => {
            if (isRemoteMirrorableStreamEvent(event)) {
              taskRealtimePort.publishStreamOp(mirrorTarget, {
                kind: "stream_event",
                event,
              });
            }
          })
        : null;

    try {
      return await sendPrompt.call(target, params);
    } finally {
      // 远端 quin-server 没有 desktop realtime port；由窗口 Host 内的
      // remote facade 接管 lease 和 stream mirror，确保 UI 能持续收到远端会话流。
      streamDisposable?.dispose();
      taskRealtimePort.releaseTaskRunLease(mirrorTarget);
    }
  }

  function finishWorkspaceTask(taskId: string, meta: QuinTaskMeta): void {
    workspaceProxyState.disposeTaskReadySubscription(taskId);
    workspaceTaskTracker.finish(taskId, meta);
  }

  function beginWorkspaceTask(target: T, taskId: string, meta: QuinTaskMeta): boolean {
    const started = workspaceTaskTracker.begin(taskId, meta);
    if (!started) {
      return false;
    }
    const onDynamicTaskReady = Reflect.get(target, "onDynamicTaskReady");
    if (typeof onDynamicTaskReady !== "function") {
      workspaceTaskTracker.finish(taskId, meta);
      throw new Error("remote Quin task service does not expose onDynamicTaskReady");
    }
    const subscribe = onDynamicTaskReady.call(target, taskId);
    if (typeof subscribe !== "function") {
      workspaceTaskTracker.finish(taskId, meta);
      throw new Error("remote Quin task ready event is not subscribable");
    }
    workspaceProxyState.trackTaskReady(
      taskId,
      meta,
      (listener) => subscribe(listener),
      () => finishWorkspaceTask(taskId, meta),
    );
    return true;
  }

  // remote workspace 的 Quin Agent manager 跑在远端 server，desktop main 不能直接看到
  // `handles` 状态。sendPrompt Promise 只是远端 ACK，必须等待 task ready 才能允许回收 workspace。
  return new Proxy(service, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver);
      if ((property === "createTask" || property === "resumeTask") && typeof value === "function") {
        return async (...args: unknown[]) => {
          const result = await value.apply(target, args);
          rememberTaskMeta(result);
          return result;
        };
      }
      if (
        (property === "listTasks" ||
          property === "listPinnedTasks" ||
          property === "listTaskList" ||
          property === "listArchivedTasks" ||
          property === "getTaskMeta" ||
          property === "getTaskSnapshot" ||
          property === "getTaskSnapshotWithEtag") &&
        typeof value === "function"
      ) {
        return async (...args: unknown[]) => {
          const result = await value.apply(target, args);
          rememberTaskMetasFromResult(result);
          return result;
        };
      }
      if (property === "releaseWorkspacePreparation" && typeof value === "function") {
        return async (...args: unknown[]) => {
          const result = await value.apply(target, args);
          const context = args[0];
          if (
            typeof context === "object" &&
            context !== null &&
            typeof (context as { workspacePath?: unknown }).workspacePath === "string"
          ) {
            const workspaceContext = context as {
              workspacePath: string;
              workspaceIdentity?: string;
            };
            // pooled Host 不随 tab 退出；runtime 成功释放后必须同步解除 Host 代理层引用，
            // 否则 task meta 和动态事件 listener 会在整个应用生命周期内单调增长。
            workspaceProxyState.clearWorkspace(workspaceContext);
            workspaceTaskTracker.clearWorkspace(workspaceContext);
          }
          return result;
        };
      }
      const shouldWrapSendPrompt =
        options?.reportRunningPromptCount !== false ||
        Boolean(options?.taskRealtimePort) ||
        Boolean(options?.materializePromptAttachments);
      if (property !== "sendPrompt" || typeof value !== "function" || !shouldWrapSendPrompt) {
        return value;
      }

      return async (...args: unknown[]) => {
        let trackedTask: { taskId: string; meta: QuinTaskMeta; started: boolean } | undefined;
        let tracksOnlyRpcLifetime = false;
        try {
          const params = args[0];
          if (
            typeof params === "object" &&
            params !== null &&
            typeof (params as { taskId?: unknown }).taskId === "string" &&
            typeof (params as { traceId?: unknown }).traceId === "string" &&
            typeof (params as { content?: unknown }).content === "string"
          ) {
            const promptParams = params as {
              taskId: string;
              traceId: TraceId;
              content: string;
              attachments?: QuinPromptAttachment[];
            };
            const taskMeta = workspaceProxyState.getTaskMeta(promptParams.taskId) as
              | QuinTaskMeta
              | undefined;
            if (taskMeta) {
              trackedTask = {
                taskId: promptParams.taskId,
                meta: taskMeta,
                started: beginWorkspaceTask(target, promptParams.taskId, taskMeta),
              };
            } else if (options?.reportRunningPromptCount !== false) {
              // task meta 缺失时无法安全伪造 workspace identity；仅保留 ACK 期间的 Host 退出诊断，
              // 不让该 fallback 参与 workspace runtime 的释放裁决。
              tracksOnlyRpcLifetime = true;
              untrackedPromptRpcCount += 1;
              reportHostRunningTaskCount();
            }
            const preparedParams = await prepareRemotePromptParams(promptParams);
            return await mirrorRemotePrompt(
              target,
              value.bind(target) as (...promptArgs: unknown[]) => Promise<unknown>,
              preparedParams,
            );
          }
          if (options?.reportRunningPromptCount !== false) {
            tracksOnlyRpcLifetime = true;
            untrackedPromptRpcCount += 1;
            reportHostRunningTaskCount();
          }
          return await value.apply(target, args);
        } catch (error) {
          if (trackedTask?.started) {
            finishWorkspaceTask(trackedTask.taskId, trackedTask.meta);
          }
          throw error;
        } finally {
          if (tracksOnlyRpcLifetime) {
            untrackedPromptRpcCount = Math.max(0, untrackedPromptRpcCount - 1);
            reportHostRunningTaskCount();
          }
        }
      };
    },
  });
}

function warmUpQuinAgent(
  services: ServiceCollection,
  context: { workspacePath?: string; workspaceIdentity?: string },
  reason: string,
): void {
  if (!context.workspacePath) {
    return;
  }
  const workspacePath = context.workspacePath;
  const workspaceIdentity = context.workspaceIdentity;
  const quinSessionService = services.getOptional(IQuinSessionService);
  if (!quinSessionService) {
    return;
  }
  void quinSessionService
    .initializeWorkspace({
      workspacePath,
      ...(workspaceIdentity ? { workspaceIdentity } : {}),
    })
    .then((result) => {
      if (!result.available) {
        if (result.reasonCode === "provider_not_ready") {
          logger.info(
            `Quin Work agent warmup waiting for provider/model (${reason}) workspace=${workspacePath}`,
          );
          return;
        }
        logger.warn(
          `Quin Work agent warmup unavailable (${reason}) workspace=${workspacePath} reason=${result.reason ?? "unknown"}`,
        );
        return;
      }
      // 模型候选和首选项已经由目标 Host ModelSelectionView 提供；workspace
      // presentation 只剩 mode 与 slash commands。预热不能为读取 presentation 额外创建
      // Agent App，否则其 MCP close 会占住协议通道并阻塞真正的 Session 初始化。
      logger.info(
        `Quin Work agent warmup ready (${reason}) workspace=${workspacePath} transport=${result.transportKind ?? "unknown"}`,
      );
    })
    .catch((error) => {
      logger.warn(`Quin Work agent warmup failed (${reason}) workspace=${workspacePath}:`, error);
    });
}

// 后台输出轮询仍需独立的 debug logger，不能随其他日志调用方移除而丢失工厂导入。
const rpcDebugLogger = createServiceLogger("rpc");

function logRpc(message: string, ...args: unknown[]): void {
  const level = resolveRpcLogLevel(message, ...args);
  if (level === "debug") {
    rpcDebugLogger.debug(undefined, message, ...args);
    return;
  }
  logger[level](message, ...args);
}

function formatRemoteTargetForLog(target: RemoteTarget): string {
  switch (target.kind) {
    case "server":
      // server 远端 v3.15.1 起带可选展示名；日志优先可读名，回退入口 URL。
      return `server:${target.name?.trim() || target.url}`;
    case "ssh":
      return `ssh:${target.username}@${target.host}:${target.port ?? 22}`;
    case "wsl": {
      const user = target.user?.trim();
      const distro = target.distro ?? "default";
      return user ? `wsl:${distro}:${user}` : `wsl:${distro}`;
    }
    case "docker":
      return `docker:${target.container}`;
  }
}

console.log = (...args: unknown[]) => {
  rawConsole.log(...args);
  reportHostLog("info", args);
  remoteConnectionProgressContext.report("info", args);
};

console.warn = (...args: unknown[]) => {
  rawConsole.warn(...args);
  reportHostLog("warn", args);
  remoteConnectionProgressContext.report("warn", args);
};

console.error = (...args: unknown[]) => {
  rawConsole.error(...args);
  // Electron 会把 Node warning 先走 console.error，而 process warning listener 随后还会
  // 结构化记录 warn；若这里继续上报，就会为同一个 warning 留下一条 error 和一条 warn。
  if (!shouldReportHostConsoleError(args)) {
    return;
  }
  reportHostLog("error", args);
  remoteConnectionProgressContext.report("error", args);
};

/** 当前 host 已注册的服务集合，进程退出时用于统一回收本地资源 */
let databaseStartup: ReturnType<typeof createHostDatabaseStartup> | undefined;
const pendingStartupAttachments = new Map<string, () => void>();
let activeServices: ServiceCollection | null = null;
// 只供 Main 的私有 parentPort 调用，不注册到 renderer/远控可访问的服务集合。
let desktopDataBaseDirMigration:
  | ReturnType<typeof createSettingServiceWithMigrations>["migrateDesktopDataBaseDir"]
  | undefined;
// 扩展门面（docs/plugins/extension-host.md）：InitLocal 建立服务后创建，Host 退出时断开扩展进程端口。
let windowHostExtensions: WindowHostExtensions | null = null;
/**
 * Agent 回复语言（null 为未设置），应答 CLI 的 session/readReplyLanguage。
 * 值由 Main 持有；这里只认 InitLocal 初值与 reply-language-changed，不读 setting.json。
 */
let replyLanguage: string | null = null;
// R3：Source Server 设备目录与连接管理；Host 初始化后常驻，跨 attachment 共享。
let sourceServerDirectory: SourceServerDirectory | null = null;
let sourceServerConnectionManager: SourceServerConnectionManager | null = null;
let sourceServerManagementService: SourceServerManagementService | null = null;
let sourceServerArtifactPolicy: SourceServerArtifactPolicy = "release-versioned";
const sourceServerDisplayNameById = new Map<string, string>();
let sourceSettingsStateSubscription: IDisposable | null = null;
/** base attachment 上的 worktree router（docs/git/worktree.md §6.1）：本机服务 + 各在线远端设备。 */
let managedWorktreeRouter: ManagedWorktreeRouter | null = null;

/**
 * 在线、且握手声明 managedWorktrees 能力的远端设备的 worktree 服务（docs/git/worktree.md §8.4）。
 * SSH/WSL/Docker 的连接由 Manager 持有，Server 直连由窗口连接表持有；两者都是同一个 Core 的连接。
 */
function listManagedWorktreeSources(): Map<string, IManagedWorktreeService> {
  const sources = new Map<string, IManagedWorktreeService>();
  const add = (sourceServerId: string | undefined, owner: object | undefined) => {
    const service = (owner as IServiceAccessor | undefined)?.managedWorktreeService;
    if (sourceServerId && service && !sources.has(sourceServerId))
      sources.set(sourceServerId, service);
  };
  for (const state of getSourceServerConnectionManager()?.listStates() ?? []) {
    if (state.state !== "online" || !state.sourceServerId) continue;
    add(
      state.sourceServerId,
      getSourceServerConnectionManager()?.getOnlineConnection(state.sourceServerId)?.services,
    );
  }
  for (const connection of windowRemoteConnectionRegistry.listConnections()) {
    if (connection.state !== "online" || !connection.sourceServerId) continue;
    add(
      connection.sourceServerId,
      windowRemoteConnectionRegistry
        .getOnlineSource(connection.sourceServerId)
        ?.capabilities?.physicalOwner?.(),
    );
  }
  return sources;
}

/** Source Server 管理器由 initializeServices 延迟建立；经函数读取避免 TS 把模块级 let 收窄成 null。 */
function getSourceServerConnectionManager(): SourceServerConnectionManager | null {
  return sourceServerConnectionManager;
}
let activeHostApiNetworkTransport: HostApiNetworkTransport | null = null;
// 资源管理器采样只在 main 请求时执行一次，Host 不维护任何周期定时器。
const hostResourceUsageResponder = createHostResourceUsageResponder({
  getAgentService: () => activeServices?.getOptional(IQuinAgentService),
  postMessage: (message) => parentPort?.postMessage(message),
});
let activeSessionRealtimePort: ReturnType<typeof createTaskRealtimeBridgeForHostInit> = null;
let hasDisposedHostResources = false;
let disposeHostResourcesInFlight: Promise<HostShutdownResult> | null = null;

function requireActiveHostApiNetworkTransport(): HostApiNetworkTransport {
  if (!activeHostApiNetworkTransport) {
    // Bug 原因：remote asset 若在 Host 网络策略就绪前回退 global fetch，会绕过设置页显式代理。
    throw new Error("Window Host network transport is not initialized");
  }
  return activeHostApiNetworkTransport;
}

/* eslint-disable no-unused-vars -- 旧的 backend 直连路径保留一轮作回退；Source 托管连接稳定后随 setupRemoteConnection 一起删除。 */
async function resolveDesktopRemoteRuntimeNetwork(
  target: RemoteTarget,
): Promise<RemoteRuntimeNetworkOptions | undefined> {
  if (target.kind !== "wsl") {
    return undefined;
  }
  const settingService = activeServices?.getOptional(ISettingService);
  if (!settingService) {
    return undefined;
  }
  try {
    const settings = await settingService.get();
    return {
      authoritative: true,
      httpProxy: settings.httpProxy,
      noProxy: settings.httpProxyNoProxy,
    };
  } catch {
    // 设置读取失败时保留原有远程连接行为，不让网络增强把 WSL 工作区直接阻断。
    return undefined;
  }
}

async function disposeHostRemoteConnection(connection: HostRemoteConnection): Promise<void> {
  if ("disposeAndWait" in connection) {
    await connection.disposeAndWait({ timeoutMs: 5_000 });
    return;
  }
  connection.dispose();
}

async function createWindowRemoteConnectionHandle(params: {
  target: RemoteTarget;
  remoteAssets: RemoteAssetDirs;
  signal: AbortSignal;
  /** 成员意图：add 会新建/更新入口，retain 只允许复用已有入口。 */
  membershipIntent?: "add" | "retain";
  /** Source 设备需要安装/升级时，是否已获得用户确认。 */
  confirmSourceServerInstall?: boolean;
}): Promise<WindowRemoteConnectionHandle<ServiceCollection, HostRemoteConnectionCapabilities>> {
  if (!activeServices) throw new Error("Local Host services are not initialized.");
  const clientConfigService = activeServices.get(IClientConfigService);
  const localSettingService = activeServices.get(ISettingService);
  const localOnboardingRecordService = activeServices.get(IOnboardingRecordService);
  if (params.signal.aborted) {
    throw new Error("远程连接已取消");
  }
  const closeListeners = new Set<(event: WindowRemoteConnectionCloseEvent) => void>();
  let disposed = false;
  const reconnectListeners = new Set<() => void>();
  /** Source 恢复重试的去重水位：同一 attempt 只向 registry 报一次 close。 */
  let lastNotifiedRecoveryAttempt = 0;
  let managerStateSubscription: { dispose(): void } | undefined;
  let managerConnectionInvalidatedSubscription: { dispose(): void } | undefined;
  let managerReconnectSubscription: { dispose(): void } | undefined;
  let peerServices: ServiceCollection | undefined;
  const topicResourceRelay = createWindowTopicResourceRelay({
    getPeerServices: () => peerServices,
    resolveServices: (scope) => windowRemoteConnectionRegistry.resolveScopedServices(scope),
    getBots: () => activeServices?.getOptional(IBotsService),
  });
  const notifyClose = (event: WindowRemoteConnectionCloseEvent) => {
    topicResourceRelay?.dispose();
    for (const listener of closeListeners) {
      listener(event);
    }
  };
  let connection: HostRemoteConnection;
  /** Source 连接命中的 Connection Profile；直连 server 时为空。 */
  let managedProfile: import("@quin/shared").ConnectionProfile | undefined;
  try {
    if (params.target.kind === "server") {
      // server 直连也必须先过成员关系：设备/入口要在连接成功前落库，才能被数据同步与项目归属看到。
      const admission = await prepareRemoteServerConnection({
        service: activeServices.get(IRemoteProjectService),
        credentials: activeServices.get(ICredentialService),
        target: params.target,
        intent: params.membershipIntent ?? "add",
      });
      params.signal.throwIfAborted();
      connection = await connectServerRemote(admission.target, {
        signal: params.signal,
        fetchImpl: requireActiveHostApiNetworkTransport().fetch,
        commitMembership: admission.commit,
        topicResourceChannel: topicResourceRelay.channel,
        onClose: ({ code, reason }) =>
          notifyClose({ exitCode: code, signal: null, ...(reason ? { error: reason } : {}) }),
      });
    } else {
      // SSH/WSL/Docker 统一经 Source Server 设备目录与连接管理器：连接一旦建立就成为
      // 可被数据同步与项目归属引用的 Source，而不是一次性的 backend 会话。
      const manager = getSourceServerConnectionManager();
      const directory = sourceServerDirectory;
      if (!manager || !directory) throw new Error("Source Server manager 尚未初始化");
      const connected = await connectSourceServerTarget(directory, manager, {
        membershipIntent: params.membershipIntent,
        target: params.target,
        allowInstall: params.confirmSourceServerInstall === true,
        resolveRelease: async (probe, target, options) =>
          await resolveSourceServerReleaseAsset(
            probe,
            params.remoteAssets,
            target,
            { fetch: requireActiveHostApiNetworkTransport().fetch },
            options,
          ),
        context: {
          signal: params.signal,
          onLog: (event) => {
            const progress =
              event.progress == null
                ? ""
                : ` ${(Math.max(0, Math.min(1, event.progress)) * 100).toFixed(1)}%`;
            remoteConnectionProgressContext.report(event.level ?? "info", [
              `[source-server:${event.phase}] ${event.message}${progress}`,
            ]);
          },
        },
      });
      managedProfile = connected.profile;
      connection = {
        serverInfo: connected.connection.serverInfo,
        services: connected.connection.services,
        // manager 才是物理连接 owner；logical handle 关闭不能拆掉可能被其它 workspace 共享的 Source。
        dispose() {},
      } as unknown as HostRemoteConnection;

      // Source 自动恢复：重试只向 registry 报一次 close；重连成功则换代 services 并通知订阅者。
      // 物理连接归 manager，这里只维护 logical handle 看到的服务面。
      const sourceServerId = connected.connection.sourceServerId;
      managerStateSubscription = manager.onDidChangeState((state) => {
        if (state.profileId !== connected.profile.profileId) return;
        if (state.state === "online") {
          lastNotifiedRecoveryAttempt = 0;
          return;
        }
        const closeEvent = createSourceServerRecoveryCloseEvent(state);
        if (!closeEvent) return;
        if (state.state === "retrying" && state.recoveryAttempt === lastNotifiedRecoveryAttempt) {
          return;
        }
        if (state.state === "retrying") {
          lastNotifiedRecoveryAttempt = state.recoveryAttempt ?? lastNotifiedRecoveryAttempt;
        }
        notifyClose(closeEvent);
      });
      managerConnectionInvalidatedSubscription = manager.onDidInvalidateConnection((event) => {
        if (event.sourceServerId !== sourceServerId || disposed) return;
        // 更新/重启远端服务后会由 reconnect 换代；删除当前 Profile 属用户显式断开，不可恢复。
        notifyClose({
          exitCode: null,
          signal: null,
          recoverable: event.reason === "update" || event.reason === "restart",
        });
      });
      managerReconnectSubscription = manager.onDidReconnect((reconnected) => {
        if (reconnected.sourceServerId !== sourceServerId || disposed) return;
        connection = {
          serverInfo: reconnected.serverInfo,
          services: reconnected.services,
          dispose() {},
        } as unknown as HostRemoteConnection;
        services = createServerRemoteWorkspaceServiceCollection({
          clientConfigService,
          connectionServices: reconnected.services,
          virtualProjects: reconnected.serverInfo.capabilities.virtualProjects,
          serverId: reconnected.serverInfo.serverId,
          sourceServices: activeServices ?? undefined,
          decorateProjectService: decorateProjectServiceForWebRemote,
        });
        lastNotifiedRecoveryAttempt = 0;
        for (const listener of reconnectListeners) listener();
      });
    }
  } catch (error) {
    topicResourceRelay?.dispose();
    throw error;
  }

  if (params.signal.aborted) {
    topicResourceRelay?.dispose();
    await disposeHostRemoteConnection(connection);
    throw new Error("远程连接已取消");
  }

  // server / Source 托管两条路径的连接都带握手信息；联合类型（Backend 无 serverInfo）在这里显式收窄。
  const serverConnection = connection as ServerRemoteConnection;
  let services =
    // Source 托管连接（SSH/WSL/Docker）与 server 直连一样：远端已经是完整 Quin Work server，
    // 没有可供本机直接使用的 backend 通道，附件转交由 capabilities 的 factory 走 file transfer。
    params.target.kind === "server" || managedProfile
      ? createServerRemoteWorkspaceServiceCollection({
          clientConfigService,
          connectionServices: connection.services,
          virtualProjects: serverConnection.serverInfo.capabilities.virtualProjects,
          serverId: serverConnection.serverInfo.serverId,
          sourceServices: activeServices ?? undefined,
          decorateProjectService: decorateProjectServiceForWebRemote,
        })
      : (() => {
          const backendConnection = connection as RemoteBackendHostConnection;
          const materializePromptAttachments = async (request: {
            taskId: string;
            traceId: TraceId | string;
            content: string;
            attachments?: QuinPromptAttachment[];
          }) => {
            const result = await materializeRemotePromptAttachments(request, {
              backend: backendConnection.backend,
            });
            return { content: result.content, attachments: result.attachments };
          };
          const promptAttachmentTransferService = createRemotePromptAttachmentTransferService(
            backendConnection.backend,
            {
              onJanitorError: (error) =>
                logger.warn("remote prompt attachment janitor failed", error),
            },
          );
          return createRemoteWorkspaceServiceCollection({
            clientConfigService,
            localOnboardingRecordService,
            connectionServices: backendConnection.services,
            sourceServices: activeServices ?? undefined,
            parentPort,
            createRemotePromptAttachmentSessionService: (service) =>
              createRemotePromptAttachmentSessionService(service, {
                materializePromptAttachments,
              }),
            createRemotePromptAttachmentTaskService: (service) =>
              createRemotePromptAttachmentTaskService(service, {
                materializePromptAttachments,
              }),
            createReportingRemoteQuinTaskService: (service) =>
              createReportingRemoteQuinTaskService(service, {
                taskRealtimePort: activeSessionRealtimePort ?? undefined,
              }),
            promptAttachmentTransferService,
            runtimePreferencesBridge: {
              onError: (error: unknown) =>
                logger.warn("remote runtime preferences bridge failed", error),
            },
          });
        })();

  // 动态工作流用户选择（docs/dynamic-workflow/launch.md「The user's choice」）：desktop-attached remote
  // Host 读不到桌面设置，由这里推送。在 handle 交给 registry 之前 await，任何 workspace 请求都晚于它。
  if (params.target.kind !== "server") {
    const dynamicWorkflowUserMode = await localSettingService
      .get()
      .then((settings) => settings.dynamicWorkflowMode)
      .catch(() => undefined);
    await pushDynamicWorkflowUserModeToRemoteHosts(
      [{ target: params.target, quinAgentService: services.get(IQuinAgentService) }],
      dynamicWorkflowUserMode,
      (error) => logger.warn("remote dynamic workflow user mode push failed", error),
    );
  }

  peerServices = services;
  const remoteMediaPreviewFactory =
    params.target.kind === "server" || !remoteMediaRangePreviewEnabled
      ? undefined
      : (scope: Extract<WindowHostAttachmentScope, { kind: "remote" }>) =>
          createRemoteMediaPreviewProxy({
            fileService: services.get(IFileService),
            logger: {
              debug: (message, metadata) => {
                if (process.env.NODE_ENV !== "production") logger.info(message, metadata);
              },
              warn: (message, metadata) => logger.warn(message, metadata),
            },
            scope,
            requestLimiter: hostRemoteMediaRequestLimiter,
          });
  const resolvedSourceServerId =
    "serverInfo" in connection ? connection.serverInfo.serverId : undefined;
  return {
    // Source 重连会换代 services，registry 必须每次都读到当前值而不是创建时的快照。
    get services() {
      return services;
    },
    capabilities: {
      // backend 通道只属于本机直连的 SSH/WSL/Docker 旧路径；Source 托管连接改由 file transfer 承载。
      ...("backend" in connection ? { browserRecordingUploader: connection.backend } : {}),
      ...(remoteMediaPreviewFactory ? { remoteMediaPreviewFactory } : {}),
      // Source 连接由 manager 持有物理连接，handle 只是 lease；带 sourceServerId 才能被
      // 数据同步与项目归属引用，persistentSourceConnection 让 registry 不做"关闭即拆链"。
      ...(resolvedSourceServerId ? { sourceServerId: resolvedSourceServerId } : {}),
      persistentSourceConnection: true,
      physicalOwner: () => connection.services,
      // 只读发现必须核对握手能力：旧 Server 的兼容项目代理不能替代显式声明。
      get virtualProjects() {
        return "serverInfo" in connection
          ? connection.serverInfo.capabilities.virtualProjects
          : undefined;
      },
      ...(managedProfile
        ? {
            profileId: managedProfile.profileId,
            promptAttachmentTransferFactory: (
              _scope: Extract<WindowHostAttachmentScope, { kind: "remote" }>,
            ) => {
              const manager = getSourceServerConnectionManager();
              if (!manager || !resolvedSourceServerId)
                throw new Error("Source Server is unavailable");
              return createRemotePromptAttachmentTransferService(
                manager.getFileTransfer(resolvedSourceServerId),
                {
                  onJanitorError: (error) =>
                    logger.warn("remote attachment janitor failed", error),
                },
              );
            },
          }
        : {}),
      ...(managedProfile && sourceServerDirectory
        ? {
            // 打开工作区时把 workspace 历史与稳定身份写回设备目录，数据同步/项目归属依赖它。
            bindWorkspaceIdentity: async (input) => {
              input.signal?.throwIfAborted();
              const currentRouteHint = buildRemoteWorkspaceIdentity(
                input.workspacePath,
                params.target,
              );
              const legacyRouteHint = await sourceServerDirectory!.resolveLegacyWorkspaceIdentity({
                profileId: managedProfile!.profileId,
                workspacePath: input.workspacePath,
                fallback: input.legacyRouteHint ?? currentRouteHint,
              });
              input.signal?.throwIfAborted();
              const workspaceIdentity = connection.services.sourceServerWorkspaceService;
              if (!workspaceIdentity) throw new Error("source-server-workspace.service-unavailable");
              await workspaceIdentity.resolveWorkspace({
                workspacePath: input.workspacePath,
                legacyRouteHint,
              });
            },
            recordWorkspaceOpen: async (input) => {
              await sourceServerDirectory!.recordWorkspaceOpen({
                profileId: managedProfile!.profileId,
                sourceServerId: resolvedSourceServerId!,
                ...input,
              });
            },
          }
        : {}),
    },
    onDidClose(listener) {
      closeListeners.add(listener);
      return { dispose: () => closeListeners.delete(listener) };
    },
    onDidReconnect(listener) {
      reconnectListeners.add(listener);
      return { dispose: () => reconnectListeners.delete(listener) };
    },
    async dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      topicResourceRelay?.dispose();
      closeListeners.clear();
      reconnectListeners.clear();
      managerStateSubscription?.dispose();
      managerConnectionInvalidatedSubscription?.dispose();
      managerReconnectSubscription?.dispose();
      await disposeServiceResourcesAndWait(services);
      await disposeHostRemoteConnection(connection);
    },
  };
}

const windowRemoteConnectionRegistry = createWindowRemoteConnectionRegistry<
  ServiceCollection,
  HostRemoteConnectionCapabilities
>({
  connect: (request) => createWindowRemoteConnectionHandle(request),
  createId: randomUUID,
  onConnectionChanged: () => {
    // Server 直连的上线、换代与断开只经这里通知；worktree router 按当前连接重新订阅（§8.4）。
    managedWorktreeRouter?.syncSources();
  },
  prepareWorkspaceIdentity: async (handle, input) => {
    // 连接向导据此显示“打开项目目录”这一步；失败（含超时）时同一步标红。只在连接请求的上下文内上报。
    remoteConnectionProgressContext.report("info", [
      `[source-server:workspace] Preparing ${input.workspacePath}`,
    ]);
    try {
      await prepareRemoteWorkspaceIdentity(
        handle.services.get(IFileService),
        input,
        handle.capabilities?.bindWorkspaceIdentity,
      );
    } catch (error) {
      if (!input.signal?.aborted) {
        remoteConnectionProgressContext.report("error", [
          `[source-server:workspace] ${error instanceof Error ? error.message : String(error)}`,
        ]);
      }
      throw error;
    }
  },
  releaseWorkspace: async (services, context) => {
    await services.get(IQuinTaskService).releaseWorkspacePreparation({
      workspacePath: context.workspacePath,
      ...(context.workspaceIdentity ? { workspaceIdentity: context.workspaceIdentity } : {}),
      provider: "glm",
    });
    logger.info(
      `released WSL workspace runtime, workspaceKey=${context.workspaceIdentity?.trim() || context.workspacePath}`,
    );
  },
  onWorkspaceReleaseError: (context, error) => {
    logger.warn(
      `failed to release WSL workspace runtime, workspaceKey=${context.workspaceIdentity?.trim() || context.workspacePath}`,
      error,
    );
  },
  onSessionClosed: (event) => {
    // logical session 已离线时 attachment 仍持有旧 services/订阅；后续 sessionId
    // 换代只释放 transport，无法按旧 ID 找回这些端口。Host 在失效源头统一关闭所有 clientMode。
    windowHostAttachmentRegistry.detachRemoteSessionAttachments(event.remoteSessionId);
    const session = windowRemoteConnectionRegistry.getSession(event.remoteSessionId);
    if (session?.workspacePath && session.workspaceIdentity) {
      windowHostControllerRuntime.disconnectSource({
        kind: "remote",
        remoteSessionId: event.remoteSessionId,
        workspacePath: session.workspacePath,
        workspaceIdentity: session.workspaceIdentity,
      });
    }
    parentPort?.postMessage({
      type: HostResponseTypes.RemoteWorkspaceClosed,
      remoteSessionId: event.remoteSessionId,
      reason: "connection-closed",
      exitCode: event.exitCode,
      signal: event.signal,
      ...(event.error ? { error: event.error } : {}),
    });
    logWindowHostTopology("remote-connection-closed");
  },
});

// 项目导航与 workspace 绑定的 requestId 账本。用户快速切换项目时同一个 requestId 只允许在途一次，
// 取消必须在绑定真正结束前生效，且每个 requestId 恰好 settle 一次（成功或失败）。
const projectNavigationAbortControllers = new Map<string, AbortController>();
const workspaceBindAbortControllers = new Map<string, AbortController>();
const activeWorkspaceBindRequestIds = new Set<string>();
const cancelledWorkspaceBindRequestIds = new Set<string>();

// 项目树/发送前目录解析的远端身份登记，按物理连接去重（见 createRemoteIdentityRegistrationCache）。
// Registry 路径带 Host 目录的 legacy hint，Manager 路径不带；两者分开缓存，各自的首次登记请求保持不变。
// 工作区打开（prepareWorkspaceIdentity）不走这里，打开时仍按 R3 §9.2 惰性合并旧变体。
const registryProjectIdentityRegistrations = createRemoteIdentityRegistrationCache();
const managerProjectIdentityRegistrations = createRemoteIdentityRegistrationCache();

/**
 * 枚举线路找成员行时使用。地址不能构成成员身份（如 IPv6 主机含 `:`）时返回 null：
 * admission 在写入前已拒绝这类线路，它不拥有任何成员行。
 */
function findRemoteProjectHostIdForTarget(
  target: RemoteTarget,
  sourceServerId?: string,
): string | null {
  return remoteHostIdFromWorkspaceIdentity(
    sourceServerId
      ? buildServerRemoteWorkspaceIdentity({ serverId: sourceServerId, workspacePath: "/" })
      : buildRemoteWorkspaceIdentity("/", target),
  );
}

function remoteProjectHostIdForTarget(target: RemoteTarget, sourceServerId?: string): string {
  const hostId = findRemoteProjectHostIdForTarget(target, sourceServerId);
  if (!hostId) throw new Error("remote-project.invalid-host-identity");
  return hostId;
}

function findRemoteProjectHostIdForProfile(profile: ConnectionProfile): string | null {
  return findRemoteProjectHostIdForTarget(profile.target, profile.sourceServerId);
}

function remoteProjectHostIdForProfile(profile: ConnectionProfile): string {
  return remoteProjectHostIdForTarget(profile.target, profile.sourceServerId);
}

type RemoteProjectConnectionStates = ReadonlyMap<
  string,
  Pick<
    RemoteProjectHost,
    "connectionStatus" | "lastConnectionError" | "lastConnectionStatus" | "upgradeTarget"
  >
>;

/**
 * 成员行只持久化身份；在线/更新状态一律现读连接事实。
 * 连接管理器是当前错误的唯一来源：恢复后不能继续显示旧的持久错误。
 */
async function readRemoteProjectConnectionStates(): Promise<RemoteProjectConnectionStates> {
  const result = new Map<
    string,
    Pick<
      RemoteProjectHost,
      "connectionStatus" | "lastConnectionError" | "lastConnectionStatus" | "upgradeTarget"
    >
  >();
  for (const state of windowRemoteConnectionRegistry.listConnections()) {
    if (state.target.kind !== "server") continue;
    result.set(remoteProjectHostIdForTarget(state.target, state.sourceServerId), {
      connectionStatus:
        state.state === "online"
          ? "online"
          : state.state === "connecting"
            ? "connecting"
            : "offline",
    });
  }
  const directory = sourceServerDirectory;
  const manager = getSourceServerConnectionManager();
  if (!directory || !manager) return result;
  const snapshot = await directory.snapshot();
  for (const state of manager.listStates()) {
    const profile = snapshot.profiles.find((item) => item.profileId === state.profileId);
    if (!profile) continue;
    // Bug 原因：IPv6 等地址的失败线路会留下连接状态，这里曾计算 ID 抛错，整个
    // readDirectory 随之失败。它不拥有成员行，没有可投影的目标。
    const id = findRemoteProjectHostIdForProfile(profile);
    if (!id) continue;
    const value =
      state.state === "online"
        ? "online"
        : ["bootstrapping", "retrying", "updating"].includes(state.state)
          ? "connecting"
          : "offline";
    if (
      result.get(id)?.connectionStatus !== "online" &&
      (result.get(id)?.connectionStatus !== "connecting" || value === "online")
    )
      result.set(id, {
        connectionStatus: value,
        lastConnectionError: state.error,
        lastConnectionStatus: state.state,
        // 桌面端过旧时详情入口据此显示“更新远端”，投影不能丢掉它。
        upgradeTarget: state.upgradeTarget,
      });
  }
  return result;
}

/** 只重连仍保留的成员：URL 走 Registry，其余走 Source Server 管理器的既有连接器。 */
async function connectRemoteProjectHost(host: RemoteProjectHost): Promise<string> {
  if (host.target?.kind === "server") {
    const connected = await windowRemoteConnectionRegistry.connectSource({
      target: host.target,
      remoteAssets: {},
      membershipIntent: "retain",
    });
    return remoteProjectHostIdForTarget(host.target, connected.sourceServerId);
  }
  const management = sourceServerManagementService;
  if (!management) throw new Error("remote-project.connector-unavailable");
  const snapshot = await management.getSnapshot();
  // Bug 原因：IPv6 等地址不能构成成员身份，逐条计算 ID 时会抛错，任意一条这样的线路
  // 都会让所有设备的侧栏重连失败。它不拥有成员行，按“不匹配”处理。
  const profiles = snapshot.profiles.filter(
    (profile) =>
      profile.lifecycleState !== "retired" &&
      findRemoteProjectHostIdForProfile(profile) === host.id,
  );
  const preferred = new Set(snapshot.servers.map((server) => server.preferredProfileId));
  const profile = profiles.find((item) => preferred.has(item.profileId)) ?? profiles[0];
  if (!profile) throw new Error("remote-project.profile-not-found");
  const connected = await management.connectProfile(profile.profileId, { retainedOnly: true });
  const resolved = connected.profiles.find((item) => item.profileId === profile.profileId);
  if (
    !resolved ||
    !connected.states.some(
      (state) => state.profileId === resolved.profileId && state.state === "online",
    )
  )
    throw new Error("project.host-offline");
  return remoteProjectHostIdForProfile(resolved);
}

/**
 * 远端设备当前物理连接的 owner：Registry handle 跨重连换代不换物理连接，Manager 连接以 services 为界。
 * 导航提交前用它确认复用到的仍是同一条物理连接。
 */
function readRemoteConnectionOwner(hostId: string): object | undefined {
  for (const state of windowRemoteConnectionRegistry.listConnections()) {
    if (state.state !== "online") continue;
    if (findRemoteProjectHostIdForTarget(state.target, state.sourceServerId) !== hostId) continue;
    const registered = state.sourceServerId
      ? windowRemoteConnectionRegistry.getOnlineSource(state.sourceServerId)
      : undefined;
    if (registered) return registered.capabilities?.physicalOwner?.() ?? registered.services;
  }
  const manager = getSourceServerConnectionManager();
  for (const state of manager?.listStates() ?? []) {
    if (!state.sourceServerId) continue;
    const hostIdForSource = remoteHostIdFromWorkspaceIdentity(
      buildServerRemoteWorkspaceIdentity({
        serverId: state.sourceServerId,
        workspacePath: "/",
      }),
    );
    if (hostIdForSource !== hostId) continue;
    const connection = manager?.getOnlineConnection(state.sourceServerId);
    if (connection) return connection.services;
  }
  return undefined;
}

/**
 * 远端设备（hostId）当前在线连接的项目服务。
 *
 * 只解析现有连接：不建立新连接，也不启动 Agent。未握到 virtualProjects 能力的旧 Source
 * 需要由 services 侧合成只读单根项目服务，本层暂无该能力，按离线处理。
 */
async function resolveProjectHostService(hostId: string): Promise<IProjectService> {
  const serverId = parseRemoteWorkspaceIdentity(buildRemoteHostWorkspaceIdentity(hostId, "/"))
    ?.sourceServerId;
  const registered = serverId ? windowRemoteConnectionRegistry.getOnlineSource(serverId) : undefined;
  if (registered && serverId) {
    // 连接集合未注册项目服务时不能凭空合成一份，继续尝试 Source Server 管理器路径。
    const projects = registered.services.getOptional(IProjectService);
    if (projects) {
      // Registry handle 跨 Source 重连不换代；必须按物理连接去重，Core 重启后才会重新登记。
      const physicalConnection = registered.capabilities?.physicalOwner?.() ?? registered.services;
      return bindRemoteProjectIdentities(projects, (workspacePath) =>
        registryProjectIdentityRegistrations(physicalConnection, workspacePath, async () => {
          const workspaceIdentity = buildServerRemoteWorkspaceIdentity({
            serverId,
            workspacePath,
          });
          await registered.capabilities?.bindWorkspaceIdentity?.({
            workspacePath,
            stableWorkspaceIdentity: workspaceIdentity,
          });
          return workspaceIdentity;
        }),
      );
    }
  }
  const manager = getSourceServerConnectionManager();
  const source = manager?.listStates().find(
    (state) =>
      state.sourceServerId &&
      remoteHostIdFromWorkspaceIdentity(
        buildServerRemoteWorkspaceIdentity({
          serverId: state.sourceServerId,
          workspacePath: "/",
        }),
      ) === hostId,
  );
  const sourceServerId = source?.sourceServerId;
  const connection = sourceServerId ? manager?.getOnlineConnection(sourceServerId) : undefined;
  if (!connection || !sourceServerId) throw new Error("project.host-offline");
  // 新频道必须以握手能力为准；客户端总能生成 proxy，不能用对象存在性判断旧 Server 支持。
  const projects = connection.serverInfo.capabilities.virtualProjects
    ? connection.services.projectService
    : undefined;
  if (!projects) throw new Error("project.host-offline");
  return bindRemoteProjectIdentities(projects, (workspacePath) =>
    managerProjectIdentityRegistrations(connection.services, workspacePath, async () => {
      await connection.services.sourceServerWorkspaceService?.resolveWorkspace({ workspacePath });
      return buildServerRemoteWorkspaceIdentity({ serverId: sourceServerId, workspacePath });
    }),
  );
}

/**
 * 手机项目树活动桥（`webRemoteProjectTreeActivity`）的宿主实例。
 *
 * 创建顺序有硬约束：桥的 `readRows` / `subscribeRows` 直接读 WindowHostController 的投影行，
 * 所以桥必须晚于 `windowHostControllerRuntime` 创建——投影还没装配时既拿不到行，也订阅不到变化。
 * 反过来 `createWindowHostControllerRuntime` 的 `onProjectDisplayOrder` 回调要转调桥的
 * `setProjectOrder`，因此这里先用可变引用占位、运行时再填上：该回调只由 renderer 真正上报
 * 侧栏顺序时触发，那一刻桥必然已就绪。
 */
let webRemoteProjectTreeActivityBridge:
  | ReturnType<typeof createWebRemoteProjectTreeActivityBridge>
  | undefined;

const windowHostControllerRuntime = createWindowHostControllerRuntime({
  createId: randomUUID,
  onProjectDisplayOrder: (order) => {
    // 桌面侧栏拖动后的实际显示顺序：交给桥投影进手机 readTree，并按需广播 state:projects。
    webRemoteProjectTreeActivityBridge?.setProjectOrder(order);
  },
  onSourceError: (scope, operation, error) => {
    logger.warn(
      `window Controller source ${operation} failed, scope=${scope.kind}, workspaceKey=${scope.workspaceIdentity?.trim() || scope.workspacePath}`,
      error,
    );
  },
  resolveSource: (scope) => {
    const remoteSession = windowRemoteConnectionRegistry.findSessionForWorkspace(scope);
    if (remoteSession?.workspacePath && remoteSession.workspaceIdentity) {
      const controllerScope = {
        kind: "remote" as const,
        remoteSessionId: remoteSession.remoteSessionId,
        workspacePath: remoteSession.workspacePath,
        workspaceIdentity: remoteSession.workspaceIdentity,
      };
      if (remoteSession.sourceAvailability !== "online") {
        return { scope: controllerScope, sourceAvailability: "offline" as const };
      }
      const services = windowRemoteConnectionRegistry.resolveScopedServices(controllerScope);
      return {
        scope: controllerScope,
        taskService: services.get(IQuinTaskService),
        agentService: services.getOptional(IQuinAgentService),
        sourceAvailability: "online" as const,
      };
    }
    // 远程 history scope 未连接或已被移除时，绝不能落回本地 tasks-index。
    if (scope.workspaceIdentity && isRemoteWorkspaceIdentity(scope.workspaceIdentity)) {
      return null;
    }
    const taskService = activeServices?.getOptional(IQuinTaskService);
    if (!taskService) {
      return null;
    }
    return {
      scope: {
        kind: "local" as const,
        workspacePath: scope.workspacePath,
        ...(scope.workspaceIdentity ? { workspaceIdentity: scope.workspaceIdentity } : {}),
      },
      taskService,
      agentService: activeServices?.getOptional(IQuinAgentService),
      sourceAvailability: "online" as const,
    };
  },
});

webRemoteProjectTreeActivityBridge = createWebRemoteProjectTreeActivityBridge({
  // 与桌面侧栏 activity 同源：只读投影行，不触发 source 刷新。
  readRows: () => windowHostControllerRuntime.readTaskRows(),
  subscribeRows: (onChange) => windowHostControllerRuntime.subscribeTaskRows(onChange),
  notifyProjectChange: () => {
    // 复用既有 state:projects 广播：手机收到即重读项目树，与桌面项目变更走同一条链路。
    // 没有手机连接时桥内部不会调用这里，因此不会产生多余广播。
    const broadcastService = activeServices?.getOptional(IBroadcastService);
    if (!broadcastService) return;
    void broadcastService
      .send({ channel: "state:projects", payload: {} })
      .catch((error: unknown) => {
        logger.warn("web remote project tree broadcast failed", error);
      });
  },
});

/**
 * 把手机项目树活动桥挂到远端 workspace 集合的 project 服务上。
 *
 * 只在桥已就绪时装饰；模块初始化期（桥还没创建）或桥缺失时原样返回，
 * 保证连接装配本身不会因为接线顺序而失败。
 */
function decorateProjectServiceForWebRemote(service: IProjectService): IProjectService {
  return webRemoteProjectTreeActivityBridge?.decorate(service) ?? service;
}

type ExposedServicePortHandle = {
  server: IChannelServer & { ready(): void };
  dispose(): void;
};

function createControllerRoutedTaskService(
  base: IQuinTaskService,
  attachmentScope: WindowHostAttachmentScope,
): IQuinTaskService {
  const route = async (
    params: {
      taskId: string;
      workspacePath: string;
      workspaceIdentity?: string;
    },
    mutation:
      | { kind: "pin"; pinned: boolean }
      | { kind: "archive"; archived: boolean }
      | { kind: "delete" }
      | { kind: "mark-read"; expectedUnreadAt?: number }
      | { kind: "mark-unread" },
  ) =>
    windowHostControllerRuntime.service.mutateTask({
      address: await windowHostControllerRuntime.resolveTaskAddress({
        taskId: params.taskId,
        workspacePath: params.workspacePath,
        ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
        attachmentScope,
      }),
      mutation,
    });

  return new Proxy(base, {
    get(target, property, receiver) {
      if (property === "setTaskPinned") {
        return async (params: Parameters<IQuinTaskService["setTaskPinned"]>[0]) => {
          const meta = await route(params, { kind: "pin", pinned: params.pinned });
          if (!meta) throw new Error("pin mutation 后 task 投影缺失");
          return meta;
        };
      }
      if (property === "archiveTask" || property === "unarchiveTask") {
        return async (
          params:
            | Parameters<IQuinTaskService["archiveTask"]>[0]
            | Parameters<IQuinTaskService["unarchiveTask"]>[0],
        ) => {
          const meta = await route(params, {
            kind: "archive",
            archived: property === "archiveTask",
          });
          if (!meta) throw new Error("archive mutation 后 task 投影缺失");
          return meta;
        };
      }
      if (property === "deleteTask") {
        return async (params: Parameters<IQuinTaskService["deleteTask"]>[0]) => {
          await route(params, { kind: "delete" });
        };
      }
      if (property === "deleteArchivedTasks") {
        return async (params: Parameters<IQuinTaskService["deleteArchivedTasks"]>[0]) => {
          if (params.taskIds.length === 0) {
            return { deletedTaskIds: [], skippedTaskIds: [], failedTaskIds: [] };
          }
          return windowHostControllerRuntime.service.deleteArchivedTasks({
            address: await windowHostControllerRuntime.resolveTaskAddress({
              workspacePath: params.workspacePath,
              workspaceIdentity: params.workspaceIdentity,
              taskId: params.taskIds[0]!,
              attachmentScope,
              allowMissingTask: true,
            }),
            taskIds: params.taskIds,
          });
        };
      }
      if (property === "deleteArchivedTask") {
        return async (params: Parameters<IQuinTaskService["deleteArchivedTask"]>[0]) =>
          windowHostControllerRuntime.service.deleteArchivedTask({
            address: await windowHostControllerRuntime.resolveTaskAddress({
              ...params,
              attachmentScope,
              allowMissingTask: true,
            }),
          });
      }
      if (property === "setTaskUnread") {
        return async (params: Parameters<IQuinTaskService["setTaskUnread"]>[0]) => {
          const meta = await route(
            params,
            params.unread
              ? { kind: "mark-unread" }
              : {
                  kind: "mark-read",
                  ...(params.expectedUnreadAt != null
                    ? { expectedUnreadAt: params.expectedUnreadAt }
                    : {}),
                },
          );
          if (!meta) throw new Error("unread mutation 后 task 投影缺失");
          return meta;
        };
      }
      const value = Reflect.get(target, property, receiver) as unknown;
      if (
        typeof value === "function" &&
        [
          "getBotGroupTaskBlockReason",
          "cancelBotGroupInput",
          "submitBotGroupInput",
          "readBotTopicSummaries",
        ].includes(String(property))
      ) {
        return (params: Record<string, unknown>) =>
          value.call(target, bindBotGroupTaskScope(params, attachmentScope));
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

function exposeServicesOnMessagePort(
  port: Electron.MessagePortMain,
  services: ServiceCollection,
  deferInit: boolean,
  clientMode: QuinAgentV4ClientMode = "desktop-continuous",
  attachmentScope: WindowHostAttachmentScope = { kind: "local" },
  capabilities?: HostRemoteConnectionCapabilities,
): ExposedServicePortHandle {
  const wrappedPort = wrapElectronPort(port);
  const protocol = new MessagePortProtocol(wrappedPort);
  // remote 模式延迟发送 Initialize：远程建连需要时间，如果构造时就发 Initialize，
  // renderer 会立即发请求但 channel 还没注册，导致 "Unknown channel" 超时错误。
  // attach 模式复用已就绪服务，必须立即初始化新的 RPC MessagePort。
  logger.info(`creating ChannelServer (deferInit=${deferInit})`);
  const rawServer = new ChannelServer(protocol, "host", 1000, deferInit);
  const loggedServer = new LoggingChannelServer(rawServer, logRpc);
  const server = loggedServer;
  const agentService = services.getOptional(IQuinAgentService);
  const connectionScope = agentService
    ? createQuinAgentConnectionScope(agentService, {
        connectionId: `host-rpc-${randomUUID()}`,
        clientMode,
      })
    : undefined;
  services.register(IWindowControllerService, windowHostControllerRuntime.service);
  const controllerAttachment = windowHostControllerRuntime.createAttachmentService();
  const overrides = new Map<string, unknown>([
    [IWindowControllerService.channelName, controllerAttachment],
  ]);
  // 远端媒体必须按 attachment 的 clientMode 选择数据面：桌面使用 Host loopback Range，手机保持 inline。
  const remoteMediaPreviewProxy =
    attachmentScope.kind === "remote" && clientMode === "desktop-continuous"
      ? capabilities?.remoteMediaPreviewFactory?.(attachmentScope)
      : undefined;
  if (remoteMediaPreviewProxy) {
    overrides.set(IMediaPreviewService.channelName, remoteMediaPreviewProxy.service);
  }
  const taskService = services.getOptional(IQuinTaskService);
  if (taskService) {
    overrides.set(
      IQuinTaskService.channelName,
      createControllerRoutedTaskService(taskService, attachmentScope),
    );
  }
  if (connectionScope) {
    overrides.set(IQuinAgentService.channelName, connectionScope.service);
  }
  const conversationShareService = services.getOptional(IConversationShareService);
  if (conversationShareService) {
    // Share service 若继续持有 raw Agent，会绕过当前 MessagePort 已握手的 trusted carrier，
    // rowsRange 会以 connection untrusted 拒绝。必须复用同一 attachment connection scope。
    overrides.set(
      IConversationShareService.channelName,
      scopeConversationShareServiceForAttachment(
        conversationShareService,
        clientMode,
        connectionScope?.service,
      ),
    );
  }
  // 本地 scope 与桌面 renderer 共用 activeServices，不能把叠加装到集合上（会改变桌面读取面），
  // 只在手机 attachment 这一层用 override 装饰；远端 scope 已在 createServerRemoteWorkspaceServiceCollection
  // 装配时装饰过，这里不重复包。
  if (clientMode !== "desktop-continuous" && attachmentScope.kind === "local") {
    const projectService = services.getOptional(IProjectService);
    const decoratedProjectService = projectService
      ? webRemoteProjectTreeActivityBridge?.decorate(projectService)
      : undefined;
    if (decoratedProjectService) {
      overrides.set(IProjectService.channelName, decoratedProjectService);
    }
  }
  // 手机 attachment 走显式 allowlist（fail-closed）；桌面 attachment 保持完整服务面。
  exposeWindowHostAttachmentServices({
    server,
    services,
    clientMode,
    overrides,
  });
  // 有手机 attachment 期间才订阅投影行：没有手机连接时不订阅、不额外广播，
  // 桌面侧栏行为与接线前完全一致（引用计数与订阅生命周期由桥内部维护）。
  const projectTreeActivityRetention =
    clientMode === "desktop-continuous" ? undefined : webRemoteProjectTreeActivityBridge?.retain();
  let disposed = false;
  let flowUpdateChain = Promise.resolve();
  const forwardFlowState = (state: "saturated" | "drained" | "closed") => {
    if (!connectionScope) return Promise.resolve();
    const update = flowUpdateChain.then(() => connectionScope.setTransportFlowState(state));
    flowUpdateChain = update.catch((error) => {
      logger.warn("failed to forward attachment connection flow state", {
        state,
        message: error instanceof Error ? error.message : String(error),
      });
    });
    return update;
  };
  const flowStateDisposable = protocol.onFlowState((state) => {
    if (disposed) return;
    // MessagePort sideband 已在 protocol 层与 Uint8Array 分流；这里只把 owning scope
    // 的 edge 串行送往 CLI，不能由 control object 指定 connectionId。
    void forwardFlowState(state).catch(() => {});
  });
  const handle: ExposedServicePortHandle = {
    server,
    dispose() {
      if (disposed) return;
      disposed = true;
      // 先释放手机项目树桥的引用计数，最后一条手机 attachment 断开后订阅随之停止。
      projectTreeActivityRetention?.dispose();
      flowStateDisposable.dispose();
      controllerAttachment.dispose();
      void remoteMediaPreviewProxy?.dispose().catch((error: unknown) => {
        logger.warn("failed to dispose remote media preview proxy", error);
      });
      // close 排在所有已接收 SAT/DRN 之后；scope.dispose 自身会再次幂等确保 closed，
      // 但绝不让迟到 saturated 在 close 后复活 CLI pause state。
      void forwardFlowState("closed")
        .catch(() => {})
        .then(() => connectionScope?.dispose());
      rawServer.dispose();
      protocol.disconnect();
    },
  };
  port.once("close", () => handle.dispose());
  logger.info(`service connection ready mode=${clientMode}`);
  return handle;
}

const windowHostAttachmentRegistry = createWindowHostAttachmentRegistry<
  ServiceCollection,
  Electron.MessagePortMain,
  HostRemoteConnectionCapabilities
>({
  resolveScope: (scope: WindowHostAttachmentScope) => {
    if (scope.kind === "local") {
      if (!activeServices) {
        throw new Error("local services 尚未初始化");
      }
      return { services: activeServices, generation: 1 };
    }
    if (scope.kind === "source-settings") {
      const manager = getSourceServerConnectionManager();
      const connection = manager?.getOnlineConnection(scope.sourceServerId);
      const registered = windowRemoteConnectionRegistry.getOnlineSource(scope.sourceServerId);
      const configServices = connection?.services ?? registered?.services;
      if (!configServices) {
        throw new Error(`Source Server is offline: ${scope.sourceServerId}`);
      }
      return {
        // inventory 代理在物理连接上，只在握手声明 managedWorktrees 时存在（serverRemoteConnection.ts）。
        services: createSourceSettingsServiceCollection(
          configServices,
          (
            (registered?.capabilities?.physicalOwner?.() ??
              connection?.services) as IServiceAccessor | undefined
          )?.managedWorktreeInventoryService,
        ),
        generation:
          manager
            ?.listStates()
            .find((state) => state.sourceServerId === scope.sourceServerId)?.updatedAt ?? 1,
      };
    }
    const session = windowRemoteConnectionRegistry.getSession(scope.remoteSessionId);
    if (!session) {
      throw new Error(`未找到远程 logical session，remoteSessionId=${scope.remoteSessionId}`);
    }
    return {
      services: windowRemoteConnectionRegistry.resolveScopedServices(scope),
      generation: session.generation,
      capabilities: windowRemoteConnectionRegistry.resolveScopedCapabilities(scope),
    };
  },
  expose: ({ port, services, clientMode, scope, capabilities }) =>
    exposeServicesOnMessagePort(port, services, false, clientMode, scope, capabilities),
});

function logWindowHostTopology(reason: string): void {
  const stats = windowRemoteConnectionRegistry.getStats();
  logger.info(
    `window Host topology, reason=${reason}, pid=${process.pid}, connections=${stats.connectionCount}, logicalSessions=${stats.logicalSessionCount}, attachments=${windowHostAttachmentRegistry.size()}`,
  );
}

function disposeAttachedServicePorts(): void {
  windowHostAttachmentRegistry.dispose();
}

async function disposeHostResources(reason: string): Promise<HostShutdownResult> {
  databaseStartup?.dispose();
  pendingStartupAttachments.clear();
  if (hasDisposedHostResources) {
    return (
      (await disposeHostResourcesInFlight) ?? {
        exitCode: 0,
        failedPhases: [],
        timedOutPhases: [],
      }
    );
  }
  hasDisposedHostResources = true;
  // 在途的项目导航必须立刻取消：Host 换代后它既不能提交 scope，也不能继续持有目录句柄。
  for (const controller of projectNavigationAbortControllers.values()) controller.abort();
  projectNavigationAbortControllers.clear();

  disposeHostResourcesInFlight = (async () => {
    logger.info(`disposing host resources, reason=${reason}`);

    appControlNavigation.dispose();
    pluginSandboxRegistrationBridge.dispose();
    windowHostExtensions?.dispose();
    windowHostExtensions = null;
    hostNetworkCapture.setCaptureId(null);
    disposeAttachedServicePorts();
    windowHostControllerRuntime.dispose();
    for (const key of Array.from(cronRunSubscriptions.keys())) {
      disposeCronRunSubscription(key);
    }
    cronAutomationRepo.close();
    for (const key of Array.from(offPeakRunSubscriptions.keys())) {
      disposeOffPeakRunSubscription(key);
    }
    disposeOffPeakRuntime();
    offPeakTaskRepo.close();

    if (activeSessionRealtimePort) {
      activeSessionRealtimePort.dispose();
      activeSessionRealtimePort = null;
    }

    const servicesToDispose = activeServices;
    activeServices = null;
    // worktree router 先于远端连接释放：之后的连接变化不再订阅设备。
    managedWorktreeRouter?.dispose();
    managedWorktreeRouter = null;
    // 迁移入口随服务集合一起失效：之后的请求只回 ok=false，不再动文件。
    desktopDataBaseDirMigration = undefined;
    // Registry 是全部远端 connection 的唯一 owner；释放失败不能阻塞本地服务继续收口。
    const shutdownResult = await runHostShutdownPhases(
      [
        {
          name: "remote-registry-dispose",
          run: () => windowRemoteConnectionRegistry.dispose(),
          timeoutMs: 6_000,
        },
        {
          name: "source-server-manager-dispose",
          run: async () => {
            sourceServerConnectionManager?.dispose();
            sourceServerManagementService?.dispose();
            sourceSettingsStateSubscription?.dispose();
            sourceServerConnectionManager = null;
            sourceServerManagementService = null;
            sourceSettingsStateSubscription = null;
            sourceServerDirectory = null;
          },
          timeoutMs: 2_000,
        },
        ...(servicesToDispose
          ? [
              {
                name: "service-dispose",
                run: () => disposeServiceResourcesAndWait(servicesToDispose),
                timeoutMs: 3_500,
              },
            ]
          : []),
      ],
      {
        phaseTimeoutMs: 5_000,
        log: (message, details) => logger.warn(message, details),
      },
    );
    if (shutdownResult.exitCode !== 0) {
      logger.warn("host resource cleanup completed with errors", {
        failedPhases: shutdownResult.failedPhases,
        reason,
        timedOutPhases: shutdownResult.timedOutPhases,
      });
    }
    activeHostApiNetworkTransport = null;
    return shutdownResult;
  })();

  const shutdownResult = await disposeHostResourcesInFlight;
  flushHostE2ECoverage((error) => {
    logger.warn("[e2e-coverage] host coverage flush failed", error);
  });
  return shutdownResult;
}

function disposeHostResourcesBestEffort(reason: string): void {
  if (hasDisposedHostResources) {
    return;
  }
  hasDisposedHostResources = true;

  logger.info(`disposing host resources, reason=${reason}`);
  for (const controller of projectNavigationAbortControllers.values()) controller.abort();
  projectNavigationAbortControllers.clear();
  appControlNavigation.dispose();
  pluginSandboxRegistrationBridge.dispose();
  windowHostExtensions?.dispose();
  windowHostExtensions = null;
  hostNetworkCapture.setCaptureId(null);
  disposeAttachedServicePorts();
  windowHostControllerRuntime.dispose();
  for (const key of Array.from(cronRunSubscriptions.keys())) {
    disposeCronRunSubscription(key);
  }
  cronAutomationRepo.close();
  for (const key of Array.from(offPeakRunSubscriptions.keys())) {
    disposeOffPeakRunSubscription(key);
  }
  disposeOffPeakRuntime();
  offPeakTaskRepo.close();
  void windowRemoteConnectionRegistry.dispose();

  if (activeServices) {
    try {
      disposeServiceResources(activeServices);
    } catch (error) {
      logger.error("failed to dispose local services:", error);
    } finally {
      activeServices = null;
      desktopDataBaseDirMigration = undefined;
      activeHostApiNetworkTransport = null;
    }
  }

  if (activeSessionRealtimePort) {
    activeSessionRealtimePort.dispose();
    activeSessionRealtimePort = null;
  }
}

process.once("SIGTERM", () => {
  credentialCipherBridge.dispose();
  void disposeHostResources("SIGTERM").then(
    (result) => process.exit(result.exitCode),
    () => process.exit(1),
  );
});

process.once("SIGINT", () => {
  credentialCipherBridge.dispose();
  void disposeHostResources("SIGINT").then(
    (result) => process.exit(result.exitCode),
    () => process.exit(1),
  );
});

process.once("disconnect", () => {
  credentialCipherBridge.dispose();
  // parent IPC 消失后不会再有人发送 Dispose；有界清理结束后必须明确退出，避免 Host 常驻。
  void disposeHostResources("disconnect").finally(() => process.exit(1));
});

process.once("exit", () => {
  credentialCipherBridge.dispose();
  disposeHostResourcesBestEffort("exit");
});

let handlingFatalUncaughtException = false;
process.on(
  "uncaughtException",
  createHostUncaughtExceptionHandler({
    onRecovered: (error, origin) => {
      const memoryUsage = process.memoryUsage();
      logger.warn("contained host allocation failure from native TLS callback", {
        arrayBuffers: memoryUsage.arrayBuffers,
        external: memoryUsage.external,
        heapUsed: memoryUsage.heapUsed,
        message: error.message,
        origin,
        rss: memoryUsage.rss,
      });
    },
    onFatal: (error, origin) => {
      if (handlingFatalUncaughtException) {
        process.exit(1);
      }
      handlingFatalUncaughtException = true;
      logger.error(`uncaughtException origin=${origin}:`, error);
      void disposeHostResources(`uncaughtException:${origin}`).finally(() => process.exit(1));
    },
  }),
);

/**
 * 按模型能力（stt / tts / ocr）挑选一个可用的 provider：
 * 需已启用、声明了该能力、有 Base URL；API Key provider 必须填了 Key。
 * 语音识别 / OCR 不再使用旧的「远程 ASR」独立配置，统一从这里解析。
 */
async function resolveLauncherProviderByCapability(
  capability: LauncherMediaCapability,
): Promise<LauncherResolvedProvider | null> {
  const providerSettings = activeServices?.getOptional(IProviderSettingsService);
  if (!providerSettings) return null;
  const view = await providerSettings.getView();
  for (const provider of view.providers) {
    if (!provider.enabled || provider.executable === false) continue;
    const config = provider.effectiveConfig as {
      capabilities?: readonly string[];
      api?: { type?: string; baseUrl?: string | null } | null;
      access?: { type?: string; apiKey?: string | null; entitled?: boolean } | null;
    };
    const declared =
      config.capabilities && config.capabilities.length > 0 ? config.capabilities : ["text"];
    if (!declared.includes(capability)) continue;
    const baseUrl = config.api?.baseUrl?.trim();
    if (!baseUrl) continue;
    if (
      config.access?.type === "api-key" &&
      !(typeof config.access.apiKey === "string" && config.access.apiKey.trim().length > 0)
    ) {
      continue;
    }
    if (config.access?.type === "zhipu-account" && config.access.entitled === false) continue;
    const preferredModel =
      provider.models.find((model) => model.enabled && model.executable) ??
      provider.models.find((model) => model.enabled) ??
      provider.models[0];
    return {
      providerId: provider.providerId,
      baseUrl,
      apiKey: typeof config.access?.apiKey === "string" ? config.access.apiKey : undefined,
      model: preferredModel?.modelId,
      apiType: config.api?.type,
    };
  }
  return null;
}

parentPort.on("message", async (e: Electron.MessageEvent) => {
  // 凭据应答必须先交给桥：非法回复进入通用校验会被整体丢弃，
  // 遗留的等待项会把凭据文件锁一起卡住（超时才是兜底，不该是常态）。
  if (e.data?.type === HostMessageTypes.CredentialCipherResult) {
    const { type: _type, ...reply } = e.data;
    credentialCipherBridge.receive(reply);
    return;
  }
  // 导航回执先交给 bridge 校验并结束等待；进不了 Host 消息联合类型，也不触发初始化分支。
  const navigation = appNavigationResultMessageSchema.safeParse(e.data);
  if (navigation.success) {
    appControlNavigation.receive(navigation.data);
    return;
  }
  // 扩展进程的 L0 控制消息（牵线、状态）走独立 schema，不进入 Host 消息联合类型。
  const extensionControl = mainToExtensionWindowMessageSchema.safeParse(e.data);
  if (extensionControl.success) {
    const extensionPort = e.ports[0];
    windowHostExtensions?.receiveControl(
      extensionControl.data,
      extensionPort
        ? {
            port: wrapElectronPort(extensionPort),
            onClose: (listener) => extensionPort.once("close", listener),
          }
        : undefined,
    );
    return;
  }
  const result = parseHostIncomingMessageEvent(e);
  if (!result.success) {
    logger.error("invalid parentPort message:", formatZodError(result.error));
    return;
  }

  const msg = result.data;
  if (msg.type === HostMessageTypes.NetworkCapture) {
    hostNetworkCapture.setCaptureId(msg.control.captureId);
    return;
  }
  if (msg.type === HostMessageTypes.UpdateDataBaseDir) {
    const response = {
      type: HostResponseTypes.DataBaseDirUpdateResult,
      requestId: msg.requestId,
    } as const;
    const confirmationPort = e.ports[0];
    const services = activeServices;
    if (!services || !desktopDataBaseDirMigration || disposeHostResourcesInFlight) {
      confirmationPort?.close();
      parentPort?.postMessage({ ...response, ok: false });
      return;
    }
    let confirmationClosed = false;
    confirmationPort?.once("close", () => {
      confirmationClosed = true;
    });
    try {
      await desktopDataBaseDirMigration(
        msg.dataBaseDir,
        confirmationPort &&
          (() => {
            // 目标库损坏属于必须用户确认的破坏性操作；确认只在本窗口 Host 与服务集合都仍有效时有效。
            const isCurrent = () =>
              !confirmationClosed && activeServices === services && !disposeHostResourcesInFlight;
            if (!isCurrent()) return Promise.resolve(false);
            return new Promise<boolean>((resolve) => {
              confirmationPort.once("close", () => resolve(false));
              confirmationPort.once("message", ({ data }) => {
                const reply = dataBaseDirRecoveryReplySchema.safeParse(data);
                resolve(
                  isCurrent() &&
                    reply.success &&
                    reply.data.confirmed &&
                    reply.data.requestId === msg.requestId &&
                    reply.data.dataBaseDir === msg.dataBaseDir,
                );
              });
              confirmationPort.start();
              try {
                confirmationPort.postMessage({
                  requestId: msg.requestId,
                  dataBaseDir: msg.dataBaseDir,
                });
              } catch {
                resolve(false);
              }
            });
          }),
      );
    } catch (error) {
      logger.warn(`[data-directory-migration] failed (${msg.requestId})`, error);
      parentPort?.postMessage({
        ...response,
        ok: false,
        errorCode: isDataBaseDirForbiddenWindowsInstallDirError(error)
          ? DATA_BASE_DIR_FORBIDDEN_WINDOWS_INSTALL_DIR_ERROR_CODE
          : getDataBaseDirMigrationErrorCode(error),
      });
      return;
    } finally {
      confirmationPort?.close();
    }
    parentPort?.postMessage({ ...response, ok: true });
    return;
  }
  const port = e.ports[0];
  if (msg.type === HostMessageTypes.DatabaseStartupControl) {
    if (msg.control.action === "snapshot") databaseStartup?.coordinator.publish();
    else if (msg.control.action === "retry")
      void databaseStartup?.coordinator.retry(msg.control.attemptId);
    return;
  }

  if (msg.type === HostMessageTypes.CuaPipFocusChanged) {
    const service = activeServices?.getOptional(ICuaPipSessionService);
    if (service) {
      void service.publishFocus(msg.event);
    } else {
      // 取不到服务时过去静默丢弃，focus-changed 于是从链路上凭空消失
      // （dev 实测 0 条，正式包同期 92 条）。补这条才能把「main 没发」与
      // 「host 收到了但服务没注册」分开。
      logger.warn("[cua-pip-session] focus event dropped: service unavailable");
    }
    return;
  }

  if (msg.type === HostMessageTypes.ResourceUsageSnapshotRequest) {
    void hostResourceUsageResponder.handleRequest(msg);
    return;
  }
  if (msg.type === HostMessageTypes.ResourceUsageSnapshotCancel) {
    hostResourceUsageResponder.cancelRequest(msg.requestId);
    return;
  }

  if (msg.type === HostMessageTypes.ProviderProvisioningLaneResult) {
    hostProviderProvisioningStatus.handleResult(msg);
    return;
  }

  if (msg.type === HostMessageTypes.FeedbackLogArchiveResult) {
    const pending = pendingFeedbackLogArchiveRequests.get(msg.requestId);
    if (!pending) {
      return;
    }
    pendingFeedbackLogArchiveRequests.delete(msg.requestId);
    if (msg.ok && msg.path && typeof msg.size === "number") {
      pending.onProgress?.({ processedBytes: msg.size, totalBytes: msg.size });
      pending.resolve({ path: msg.path, size: msg.size });
      return;
    }
    pending.reject(new Error(msg.error ?? "反馈日志归档创建失败"));
    return;
  }

  if (msg.type === HostMessageTypes.LocalMediaPreviewPathAuthorizeResult) {
    const pending = pendingLocalMediaPreviewPathAuthorizations.get(msg.requestId);
    if (!pending) return;
    pendingLocalMediaPreviewPathAuthorizations.delete(msg.requestId);
    if (msg.ok && msg.path) {
      logger.info("local media preview path authorization OK");
      pending.resolve(msg.path);
    } else {
      pending.reject(new Error(msg.error ?? "本地视频预览路径授权失败"));
    }
    return;
  }

  if (msg.type === HostMessageTypes.PluginSandboxRegisterResult) {
    pluginSandboxRegistrationBridge.accept(msg);
    return;
  }

  if (msg.type === HostMessageTypes.CronRun) {
    if (databaseStartup?.coordinator.snapshot.phase !== "ready") {
      parentPort.postMessage({
        type: HostResponseTypes.CronRunResult,
        runId: msg.runId,
        ok: false,
        error: "Local database startup is not ready",
        failureKind: "transient",
      });
      return;
    }
    void (async () => {
      try {
        const dispatchResult = await dispatchCronRun({
          ...msg,
          mode: msg.mode as QuinTaskMode | undefined,
        });
        parentPort.postMessage({
          type: HostResponseTypes.CronRunResult,
          runId: msg.runId,
          ok: true,
          ...dispatchResult,
        });
      } catch (error) {
        parentPort.postMessage({
          type: HostResponseTypes.CronRunResult,
          runId: msg.runId,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
          failureKind: "transient",
        });
      }
    })();
    return;
  }

  if (msg.type === HostMessageTypes.OffPeakRun) {
    if (databaseStartup?.coordinator.snapshot.phase !== "ready") {
      parentPort.postMessage({
        type: HostResponseTypes.OffPeakRunResult,
        offPeakTaskId: msg.offPeakTaskId,
        ok: false,
        error: "Local database startup is not ready",
        failureKind: "transient",
      });
      return;
    }
    void (async () => {
      try {
        const dispatchResult = await dispatchOffPeakRun(msg);
        parentPort.postMessage({
          type: HostResponseTypes.OffPeakRunResult,
          offPeakTaskId: msg.offPeakTaskId,
          ok: true,
          ...dispatchResult,
        });
      } catch (error) {
        parentPort.postMessage({
          type: HostResponseTypes.OffPeakRunResult,
          offPeakTaskId: msg.offPeakTaskId,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
          // 确定性模型/凭证配置错误重试不会自愈；交给 scheduler 转 failed，
          // 未知及生命周期错误仍按 transient 保持原退避语义。
          failureKind: error instanceof OffPeakPermanentDispatchError ? "permanent" : "transient",
        });
      }
    })();
    return;
  }

  if (msg.type === HostMessageTypes.BrowserExecuteResult) {
    // main 的 WebContentsView+CDP 执行完 browser 命令，按 requestId 关联回 bridge 的 pending。
    void browserControlMainBridge.handleResult({
      requestId: msg.requestId,
      result: msg.result,
    });
    return;
  }

  if (msg.type === HostMessageTypes.BrowserExtensionBackendsChanged) {
    browserExtensionBackends = msg.browsers;
    return;
  }

  if (msg.type === HostMessageTypes.Dispose) {
    credentialCipherBridge.dispose();
    // main 进程通知清理（窗口关闭 / app 退出时）
    // 这里必须等待统一资源清理完成（含异步收尾写回），再让进程退出；main 侧仍有强杀 timer 兜底。
    const result = await disposeHostResources("parent dispose");
    process.exit(result.exitCode);
    return;
  }

  if (msg.type === HostMessageTypes.Broadcast) {
    return;
  }

  if (msg.type === HostMessageTypes.SessionMessageDeliver) {
    const quinTaskService = activeServices?.getOptional(IQuinTaskService);
    if (!quinTaskService) {
      parentPort.postMessage({
        type: HostResponseTypes.SessionMessageDeliverResult,
        result: {
          error: "Quin task service is not initialized.",
          messageId: msg.request.messageId,
          requestId: msg.request.requestId,
          sessionId: msg.request.fromSessionId,
          status: "failed",
        },
      });
      return;
    }

    void quinTaskService
      .deliverSessionMessage(msg.request)
      .then((deliveryResult) => {
        parentPort.postMessage({
          type: HostResponseTypes.SessionMessageDeliverResult,
          result: deliveryResult,
        });
      })
      .catch((error) => {
        parentPort.postMessage({
          type: HostResponseTypes.SessionMessageDeliverResult,
          result: {
            error: error instanceof Error ? error.message : String(error),
            messageId: msg.request.messageId,
            requestId: msg.request.requestId,
            sessionId: msg.request.fromSessionId,
            status: "failed",
          },
        });
      });
    return;
  }

  if (msg.type === HostMessageTypes.SessionMessageDeliveryResult) {
    const quinTaskService = activeServices?.getOptional(IQuinTaskService);
    if (!quinTaskService) {
      logger.warn("session message delivery result received before Quin task service initialized");
      return;
    }
    void quinTaskService.sendSessionMessageDeliveryResult(msg.result).catch((error) => {
      logger.warn("failed to forward session message delivery result:", error);
    });
    return;
  }

  if (msg.type === HostMessageTypes.ProviderProvisioningExecute) {
    const session = windowRemoteConnectionRegistry.getSession(msg.remoteSessionId);
    if (
      !session ||
      !session.workspaceIdentity ||
      buildRemoteEnvironmentKey(session.target) !== msg.environmentKey
    ) {
      parentPort.postMessage({
        type: HostResponseTypes.ProviderProvisioningExecutionResult,
        requestId: msg.requestId,
        environmentKey: msg.environmentKey,
        status: "failed",
        error: "Remote Environment registration 已失效",
        errorCode: "session-unavailable",
      });
      return;
    }
    const scope = {
      kind: "remote",
      remoteSessionId: session.remoteSessionId,
      workspacePath: session.workspacePath ?? "/",
      workspaceIdentity: session.workspaceIdentity,
    } as const;
    void Promise.resolve()
      .then(() =>
        (() => {
          const provisioningService = getRemoteProviderProvisioningExecutor(
            windowRemoteConnectionRegistry.resolveScopedServices(scope),
          );
          if (!provisioningService) {
            throw new Error("Remote Environment 不支持 Provider Provisioning");
          }
          return provisioningService.syncLocalToRemote();
        })(),
      )
      .then((result) => {
        parentPort.postMessage({
          type: HostResponseTypes.ProviderProvisioningExecutionResult,
          requestId: msg.requestId,
          environmentKey: msg.environmentKey,
          status: result.status,
          ...(result.errorMessage ? { error: result.errorMessage } : {}),
          ...(result.errorCode ? { errorCode: result.errorCode } : {}),
        });
      })
      .catch((error: unknown) => {
        parentPort.postMessage({
          type: HostResponseTypes.ProviderProvisioningExecutionResult,
          requestId: msg.requestId,
          environmentKey: msg.environmentKey,
          status: "failed",
          error: error instanceof Error ? error.message : String(error),
          errorCode: "host-execution-failed",
        });
      });
    return;
  }

  if (msg.type === HostMessageTypes.PrepareProjectWorkspace) {
    // 重复 requestId 是用户快速切换项目时最常见的重入形态：直接拒绝，不能并行准备两份目录。
    if (projectNavigationAbortControllers.has(msg.requestId)) {
      parentPort.postMessage({
        type: HostResponseTypes.ProjectWorkspacePrepared,
        requestId: msg.requestId,
        result: { ok: false, error: "项目导航 requestId 重复" },
      });
      return;
    }
    const controller = new AbortController();
    projectNavigationAbortControllers.set(msg.requestId, controller);
    try {
      const services = activeServices;
      if (!services || hasDisposedHostResources) throw new Error("Window Host is unavailable");
      // 目录准备可能跨越服务换代；提交前必须确认仍在同一个 Host、且本次请求没有被取消。
      const assertHost = () => {
        controller.signal.throwIfAborted();
        if (activeServices !== services || hasDisposedHostResources)
          throw new Error("Window Host changed during project navigation");
      };
      const navigation = createProjectWorkspaceNavigation({
        // 远端 hostId 的目录决策由装配器注入的 resolveHost 路由（见 createLocalServices 的
        // resolveProjectHostService），这里直接用集合里的项目服务，不再包一层同源副本。
        projectService: services.get(IProjectService),
        remoteProjectService: services.get(IRemoteProjectService),
        readConnectionOwner: (hostId) => readRemoteConnectionOwner(hostId),
        openRemoteWorkspace: async ({ host, directories, owner, assertCurrent }) => {
          assertHost();
          const serverId = parseRemoteWorkspaceIdentity(
            buildRemoteHostWorkspaceIdentity(host.id, directories.workspacePath),
          )?.sourceServerId;
          if (!serverId || !host.target) throw new Error("project.host-offline");
          // 对 Manager-only Source 仅登记现有连接的 wrapper；URL Source 必须已经在 Registry 在线。
          const registered = await windowRemoteConnectionRegistry.connectSource({
            target: host.target,
            remoteAssets: {},
            membershipIntent: "retain",
            existingSourceServerId: serverId,
          });
          assertHost();
          // 物理连接已换代时不能把这次导航提交到旧 owner 的 scope 上。
          if (
            (registered.handle.capabilities?.physicalOwner?.() ?? registered.handle.services) !==
            owner
          )
            throw new Error("project.navigation-stale");
          return windowRemoteConnectionRegistry.openWorkspaceOnSource({
            requestId: msg.requestId,
            sourceServerId: serverId,
            workspacePath: directories.workspacePath,
            workspaceIdentity: directories.workspaceIdentity,
            workspacePurpose: directories.projectId ? "project" : "conversation",
            assertCurrent: async () => {
              assertHost();
              await assertCurrent();
              assertHost();
            },
          });
        },
      });
      const value = await navigation.prepare({
        projectId: msg.projectId,
        hostId: msg.hostId,
        draftId: msg.draftId,
        reuseDraft: msg.reuseDraft,
        ...(msg.task ? { task: msg.task } : {}),
      });
      assertHost();
      parentPort.postMessage({
        type: HostResponseTypes.ProjectWorkspacePrepared,
        requestId: msg.requestId,
        result: { ok: true, value },
      });
    } catch (error) {
      parentPort.postMessage({
        type: HostResponseTypes.ProjectWorkspacePrepared,
        requestId: msg.requestId,
        result: { ok: false, error: error instanceof Error ? error.message : String(error) },
      });
    } finally {
      // 只清理自己那一格：同一 requestId 已被新请求复用时不能误删别人的控制器。
      if (projectNavigationAbortControllers.get(msg.requestId) === controller)
        projectNavigationAbortControllers.delete(msg.requestId);
    }
    return;
  }

  if (msg.type === HostMessageTypes.ConnectRemoteWorkspace) {
    const workspacePath =
      msg.workspacePath ??
      (msg.target.kind === "server" ? msg.target.workspacePath?.trim() || "/" : "/");
    const workspaceIdentity =
      msg.workspaceIdentity ?? buildRemoteWorkspaceIdentity(workspacePath, msg.target);
    logger.info(
      `connecting window-scoped remote source, requestId=${msg.requestId}, target=${formatRemoteTargetForLog(msg.target)}`,
    );
    void remoteConnectionProgressContext
      .run(msg.requestId, () =>
        windowRemoteConnectionRegistry.connect({
          requestId: msg.requestId,
          target: msg.target,
          remoteAssets: msg.remoteAssets,
          workspacePath,
          workspaceIdentity,
        }),
      )
      .then(async (descriptor) => {
        const replacedOfflineSessions = windowRemoteConnectionRegistry
          .listSessions()
          .filter(
            (session) =>
              session.remoteSessionId !== descriptor.remoteSessionId &&
              session.state === "disconnected" &&
              session.workspacePath === descriptor.workspacePath &&
              session.workspaceIdentity === descriptor.workspaceIdentity,
          );
        for (const replaced of replacedOfflineSessions) {
          if (replaced.workspacePath && replaced.workspaceIdentity) {
            const previousScope = {
              kind: "remote",
              remoteSessionId: replaced.remoteSessionId,
              workspacePath: replaced.workspacePath,
              workspaceIdentity: replaced.workspaceIdentity,
            } as const;
            const nextScope = {
              kind: "remote",
              remoteSessionId: descriptor.remoteSessionId,
              workspacePath: replaced.workspacePath,
              workspaceIdentity: replaced.workspaceIdentity,
            } as const;
            try {
              const services = windowRemoteConnectionRegistry.resolveScopedServices(nextScope);
              await windowHostControllerRuntime.replaceDisconnectedSource(previousScope, {
                scope: nextScope,
                taskService: services.get(IQuinTaskService),
                sourceAvailability: "online",
              });
            } catch (error) {
              // source 已连接但 task-index 暂时不可读时不能回滚 transport，也不能删除上一代
              // 离线可信投影。Controller 会保留 pending replacement，后续 query 成功后原子替换。
              logger.warn("failed to atomically replace disconnected Controller source", error);
            }
          }
          windowHostAttachmentRegistry.detachRemoteSessionAttachments(replaced.remoteSessionId);
          await windowRemoteConnectionRegistry.disposeSession(replaced.remoteSessionId);
          // 重连替换后旧 remoteSessionId 已不再可 attachment；同步清理 Main 的端口请求关联，
          // 但不向 Renderer 伪报一次新的 transport failure。
          parentPort.postMessage({
            type: HostResponseTypes.RemoteWorkspaceClosed,
            remoteSessionId: replaced.remoteSessionId,
            reason: "disposed",
          });
        }
        parentPort.postMessage({
          type: HostResponseTypes.RemoteWorkspaceConnected,
          requestId: msg.requestId,
          descriptor,
        });
        logWindowHostTopology("remote-connected");
      })
      .catch((error) => {
        parentPort.postMessage({
          type: HostResponseTypes.RemoteWorkspaceConnectFailed,
          requestId: msg.requestId,
          error: error instanceof Error ? error.message : String(error),
        });
      });
    return;
  }

  if (msg.type === HostMessageTypes.CancelRemoteWorkspaceConnect) {
    projectNavigationAbortControllers.get(msg.requestId)?.abort();
    windowRemoteConnectionRegistry.cancelConnect(msg.requestId);
    return;
  }

  if (msg.type === HostMessageTypes.CancelRemoteWorkspaceBind) {
    cancelledWorkspaceBindRequestIds.add(msg.requestId);
    workspaceBindAbortControllers.get(msg.requestId)?.abort();
    // Bug 原因：bind 可能 join 到已有 Source logical session；取消一个选择目录请求不代表
    // 该 session 的其他 attachment/owner 都已释放。这里只取消 request，不再连坐 dispose。
    if (!activeWorkspaceBindRequestIds.has(msg.requestId)) {
      parentPort.postMessage({
        type: HostResponseTypes.RemoteWorkspaceContextBindFailed,
        requestId: msg.requestId,
        error: "Remote workspace bind was canceled",
        reasonCode: REMOTE_BIND_CANCELED_ERROR_CODE,
        retryable: false,
      });
      cancelledWorkspaceBindRequestIds.delete(msg.requestId);
      workspaceBindAbortControllers.delete(msg.requestId);
    }
    return;
  }

  if (msg.type === HostMessageTypes.BindRemoteWorkspaceContext) {
    const failBind = (error: unknown) => {
      const normalized =
        error instanceof Error ? error : new Error(String(error ?? "Remote workspace bind failed"));
      const code = (normalized as { code?: unknown }).code;
      const retryable = (normalized as { retryable?: unknown }).retryable;
      parentPort.postMessage({
        type: HostResponseTypes.RemoteWorkspaceContextBindFailed,
        requestId: msg.requestId,
        error: normalized.message,
        ...(typeof code === "string" ? { reasonCode: code } : {}),
        ...(typeof retryable === "boolean" ? { retryable } : {}),
      });
      activeWorkspaceBindRequestIds.delete(msg.requestId);
      cancelledWorkspaceBindRequestIds.delete(msg.requestId);
      workspaceBindAbortControllers.delete(msg.requestId);
    };
    activeWorkspaceBindRequestIds.add(msg.requestId);
    const bindAbortController = new AbortController();
    workspaceBindAbortControllers.set(msg.requestId, bindAbortController);
    // 取消可能先于绑定到达（目录选择框关闭得比 RPC 快）：补回一次失败，避免 main 永远等 ACK。
    if (cancelledWorkspaceBindRequestIds.has(msg.requestId)) {
      bindAbortController.abort();
      failBind(
        Object.assign(new Error("Remote workspace bind was canceled"), {
          code: REMOTE_BIND_CANCELED_ERROR_CODE,
          retryable: false,
        }),
      );
      return;
    }
    const previous = windowRemoteConnectionRegistry.getSession(msg.remoteSessionId);
    let workspaceReady: Promise<void>;
    try {
      workspaceReady = windowRemoteConnectionRegistry.bindWorkspaceContext({
        remoteSessionId: msg.remoteSessionId,
        workspacePath: msg.workspacePath,
        workspaceIdentity: msg.workspaceIdentity,
        ...(msg.workspacePurpose ? { workspacePurpose: msg.workspacePurpose } : {}),
        ...(msg.legacyRouteHint ? { legacyWorkspaceIdentity: msg.legacyRouteHint } : {}),
        signal: bindAbortController.signal,
      });
    } catch (error) {
      logger.warn(
        `failed to bind remote workspace context, remoteSessionId=${msg.remoteSessionId}`,
        error,
      );
      failBind(error);
      return;
    }
    const current = windowRemoteConnectionRegistry.getSession(msg.remoteSessionId);
    if (current) {
      // scope generation 换代后，旧 Renderer/手机 attachment 不得继续持有远端 IO facade。
      windowHostAttachmentRegistry.detachStaleRemoteSessionAttachments(
        msg.remoteSessionId,
        current.generation,
      );
    }
    void workspaceReady
      .then(async () => {
        if (cancelledWorkspaceBindRequestIds.has(msg.requestId)) {
          throw Object.assign(new Error("Remote workspace bind was canceled"), {
            code: REMOTE_BIND_CANCELED_ERROR_CODE,
            retryable: false,
          });
        }
        const currentSession = windowRemoteConnectionRegistry.getSession(msg.remoteSessionId);
        if (!currentSession?.workspaceIdentity) {
          // Bug 原因：bind 完成前 logical session 可能被并发释放；旧实现直接 return，Main
          // 永远收不到 ACK。抛入统一失败链，确保每个 requestId 恰好 settle 一次。
          throw Object.assign(
            new Error(`远程 workspace bind 完成时 session 已失效: ${msg.remoteSessionId}`),
            {
              code: REMOTE_WORKSPACE_BIND_SESSION_MISSING_ERROR_CODE,
              retryable: true,
            },
          );
        }
        const scope = {
          kind: "remote" as const,
          ...(currentSession.sourceServerId
            ? { sourceServerId: currentSession.sourceServerId }
            : {}),
          remoteSessionId: msg.remoteSessionId,
          workspacePath: msg.workspacePath,
          workspaceIdentity: currentSession.workspaceIdentity,
        };
        // 最近打开记录只属于远端一侧；能力缺席（非 Source 直连）时静默跳过。
        await windowRemoteConnectionRegistry
          .resolveScopedCapabilities(scope)
          ?.recordWorkspaceOpen?.({
            workspacePath: msg.workspacePath,
            workspaceIdentity: currentSession.workspaceIdentity,
            ...(msg.workspacePurpose ? { workspacePurpose: msg.workspacePurpose } : {}),
            ...(msg.legacyRouteHint ? { legacyWorkspaceIdentity: msg.legacyRouteHint } : {}),
            signal: bindAbortController.signal,
          });
        if (cancelledWorkspaceBindRequestIds.has(msg.requestId)) {
          throw Object.assign(new Error("Remote workspace bind was canceled"), {
            code: REMOTE_BIND_CANCELED_ERROR_CODE,
            retryable: false,
          });
        }
        if (previous?.workspacePath && previous.workspaceIdentity) {
          windowHostControllerRuntime.removeSource({
            kind: "remote",
            ...(previous.sourceServerId ? { sourceServerId: previous.sourceServerId } : {}),
            remoteSessionId: msg.remoteSessionId,
            workspacePath: previous.workspacePath,
            workspaceIdentity: previous.workspaceIdentity,
          });
        }
        parentPort.postMessage({
          type: HostResponseTypes.RemoteWorkspaceContextBound,
          requestId: msg.requestId,
          // 权威作用域：Host 已按 Source 身份归一过 path/identity，Renderer 必须用这份值落 tab，
          // 否则本地重算的 legacy identity 会与 stable tab 分裂出第二个 tab。
          workspacePath: currentSession.workspacePath ?? msg.workspacePath,
          workspaceIdentity: currentSession.workspaceIdentity,
          // Bug 原因：首次从旧 route tab 打开 Source workspace 时，Renderer 只拿到 stable
          // identity 会误认为没有旧 tab，随后 addTab 产生第二个 workspace。把本次 bind
          // 使用的旧 route 作为一次性 tab rekey 提示返回；它不是任务路由身份，手机端忽略。
          ...(msg.legacyRouteHint && msg.legacyRouteHint !== currentSession.workspaceIdentity
            ? { previousWorkspaceIdentity: msg.legacyRouteHint }
            : {}),
        });
        logger.info(
          `bound remote workspace context, remoteSessionId=${msg.remoteSessionId}, workspacePath=${msg.workspacePath}`,
        );
        activeWorkspaceBindRequestIds.delete(msg.requestId);
        cancelledWorkspaceBindRequestIds.delete(msg.requestId);
        workspaceBindAbortControllers.delete(msg.requestId);
      })
      .catch((error: unknown) => {
        logger.warn(
          `failed to prepare bound remote workspace, remoteSessionId=${msg.remoteSessionId}`,
          error,
        );
        // 取消后仍可能从 transport 收到别的失败；对外统一成取消，避免 Renderer 报错。
        failBind(
          cancelledWorkspaceBindRequestIds.has(msg.requestId)
            ? Object.assign(new Error("Remote workspace bind was canceled"), {
                code: REMOTE_BIND_CANCELED_ERROR_CODE,
                retryable: false,
              })
            : error,
        );
      });
    return;
  }

  if (msg.type === HostMessageTypes.DisposeRemoteWorkspaceSession) {
    const disposedSession = windowRemoteConnectionRegistry.getSession(msg.remoteSessionId);
    windowHostAttachmentRegistry.detachRemoteSessionAttachments(msg.remoteSessionId);
    void windowRemoteConnectionRegistry
      .disposeSession(msg.remoteSessionId)
      .then(() => {
        if (disposedSession?.workspacePath && disposedSession.workspaceIdentity) {
          windowHostControllerRuntime.removeSource({
            kind: "remote",
            remoteSessionId: msg.remoteSessionId,
            workspacePath: disposedSession.workspacePath,
            workspaceIdentity: disposedSession.workspaceIdentity,
          });
        }
        parentPort.postMessage({
          type: HostResponseTypes.RemoteWorkspaceClosed,
          remoteSessionId: msg.remoteSessionId,
          reason: "disposed",
        });
        logWindowHostTopology("remote-session-disposed");
      })
      .catch((error) => {
        logger.warn(
          `failed to dispose remote logical session, remoteSessionId=${msg.remoteSessionId}`,
          error,
        );
      });
    return;
  }

  if (
    msg.type === HostMessageTypes.BotRemoteWorkspaceReconnectResult ||
    msg.type === HostMessageTypes.BotRemoteWorkspaceConnectionStatusResult ||
    msg.type === HostMessageTypes.BotRemoteWorkspaceRuntimePort
  ) {
    // Bugfix: Bot bridge 也监听 parentPort，main 回传的 runtime MessagePort 是给 Bot 作为
    // 远端 RPC client 使用的。host 入口必须跳过这些控制消息，避免误把同一个端口注册成 ChannelServer。
    return;
  }

  if (msg.type === HostMessageTypes.AttachServicePort) {
    if (!port) {
      logger.error("attach-service-port message missing MessagePort");
      return;
    }
    if (msg.scope.kind === "local" && databaseStartup?.coordinator.snapshot.phase !== "ready") {
      // 刷新/手机 attachment 复用同一 Host，等待现有准备，不启动第二个执行者。
      pendingStartupAttachments.set(msg.attachmentId, () => {
        windowHostAttachmentRegistry.attach({ ...msg, port });
      });
      port.once("close", () => pendingStartupAttachments.delete(msg.attachmentId));
      return;
    }
    try {
      if (msg.scope.kind === "remote") {
        // Bind 与 Attach 共用 parentPort，但 WSL 上一代 workspace release 可能仍在途。
        // 持有已转移 port 等待 Host 内 generation barrier，避免新 attachment 踩过旧 runtime 清理。
        await windowRemoteConnectionRegistry.waitForScopedServices(msg.scope);
      }
      windowHostAttachmentRegistry.attach({
        requestId: msg.requestId,
        attachmentId: msg.attachmentId,
        clientMode: msg.clientMode,
        scope: msg.scope,
        port,
      });
      logger.info(
        `attached scoped service port, attachmentId=${msg.attachmentId}, scope=${msg.scope.kind}, clientMode=${msg.clientMode}`,
      );
      logWindowHostTopology("attachment-added");
    } catch (error) {
      // 跨 logical session 或旧 identity 的 port 若继续暴露，会把远端请求路由到错误 source。
      // scope 校验失败必须关闭已转移端口并明确记录，禁止回退 active local services。
      rejectUnavailableAttachedServicePort(port, false);
      logger.warn(`failed to attach scoped service port, attachmentId=${msg.attachmentId}`, error);
    }
    return;
  }

  if (msg.type === HostMessageTypes.DetachServicePort) {
    pendingStartupAttachments.delete(msg.attachmentId);
    windowHostAttachmentRegistry.detach(msg.attachmentId);
    logger.info(`detached service port, attachmentId=${msg.attachmentId}`);
    logWindowHostTopology("attachment-removed");
    return;
  }

  // 回复语言是 Host 级内存值：InitLocal 给初值，后续由 Main 推送变化（不读 setting.json）。
  if (msg.type === HostMessageTypes.InitLocal) {
    replyLanguage = msg.replyLanguage ?? null;
  }
  if (msg.type === HostMessageTypes.ReplyLanguageChanged) {
    replyLanguage = msg.replyLanguage;
    return;
  }

  if (msg.type === HostMessageTypes.LauncherListSlashCommands) {
    const requestId = msg.requestId;
    void (async () => {
      try {
        const taskService = activeServices?.getOptional(IQuinTaskService);
        if (!taskService) {
          parentPort.postMessage({
            type: HostResponseTypes.LauncherListSlashCommandsResult,
            requestId,
            ok: false,
            error: "Quin 任务服务尚未初始化",
          });
          return;
        }
        type CommandList = Array<{ name: string; description: string; inputHint?: string }>;
        const commands = await new Promise<CommandList>((resolve) => {
          let settled = false;
          let timer: NodeJS.Timeout | undefined;
          let dispose: (() => void) | undefined;
          const finish = (list: CommandList) => {
            if (settled) return;
            settled = true;
            if (timer) clearTimeout(timer);
            try {
              dispose?.();
            } catch {
              // 订阅退订失败不影响结果。
            }
            resolve(list);
          };
          timer = setTimeout(() => finish([]), 2_500);
          try {
            const subscription = taskService.onDynamicWorkspaceEvent({
              workspacePath: msg.workspacePath,
              ...(msg.workspaceIdentity ? { workspaceIdentity: msg.workspaceIdentity } : {}),
            });
            const disposable = subscription((event) => {
              if (event.type !== "workspace_slash_commands_update") return;
              if (event.workspacePath !== msg.workspacePath) return;
              finish(
                event.commands.map((command) => ({
                  name: command.name,
                  description: command.description ?? "",
                  ...(command.inputHint ? { inputHint: command.inputHint } : {}),
                })),
              );
            });
            dispose = () => disposable.dispose();
          } catch {
            finish([]);
          }
        });
        parentPort.postMessage({
          type: HostResponseTypes.LauncherListSlashCommandsResult,
          requestId,
          ok: true,
          commands,
        });
      } catch (error) {
        parentPort.postMessage({
          type: HostResponseTypes.LauncherListSlashCommandsResult,
          requestId,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    })();
    return;
  }

  if (msg.type === HostMessageTypes.LauncherSubmitTask) {
    const requestId = msg.requestId;
    void (async () => {
      try {
        if (databaseStartup?.coordinator.snapshot.phase !== "ready") {
          parentPort.postMessage({
            type: HostResponseTypes.LauncherSubmitTaskResult,
            requestId,
            ok: false,
            error: "本地数据库尚未就绪，请稍后重试",
            errorCode: "db-not-ready",
          });
          return;
        }
        const targetServices = resolveAutomationTargetServices({
          workspacePath: msg.workspacePath,
          ...(msg.workspaceIdentity ? { workspaceIdentity: msg.workspaceIdentity } : {}),
        });
        const result = await handleLauncherSubmitTask(msg, {
          taskService: targetServices.getOptional(IQuinTaskService),
        });
        parentPort.postMessage({
          type: HostResponseTypes.LauncherSubmitTaskResult,
          requestId,
          ...result,
        });
      } catch (error) {
        parentPort.postMessage({
          type: HostResponseTypes.LauncherSubmitTaskResult,
          requestId,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
          errorCode: "submit-failed",
        });
      }
    })();
    return;
  }

  if (msg.type === HostMessageTypes.LauncherTranscribeVoice) {
    const requestId = msg.requestId;
    void (async () => {
      try {
        const result = await handleLauncherTranscribeVoice(msg, {
          getSettings: async () =>
            (await activeServices?.getOptional(ISettingService)?.get()) ?? undefined,
          loadCredential: async (key) =>
            (await activeServices?.getOptional(ICredentialService)?.load(key)) ?? null,
          resolveProviderByCapability: resolveLauncherProviderByCapability,
        });
        parentPort.postMessage({
          type: HostResponseTypes.LauncherTranscribeVoiceResult,
          requestId,
          ...result,
        });
      } catch (error) {
        parentPort.postMessage({
          type: HostResponseTypes.LauncherTranscribeVoiceResult,
          requestId,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    })();
    return;
  }

  if (msg.type === HostMessageTypes.LauncherTranscriptionReady) {
    const requestId = msg.requestId;
    void (async () => {
      try {
        const result = await handleLauncherTranscriptionReady({
          getSettings: async () =>
            (await activeServices?.getOptional(ISettingService)?.get()) ?? undefined,
          loadCredential: async (key) =>
            (await activeServices?.getOptional(ICredentialService)?.load(key)) ?? null,
          resolveProviderByCapability: resolveLauncherProviderByCapability,
        });
        parentPort.postMessage({
          type: HostResponseTypes.LauncherTranscriptionReadyResult,
          requestId,
          ...result,
        });
      } catch (error) {
        parentPort.postMessage({
          type: HostResponseTypes.LauncherTranscriptionReadyResult,
          requestId,
          ready: false,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    })();
    return;
  }

  if (msg.type === HostMessageTypes.ScreenshotOcrRemote) {
    const requestId = msg.requestId;
    void (async () => {
      try {
        const result = await handleScreenshotOcrRemote(msg, {
          getSettings: async () =>
            (await activeServices?.getOptional(ISettingService)?.get()) ?? undefined,
          loadCredential: async (key) =>
            (await activeServices?.getOptional(ICredentialService)?.load(key)) ?? null,
          resolveProviderByCapability: resolveLauncherProviderByCapability,
          resolveProvider: async (providerId) => {
            const providerSettings = activeServices?.getOptional(IProviderSettingsService);
            if (!providerSettings) return null;
            const view = await providerSettings.getView();
            const provider = view.providers.find((item) => item.providerId === providerId);
            if (!provider) return null;
            const config = provider.effectiveConfig as {
              api?: { type?: string; baseUrl?: string | null } | null;
              access?: { apiKey?: string | null } | null;
            };
            const preferredModel =
              provider.models.find((model) => model.enabled && model.executable) ??
              provider.models.find((model) => model.enabled) ??
              provider.models[0];
            return {
              baseUrl: config.api?.baseUrl ?? undefined,
              apiKey: typeof config.access?.apiKey === "string" ? config.access.apiKey : undefined,
              model: preferredModel?.modelId,
              apiType: config.api?.type,
            };
          },
        });
        parentPort.postMessage({
          type: HostResponseTypes.ScreenshotOcrRemoteResult,
          requestId,
          ...result,
        });
      } catch (error) {
        parentPort.postMessage({
          type: HostResponseTypes.ScreenshotOcrRemoteResult,
          requestId,
          ok: false,
          mode: "remote",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    })();
    return;
  }

  if (!port) {
    return;
  }

  if (msg.type === HostMessageTypes.InitLocal) {
    if (!port) {
      logger.error("init-local message missing MessagePort");
      return;
    }
    browserExtensionBackends = msg.browserExtensionBackends ?? [];
    if (databaseStartup) {
      port.close();
      databaseStartup.coordinator.publish();
      return;
    }
    let basePortClosed = false;
    port.once("close", () => {
      basePortClosed = true;
    });
    databaseStartup = createHostDatabaseStartup({
      startupId: msg.databaseStartupId,
      cwd: msg.agentSpawnFallbackCwd ?? process.cwd(),
      workingDirectories:
        msg.agentWarmupTargets?.map((target) => target.workspacePath) ??
        (msg.workspacePath ? [msg.workspacePath] : []),
      env: msg.runtimeProcessEnvPatch,
      publish: (state) => {
        parentPort?.postMessage({ type: HostResponseTypes.DatabaseStartupState, state });
        if (state.phase === "ready") {
          for (const attach of pendingStartupAttachments.values()) {
            try {
              attach();
            } catch (error) {
              logger.warn("startup attachment failed", error);
            }
          }
          pendingStartupAttachments.clear();
        }
      },
      onFailure: (error) =>
        logger.error(
          `local database startup failed attempt=${databaseStartup?.coordinator.snapshot.attemptId}`,
          error,
        ),
      initializeServices: async () => {
        logger.info("initializing local services");
        activeSessionRealtimePort = createTaskRealtimeBridgeForHostInit(msg, parentPort);
        // 旧 Team 补组织必须与网络代理读取共用同一个 Setting 实例及写队列。
        // 只注入 service 会跳过默认装配分支，导致缺组织的升级用户永远无法恢复连接。
        const {
          service: settingService,
          prepareLegacyAccountConnections,
          migrateDesktopDataBaseDir,
        } = createSettingServiceWithMigrations({ desktopDataDirectoryManaged: true });
        const hostApiNetworkTransport = createHostApiNetworkTransport(async () => {
          const settings = await settingService.get();
          return {
            httpProxy: settings.httpProxy,
            noProxy: settings.httpProxyNoProxy,
            caCertPath: settings.httpProxyCaCertPath,
            // FR-3.5：离线开关与出网白名单来自设置与环境（任一来源打开即打开）。
            ...resolveHostNetworkPolicyOptions(settings),
          };
        });
        // createLocalServices 交出的会话控制 facade：只交给扩展网关（docs/plugins/extension-host.md §17.2），
        // 不注册进 ServiceCollection，不在任何 RPC 频道上。
        let appControlForExtensions: AppControlServiceHandle | undefined;
        const services = await initializeHostApiNetworkTransportOwner({
          transport: hostApiNetworkTransport,
          log: (message, details) => logger.warn(message, details),
          establishOwner: () => {
            // FR-4.7：桌面本地宿主同样要有审计文件。"只有自托管 Server Core 才有审计"
            // 会让 P0 需求在**主产品**上不成立——权限授予、破坏性工具、分享这些事件
            // 恰恰大多数发生在桌面端；等用户去自托管部署里翻日志，等于没有审计。
            //
            // 落点与 Server Core 同源（`<configDir>/audit`），沿用同一份 `AuditLog` 实现：
            // 追加式、0600、分段只增不改。**审计不是遥测**——它只落本机、不出网，
            // 所以与 FR-3.6「遥测默认关闭」不冲突，也不需要默认关闭。
            const auditLog = createFileAuditLog({
              directory: join(getAppConfigDir(), AUDIT_LOG_DIRECTORY_NAME),
            });
            const initializedServices = createLocalServices({
              auditLog,
              parentPort,
              // 闭包读取：Source Directory 在 Host 初始化更晚的阶段才建立。
              resolveBotRemoteWorkspace: (target) =>
                sourceServerDirectory
                  ? resolveBotRemoteWorkspace(target, "lookup", {
                      directory: sourceServerDirectory,
                      listSessions: () => windowRemoteConnectionRegistry.listSessions(),
                    })
                  : Promise.resolve(null),
              // 凭据读写走桥：主密钥由 Main 独占，本进程只拿到 enc:v1 密文。
              credentialCipherProvider: credentialCipherBridge.cipher,
              settingService,
              prepareLegacyAccountConnections,
              hostApiNetworkTransport,
              authorizeLocalMediaPreviewPath,
              resolveReplyLanguage: () => replyLanguage,
              // launch.md「The user's choice」：本机用户选择变化后，推给本窗口所有在线的远程 Host。
              forwardDynamicWorkflowUserMode: (mode) => {
                void pushDynamicWorkflowUserModeToRemoteHosts(
                  windowRemoteConnectionRegistry
                    .listReadyConnections()
                    .map(({ target, services: remoteServices }) => ({
                      target,
                      quinAgentService: remoteServices.get(IQuinAgentService),
                    })),
                  mode,
                  (error) => logger.warn("remote dynamic workflow user mode forward failed", error),
                );
              },
              registerPluginSandbox: pluginSandboxRegistrationBridge.register,
              onAppControlServiceCreated: (handle) => {
                appControlForExtensions = handle;
              },
              // 插件管理变更在 Window Host 成功返回后重推扩展进程的插件清单（§3.4），
              // 配置与重置另通知该插件的扩展设置订阅者（§16.7）。
              onPluginManagementMutated: (change) =>
                windowHostExtensions?.refreshInventory(change),
              runtimeProcessEnvPatch: msg.runtimeProcessEnvPatch,
              serviceAuthorityMode: "desktop-local",
              // 远端 hostId 的项目解析与成员行连接投影由窗口 Host 的连接事实提供：
              // services 装配器原生支持这两个注入点后，Host 不再包一层同源副本。
              resolveProjectHostService,
              remoteProjectConnection: {
                connectHost: connectRemoteProjectHost,
                readConnectionStates: readRemoteProjectConnectionStates,
              },
              quinAgentSpawnFallbackCwd: msg.agentSpawnFallbackCwd,
              quinBuiltinProviderConfigFilePath: msg.quinBuiltinProviderConfigFilePath,
              processLifecycleReporter: runtimeProcessLifecycleReporter,
              taskRuntimeReporter: runtimeTaskReporter,
              // fs.watch 的建立放到独立线程：一次慢 open() 不能停住 Host 的全部 RPC。
              fileWatchStarter: createFileWatchWorkerStarter({ logger }),
              worktreeActivityReporter,
              feedback: {
                getDeviceMid: () => msg.deviceMid,
                apiBaseUrl: msg.feedbackApiBase,
                createFullLogArchive: createFullFeedbackLogArchiveViaMain,
              },
              forwardSessionMessageSendRequested: (request) => {
                parentPort?.postMessage({
                  type: HostResponseTypes.SessionMessageSendRequested,
                  request,
                });
              },
              onAutomationManualRunRequested: dispatchManualAutomationRun,
              onOffPeakSchedulerWakeRequested: () => {
                parentPort?.postMessage({ type: HostResponseTypes.OffPeakSchedulerWakeRequest });
              },
              onProviderProvisioningSourceChanged: (trigger) => {
                parentPort?.postMessage({
                  type: HostResponseTypes.ProviderProvisioningSourceChanged,
                  trigger,
                });
              },
              // browser-use：agent 的 interaction/browserExecute 经 quinAgentService 转到这个 executor，
              // 再经 parentPort 到 main 的 WebContentsView+CDP 执行。
              browserControlExecutor: browserControlMainBridge,
              // App 显式导航端口：只有实际窗口导航 owner 能返回 opened；缺席时 AppControlService 报 unavailable。
              appControlNavigation,
              // 只读发现解析器：只取已在线来源的原始项目快照，不触发连接、身份迁移或 Agent 启动。
              resolveAppControlDiscoverySource: createAppControlDiscoverySourceResolver({
                registry: windowRemoteConnectionRegistry,
                // 管理器由 initializeServices 延迟建立；此处只按调用时读取，不主动初始化。
                getSourceServerConnectionManager: () =>
                  getSourceServerConnectionManager() ?? undefined,
              }),
              // CUA 顶部提示属于物理 Windows 桌面投影；非 Windows 和远端 authority 都不得上报。
              cuaOperationStateReporter:
                process.platform === "win32" ? cuaOperationStateReporter : undefined,
            });
            activeServices = initializedServices;
            desktopDataBaseDirMigration = migrateDesktopDataBaseDir;
            activeHostApiNetworkTransport = hostApiNetworkTransport;
            // 手机远控：把 Host 服务以 loopback WS 暴露给 `@quin/server` 代理。失败不阻断启动，
            // 由 main 把「relay 不可用」体现在配对状态里。
            if (!mobileRelayHandle) {
              void startMobileRelayServer({
                services: initializedServices,
                logger: (message) => logger.info(`[mobile-relay] ${message}`),
              })
                .then((handle) => {
                  mobileRelayHandle = handle;
                  logger.info(`[mobile-relay] ready port=${handle.port}`);
                  parentPort?.postMessage({
                    type: HostResponseTypes.MobileRelayReady,
                    port: handle.port,
                    token: handle.token,
                  });
                })
                .catch((error: unknown) => {
                  logger.warn("mobile relay server failed", error);
                });
            }
            return initializedServices;
          },
        });
        // R3：Source Server 设备目录与连接管理。目录/管理器与设置实例同源，跨 attachment 共享。
        sourceServerDirectory = new SourceServerDirectory({
          settingService: services.get(ISettingService),
          credentialService: services.get(ICredentialService),
          // host 域无 debug 日志通道；按 debug 语义仅在非生产输出，生产 no-op 防止刷盘。
          logDebug: (message) => {
            if (process.env.NODE_ENV !== "production") logger.info(message);
          },
          logWarn: (message) => logger.warn(message),
        });
        // release resolver 必须同时供启动恢复与 profile 连接使用：只传给 updateSource 会让
        // development-content-addressed 的同版本校验拿不到本地 archive，必然误报 unavailable。
        const resolveSourceServerRelease = async (
          probe: Parameters<typeof resolveSourceServerReleaseAsset>[0],
          target: Parameters<typeof resolveSourceServerReleaseAsset>[2],
          options?: { metadataOnly?: boolean },
        ) =>
          await resolveSourceServerReleaseAsset(
            probe,
            msg.remoteAssets ?? {},
            target,
            { fetch: hostApiNetworkTransport.fetch },
            options,
          );
        sourceServerConnectionManager = new SourceServerConnectionManager({
          directory: sourceServerDirectory,
          logWarn: (message, error) => logger.warn(message, error),
          sourceServerArtifactPolicy,
          resolveRelease: resolveSourceServerRelease,
        });
        sourceServerManagementService = createSourceServerManagementService({
          directory: sourceServerDirectory,
          manager: sourceServerConnectionManager,
          resolveRelease: resolveSourceServerRelease,
          onDirectorySnapshot: (snapshot) => {
            sourceServerDisplayNameById.clear();
            for (const server of snapshot.servers) {
              sourceServerDisplayNameById.set(server.sourceServerId, server.displayName);
            }
          },
        });
        // 设备一旦离开 online 世代，旧配置 attachment 可能仍持有已被 dispose 的连接，必须回收。
        sourceSettingsStateSubscription = sourceServerConnectionManager.onDidChangeState(
          (state) => {
            if (state.sourceServerId && shouldDetachSourceSettingsAttachment(state.state)) {
              windowHostAttachmentRegistry.detachSourceSettingsAttachments(state.sourceServerId);
            }
            // 设备上线、换代、离线都会经过这里（Manager 先更新在线表再发布状态）：worktree router
            // 按当前连接重新订阅或冻结记录（docs/git/worktree.md §8.4）。
            managedWorktreeRouter?.syncSources();
          },
        );
        services.register(ISourceServerManagementService, sourceServerManagementService);
        // 数据同步页的「设备同步状态」只属于本机 Host：不进入远程 workspace RPC 合同、
        // source-settings 服务集合，也不在手机 attachment 白名单中。
        services.register(
          IDeviceSyncStateService,
          createDeviceSyncStateService({
            filePath: join(getAppConfigDir(), "data-sync-state.json"),
          }),
        );
        // 设备配置下发进度：仅本机 Host 提供；未接 Host 消息分发时分发端不会写入，
        // 数据同步页据此显示「未知」而不是报错。
        services.register(
          IProviderProvisioningStatusService,
          hostProviderProvisioningStatus.service,
        );
        // 扩展门面只在桌面本机 Host 注册：不进远程 workspace 合同、source-settings 与手机白名单。
        // 必须在 base attachment 之前注册，否则这条端口上看不到该频道。
        windowHostExtensions?.dispose();
        windowHostExtensions = createWindowHostExtensions({
          pluginManagement: services.get(IPluginManagementService),
          // context 组成与生成速率的数据泵（§9、§10），也是会话读连接的底座（§17.5）。
          agent: services.get(IQuinAgentService),
          // 会话列表泵（§17.5）：与侧栏、手机同一份控制器投影，只在本进程内交给扩展门面。
          taskRows: {
            read: () => windowHostControllerRuntime.readTaskRows(),
            subscribe: (onChange) => windowHostControllerRuntime.subscribeTaskRows(onChange),
          },
          // 扩展视图与 MCP App 共用同一条 Host → Main 沙箱登记桥（contentKind "extension"）。
          registerSandbox: pluginSandboxRegistrationBridge.register,
          inventoryWorkspacePath: msg.agentSpawnFallbackCwd ?? process.cwd(),
          // 扩展 settings 能力的读取器（含敏感值，§16.7）：只在本进程内交给网关，不登记为服务。
          userOptionsReader: getPluginUserOptionsReader(services),
          appControl: appControlForExtensions,
          // 插件项目（§17.4）：本机项目服务，与侧栏「新建项目」同一条 saveProject 路径。
          projects: services.get(IProjectService),
          // 能力 models.list（§18.1 H9）：与输入框模型选择器同一份视图。
          modelSelection: services.get(IModelSelectionService),
          // 授权记录与审计（§17.7、§17.8）：<configDir>/extensions，只由扩展门面读写。
          dataDir: join(getAppConfigDir(), "extensions"),
          postToMain: (message) => parentPort.postMessage(message),
        });
        services.register(IExtensionsService, windowHostExtensions.service);
        services.register(IExtensionViewsService, windowHostExtensions.viewsService);
        services.register(IExtensionGrantsService, windowHostExtensions.grantsService);
        const quinTaskService = services.getOptional(IQuinTaskService);
        if (quinTaskService) {
          const reportingQuinTaskService = createReportingRemoteQuinTaskService(quinTaskService, {
            reportRunningPromptCount: false,
          });
          services.register(IQuinTaskService, reportingQuinTaskService);
        }
        // base attachment 的 managed-worktrees 换成 router（docs/git/worktree.md §6.1）：本地与远程项目
        // 走同一个频道，router 按 workspaceIdentity 选设备。必须在 base attachment 暴露服务之前注册。
        const localManagedWorktrees = services.getOptional(IManagedWorktreeService);
        if (localManagedWorktrees) {
          managedWorktreeRouter?.dispose();
          managedWorktreeRouter = createManagedWorktreeRouter({
            local: localManagedWorktrees,
            sources: listManagedWorktreeSources,
          });
          services.register(IManagedWorktreeService, managedWorktreeRouter);
        }
        hasDisposedHostResources = false;
        disposeHostResourcesInFlight = null;
        const agentWarmupTargets =
          msg.agentWarmupTargets && msg.agentWarmupTargets.length > 0
            ? msg.agentWarmupTargets
            : msg.workspacePath
              ? [
                  {
                    workspacePath: msg.workspacePath,
                    ...(msg.workspaceIdentity ? { workspaceIdentity: msg.workspaceIdentity } : {}),
                  },
                ]
              : [];
        // Main 已把启动预热限制为 active workspace 1 个；Host 必须显式消费这份固定名单，
        // 不能让后续 task-list observer 再隐式扩大，也不能因失败扫描补位。
        agentWarmupTargets.forEach((target, index) => {
          warmUpQuinAgent(
            services,
            target,
            `local host init (${index + 1}/${agentWarmupTargets.length})`,
          );
        });
        logger.info("exposing services on ChannelServer...");
        if (!basePortClosed)
          windowHostAttachmentRegistry.attach({
            requestId: `init-local-${randomUUID()}`,
            attachmentId: `base-${randomUUID()}`,
            clientMode: "desktop-continuous",
            scope: { kind: "local" },
            port,
          });
        logWindowHostTopology("base-attachment-ready");
        logger.info("local services ready, all channels registered");
        // 服务就绪后请 Main 牵线扩展进程（首个就绪的 Window Host 会拉起它）。
        windowHostExtensions?.announceReady();
      },
    });
    await databaseStartup.coordinator.start();
  }
});

async function setupRemoteConnection(
  target: RemoteTarget,
  remoteAssets: RemoteAssetDirs,
  remoteAssetNetwork: RemoteAssetNetworkPort,
  remoteRuntimeNetwork: RemoteRuntimeNetworkOptions | undefined,
  onDidRemoteClose: (exitCode: number) => void,
  deployLockMode: DeployLockMode = "remote",
  signal?: AbortSignal,
  topicResourceChannel?: ReturnType<typeof createWindowTopicResourceRelay>["channel"],
): Promise<HostRemoteConnection> {
  if (target.kind === "server") {
    throw new Error("server remote target must use the server remote connector");
  }
  // 延迟加载 remote backend，避免 local 模式下因 ssh2 依赖链进入 asar 后崩溃
  const { createRemoteBackend, connectRemote, pickRemoteRuntimeEnv } =
    await import("@quin/server/remote");
  const backend = await createRemoteBackend(target);
  const connection = await connectRemote(backend, {
    topicResourceChannel,
    ...remoteAssets,
    remoteAssetNetwork,
    remoteRuntimeNetwork,
    signal,
    // SSH/Docker 远端 server 由 host process 单独启动，不能依赖桌面 main 的环境继承。
    // 这里显式透传编译期版本，避免漏导入后生成裸 QUIN_VERSION 引用导致 SSH 初始化直接 ReferenceError。
    appVersion: QUIN_VERSION,
    // 远端 quin-server/agent 是独立进程，不能继承 host 里的测试/生产 endpoint 选择。
    // 这里只透传 server 侧白名单允许的公开环境变量，避免把 credential/token 带到远端机器。
    remoteRuntimeEnv: pickRemoteRuntimeEnv(process.env),
    assetInstallMode: target.kind === "ssh" ? target.assetInstallMode : undefined,
    // SSH 由窗口级 registry 串行复用，其余 transport 仍保留远端 connector 自身锁。
    deployLockMode,
    onDidRemoteClose: ({ code }) => {
      onDidRemoteClose(code);
    },
  });
  return { ...connection, backend };
}
