// 手机远控 → 桌面 Host 的 RPC 入口。
//
// 手机连的是 `@quin/server` 静态页与 relay，但会话和 agent 必须跑在桌面 Host 里：
// server 只做代理。这里在 Host 进程内起一个仅 loopback 的 WebSocket RPC 服务端，
// 把 Host 的服务集合按手机白名单暴露出去；server 连上后逐通道转发。这样手机看到的是
// 与桌面完全同一份会话状态，而不是 server 子进程另起 agent 的第二套 runtime。
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { WebSocketServer, type WebSocket } from "ws";
import {
  ChannelServer,
  Emitter,
  LoggingChannelServer,
  SocketProtocol,
  VSBuffer,
  type ISocket,
} from "@quin/rpc";
import {
  IQuinAgentService,
  createQuinAgentConnectionScope,
  type ServiceCollection,
} from "@quin/services";
import { exposeWindowHostAttachmentServices } from "./windowHostAttachmentRpcPolicy.js";

export interface MobileRelayHandle {
  readonly port: number;
  readonly token: string;
  close(): Promise<void>;
}

/** 手机通道的 clientMode：与 server `/ws` 一致，走既有的 mobile 方法级门禁。 */
const MOBILE_CLIENT_MODE = "web-remote-replayable" as const;

/** 与 `packages/server/src/http.ts` 的 `wrapWebSocket` 同构：ws 消息 ↔ rpc ISocket。 */
function wrapWebSocket(ws: WebSocket): ISocket {
  const onData = new Emitter<VSBuffer>();
  const onClose = new Emitter<void>();
  const onEnd = new Emitter<void>();

  ws.on("message", (raw: Buffer | ArrayBuffer | Buffer[]) => {
    const buffer = Buffer.isBuffer(raw) ? raw : Buffer.from(raw as ArrayBuffer);
    onData.fire(VSBuffer.wrap(new Uint8Array(buffer)));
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

/**
 * 启动手机远控的 Host 侧 relay。
 *
 * - 只监听 `127.0.0.1`：server 与 Host 同机，不新增对外端口。
 * - 一次性 token 走查询参数，由 main 转交给 server；校验失败立即断开。
 * - 服务面完全复用 `exposeWindowHostAttachmentServices`：手机白名单 + mobile 方法级门禁，
 *   不能因为走 relay 就放宽权限。
 */
export async function startMobileRelayServer(options: {
  services: ServiceCollection;
  logger?: (message: string) => void;
}): Promise<MobileRelayHandle> {
  const token = randomUUID().replace(/-/gu, "");
  const servers = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await new Promise<void>((resolve, reject) => {
    servers.once("listening", () => resolve());
    servers.once("error", reject);
  });
  const { port } = servers.address() as AddressInfo;
  const disposers = new Set<() => void>();

  servers.on("connection", (ws, request) => {
    const url = new URL(request.url ?? "/", "ws://127.0.0.1");
    if (url.searchParams.get("token") !== token) {
      ws.close(4401, "invalid-mobile-relay-token");
      return;
    }

    const socket = wrapWebSocket(ws);
    const protocol = new SocketProtocol(socket);
    const rawServer = new ChannelServer(protocol, "host-relay");
    const server = new LoggingChannelServer(rawServer, (line) => options.logger?.(line));
    const agentService = options.services.getOptional(IQuinAgentService);
    const connectionScope = agentService
      ? createQuinAgentConnectionScope(agentService, {
          connectionId: `mobile-relay-${randomUUID()}`,
          clientMode: MOBILE_CLIENT_MODE,
          role: "terminal-client",
        })
      : undefined;
    const overrides = new Map<string, unknown>();
    if (connectionScope) overrides.set(IQuinAgentService.channelName, connectionScope.service);
    exposeWindowHostAttachmentServices({
      server,
      services: options.services,
      clientMode: MOBILE_CLIENT_MODE,
      overrides,
    });

    const dispose = () => {
      rawServer.dispose();
      void connectionScope?.dispose();
      ws.close();
    };
    disposers.add(dispose);
    socket.onClose(() => {
      disposers.delete(dispose);
      dispose();
    });
  });

  return {
    port,
    token,
    async close() {
      for (const dispose of disposers) dispose();
      disposers.clear();
      // ws 服务端要等所有客户端断开才会回调 close；主动 terminate 避免停机被一条空闲连接挂住。
      for (const client of servers.clients) client.terminate();
      await new Promise<void>((resolve) => servers.close(() => resolve()));
    },
  };
}
