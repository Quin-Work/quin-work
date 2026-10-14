/* oxlint-disable eslint(max-lines) -- 自托管服务 HTTP 装配：鉴权/远控/工作区范围/资源转发同属一条装配链，合并上游 v3.15.1 路由后超过 400 行。 */
import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { createNodeWebSocket } from "@hono/node-ws";
import { Hono, type Context } from "hono";
import type { WebSocket } from "ws";
import type { WebSocketServer } from "ws";
import {
  Emitter,
  VSBuffer,
  SocketProtocol,
  ChannelServer,
  ChannelClient,
  LoggingChannelServer,
  type ISocket,
} from "@quin/rpc";
import {
  createQuinAgentConnectionScope,
  IQuinAgentService,
  IQuinTaskService,
  ServiceCollection,
} from "@quin/services";
import {
  createServiceLogger,
  getAppConfigDir,
  type AccountAuthService,
  type AuditLog,
  type TopicResourcePeers,
} from "@quin/services/node";
import {
  SERVER_REMOTE_PROTOCOL_VERSION,
  TOPIC_RESOURCE_RELAY_CHANNEL,
  QUIN_RPC_HOST_CAPABILITY_HEADER,
  QUIN_VERSION,
  type ServerRemoteInfo,
} from "@quin/shared";
import { createHostCapabilityStore, type HostCapabilityStore } from "./hostCapability.js";
import { resolveCoreCallerIdentity } from "./authGate.js";
import { ConversationShareStore } from "./shareStore.js";
import { registerConversationShareRoutes } from "./shareRoutes.js";
import {
  createWorkspaceScopedTaskService,
  resolveConnectionWorkspaceScope,
  type ConnectionWorkspaceScope,
} from "./wsWorkspaceScope.js";
import type { ServerAdminCredential } from "./adminCredential.js";
import { registerTeamRoutes } from "./teamRoutes.js";
import type { ServerTlsConfig } from "./tls.js";
import {
  createCoreAuthGate,
  describeCoreCaller,
  hasValidCoreToken,
  logCoreAuthEvent,
  resolveAuthSource,
  type CoreAuthEvent,
} from "./authGate.js";
import { registerAccountAuthRoutes, readSessionToken } from "./authRoutes.js";
import type { CoreShareEvent } from "./shareAudit.js";
import type { CoreTeamEvent } from "./teamAudit.js";
import { registerAuditRoutes } from "./auditRoutes.js";
import { registerEntitlementRoutes } from "./entitlementRoutes.js";
import { registerHostCapabilityRoutes } from "./hostCapabilityRoutes.js";
import { registerInfoRoutes } from "./infoRoutes.js";
import { registerAuthProviderRoutes, type AuthProviderRouteWiring } from "./authProviderRoutes.js";

/** 外部身份源的选项：注册纪律（必须在闸门之前）见 authProviderRoutes.ts。 */
type ProviderRouteWiring = Omit<AuthProviderRouteWiring, "accountAuth" | "resolveSource">;
import {
  AclPermission,
  canAnywhere,
  listAccessibleProjects,
  createAuthThrottle,
  type AuthThrottle,
  type TeamRepository,
  type TrustedProxyConfig,
} from "@quin/services";

export interface CoreHttpServer {
  host: string;
  port: number;
  close: () => Promise<void>;
}

const WEBSOCKET_DRAIN_TIMEOUT_MS = 250;

/** 分享数据与制品字节的存放目录名（置于应用配置目录下）。 */
const CONVERSATION_SHARE_DIRECTORY_NAME = "shares";
const log = createServiceLogger("server-core");

async function closeWebSocketServer(wss: WebSocketServer): Promise<void> {
  for (const client of wss.clients) {
    // HTTP server.close() 不会收敛已经 upgrade 的 WebSocket，活跃 desktop
    // continuous 连接会让 Core 的 shutdown ack 永远发不出去。先发 close frame 给正常
    // 客户端一个短暂排空窗口，再 terminate 兜底，保证 Supervisor 能在预算内释放资源。
    client.close(1001, "Server shutting down");
  }
  const deadline = Date.now() + WEBSOCKET_DRAIN_TIMEOUT_MS;
  while (wss.clients.size > 0 && Date.now() < deadline) {
    await new Promise<void>((resolve) => setTimeout(resolve, 10));
  }
  for (const client of wss.clients) client.terminate();
  await new Promise<void>((resolve, reject) => {
    wss.close((error?: Error) => (error ? reject(error) : resolve()));
  });
}

export function isLoopbackHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  return normalized === "127.0.0.1" || normalized === "::1" || normalized === "localhost";
}

function wrapWebSocket(ws: WebSocket): ISocket {
  const data = new Emitter<VSBuffer>();
  const close = new Emitter<void>();
  ws.on("message", (raw) =>
    data.fire(VSBuffer.wrap(Buffer.isBuffer(raw) ? raw : Buffer.from(raw as ArrayBuffer))),
  );
  ws.on("close", () => close.fire());
  ws.on("error", () => close.fire());
  return {
    onData: data.event,
    onClose: close.event,
    onEnd: close.event,
    write(buffer) {
      if (ws.readyState === ws.OPEN) ws.send(buffer.buffer);
    },
    end() {
      ws.close();
    },
    drain() {
      return Promise.resolve();
    },
    dispose() {
      ws.close();
    },
  };
}

function exposeWebSocket(
  ws: WebSocket,
  services: ServiceCollection,
  clientMode: "desktop-continuous" | "web-remote-replayable",
  taskServiceScope?: ConnectionWorkspaceScope,
  resourcePeers?: TopicResourcePeers,
): void {
  const socket = wrapWebSocket(ws);
  const protocol = new SocketProtocol(socket);
  const rawServer = new ChannelServer(protocol, "server");
  const server = new LoggingChannelServer(rawServer, (...args) => log.debug(undefined, ...args));
  const agentService = services.getOptional(IQuinAgentService);
  const reverseClient =
    clientMode === "desktop-continuous" && resourcePeers ? new ChannelClient(protocol) : undefined;
  const peer = reverseClient
    ? resourcePeers?.attach(reverseClient.getChannel(TOPIC_RESOURCE_RELAY_CHANNEL))
    : undefined;
  const scope = agentService
    ? createQuinAgentConnectionScope(peer ? peer.wrapAgent(agentService) : agentService, {
        connectionId: `server-core-ws-${randomUUID()}`,
        clientMode,
        role: clientMode === "desktop-continuous" ? "trusted-host-relay" : "terminal-client",
      })
    : undefined;

  // FR-4.4：`/ws` 上的会话/任务读取必须按调用者的工作区范围过滤——
  // 否则任何过了闸门的账号都能列出全部团队的工作区与会话（认证 ≠ 授权）。
  const overrides = new Map<string, unknown>(
    scope ? [[IQuinAgentService.channelName, scope.service]] : [],
  );
  const taskService = services.getOptional(IQuinTaskService);
  if (taskService && taskServiceScope) {
    overrides.set(
      IQuinTaskService.channelName,
      createWorkspaceScopedTaskService(taskService, taskServiceScope),
    );
  }

  services.exposeOnChannelServer(server, overrides);
  socket.onClose(() => {
    peer?.dispose();
    reverseClient?.dispose();
    void scope?.dispose();
    rawServer.dispose();
  });
}

export async function createCoreHttpServer(
  services: ServiceCollection,
  options: {
    host?: string;
    port?: number;
    serverId?: string;
    hostCapabilityStore?: HostCapabilityStore;
    /**
     * 鉴权凭据的解析结果。非回环监听必须提供——由调用方决定数据目录，
     * 避免这里猜测配置位置。
     */
    adminCredential?: ServerAdminCredential;
    /** 凭据事件回调；FR-4.7 的持久化审计存储落地前，默认只写结构化日志。 */
    onAuthEvent?: (event: CoreAuthEvent) => void;
    /**
     * 分享事件回调（FR-4.7 的第二个生产者）。缺省时不记录 —— 嵌入与单测场景不需要审计文件，
     * 但真正部署时 `core.ts` 会把它接到审计日志上。
     */
    onShareEvent?: (event: CoreShareEvent) => void;
    /**
     * 团队/成员变更回调（FR-4.7 的第三个生产者）。同一个口径：缺省不记录，
     * 部署时由 `core.ts` 接到审计日志。只在提供账号体系时有效（没有账号就没有团队路由）。
     */
    onTeamEvent?: (event: CoreTeamEvent) => void;
    /**
     * 审计日志（FR-9.10 的导出入口）。提供后注册 `GET /api/audit/export`（JSONL / CEF）。
     * 存储由 `core.ts` 创建——这里不猜数据目录。
     */
    auditLog?: AuditLog;
    authThrottle?: AuthThrottle;
    /** 自托管权益/额度（FR-4.15）：预算上限（微单位，FR-10.6）与已用金额（FR-10.5）。缺一即 `quota: null`（**不是 0**）。 */
    readEntitlementBudget?:
      | (() => Promise<{ limitMicroUnits: number; resetAtMs?: number } | null>)
      | undefined;
    readEntitlementUsedMicroUnits?: (() => Promise<number | null>) | undefined;
    /**
     * FR-9.9 / FR-9.8：目录同步与 SSO 的装配（整组选项见 scimRoutes.ts / ssoRoutes.ts）。
     * 缺凭据（SCIM）或配置（SSO）时对应端点整组拒绝，不会退化成"半可用"。
     */
    providers?: ProviderRouteWiring | undefined;
    /**
     * FR-4.5 的信任反代声明。缺省（或空配置）表示不信任任何转发头，
     * 限流键就是对端地址本身。
     */
    trustedProxy?: TrustedProxyConfig;
    /**
     * FR-4.2 的账号认证服务。提供后会注册 `/api/auth/*`，且**有效账号会话与共享凭据
     * 任一满足即可通过闸门**——否则「登录成功但什么都做不了」，账号体系没有意义。
     * 共享凭据保留为破窗路径：账号体系出问题时运维仍进得去。
     */
    accountAuth?: AccountAuthService;
    /**
     * FR-4.4：角色判定所需。与 `accountAuth` 同时提供才会启用资源级授权；
     * 缺省时保留既有行为（不因为这次改动把旧部署锁在门外）。
     */
    teamRepository?: TeamRepository;
    /**
     * FR-4.5 的原生 TLS 终止。缺省时明文监听——调用方（`core.ts`）负责在
     * 「对外监听且无 TLS」时告警，而不是让服务起不来。
     */
    tls?: ServerTlsConfig;
    topicResourcePeers?: TopicResourcePeers;
  } = {},
): Promise<CoreHttpServer> {
  const app = new Hono();
  const { injectWebSocket, upgradeWebSocket, wss } = createNodeWebSocket({ app });
  const host = options.host ?? "127.0.0.1";
  const throttle = options.authThrottle ?? createAuthThrottle();
  const trustedProxy = options.trustedProxy;

  /**
   * FR-4.4 的第一条资源级判定：能否申请 agent 派发权。
   *
   * 三层短路，顺序即优先级：
   *   ① 共享服务器凭据——破窗路径，永远可用；
   *   ② 未接入账号体系——保持既有行为（本机/旧部署不该因为这次改动被锁在外面）；
   *   ③ 账号会话——要求至少在某一个团队里具备 `dispatch_agent` 权限。
   *
   * `viewer` 只读，因此在第 ③ 层被拒。这条规则同时满足 PRD 1258 的验收
   * （viewer 无法执行需要派发权的操作）。
   */
  const authorizeDispatch = (context: Context): boolean => {
    if (adminCredential && hasValidCoreToken(context, adminCredential)) return true;
    const teamRepository = options.teamRepository;
    if (!options.accountAuth || !teamRepository) return true;

    const token = readSessionToken(context);
    const resolved = token ? options.accountAuth.resolveSession(token) : undefined;
    if (!resolved) return false;
    return canAnywhere(teamRepository, {
      permission: AclPermission.DispatchAgent,
      userId: resolved.user.userId,
    });
  };
  const onAuthEvent = options.onAuthEvent ?? logCoreAuthEvent;

  // FR-4.1：`authRequired` 同时决定对外宣称（/api/server-info）与 middleware 装不装。
  // 本机回环不强制鉴权（本机用户已经拥有文件系统权限，再加一层只是仪式）；
  // 一旦绑定到非回环地址就**强制**打开，且不提供关闭开关。
  const authRequired = !isLoopbackHost(host);
  const adminCredential = options.adminCredential;
  if (authRequired && !adminCredential) {
    // fail-closed：宁可拒绝启动，也不能出现「宣称需要鉴权、实际无人校验」的服务。
    throw new Error(
      `Non-loopback host ${host} requires authentication before the server can listen. ` +
        "Provide the server admin credential (see QUIN_SERVER_AUTH_TOKEN), " +
        "or bind to 127.0.0.1 and reach it through an SSH tunnel.",
    );
  }

  const info: ServerRemoteInfo = {
    serverId: options.serverId ?? hostname() ?? "quin-server",
    version: QUIN_VERSION,
    protocolVersion: SERVER_REMOTE_PROTOCOL_VERSION,
    authRequired,
    workspaces: [],
    capabilities: {
      desktopContinuous: true,
      websocketRpc: true,
      processResourceTelemetry: true,
    },
  };

  // FR-4.2：账号路由**必须注册在闸门之前**。Hono 的 middleware 只作用于其后注册的处理器，
  // 用注册顺序表达「`/api/auth/login` 豁免闸门」比在闸门里堆路径判断更不容易写漏
  // ——它本身就是用来换取身份的，要求先出示另一个凭据会形成死循环。
  // 破窗凭据在团队管理上也是 root（理由见 teamRoutes.ts 的说明）。
  const isServerCredential = adminCredential
    ? (context: Context) => hasValidCoreToken(context, adminCredential)
    : undefined;

  if (options.accountAuth && options.teamRepository) {
    registerTeamRoutes(app, {
      accountAuth: options.accountAuth,
      ...(options.onTeamEvent ? { audit: { record: options.onTeamEvent } } : {}),
      ...(isServerCredential ? { isServerCredential } : {}),
      teamRepository: options.teamRepository,
    });
  }

  if (options.accountAuth) {
    registerAccountAuthRoutes(app, {
      accountAuth: options.accountAuth,
      // 服务器级凭据在授权上等同于管理员：破窗路径必须**既能看也能改**，
      // 否则账号体系一出问题运维就只能旁观。
      ...(isServerCredential ? { isServerCredential } : {}),
      resolveSource: (context) => resolveAuthSource(context, trustedProxy),
    });
  }

  // FR-9.9 / FR-9.8：SCIM 与 SSO 都注册在闸门**之前**（前者自带 Bearer 校验，后者靠 IdP 签名）。
  registerAuthProviderRoutes(app, {
    ...options.providers,
    accountAuth: options.accountAuth,
    // 来源地址与闸门同源（FR-4.5）：口径不一致会让审计里的地址对不上限流键。
    resolveSource: (context) => resolveAuthSource(context, trustedProxy),
  });

  // 鉴权必须在任何业务路由之前注册：/api/server-info 本身会泄露 serverId 与能力清单，
  // 对外监听时不能匿名读取。
  if (authRequired && adminCredential) {
    app.use(
      "*",
      createCoreAuthGate({
        accountAuth: options.accountAuth,
        adminCredential,
        onAuthEvent,
        throttle,
        trust: trustedProxy,
      }),
    );
  }

  // 裸 Set 无法落实 expiresAt，未消费的 capability 会一直有效并持续累积。
  // 使用与 packages/server 兼容的 TTL 一次性 store，使有效期和消费语义与返回信息一致。
  const capabilities = options.hostCapabilityStore ?? createHostCapabilityStore();

  /**
   * FR-4.4：工作区列表按**调用者**过滤，而不是一份共享的静态清单。
   *
   * 三种情况：
   *   ① 破窗凭据 → 全部项目；
   *   ② 账号会话 → 自己团队里的项目（`listAccessibleProjects`）；
   *   ③ 未接入账号体系 / 无会话 → 空列表（**保持既有行为**，不因为这次改动
   *      让旧部署的客户端突然收到一份它无权访问的清单）。
   *
   * 只有 `path` 与 `label` 齐全的项目才会出现：`ServerRemoteWorkspaceInfo.path` 是必填，
   * 缺路径的条目对客户端没有意义。
   */
  const workspacesFor = (context: Context) => {
    const repository = options.teamRepository;
    if (!repository) return [];
    const toEntry = (project: {
      name: string;
      workspaceIdentity?: string;
      workspacePath?: string;
    }) =>
      project.workspacePath
        ? {
            label: project.name,
            path: project.workspacePath,
            ...(project.workspaceIdentity ? { workspaceIdentity: project.workspaceIdentity } : {}),
          }
        : undefined;

    if (adminCredential && hasValidCoreToken(context, adminCredential)) {
      return repository
        .listAllTeams()
        .flatMap((team) => repository.listProjects(team.teamId))
        .map(toEntry)
        .filter((entry) => entry !== undefined);
    }

    const accountAuth = options.accountAuth;
    if (!accountAuth) return [];
    const token = readSessionToken(context);
    const resolved = token ? accountAuth.resolveSession(token) : undefined;
    if (!resolved) return [];

    return listAccessibleProjects(repository, resolved.user.userId)
      .map(({ project }) => toEntry(project))
      .filter((entry) => entry !== undefined);
  };

  // FR-4.8：自托管分享服务的 7 个端点。写端点由闸门保护（见 sharedToken 的受保护前缀），
  // 读端点按分享码对匿名访客开放——这是分享的语义本身。
  const conversationShareStore = new ConversationShareStore({
    directory: join(getAppConfigDir(), CONVERSATION_SHARE_DIRECTORY_NAME),
  });
  void conversationShareStore.ensureDirectory();
  // 启动时清一次过期分享：过期只在读路径被当作「不存在」，字节不会自己消失，
  // 而自托管实例没人会手动清理（7 天 TTL × 长期运行 = 磁盘只增不减）。
  void conversationShareStore
    .pruneExpired()
    .then((removed) => {
      if (removed > 0) log.info(`pruned ${removed} expired conversation share(s)`);
    })
    .catch((error: unknown) => {
      log.warn(
        `conversation share prune failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    });
  registerConversationShareRoutes(app, {
    env: process.env,
    logger: log,
    store: conversationShareStore,
    ...(options.onShareEvent ? { audit: { record: options.onShareEvent } } : {}),
    // 审计里的主体口径与闸门同源（顺序即语义：共享凭据 = root）。这里再解析一次是有意的：
    // 闸门只回答「放不放行」，而审计要回答「是谁」，两件事不该耦合在同一处。
    actorFor: (context) =>
      describeCoreCaller(
        resolveCoreCallerIdentity(context, {
          accountAuth: options.accountAuth,
          adminCredential,
        }),
      ),
    // 授权侧的同一份身份（FR-4.8 的 private 读取与撤销都按它判）：一次解析出三个字段，
    // 路由层不必再认识 `CoreCallerIdentity` 的形状。
    callerFor: (context) => {
      const identity = resolveCoreCallerIdentity(context, {
        accountAuth: options.accountAuth,
        adminCredential,
      });
      return {
        actor: describeCoreCaller(identity),
        isAdmin: identity.kind === "account" && identity.user.role === "admin",
        isRoot: identity.kind === "shared-root",
      };
    },
    // 读端点限流键与闸门同源（FR-4.5 的信任边界）：两份实现会让"闸门按代理地址计数、
    // 读限流按对端地址计数"，在反代后面直接失真。
    resolveSource: (context) => resolveAuthSource(context, trustedProxy),
  });

  // 审计导出（FR-9.10）：注册在闸门**之后**，所以匿名访问由闸门统一 401；
  // 路由内部再用 `requireAdmin` 判「谁能整体导出」（授权问题，与认证分开）。
  if (options.auditLog) {
    registerAuditRoutes(app, {
      auditLog: options.auditLog,
      ...(options.accountAuth ? { accountAuth: options.accountAuth } : {}),
      ...(isServerCredential ? { isServerCredential } : {}),
    });
  }

  // 自托管权益/额度（FR-4.15 的接口位）：套餐与额度看板的数据源；闸门之后注册（匿名 401）。
  registerEntitlementRoutes(app, {
    accountAuth: options.accountAuth,
    readBudget: options.readEntitlementBudget,
    readUsedMicroUnits: options.readEntitlementUsedMicroUnits,
  });

  // 服务信息与存活探针拆到 `infoRoutes.ts`（这个文件顶着 400 行上限）。
  registerInfoRoutes(app, { info, workspacesFor });
  app.get(
    "/ws",
    upgradeWebSocket((context) => ({
      onOpen(_event, socket) {
        // FR-4.4：连接建立时按调用者解析一次工作区范围，整条连接都用它过滤。
        // `resolveCoreCallerIdentity` 与闸门同源（顺序即语义：共享凭据 = root）。
        const identity = resolveCoreCallerIdentity(context, {
          accountAuth: options.accountAuth,
          adminCredential,
        });
        const scope = resolveConnectionWorkspaceScope({
          identity,
          repository: options.teamRepository,
        });
        exposeWebSocket(socket.raw as WebSocket, services, "web-remote-replayable", scope);
      },
    })),
  );
  app.get(
    "/ws/host",
    upgradeWebSocket(() => ({
      onOpen(_event, socket) {
        exposeWebSocket(
          socket.raw as WebSocket,
          services,
          "desktop-continuous",
          // host capability 通道是受能力门禁保护的桌面可信连接，不做工作区范围收敛。
          { kind: "all" },
          options.topicResourcePeers,
        );
      },
    })),
  );
  // FR-4.4：capability 的申领与消费拆到 `hostCapabilityRoutes.ts`（这个文件顶着 400 行上限）。
  registerHostCapabilityRoutes(app, {
    authorizeDispatch,
    capabilities,
    headerName: QUIN_RPC_HOST_CAPABILITY_HEADER,
  });
  let resolveListening: (value: { port: number }) => void = () => undefined;
  const listening = new Promise<{ port: number }>((resolve) => {
    resolveListening = resolve;
  });
  const server = serve(
    {
      fetch: app.fetch,
      hostname: host,
      port: options.port ?? 0,
      // FR-4.5：配置了证书就用 https 监听；未配置时保持明文（本机回环与
      // 「前面已有反代」都是合法部署，强制 TLS 会让它们都起不来）。
      ...(options.tls ? { createServer: options.tls.createHttpsServer } : {}),
    },
    () => {
      const address = server.address();
      resolveListening({
        port: typeof address === "object" && address ? address.port : (options.port ?? 0),
      });
    },
  );
  injectWebSocket(server);
  const { port } = await listening;
  return {
    host,
    port,
    close: async () => {
      await closeWebSocketServer(wss);
      await new Promise<void>((resolve, reject) =>
        server.close((error?: Error) => (error ? reject(error) : resolve())),
      );
    },
  };
}
