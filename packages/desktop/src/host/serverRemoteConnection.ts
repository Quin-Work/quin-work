import { WebSocket, type RawData } from "ws";
import { connectViaProtocol } from "@quin/client";
import {
  Emitter,
  SocketProtocol,
  VSBuffer,
  ChannelServer,
  type IServerChannel,
  type ISocket,
} from "@quin/rpc";
import type { IServiceAccessor } from "@quin/services";
import {
  QUIN_RPC_HOST_CAPABILITY_HEADER,
  TOPIC_RESOURCE_RELAY_CHANNEL,
  serverRemoteHostCapabilitySchema,
  serverRemoteInfoSchema,
  type ServerConnectOptions,
  type ServerRemoteInfo,
} from "@quin/shared";

import {
  connectWebSocketOverDuplex,
  createReusableDuplexHttpAgent,
  requestJsonOverDuplex,
  type ServerRemoteDuplexFactory,
} from "./serverRemoteDuplexTransport.js";

export interface ServerRemoteEndpoints {
  infoUrl: string;
  wsUrl: string;
  hostCapabilityUrl: string;
  hostWsUrl: string;
}

export interface ServerRemoteConnection {
  serverInfo: ServerRemoteInfo;
  services: IServiceAccessor;
  dispose(): void;
}

export interface ServerRemoteConnectionOptions {
  topicResourceChannel?: IServerChannel;
  /** 取消令牌：握手、成员提交与建连都必须在取消后立刻收口。 */
  signal?: AbortSignal;
  /** 握手成功后提交成员关系；失败则整条连接作废，不留半成品。 */
  commitMembership?(sourceServerId: string): Promise<void>;
  fetchImpl?: typeof fetch;
  onClose?: (event: { code: number; reason: string }) => void;
}

export interface ServerRemoteDuplexConnectionOptions {
  topicResourceChannel?: IServerChannel;
  ingressToken: string;
  createConnection: ServerRemoteDuplexFactory;
  onClose?: (event: { code: number; reason: string }) => void;
}

function appendEndpointPath(basePath: string, endpointPath: string): string {
  const normalizedBase = basePath.replace(/\/+$/g, "");
  return normalizedBase ? `${normalizedBase}${endpointPath}` : endpointPath;
}

function stripWebSocketEndpointPath(pathname: string): string {
  const normalizedPath = pathname.replace(/\/+$/g, "");
  if (normalizedPath.endsWith("/ws/host")) {
    return normalizedPath.slice(0, -"/ws/host".length);
  }
  if (normalizedPath.endsWith("/ws")) {
    return normalizedPath.slice(0, -"/ws".length);
  }
  return normalizedPath;
}

export function resolveServerRemoteEndpoints(serverUrl: string): ServerRemoteEndpoints {
  const trimmedUrl = serverUrl.trim();
  if (!trimmedUrl) {
    throw new Error("Server URL is required");
  }

  const infoUrl = new URL(trimmedUrl);
  const wsUrl = new URL(trimmedUrl);
  const hostCapabilityUrl = new URL(trimmedUrl);
  const hostWsUrl = new URL(trimmedUrl);
  const infoBasePath = stripWebSocketEndpointPath(infoUrl.pathname);
  const wsBasePath = stripWebSocketEndpointPath(wsUrl.pathname);
  const hostCapabilityBasePath = stripWebSocketEndpointPath(hostCapabilityUrl.pathname);
  const hostWsBasePath = stripWebSocketEndpointPath(hostWsUrl.pathname);

  switch (infoUrl.protocol) {
    case "http:":
    case "https:":
      wsUrl.protocol = infoUrl.protocol === "https:" ? "wss:" : "ws:";
      hostWsUrl.protocol = wsUrl.protocol;
      break;
    case "ws:":
    case "wss:":
      infoUrl.protocol = infoUrl.protocol === "wss:" ? "https:" : "http:";
      hostCapabilityUrl.protocol = infoUrl.protocol;
      break;
    default:
      throw new Error(`Unsupported server URL protocol: ${infoUrl.protocol}`);
  }

  infoUrl.pathname = appendEndpointPath(infoBasePath, "/api/server-info");
  wsUrl.pathname = appendEndpointPath(wsBasePath, "/ws");
  hostCapabilityUrl.pathname = appendEndpointPath(
    hostCapabilityBasePath,
    "/api/rpc-host-capability",
  );
  hostWsUrl.pathname = appendEndpointPath(hostWsBasePath, "/ws/host");
  infoUrl.search = "";
  wsUrl.search = "";
  hostCapabilityUrl.search = "";
  hostWsUrl.search = "";
  infoUrl.hash = "";
  wsUrl.hash = "";
  hostCapabilityUrl.hash = "";
  hostWsUrl.hash = "";

  return {
    infoUrl: infoUrl.toString(),
    wsUrl: wsUrl.toString(),
    hostCapabilityUrl: hostCapabilityUrl.toString(),
    hostWsUrl: hostWsUrl.toString(),
  };
}

function authenticatedUrl(url: string, target: ServerConnectOptions): string {
  const token = target.token?.trim();
  if (!token) return url;
  const authenticated = new URL(url);
  authenticated.searchParams.set("token", token);
  return authenticated.toString();
}

function wrapNodeWebSocket(
  ws: WebSocket,
  onClose?: (event: { code: number; reason: string }) => void,
): ISocket {
  const onData = new Emitter<VSBuffer>();
  const onSocketClose = new Emitter<void>();
  const onEnd = new Emitter<void>();

  const fireClosed = (code: number, reason: Buffer) => {
    onClose?.({ code, reason: reason.toString("utf8") });
    onSocketClose.fire();
    onEnd.fire();
  };

  ws.on("message", (raw: RawData) => {
    const data = Array.isArray(raw)
      ? Buffer.concat(raw)
      : Buffer.isBuffer(raw)
        ? raw
        : Buffer.from(raw);
    onData.fire(VSBuffer.wrap(new Uint8Array(data)));
  });
  ws.on("close", fireClosed);
  ws.on("error", () => {
    onSocketClose.fire();
    onEnd.fire();
  });

  return {
    onData: onData.event,
    onClose: onSocketClose.event,
    onEnd: onEnd.event,
    write(buffer: VSBuffer) {
      if (ws.readyState === WebSocket.OPEN) {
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

async function fetchServerInfo(
  infoUrl: string,
  target: ServerConnectOptions,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<ServerRemoteInfo> {
  const token = target.token?.trim();
  const response = await fetchImpl(authenticatedUrl(infoUrl, target), {
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
    signal,
  });
  if (!response.ok) {
    throw new Error(`Server info request failed: ${response.status}`);
  }
  const rawBody = await response.json();
  const parsed = serverRemoteInfoSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new Error("Server info response is invalid");
  }
  return parsed.data;
}

async function fetchHostCapability(
  capabilityUrl: string,
  target: ServerConnectOptions,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetchImpl(authenticatedUrl(capabilityUrl, target), {
    method: "POST",
    signal,
  });
  if (!response.ok) {
    throw new Error(`Host capability request failed: ${response.status}`);
  }
  const parsed = serverRemoteHostCapabilitySchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Host capability response is invalid");
  }
  return parsed.data.capability;
}

/**
 * 在已 open 的 WebSocket 上建立 RPC 服务面。
 *
 * 必须能在 open 之前调用：隧道 Duplex 可能比普通 TCP 更快交付 upgrade 后首帧，
 * 若等 open Promise resolve 后才订阅 message，首帧会丢失，RPC 会永久停在 whenInitialized。
 */
function createNodeWebSocketServiceConnection(
  socket: WebSocket,
  serverInfo: ServerRemoteInfo,
  onClose?: (event: { code: number; reason: string }) => void,
  topicResourceChannel?: IServerChannel,
): IServiceAccessor {
  const rpcSocket = wrapNodeWebSocket(socket, onClose);
  const protocol = new SocketProtocol(rpcSocket);
  const reverseServer = topicResourceChannel
    ? new ChannelServer(protocol, "desktop-resource")
    : undefined;
  if (reverseServer && topicResourceChannel)
    reverseServer.registerChannel(TOPIC_RESOURCE_RELAY_CHANNEL, topicResourceChannel);
  rpcSocket.onClose(() => reverseServer?.dispose());
  // 受管 worktree 代理只在 Core 握手声明能力时创建（docs/git/worktree.md §6.1）：代理对象不能证明远端
  // 注册了频道，旧版本 Core 上订阅会打到不存在的频道。
  const managedWorktrees = serverInfo.capabilities.managedWorktrees === true;
  return connectViaProtocol(protocol, {
    managedWorktreeService: managedWorktrees,
    managedWorktreeInventoryService: managedWorktrees,
  });
}

function connectNodeWebSocket(
  wsUrl: string,
  target: ServerConnectOptions,
  capability: string,
  serverInfo: ServerRemoteInfo,
  options: ServerRemoteConnectionOptions,
): Promise<{ socket: WebSocket; services: IServiceAccessor }> {
  return new Promise((resolve, reject) => {
    const token = target.token?.trim();
    const socket = new WebSocket(authenticatedUrl(wsUrl, target), {
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        [QUIN_RPC_HOST_CAPABILITY_HEADER]: capability,
      },
    });
    let settled = false;
    // 取消必须在建连阶段就生效：否则用户关掉弹窗后 socket 仍会连上并占住一条 Host 连接。
    const abort = () => {
      socket.terminate();
      reject(options.signal?.reason ?? new Error("远程连接已取消"));
    };
    options.signal?.addEventListener("abort", abort, { once: true });
    const releaseAbort = () => options.signal?.removeEventListener("abort", abort);

    socket.once("error", (error) => {
      releaseAbort();
      if (!settled) {
        reject(error);
      }
    });
    socket.once("close", (code, reason) => {
      releaseAbort();
      if (!settled) {
        reject(
          new Error(
            reason.length > 0
              ? `WebSocket closed before ready: ${reason.toString("utf8")}`
              : `WebSocket closed before ready (${code})`,
          ),
        );
      }
    });
    socket.once("open", () => {
      releaseAbort();
      settled = true;
      resolve({
        socket,
        services: createNodeWebSocketServiceConnection(
          socket,
          serverInfo,
          options.onClose,
          options.topicResourceChannel,
        ),
      });
    });
  });
}

export async function connectServerRemote(
  target: ServerConnectOptions,
  options: ServerRemoteConnectionOptions = {},
): Promise<ServerRemoteConnection> {
  options.signal?.throwIfAborted();
  const endpoints = resolveServerRemoteEndpoints(target.url);
  const serverInfo = await fetchServerInfo(
    endpoints.infoUrl,
    target,
    options.fetchImpl ?? fetch,
    options.signal,
  );
  const capability = await fetchHostCapability(
    endpoints.hostCapabilityUrl,
    target,
    options.fetchImpl ?? fetch,
    options.signal,
  );
  const { socket, services } = await connectNodeWebSocket(
    endpoints.hostWsUrl,
    target,
    capability,
    serverInfo,
    options,
  );

  try {
    options.signal?.throwIfAborted();
    if (socket.readyState !== WebSocket.OPEN) throw new Error("Server closed during handshake");
    await options.commitMembership?.(serverInfo.serverId);
    options.signal?.throwIfAborted();
    if (socket.readyState !== WebSocket.OPEN)
      throw new Error("Server closed during membership commit");
    return {
      serverInfo,
      services,
      dispose() {
        socket.close();
      },
    };
  } catch (error) {
    // 成员提交失败/连接取消时尚未向 Registry 转移所有权，当前调用必须回收 socket。
    socket.terminate();
    throw error;
  }
}

/**
 * 通过调用方提供的 Duplex（SSH channel / proxy-stdio）连到 Source Server。
 *
 * server-info、host-capability 与 WebSocket upgrade 复用同一条 keep-alive 连接：
 * Docker/SSH 每建一条连接都要拉起远端 CLI 进程，三次握手若各建一条会耗尽冷启动预算。
 */
export async function connectServerRemoteOverDuplex(
  options: ServerRemoteDuplexConnectionOptions,
): Promise<ServerRemoteConnection> {
  const ingressToken = options.ingressToken.trim();
  if (!ingressToken) throw new Error("Source Server ingress token is required");
  const endpoints = resolveServerRemoteEndpoints("http://source-server.invalid");
  const authorization = { authorization: `Bearer ${ingressToken}` };
  const agent = await createReusableDuplexHttpAgent(options.createConnection);
  let socket: WebSocket | undefined;
  let services: IServiceAccessor | undefined;
  try {
    const infoResponse = await requestJsonOverDuplex<unknown>({
      url: endpoints.infoUrl,
      headers: authorization,
      createConnection: options.createConnection,
      agent,
    });
    if (infoResponse.status < 200 || infoResponse.status >= 300) {
      throw new Error(`Server info request failed: ${infoResponse.status}`);
    }
    const serverInfo = serverRemoteInfoSchema.safeParse(infoResponse.body);
    if (!serverInfo.success) throw new Error("Server info response is invalid");
    const capabilityResponse = await requestJsonOverDuplex<unknown>({
      url: endpoints.hostCapabilityUrl,
      method: "POST",
      headers: authorization,
      createConnection: options.createConnection,
      agent,
    });
    if (capabilityResponse.status < 200 || capabilityResponse.status >= 300) {
      throw new Error(`Host capability request failed: ${capabilityResponse.status}`);
    }
    const capability = serverRemoteHostCapabilitySchema.safeParse(capabilityResponse.body);
    if (!capability.success) throw new Error("Host capability response is invalid");
    socket = await connectWebSocketOverDuplex({
      url: endpoints.hostWsUrl,
      headers: {
        ...authorization,
        [QUIN_RPC_HOST_CAPABILITY_HEADER]: capability.data.capability,
      },
      createConnection: options.createConnection,
      agent,
      onSocketCreated: (webSocket) => {
        services = createNodeWebSocketServiceConnection(
          webSocket,
          serverInfo.data,
          options.onClose,
          options.topicResourceChannel,
        );
      },
    });
    if (!services) throw new Error("Source Server RPC protocol was not initialized");
    const exposedServices = services;
    return {
      serverInfo: serverInfo.data,
      services: exposedServices,
      dispose() {
        socket?.terminate();
        agent.destroy();
      },
    };
  } catch (error) {
    socket?.terminate();
    agent.destroy();
    throw error;
  }
}
