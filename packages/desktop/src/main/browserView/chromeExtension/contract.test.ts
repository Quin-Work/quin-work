import { createServer, type AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WebSocket, WebSocketServer } from "ws";
import { ChromeExtensionBridgeServer } from "./chromeExtensionBridgeServer.js";
import { ChromeExtensionBrowserBackend } from "./chromeExtensionBrowserBackend.js";
import {
  ChromeExtensionConnection,
  ChromeExtensionRequestError,
} from "./chromeExtensionConnection.js";
import {
  CHROME_EXTENSION_BRIDGE_PATH,
  QUIN_CHROME_EXTENSION_DEV_ID,
  type ChromeExtensionHello,
} from "./chromeExtensionProtocol.js";

const logger = { info: vi.fn(), warn: vi.fn(), debug: vi.fn() };
const EXTENSION_ORIGIN = `chrome-extension://${QUIN_CHROME_EXTENSION_DEV_ID}`;
const HELLO: ChromeExtensionHello = {
  type: "hello",
  protocolVersion: 1,
  extensionVersion: "0.1.3",
  instanceId: "instance-0123456789",
  browserName: "Google Chrome",
};

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
  vi.clearAllMocks();
});

/** 起一对真实 WebSocket：client 交给被测连接，server 端按测试需要回包。 */
async function createConnectionPair(): Promise<{
  connection: ChromeExtensionConnection;
  serverSocket: () => WebSocket | undefined;
  server: WebSocketServer;
}> {
  const wss = new WebSocketServer({ port: 0, host: "127.0.0.1" });
  await new Promise<void>((resolve) => wss.once("listening", resolve));
  const { port } = wss.address() as AddressInfo;
  const client = new WebSocket(`ws://127.0.0.1:${port}`);
  let serverSocket: WebSocket | undefined;
  wss.on("connection", (socket) => {
    serverSocket = socket;
  });
  await new Promise<void>((resolve) => client.once("open", resolve));
  await new Promise<void>((resolve) => {
    const timer = setInterval(() => {
      if (!serverSocket) return;
      clearInterval(timer);
      resolve();
    }, 5);
  });
  const connection = new ChromeExtensionConnection(client, HELLO);
  cleanups.push(() => void client.close());
  cleanups.push(() => void wss.close());
  return { connection, serverSocket: () => serverSocket, server: wss };
}

describe("chrome-extension-bridge contract", () => {
  it("只接受白名单扩展 Origin 的 WebSocket 升级", async () => {
    const port = await freePort();
    const server = new ChromeExtensionBridgeServer({
      appName: "Quin Work",
      ports: [port],
      logger,
      onConnection: vi.fn(),
    });
    await server.start();
    cleanups.push(() => server.close());

    const rejected = new WebSocket(`ws://127.0.0.1:${port}${CHROME_EXTENSION_BRIDGE_PATH}`, {
      headers: { Origin: "https://evil.example" },
    });
    const rejection = await new Promise<string>((resolve) => {
      rejected.on("error", (error) => resolve(error.message));
      rejected.on("open", () => resolve("opened"));
    });
    expect(rejection).not.toBe("opened");

    const accepted = new WebSocket(`ws://127.0.0.1:${port}${CHROME_EXTENSION_BRIDGE_PATH}`, {
      headers: { Origin: EXTENSION_ORIGIN },
    });
    cleanups.push(() => void accepted.close());
    await new Promise<void>((resolve) => accepted.once("open", resolve));
    accepted.send(JSON.stringify(HELLO));
    const welcome = await new Promise<{ type: string }>((resolve) =>
      accepted.once("message", (data) => resolve(JSON.parse(data.toString()))),
    );
    expect(welcome.type).toBe("welcome");
  });

  it("握手协议版本不兼容时关闭连接", async () => {
    const port = await freePort();
    const onConnection = vi.fn();
    const server = new ChromeExtensionBridgeServer({
      appName: "Quin Work",
      ports: [port],
      logger,
      onConnection,
    });
    await server.start();
    cleanups.push(() => server.close());

    const socket = new WebSocket(`ws://127.0.0.1:${port}${CHROME_EXTENSION_BRIDGE_PATH}`, {
      headers: { Origin: EXTENSION_ORIGIN },
    });
    cleanups.push(() => void socket.close());
    await new Promise<void>((resolve) => socket.once("open", resolve));
    const closed = new Promise<number>((resolve) => socket.once("close", (code) => resolve(code)));
    socket.send(JSON.stringify({ ...HELLO, protocolVersion: 99 }));
    expect(await closed).toBe(1002);
    expect(onConnection).not.toHaveBeenCalled();
  });

  it("请求按 id 关联响应，断线时在途请求按已下发失败", async () => {
    const { connection, serverSocket } = await createConnectionPair();
    const tabInfo = { tabId: 7, windowId: 1, url: "about:blank", title: "", active: true };
    serverSocket()?.on("message", (data) => {
      const request = JSON.parse(data.toString());
      serverSocket()?.send(JSON.stringify({ type: "response", id: request.id, result: tabInfo }));
    });
    await expect(connection.request("tabs.get", { tabId: 7 })).resolves.toEqual(tabInfo);

    connection.close();
    await expect(connection.request("tabs.get", { tabId: 7 })).rejects.toMatchObject({
      name: "ChromeExtensionRequestError",
      dispatched: false,
    });
  });

  it("同一 profile 重连后代次递增，旧代次命令一律 backend_unavailable", async () => {
    const backend = new ChromeExtensionBrowserBackend({ logger });
    cleanups.push(() => backend.close());
    const createStub = () => {
      let onCloseListener: (() => void) | undefined;
      const stub = {
        hello: HELLO,
        closed: false,
        closeReason: undefined,
        onEvent: () => () => undefined,
        onClose: (listener: () => void) => {
          onCloseListener = listener;
          return () => undefined;
        },
        close: () => onCloseListener?.(),
        request: vi.fn(async (method: string) =>
          method === "tabs.create"
            ? { tabId: 1, windowId: 1, url: "about:blank", title: "", active: true }
            : method === "tabs.get"
              ? { tabId: 1, windowId: 1, url: "about:blank", title: "", active: true }
              : {},
        ),
      };
      return stub;
    };
    const firstStub = createStub();
    backend.attachConnection(firstStub as unknown as ChromeExtensionConnection);
    const first = backend.descriptors()[0]!;
    expect(first.type).toBe("extension");
    expect(first.generation).toBe(1);

    // 旧代次：连接已被新实例替换后，旧 generation 的命令必须失败。
    const secondStub = createStub();
    backend.attachConnection(secondStub as unknown as ChromeExtensionConnection);
    const second = backend.descriptors()[0]!;
    expect(second.generation).toBe(2);

    const stale = await backend.execute(
      {
        requestId: "request-1",
        browserId: second.id,
        browserGeneration: first.generation,
        sessionId: "session-1",
        workspaceKey: "workspace",
      },
      { method: "list" },
    );
    expect(stale.ok).toBe(false);
    expect(stale.error?.code).toBe("backend_unavailable");
  });

  it("tab 生命周期命令走扩展请求，串行队列与未知 tab 校验生效", async () => {
    const backend = new ChromeExtensionBrowserBackend({ logger });
    cleanups.push(() => backend.close());
    const request = vi.fn(async (method: string) =>
      method === "tabs.create"
        ? { tabId: 5, windowId: 1, url: "about:blank", title: "", active: true }
        : method === "tabs.list"
          ? [{ tabId: 5, windowId: 1, url: "about:blank", title: "", active: true }]
          : {},
    );
    backend.attachConnection({
      hello: HELLO,
      onEvent: () => () => undefined,
      onClose: () => () => undefined,
      close: vi.fn(),
      request,
    } as unknown as ChromeExtensionConnection);
    const descriptor = backend.descriptors()[0]!;
    const context = {
      requestId: "request-1",
      browserId: descriptor.id,
      browserGeneration: descriptor.generation,
      sessionId: "session-1",
      workspaceKey: "workspace",
    };

    const created = await backend.execute(context, { method: "newTab" });
    expect(created.ok).toBe(true);
    expect(created.tab?.tabId).toBe("chrome-tab:5");
    expect(request).toHaveBeenCalledWith("tabs.create", {}, expect.anything());

    const listed = await backend.execute(context, { method: "list" });
    expect(listed.ok).toBe(true);
    expect(listed.tabs?.map((tab) => tab.tabId)).toEqual(["chrome-tab:5"]);

    const unknown = await backend.execute(context, {
      method: "finalizeTabs",
      keep: [{ tabId: "chrome-tab:99", status: "deliverable" }],
    });
    expect(unknown.ok).toBe(false);
    expect(unknown.error?.code).toBe("backend_unavailable");
  });

  it("关闭 backend 时在途请求以取消收尾，不泄漏 pending", async () => {
    const backend = new ChromeExtensionBrowserBackend({ logger });
    const request = vi.fn(
      (_method: string, _params: unknown, options?: { signal?: AbortSignal }) =>
        new Promise<never>((_resolve, reject) => {
          options?.signal?.addEventListener(
            "abort",
            () => reject(new DOMException("aborted", "AbortError")),
            { once: true },
          );
        }),
    );
    backend.attachConnection({
      hello: HELLO,
      onEvent: () => () => undefined,
      onClose: () => () => undefined,
      close: vi.fn(),
      request,
    } as unknown as ChromeExtensionConnection);
    const descriptor = backend.descriptors()[0]!;
    const running = backend.execute(
      {
        requestId: "request-1",
        browserId: descriptor.id,
        browserGeneration: descriptor.generation,
        sessionId: "session-1",
        workspaceKey: "workspace",
      },
      { method: "newTab" },
    );
    backend.close();
    const result = await running;
    expect(result.ok).toBe(false);
    // newTab 已下发到扩展：结果未知，必须标记 uncertain，让模型先观察再重试。
    expect(result.error?.code).toBe("cancelled");
    expect(result.error?.sideEffect).toBe("uncertain");
  });

  it("ChromeExtensionRequestError 保留稳定错误码与 dispatched 标记", () => {
    const error = new ChromeExtensionRequestError("boom", "timeout", true);
    expect(error.code).toBe("timeout");
    expect(error.dispatched).toBe(true);
    expect(error.name).toBe("ChromeExtensionRequestError");
  });
});
