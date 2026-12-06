/* eslint-disable max-lines -- HTTP、WebSocket 与静态资源路由集中注册，保持同一鉴权顺序。 */
import { randomUUID } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import type { Server } from "node:http";
import { basename, extname, relative, resolve, sep } from "node:path";
import { hostname } from "node:os";
import { Hono, type Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { buildAppContentSecurityPolicy, cspHeaderName, resolveCspEnforcement } from "@quin/shared";
import { createCollabRoute, type CollabRouteHandle } from "./collab/collabRoute.js";
import { registerPushRoutes } from "./push.js";
import { registerPromptPolishRoutes } from "./promptPolish.js";
import { resolvePromptPolishCredential } from "./promptPolishCredential.js";
import {
  allowsBearerSharedToken,
  buildSharedTokenCookie,
  isStaticFallbackAllowed,
  isTokenProtectedPath,
  readSharedToken,
} from "@quin/services";
import { serve } from "@hono/node-server";
import { createNodeWebSocket } from "@hono/node-ws";
import { WebSocket as WsWebSocket, type WebSocket } from "ws";
import {
  Emitter,
  VSBuffer,
  SocketProtocol,
  ChannelServer,
  ChannelClient,
  LoggingChannelServer,
  ProxyChannel,
  type IChannelServer,
  type ISocket,
} from "@quin/rpc";
import type { TopicResourcePeers } from "@quin/services/node";
import { TOPIC_RESOURCE_RELAY_CHANNEL } from "@quin/shared";
import {
  ServiceCollection,
  IQuinAgentService,
  createQuinAgentConnectionScope,
  IFileService,
  IGitService,
  ISystemService,
  ITerminalService,
  IBotsService,
  IProviderProvisioningTargetService,
} from "@quin/services";
import {
  botProviders,
  formatLogPrefix,
  formatZodError,
  remoteTargetSchema,
  SERVER_REMOTE_PROTOCOL_VERSION,
  QUIN_RPC_HOST_CAPABILITY_HEADER,
  QUIN_VERSION,
  type BotProvider,
  type ServerRemoteInfo,
  type ServerRemoteWorkspaceInfo,
} from "@quin/shared";
import { connectRemote, createRemoteBackend, type RemoteConnection } from "./remote/index.js";
import { createHostCapabilityStore } from "./hostCapability.js";
import { RemoteControlStatusStore } from "./remoteControlStatus.js";

function wrapWebSocket(ws: WebSocket): ISocket {
  const onData = new Emitter<VSBuffer>();
  const onClose = new Emitter<void>();
  const onEnd = new Emitter<void>();

  ws.on("message", (raw: Buffer | ArrayBuffer | Buffer[]) => {
    const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(raw as ArrayBuffer);
    onData.fire(VSBuffer.wrap(new Uint8Array(buf)));
  });
  ws.on("close", () => {
    onClose.fire();
    onEnd.fire();
  });
  ws.on("error", () => {
    onClose.fire();
    onEnd.fire();
  });

  return {
    onData: onData.event,
    onClose: onClose.event,
    onEnd: onEnd.event,
    write(buffer: VSBuffer) {
      if (ws.readyState === ws.OPEN) {
        ws.send(buffer.buffer);
      }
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

const log = (...args: unknown[]) =>
  console.log(formatLogPrefix("quin-server:http", process.pid), ...args);

/**
 * 手机 `/ws` 的服务面代理：每个通道都转发给已连接的桌面 Host relay。
 *
 * 通道清单仍由本地 `ServiceCollection` 驱动（与 Host 同源），但实现体换成 host 代理；
 * 手机实际能看见哪些通道由 Host 侧的 `WEB_REMOTE_REPLAYABLE_ALLOWED_CHANNELS` fail-closed 决定。
 */
class HostProxyChannelServer implements IChannelServer {
  constructor(
    private readonly inner: IChannelServer,
    private readonly host: ChannelClient,
  ) {}

  registerChannel(channelName: string): void {
    const service = ProxyChannel.toService(this.host.getChannel(channelName));
    this.inner.registerChannel(channelName, ProxyChannel.fromService(service));
  }
}

function setupChannelServer(
  ws: WebSocket,
  services: ServiceCollection,
  clientMode: "desktop-continuous" | "web-remote-replayable",
  onDisconnect?: () => void,
  resourcePeers?: TopicResourcePeers,
  hostClient?: ChannelClient,
) {
  const socket = wrapWebSocket(ws);
  const protocol = new SocketProtocol(socket);
  const rawServer = new ChannelServer(protocol, "server");
  // 用日志中间件包装，统一记录所有 RPC 调用
  const server = new LoggingChannelServer(rawServer, log);
  const agentService = services.getOptional(IQuinAgentService);
  const reverseClient =
    clientMode === "desktop-continuous" && resourcePeers ? new ChannelClient(protocol) : undefined;
  const peer = reverseClient
    ? resourcePeers?.attach(reverseClient.getChannel(TOPIC_RESOURCE_RELAY_CHANNEL))
    : undefined;
  const connectionScope = agentService
    ? createQuinAgentConnectionScope(peer ? peer.wrapAgent(agentService) : agentService, {
        connectionId: `server-ws-${randomUUID()}`,
        clientMode,
        role: clientMode === "desktop-continuous" ? "trusted-host-relay" : "terminal-client",
      })
    : undefined;
  const overrides = new Map<string, unknown>();
  if (connectionScope) {
    overrides.set(IQuinAgentService.channelName, connectionScope.service);
  }
  // Provisioning 携带跨 Environment 凭据，只允许 Desktop trusted host 使用；普通 Web
  // remote/replayable 客户端即使知道频道名，也不能获得 target 写入接口。
  if (
    clientMode !== "desktop-continuous" &&
    services.getOptional(IProviderProvisioningTargetService)
  ) {
    overrides.set(IProviderProvisioningTargetService.channelName, {
      apply: async () => {
        throw new Error("Provider Provisioning 仅支持受信 Desktop Host");
      },
    });
  }
  // 桌面 Host relay 已连接时，手机拿到的是 Host 的实时服务；否则保留本地降级行为。
  const exposureTarget: IChannelServer = hostClient
    ? new HostProxyChannelServer(server, hostClient)
    : server;
  services.exposeOnChannelServer(exposureTarget, overrides);
  socket.onClose(() => {
    onDisconnect?.();
    peer?.dispose();
    reverseClient?.dispose();
    void connectionScope?.dispose();
    rawServer.dispose();
  });
}

/** 存储 web 模式下的远程连接，key 为随机 ID */
const remoteConnections = new Map<string, RemoteConnection>();

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export interface HttpServerOptions {
  topicResourcePeers?: TopicResourcePeers;
  serverId?: string;
  name?: string;
  host?: string;
  authRequired?: boolean;
  authToken?: string;
  spaFallback?: boolean;
  staticRoot?: string;
  workspaces?: ServerRemoteWorkspaceInfo[];
  /** 自托管 Bot webhook 入站（FR-16.10 / FR-4.16）；不传 = 不挂 webhook 路由。 */
  /** CRDT 协同（FR-5）：`/ws/collab` 的房间服务参数。 */
  collab?: {
    /** 快照目录；不传则不落盘（内存房间）。 */
    storageDir?: string;
    idleTtlMs?: number;
    sweepIntervalMs?: number;
    maxConnectionsPerRoom?: number;
    maxRooms?: number;
  };
}

function readTrimmedEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function resolveServerId(options: HttpServerOptions): string {
  return (
    options.serverId?.trim() || readTrimmedEnv("QUIN_SERVER_ID") || hostname() || "quin-server"
  );
}

function resolveServerWorkspaces(options: HttpServerOptions): ServerRemoteWorkspaceInfo[] {
  if (options.workspaces) {
    return options.workspaces;
  }
  const workspacePath = readTrimmedEnv("QUIN_SERVER_WORKSPACE") || process.cwd();
  return [
    {
      path: workspacePath,
      label: basename(workspacePath) || workspacePath,
    },
  ];
}

/**
 * 服务端鉴权凭据的唯一环境变量名。
 *
 * FR-4.13（P0）：这里曾读 `QUIN_SERVER_TOKEN`，而真正的鉴权闸门 `entry-http.ts` 读
 * `QUIN_SERVER_AUTH_TOKEN`。两个名字指向同一件事，后果是静默的不安全：
 * 只设 `QUIN_SERVER_TOKEN` 时 `createHttpServer` 拿不到 `authToken`，鉴权 middleware
 * **根本没被安装**，但 `/api/server-info` 仍回报 `authRequired: true` ——
 * 客户端据此弹出凭据输入，服务端却放行一切。
 *
 * 收敛为单一名字后，`authRequired` 的判定与 middleware 的实际安装来自同一个解析结果，
 * 两者不可能再分叉。README、`scripts/quin-distribution/runner.mjs`、`entry-http.ts`
 * 用的都是这个名字。
 */
const SERVER_AUTH_TOKEN_ENV = "QUIN_SERVER_AUTH_TOKEN";

function resolveAuthToken(options: HttpServerOptions): string | undefined {
  return options.authToken?.trim() || readTrimmedEnv(SERVER_AUTH_TOKEN_ENV);
}

function createServerInfo(options: HttpServerOptions): ServerRemoteInfo {
  return {
    serverId: resolveServerId(options),
    ...(options.name?.trim() || readTrimmedEnv("QUIN_SERVER_NAME")
      ? { name: options.name?.trim() || readTrimmedEnv("QUIN_SERVER_NAME") }
      : {}),
    version: QUIN_VERSION,
    protocolVersion: SERVER_REMOTE_PROTOCOL_VERSION,
    authRequired: options.authRequired ?? Boolean(resolveAuthToken(options)),
    workspaces: resolveServerWorkspaces(options),
    capabilities: {
      desktopContinuous: true,
      websocketRpc: true,
    },
  };
}

const staticMimeTypes: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

/**
 * 校验共享凭据。
 *
 * 传送方式（受保护前缀、cookie 名、解析与编码）收敛到 `@quin/services` 的
 * `sharedToken.ts`——此前本文件与 `quin-server-cli` 各维护一份，是 FR-12 点名的漂移源。
 * 这里保留的只有「本 server 怎么校验这个值」（与配置的 token 直接比对）。
 *
 * 顺带修掉一个静默缺陷：原先读取 cookie 时**没有** `decodeURIComponent`，
 * 而写入时用了 `encodeURIComponent`。凭据含需要转义的字符时，query 那条路正常、
 * cookie 那条路永远验证不过——收敛后两者共用同一对编解码函数。
 */
function hasValidToken(c: Context, authToken: string): boolean {
  const pathname = new URL(c.req.url).pathname;
  const reading = readSharedToken({
    // 与 Core 同一口径：Bearer 只在分享写端点上放行，其余路径维持 query/cookie。
    authorizationHeader: allowsBearerSharedToken(pathname)
      ? c.req.header("authorization")
      : undefined,
    cookieHeader: c.req.header("cookie"),
    requestUrl: c.req.url,
  });
  if (!reading || reading.token !== authToken) return false;
  if (reading.source === "query") c.header("Set-Cookie", buildSharedTokenCookie(reading.token));
  return true;
}

function isInsideDirectory(root: string, candidate: string): boolean {
  const diff = relative(root, candidate);
  return diff === "" || (!diff.startsWith("..") && !diff.includes(`..${sep}`));
}

async function resolveStaticFile(
  staticRoot: string,
  pathname: string,
  spaFallback: boolean,
): Promise<string | null> {
  const root = resolve(staticRoot);
  const normalizedPathname = pathname === "/" ? "/index.html" : pathname;
  const relativePath = decodeURIComponent(normalizedPathname).replace(/^\/+/, "");
  let candidate = resolve(root, relativePath);
  if (!isInsideDirectory(root, candidate)) {
    return null;
  }

  try {
    const candidateStat = await stat(candidate);
    if (candidateStat.isDirectory()) {
      candidate = resolve(candidate, "index.html");
      if (!isInsideDirectory(root, candidate)) {
        return null;
      }
      const indexStat = await stat(candidate);
      return indexStat.isFile() ? candidate : null;
    }
    if (candidateStat.isFile()) {
      return candidate;
    }
  } catch {
    // 静态资源未命中时再进入 SPA fallback，保留真实文件错误的 404 语义。
  }

  if (!spaFallback || !isStaticFallbackAllowed(pathname)) {
    return null;
  }
  const indexFile = resolve(root, "index.html");
  try {
    const indexStat = await stat(indexFile);
    return indexStat.isFile() ? indexFile : null;
  } catch {
    return null;
  }
}

function staticContentType(filePath: string): string {
  return staticMimeTypes[extname(filePath).toLowerCase()] ?? "application/octet-stream";
}

export function createHttpServer(
  services: ServiceCollection,
  port = 3030,
  options: HttpServerOptions = {},
) {
  const app = new Hono();
  const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });
  const hostCapabilities = createHostCapabilityStore();
  // 手机远控的桌面 Host relay：main 把 Host 侧 loopback relay 的端口与 token 交过来，
  // 这里作为客户端连上去，之后手机 `/ws` 的 RPC 全部经由它转发到桌面 Host。
  let mobileHostRelay: { ws: WebSocket; client: ChannelClient } | null = null;
  const closeMobileHostRelay = () => {
    const current = mobileHostRelay;
    mobileHostRelay = null;
    current?.ws.close();
  };
  // 手机远控会话状态：/ws 客户端计数 + offline 模式（桌面「停止」后服务不退出，
  // 手机端据此渲染「桌面端已离线」页——对齐官方 relay 的离线语义）。
  const remoteControlStatus = new RemoteControlStatusStore();

  const authToken = resolveAuthToken(options);
  // `authRequired` 是唯一权威：它既决定对外宣称的状态（`/api/server-info`），
  // 也决定 middleware 装不装。此前两者各判各的，产生两个静默分叉：
  //   ① 只设 `QUIN_SERVER_TOKEN` → 宣称需要鉴权，middleware 却没装，实际放行一切；
  //   ② `authRequired: false` 但解析出了凭据 → 宣称无需鉴权，实际却对 /api、/ws 返回 401。
  // PRD FR-4.13 与 R11「默认安全」要求这两个方向都不成立。
  const authRequired = options.authRequired ?? Boolean(authToken);

  if (authRequired) {
    // 要求鉴权却拿不到任何凭据时必须当场失败。否则客户端会老老实实索要凭据、
    // 而服务端无从校验——PRD 验收「非回环监听未配置凭据时启动失败并给出明确指引」。
    if (!authToken) {
      throw new Error(
        `Server auth is required but no credential was provided. Set ${SERVER_AUTH_TOKEN_ENV} ` +
          "or pass the `authToken` option; pass `authRequired: false` explicitly for a local-only server.",
      );
    }

    app.use("*", async (c, next) => {
      const pathname = new URL(c.req.url).pathname;
      const validToken = hasValidToken(c, authToken);
      if (!isTokenProtectedPath(pathname) || validToken) {
        await next();
        return;
      }
      return c.json({ error: "Unauthorized" }, 401);
    });
  }

  app.get("/api/server-info", (c) => c.json(createServerInfo(options)));
  app.post("/api/rpc-host-capability", (c) => c.json(hostCapabilities.issue()));

  // 手机远控会话状态（鉴权由 /api/* 中间件统一负责）：
  // - status：桌面 main 轮询「手机已连接」徽章；手机端启动/断线时判断离线页。
  // - offline：桌面「停止」入口，把服务切到 offline 模式（服务继续存活托管离线页）。
  app.get("/api/remote-control/status", (c) => c.json(remoteControlStatus.snapshot()));
  app.post("/api/remote-control/offline", (c) => {
    remoteControlStatus.goOffline("Desktop disconnected this Web remote control session.");
    return c.json(remoteControlStatus.snapshot());
  });

  // 手机远控的 Host relay 接入：桌面 main 在 Host 侧 relay 就绪后调用。
  // 共享令牌闸门负责 /api/* 鉴权；这里的 token 是 Host 端一次性握手凭据，
  // 防止同机其它进程误连 loopback 端口。
  app.post("/api/host-relay", async (c) => {
    const body = (await c.req.json().catch(() => null)) as {
      port?: unknown;
      token?: unknown;
    } | null;
    const port = body?.port;
    const relayToken = body?.token;
    if (
      typeof port !== "number" ||
      !Number.isInteger(port) ||
      port <= 0 ||
      typeof relayToken !== "string" ||
      relayToken.length === 0
    ) {
      return c.json({ error: "Invalid host relay payload" }, 400);
    }
    closeMobileHostRelay();
    try {
      const ws = new WsWebSocket(`ws://127.0.0.1:${port}/?token=${encodeURIComponent(relayToken)}`);
      // 必须在 open 之前挂上协议：Host relay 的 Initialize 帧紧跟握手到达，
      // 等 open 再包装会丢掉它，客户端会一直停在 Uninitialized 并让 RPC 永久挂起。
      const client = new ChannelClient(new SocketProtocol(wrapWebSocket(ws)));
      await new Promise<void>((resolve, reject) => {
        ws.once("open", () => resolve());
        ws.once("error", (error) => reject(error));
      });
      mobileHostRelay = { ws, client };
      ws.on("close", () => {
        if (mobileHostRelay?.ws === ws) mobileHostRelay = null;
      });
      log(`[host-relay] connected port=${port}`);
      return c.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log(`[host-relay] connect failed: ${message}`);
      return c.json({ error: "Host relay unavailable" }, 502);
    }
  });

  // 推送（FR-8）：公钥、登记、注销。鉴权由上面的 `/api/*` 中间件统一负责——
  // 这里不另造闸门，免得两套校验里有一处忘记上锁。
  registerPushRoutes(app);

  // 智能优化提示词（POST /api/prompt-polish，SSE）：凭证从 IModelSelectionService
  // 现取（用户已配置且已选择的模型），/api/ 前缀自动进入共享令牌闸门。
  registerPromptPolishRoutes(app, {
    resolveCredential: resolvePromptPolishCredential(services),
  });

  // 普通 `/ws` 永远是 terminal-client；浏览器/任意客户端设置旧 mode header
  // 都不能再把自己提升为 trusted host。
  app.get(
    "/ws",
    upgradeWebSocket(() => ({
      onOpen(_event, ws) {
        // 桌面已主动关闭远控时不再接受新的手机连接；已打开的页面靠 status
        // 端点感知离线并渲染「桌面端已离线」页（4001 供排查用）。
        if (!remoteControlStatus.isActive()) {
          (ws.raw as WebSocket | undefined)?.close(4001, "desktop-offline");
          return;
        }
        remoteControlStatus.registerClient();
        setupChannelServer(
          ws.raw as WebSocket,
          services,
          "web-remote-replayable",
          () => remoteControlStatus.unregisterClient(),
          undefined,
          mobileHostRelay?.client,
        );
      },
    })),
  );

  const upgradeTrustedHostWebSocket = upgradeWebSocket(() => ({
    onOpen(_event, ws) {
      setupChannelServer(
        ws.raw as WebSocket,
        services,
        "desktop-continuous",
        undefined,
        options.topicResourcePeers,
      );
    },
  }));
  app.use("/ws/host", async (c, next) => {
    const capability = c.req.header(QUIN_RPC_HOST_CAPABILITY_HEADER);
    if (!hostCapabilities.consume(capability)) {
      return c.json({ error: "Invalid or expired host capability" }, 401);
    }
    await next();
  });
  app.get("/ws/host", upgradeTrustedHostWebSocket);

  // Web 模式下发起远程连接
  app.post("/api/connect-remote", async (c) => {
    const rawBody = await c.req.json();
    const parsedBody = remoteTargetSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return c.json({ error: `Invalid request body: ${formatZodError(parsedBody.error)}` }, 400);
    }
    const body = parsedBody.data;

    try {
      const backend = await createRemoteBackend(body);
      const connection = await connectRemote(backend);
      const id = generateId();
      remoteConnections.set(id, connection);

      return c.json({ id });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return c.json({ error: message }, 500);
    }
  });

  const handleBotCallback = async (c: Context) => {
    const provider = c.req.param("provider") as BotProvider;
    if (!botProviders.includes(provider)) {
      return c.json({ error: `Unsupported provider: ${provider}` }, 400);
    }
    if (provider !== "webhook") {
      return c.json({ error: `Provider ${provider} does not support HTTP callbacks.` }, 400);
    }
    const botsService = services.getOptional(IBotsService);
    if (!botsService) {
      return c.json({ error: "Bots service is not available." }, 503);
    }
    const rawBodyText = await c.req.text().catch(() => "");
    let rawBody: unknown = {};
    if (rawBodyText) {
      try {
        rawBody = JSON.parse(rawBodyText) as unknown;
      } catch {
        rawBody = { payload: rawBodyText };
      }
    }
    const webhookSecret = c.req.header("x-quin-bot-secret");
    const botId = c.req.param("botId");
    const result = await botsService.handleProviderCallbackResponse(provider, {
      ...(typeof rawBody === "object" && rawBody !== null ? rawBody : { payload: rawBody }),
      rawBody: rawBodyText,
      ...(botId ? { botId } : {}),
      ...(webhookSecret ? { webhookSecret } : {}),
    });
    const responseBody = result.responseBody ?? { ok: result.ok, replies: result.replies };
    if (result.status === 400) {
      return c.json(responseBody, 400);
    }
    if (result.status === 401) {
      return c.json(responseBody, 401);
    }
    if (result.status === 503) {
      // Bugfix：Bot 业务失败必须把可重试状态透传给 HTTP provider；返回 200 会让
      // webhook/网关误以为消息已消费，效果与提前提交 Telegram offset 相同。
      return c.json(responseBody, 503);
    }
    return c.json(responseBody, 200);
  };

  app.post("/api/bots/:provider", handleBotCallback);
  app.post("/api/bots/:provider/:botId", handleBotCallback);

  // 远程连接的 WebSocket 端点，将远程 services 桥接给浏览器
  app.get(
    "/ws/remote/:id",
    upgradeWebSocket((c) => {
      const id = c.req.param("id");
      return {
        onOpen(_event, ws) {
          if (!id) {
            ws.close(4000, "Missing remote connection id");
            return;
          }
          const connection = remoteConnections.get(id);
          if (!connection) {
            ws.close(4004, "Remote connection not found");
            return;
          }
          // 一个连接只给一个 WS 客户端使用，取出后从 Map 移除
          remoteConnections.delete(id);

          // 将远程 services 包装为 ServiceCollection，复用 exposeOnChannelServer 统一注册
          const remoteServices = new ServiceCollection()
            .register(IFileService, connection.services.fileService)
            .register(IGitService, connection.services.gitService)
            .register(ISystemService, connection.services.systemService)
            .register(ITerminalService, connection.services.terminalService);

          setupChannelServer(ws.raw as WebSocket, remoteServices, "web-remote-replayable");
        },
      };
    }),
  );

  const collabRoute = createCollabRoute({
    ...(options.collab?.storageDir ? { storageDir: options.collab.storageDir } : {}),
    ...(options.collab?.idleTtlMs !== undefined ? { idleTtlMs: options.collab.idleTtlMs } : {}),
    ...(options.collab?.sweepIntervalMs !== undefined
      ? { sweepIntervalMs: options.collab.sweepIntervalMs }
      : {}),
    ...(options.collab?.maxConnectionsPerRoom !== undefined
      ? { maxConnectionsPerRoom: options.collab.maxConnectionsPerRoom }
      : {}),
    ...(options.collab?.maxRooms !== undefined ? { maxRooms: options.collab.maxRooms } : {}),
  });
  // 协同房间：与 `/ws`（会话流）刻意分开——两者的恢复语义不同（FR-5 只需房间内收敛，
  // 不涉及 owner/lease 与 stale run 防护），混在一条链路上会让两边都不敢改。
  app.get(
    "/ws/collab",
    upgradeWebSocket(() => collabRoute.websocketHandler()),
  );

  // CSP 策略在启动时算一次：请求处理路径里不该重复拼字符串，也不该读环境变量。
  const cspEnforcement = resolveCspEnforcement(process.env);
  const cspHeader = cspHeaderName(cspEnforcement);
  const cspPolicy = buildAppContentSecurityPolicy({
    enforcement: cspEnforcement,
    mode: "production",
  });

  if (options.staticRoot?.trim()) {
    const staticRoot = options.staticRoot.trim();
    app.get("*", async (c) => {
      const pathname = new URL(c.req.url).pathname;
      const filePath = await resolveStaticFile(staticRoot, pathname, options.spaFallback ?? true);
      if (!filePath) {
        return c.notFound();
      }
      const isDocument = filePath.endsWith(".html");
      return c.body(await readFile(filePath), 200, {
        "Cache-Control": filePath.endsWith("index.html")
          ? "no-cache"
          : "public, max-age=31536000, immutable",
        "Content-Type": staticContentType(filePath),
        // 渲染层 CSP（FR-6.11 的"三处"之一）：只在文档响应上带，与桌面/Web dev 共用同一份策略。
        // 默认 report-only（PRD 验收要求先观察再 enforce），用 QUIN_CSP_MODE=enforce 收紧。
        ...(isDocument ? { [cspHeader]: cspPolicy } : {}),
      });
    });
  }

  const server = serve({ fetch: app.fetch, hostname: options.host, port }, () => {
    const address = server.address();
    const listenPort = typeof address === "object" && address ? address.port : port;
    const listenHost = options.host?.trim() || "localhost";
    log(`http://${listenHost}:${listenPort}`);
  });

  injectWebSocket(server);

  server.on("close", () => {
    void collabRoute.handle.stop().catch(() => undefined);
  });
  // 句柄挂在 server 上：调用方（测试/嵌入式宿主）需要主动回收房间或读取统计，
  // 而 `createHttpServer` 的返回类型是 Node 的 Server，加一个可选属性比改返回结构影响面小。
  (server as Server & { collab?: CollabRouteHandle }).collab = collabRoute.handle;

  return server;
}
