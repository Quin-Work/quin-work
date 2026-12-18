import { createConfig, resolvePath } from "@quin/adapters/config";
import type { McpElicitationPort, McpNotificationPort } from "@quin/contracts";
import { createNodeModelSelectionFacade } from "@quin/provider-node";
import { completeNewModelSelection } from "@quin/provider";
import type { EffectiveModelSelectionResolver } from "@quin/shared/model-selection";
import { createNodeLoggerFactory } from "@quin/adapters/logging";
import {
  createMcpAdapterConnectionPool,
  createMcpProcessRegistry,
  createMcpTransportFetch,
  type McpConnectionPool,
  type McpProcessRegistry,
} from "@quin/adapters/mcp";
import { createNodeSessionDataFiles, type SqliteSessionStore } from "@quin/adapters/storage";
import { traceContextToLogContext, createRootTraceContext } from "@quin/contracts";
import type { McpPort, ModelSelection } from "@quin/contracts";
import { resolveProjectMemoryRoot, type PresentationSurface } from "@quin/core";
import type { RunQuinProtocolAgentOptions, QuinAppOptions } from "./app/types.js";
import { createQuinApp } from "./app/create-app.js";
import {
  createSiteCommandEndpoint,
  type SiteCommandEndpoint,
} from "./site-command-endpoint/index.js";
import { resolveMcpNodeFallbackProvider } from "./app/mcp-node-fallback.js";
import { getCliStorageRoot } from "./app/paths.js";
import {
  createNodeReplBrowserBroker,
  type NodeReplBrowserBroker,
} from "./app/node-repl-browser-broker.js";
import {
  openProtocolStartupStorage,
  prepareProtocolStartupStorage,
} from "./quin-protocol/storage-startup.js";
import { closeSessionStore, getSessionDbPath } from "./app/session-store.js";
import { startProcessProviderRegistryRuntime } from "./app/process-provider-registry-runtime.js";
import { scheduleStartupLogRetentionCleanup } from "./log-retention.js";
import { resolveProcessProviderEndpointRoutingPort } from "./provider-endpoint-routing.js";
import { StartupTimer, startupNow } from "./startup-logging.js";
import { installQuinProtocolAiSdkWarningLogger } from "./quin-protocol/ai-sdk-warning-logger.js";
import {
  createOfficialMcpAuthHeadersPort,
  type OfficialMcpAuthRequestContext,
} from "./quin-protocol/official-mcp-auth-port.js";
import {
  createOfficialMcpTrustedOriginRegistry,
  OFFICIAL_MCP_DEV_TRUSTED_ORIGINS_ENV,
  QUIN_WORKSPACE_IDENTITY_ENV,
  resolveRuntimeQuinEndpointOrigin,
} from "@quin/shared";
import { QuinProtocolAgentServer } from "./quin-protocol/server.js";
import { QuinProtocolNdjsonConnection } from "./quin-protocol/transport.js";
import { cleanupProtocolRuntime } from "./quin-protocol/runtime-cleanup.js";
import { acquireProtocolStartupResource } from "./quin-protocol/startup-resource.js";

export function applyProtocolPresentationSurface(
  options: Omit<QuinAppOptions, "providerRegistry">,
  presentationSurface: PresentationSurface,
): Omit<QuinAppOptions, "providerRegistry"> {
  return {
    ...options,
    runtimeConfig: {
      ...options.runtimeConfig,
      presentationSurface,
    },
  };
}

/**
 * 进程级 Registry 已就绪后，它就是当前 Environment 的模型事实源。
 *
 * 旧 workspace snapshot 不再参与 Provider 和 Model 执行。
 */
export function applyProtocolProviderRegistry(
  options: Omit<QuinAppOptions, "providerRegistry">,
  providerRegistry: QuinAppOptions["providerRegistry"],
  configuredDefaultModelSelection?: ModelSelection,
): QuinAppOptions {
  return {
    ...options,
    providerRegistry,
    ...(configuredDefaultModelSelection ? { configuredDefaultModelSelection } : {}),
  };
}

/**
 * 给 Agent 的模型解析能力，只读同进程已应用的 Registry 快照。
 *
 * 缺档位默认不补（用户已保存的显式选择缺档位要报出来）。调用方声明
 * `completeMissingReasoningLevel` 时（系统替用户选的模型，如内置子智能体默认换 Flash），
 * 用 `completeNewModelSelection` 补档位，与用户在界面上主动选这个模型时拿到的档位相同，
 * 然后重新解析，保证补出来的档位仍经过同一套校验。
 */
export function createProtocolEffectiveModelSelectionResolver(
  modelSelectionFacade: Pick<ReturnType<typeof createNodeModelSelectionFacade>, "getView">,
): EffectiveModelSelectionResolver {
  const resolve = (selection: ModelSelection) =>
    modelSelectionFacade.getView(undefined, undefined, { selection });
  return (selection, options) => {
    let view = resolve(selection);
    if (
      options?.completeMissingReasoningLevel &&
      view.selectionIssue === "reasoning-level-missing" &&
      view.effectiveSelection
    ) {
      // 用解析后的 Provider 身份找档位表：账号套餐的 Provider 可能在解析时被换成当前生效的那个。
      const completed = completeNewModelSelection(view, view.effectiveSelection);
      if (completed) {
        view = resolve(completed);
      }
    }
    return {
      effectiveSelection: view.effectiveSelection ?? null,
      selectionIssue: view.selectionIssue,
    };
  };
}

export async function runQuinProtocolAgent(
  options: RunQuinProtocolAgentOptions = {},
): Promise<void> {
  if (options.prepareStorageOnly) {
    const config = createConfig({ env: options.env });
    await prepareProtocolStartupStorage({
      dbPath: getSessionDbPath(config, options.cwd),
      input: options.input ?? process.stdin,
      output: options.output ?? process.stdout,
    });
    return;
  }
  const startupStartedAt = startupNow();
  const presentationSurface = options.presentationSurface ?? "terminal";
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  const loggerFactory = createNodeLoggerFactory({ env: options.env });
  const traceContext = createRootTraceContext({
    attributes: {
      entrypoint: "quin_protocol",
    },
  });
  const logger = loggerFactory.createLogger("quin").child({
    ...traceContextToLogContext(traceContext),
    module: "bootstrap.quin_protocol",
  });
  installQuinProtocolAiSdkWarningLogger(logger);
  const startupTimer = new StartupTimer(
    logger,
    {
      ...traceContextToLogContext(traceContext),
      module: "bootstrap.quin_protocol",
      startupKind: "quin_protocol_agent",
    },
    startupStartedAt,
  );
  startupTimer.start("Quin Protocol agent startup started", {
    context: { version: options.version },
    event: "quin_protocol.startup.started",
    stage: "start",
  });

  let sessionStore: SqliteSessionStore | undefined;
  let serverForCleanup: QuinProtocolAgentServer | undefined;
  let siteCommandEndpoint: SiteCommandEndpoint | undefined;
  let nodeReplBrowserBroker: NodeReplBrowserBroker | undefined;
  let mcpConnectionPool: McpConnectionPool | undefined;
  let mcpPort: McpPort | undefined;
  let mcpProcessRegistry: McpProcessRegistry | undefined;
  let providerRegistryRuntime:
    | Awaited<ReturnType<typeof startProcessProviderRegistryRuntime>>
    | undefined;
  try {
    // 数据库准备先于账号、Registry 和遥测，不把远端材料等待混进迁移门禁。
    const configResult = createConfig({ env: options.env });
    sessionStore = await acquireProtocolStartupResource({
      signal: options.lifecycle?.signal,
      logger,
      disposeLate: (store) => closeSessionStore(store),
      create: () =>
        openProtocolStartupStorage({
          dbPath: getSessionDbPath(configResult),
          output,
          onProgress: (progress) =>
            logger.info("SQLite startup state", {
              event: "quin_protocol.startup.storage_state",
              ...progress,
            }),
        }),
    });
    const runtimeEnv = options.env ?? process.env;
    options.lifecycle?.signal.throwIfAborted();
    providerRegistryRuntime = await acquireProtocolStartupResource({
      signal: options.lifecycle?.signal,
      logger,
      create: () => startProcessProviderRegistryRuntime(runtimeEnv),
      disposeLate: (runtime) => runtime.dispose(),
    });
    options.lifecycle?.signal.throwIfAborted();
    logger.info("Worker Provider Registry 已就绪", {
      accountRevision: providerRegistryRuntime.snapshot.sourceRevisions.account,
      configRevision: providerRegistryRuntime.snapshot.sourceRevisions.config,
      event: "quin_protocol.provider_registry.ready",
      module: "bootstrap.quin_protocol",
      providerCount: providerRegistryRuntime.snapshot.registry.providers.length,
    });
    // MCP 子进程归属登记表：只服务本机资源管理器的 `process/childProcesses` 查询。
    mcpProcessRegistry =
      configResult.config.features.mcp === false ? undefined : createMcpProcessRegistry();
    const providerEndpointRoutingPort =
      options.providerEndpointRoutingPort ??
      resolveProcessProviderEndpointRoutingPort({
        appVersion: options.version,
        env: options.env,
        logger,
        network: configResult.config.network,
        sourceTitle: "electron",
      });
    // 官方 MCP 身份头端口（spec §7.1/§7.2）：连接池构造早于 server，故用惰性 holder 回填。
    // server 就绪前该端口返回 official_auth_unavailable；HTTP tools/call 会匿名交给服务端
    // 返回结构化权限错误，stdio 则把 reason 下发给插件。连接与工具发现都不受影响。
    let officialMcpAuthContext: OfficialMcpAuthRequestContext | undefined;
    // stdio 官方 MCP 没有 url 可供校验，targetOrigin 只能由宿主给出。
    // 与下面 trustedOrigins 的 resolveQuinApiOrigin 必须是同一个表达式，否则两侧判定分叉。
    const resolveQuinApiOrigin = (): string =>
      resolveRuntimeQuinEndpointOrigin(options.env ?? process.env);
    const workspaceIdentity = (options.env ?? process.env)[QUIN_WORKSPACE_IDENTITY_ENV]?.trim();
    const officialMcpAuth = {
      authHeadersPort: createOfficialMcpAuthHeadersPort({
        resolveContext: () => officialMcpAuthContext,
        // workspaceKey 必须遵守仓库约定 `workspaceIdentity?.trim() || workspacePath`，
        // 否则同路径不同 identity 的远端 workspace 在审计上下文里无法区分。
        // 注意：agent 进程当前没有 identity 来源，因此实际多为 undefined，key 退化为 path；
        // 详见 official-mcp-auth-port.ts 的"剩余缺口"说明。
        resolveWorkspace: ({ workspaceIdentity, workspacePath }) => {
          const path = workspacePath ?? options.cwd;
          if (!path) return undefined;
          const identity = workspaceIdentity?.trim();
          return {
            ...(identity ? { workspaceIdentity: identity } : {}),
            workspaceKey: identity || path,
            workspacePath: path,
          };
        },
      }),
      resolveQuinApiOrigin,
      ...(workspaceIdentity ? { workspaceIdentity } : {}),
      // 信任判定只看一条：目标 origin 等于当前 Quin API origin（https）。pluginId 不参与。
      // origin 运行时解析（跟随 production/test 与自建环境），不硬编码域名。
      trustedOrigins: createOfficialMcpTrustedOriginRegistry({
        devTrustedOriginsRaw: (options.env ?? process.env)[OFFICIAL_MCP_DEV_TRUSTED_ORIGINS_ENV],
        resolveQuinApiOrigin,
      }),
    };
    // MCP elicitation 归属到协议 server 的会话；pool 先于 server 创建，端口延迟绑定。
    let elicitationServer: {
      requestMcpElicitation: McpElicitationPort["requestElicitation"];
      handleMcpNotification: McpNotificationPort["onNotification"];
    } | null = null;
    mcpConnectionPool =
      configResult.config.features.mcp === false
        ? undefined
        : createMcpAdapterConnectionPool({
            elicitation: {
              requestElicitation: (request, elicitationOptions) =>
                elicitationServer
                  ? elicitationServer.requestMcpElicitation(request, elicitationOptions)
                  : Promise.resolve({ action: "decline" as const }),
            },
            // server 通知同样延迟绑定到协议 server。
            notifications: {
              onNotification: (notification) =>
                elicitationServer?.handleMcpNotification(notification),
            },
            clientVersion: options.version ?? "0.0.0",
            env: options.env,
            logger,
            nodeFallback: resolveMcpNodeFallbackProvider({
              cliStorageRoot: getCliStorageRoot(resolvePath(configResult.config.storage.dir)),
              logger,
            }),
            network: {
              httpProxy: configResult.config.network.httpProxy,
              noProxy: configResult.config.network.noProxy,
              caCertFile: configResult.config.network.caCertFile,
            },
            officialMcpAuth,
            processRegistry: mcpProcessRegistry,
            workingDirectory: options.cwd,
          });
    mcpPort = mcpConnectionPool?.acquireLease({ leaseId: "protocol-settings" });
    const activeProviderRegistryRuntime = providerRegistryRuntime;
    const modelSelectionFacade = createNodeModelSelectionFacade(
      activeProviderRegistryRuntime.runtime.registryService,
    );
    options.lifecycle?.signal.throwIfAborted();
    // site 部署脚本不持有部署服务凭证：由 agent 内的本地端点按 session 认出调用方，
    // 补上凭证转发到自建部署服务。服务端未配置时端点自身以 unconfigured 降级，不影响启动。
    const siteCommandEndpointForApp = (siteCommandEndpoint = createSiteCommandEndpoint({
      fetch: createMcpTransportFetch({
        env: options.env,
        network: configResult.config.network,
      }),
      resolveSiteBaseOrigin: () => (options.env ?? process.env).QUIN_SITE_BASE_URL?.trim() || undefined,
      resolveSiteToken: () => (options.env ?? process.env).QUIN_SITE_TOKEN?.trim() || undefined,
      appVersion: options.version,
      logger,
    }));
    const server = (serverForCleanup = new QuinProtocolAgentServer({
      createQuinApp: (appOptions = {}) =>
        createQuinApp({
          ...applyProtocolProviderRegistry(
            applyProtocolPresentationSurface(appOptions, presentationSurface),
            activeProviderRegistryRuntime.runtime.registryService,
            activeProviderRegistryRuntime.configuredDefaultModelSelection,
          ),
          // 只读同进程已应用快照；不为子任务另发 Host RPC，也不在 ModelFactory 偷换模型。
          resolveEffectiveModelSelection: createProtocolEffectiveModelSelectionResolver(
            modelSelectionFacade,
          ),
          env: { ...appOptions.env },
          ...(nodeReplBrowserBroker ? { nodeReplBrowserBroker } : {}),
          ...(mcpConnectionPool
            ? {
                mcpPortFactory: () =>
                  mcpConnectionPool!.acquireLease({
                    leaseId: appOptions.sessionId,
                    sessionId: appOptions.sessionId,
                  }),
              }
            : {}),
          providerEndpointRoutingPort,
          siteCommandEnv: (sessionId, workspace) =>
            siteCommandEndpointForApp.envForSession(sessionId, workspace),
          sourceTitle: "electron",
        }),
      cwd: options.cwd,
      env: options.env,
      loggerFactory,
      mcpPort,
      mcpProcessRegistry,
      sessionStore,
      // 归档会话永久删除要清磁盘：会话文件在 cli 存储根，记忆目录与 CLI 记忆解析同一函数。
      sessionDataFiles: createNodeSessionDataFiles({
        cliStorageRoot: getCliStorageRoot(resolvePath(configResult.config.storage.dir)),
        memoryRoot: ({ workspacePath, workspaceIdentity }) =>
          resolveProjectMemoryRoot({
            cliStorageRoot: getCliStorageRoot(resolvePath(configResult.config.storage.dir)),
            workspacePath,
            workspaceIdentity,
          }),
      }),
      syncAccountProviderConfig: activeProviderRegistryRuntime.syncAccountProviderConfig,
      refreshProviderRegistry: async (reason) => {
        await activeProviderRegistryRuntime.runtime.registryService.refresh(reason);
      },
      // 历史成本重算的定价来源（FR-10.4）：与 create-app 写入账本时同一表达式，
      // 保证"写入时算的价"与"重算时的价"不会来自两处。
      resolveModelPricing: ({ modelId, providerId }) =>
        activeProviderRegistryRuntime.runtime.registryService.getModel(providerId, modelId)?.config
          .pricing,
      version: options.version,
    }));
    officialMcpAuthContext = server.officialMcpAuthRequestContext;
    elicitationServer = server;
    if (configResult.config.features.mcp !== false) {
      nodeReplBrowserBroker = createNodeReplBrowserBroker({
        browserControlPort: server.browserControlPort,
        logger,
        platform: process.platform,
      });
      const broker = nodeReplBrowserBroker;
      await acquireProtocolStartupResource({
        signal: options.lifecycle?.signal,
        logger,
        create: () => broker.ready,
      });
    }
    const connection = new QuinProtocolNdjsonConnection({
      signal: options.lifecycle?.signal,
      clearPostResponseMessages: () => server.clearPostResponseMessages(),
      handleMessage: (message) => server.handleMessage(message),
      input,
      logger,
      onTransportClosed: (error) => server.disconnectClient(error),
      output,
      takePostResponseBatch: (requestId) => server.takePostResponseBatch(requestId),
    });
    server.setNotificationSink((notification) => connection.send(notification));
    connection.start();
    startupTimer.complete("Quin Protocol agent startup completed", {
      event: "quin_protocol.startup.completed",
      stage: "total",
    });
    scheduleStartupLogRetentionCleanup(loggerFactory, logger);
    await connection.waitForClose();
  } catch (error) {
    options.lifecycle?.requestShutdown(
      error instanceof Error ? error : new Error("Protocol runtime failed", { cause: error }),
    );
    startupTimer.fail("Quin Protocol agent startup failed", error, {
      event: "quin_protocol.startup.failed",
      stage: "total",
    });
    throw error;
  } finally {
    options.lifecycle?.requestShutdown();
    await siteCommandEndpoint?.close().catch((error: unknown) => {
      logger.warn("Site command endpoint close failed", {
        error: error instanceof Error ? error.message : String(error),
        event: "quin_bootstrap.site_command_endpoint.close_failed",
      });
    });
    await cleanupProtocolRuntime({
      logger,
      deadlineAt: options.lifecycle?.deadlineAt,
      server: serverForCleanup,
      nodeReplBrowserBroker,
      mcpPort,
      mcpConnectionPool,
      sessionStore,
      providerRegistryRuntime,
    });
    logger.info("Quin Protocol agent shutdown completed", {
      ...traceContextToLogContext(traceContext),
      event: "quin_protocol.shutdown.completed",
      module: "bootstrap.quin_protocol",
      status: "completed",
    });
  }
}
