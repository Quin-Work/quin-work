import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { McpPort, McpServerConfig, McpServerStatus } from "@quin/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMcpAdapter } from "../src/mcp/index.js";
import { createMcpConnectionPool } from "../src/mcp/pool.js";

const SERVER_NAME = "fixture";
const poolConfig: McpServerConfig = {
  type: "stdio",
  command: "fixture",
  isolation: "workspace",
};

function createDeferred<T>(): {
  promise: Promise<T>;
  reject: (reason?: unknown) => void;
  resolve: (value: T) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, reject, resolve };
}

function createStatus(): McpServerStatus {
  return {
    status: "connected",
    toolCount: 1,
    transport: "stdio",
    updatedAt: new Date(0).toISOString(),
  };
}

/** 握手可被外部控制的 fake adapter：只有 handshake 完成才算 snapshot 可用。 */
function createHandshakeAdapter(handshake: Promise<McpServerStatus>): {
  adapter: McpPort;
  markConnected: () => void;
} {
  let connected = false;
  const status = createStatus();
  const adapter = {
    callTool: vi.fn(async () => ({ content: [{ text: "ok", type: "text" }] })),
    close: vi.fn(async () => undefined),
    connectConfiguredServers: vi.fn(async () => ({ statuses: { [SERVER_NAME]: status }, tools: [] })),
    connectServer: vi.fn(async () => handshake),
    disconnectServer: vi.fn(async () => ({ ...status, status: "disconnected" as const })),
    appConnectionSnapshot: () => (connected ? { identity: "trusted", generation: 1 } : null),
    // 连接任务归 adapter（v4 3.2 起 pool 不再自己记 connecting）；握手未完成时等待它，
    // 恰好覆盖「不能把 connecting 误判成没有快照」这条不变量。
    waitForAppConnection: async () => {
      await handshake;
      return connected ? { identity: "trusted", generation: 1 } : null;
    },
    listTools: vi.fn(async () => []),
    status: vi.fn(async () => ({ [SERVER_NAME]: status })),
  } as unknown as McpPort;
  return { adapter, markConnected: () => (connected = true) };
}

function requireWaitForAppConnection(
  lease: McpPort,
): (serverName: string) => Promise<{ identity: string; generation: number } | null> {
  const wait = lease.waitForAppConnection;
  if (!wait) throw new Error("McpPort.waitForAppConnection 未实现");
  return wait.bind(lease);
}

describe("MCP waitForAppConnection（连接池层）", () => {
  it("握手未完成时等待已有连接任务，而不是把 connecting 误判为没有快照", async () => {
    const handshake = createDeferred<McpServerStatus>();
    const { adapter, markConnected } = createHandshakeAdapter(handshake.promise);
    const pool = createMcpConnectionPool({ createAdapter: () => adapter, idleGraceMs: 0 });
    const lease = pool.acquireLease({ sessionId: "a" });
    const wait = requireWaitForAppConnection(lease);
    try {
      const connecting = lease.connectServer("fixture", poolConfig, {
        workingDirectory: "/fixture",
      });
      let settled = false;
      const waiting = wait("fixture").finally(() => {
        settled = true;
      });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(settled).toBe(false);

      markConnected();
      handshake.resolve(createStatus());
      // pool 会给 identity 加本连接前缀，两种读取路径（直连 adapter / 经 pool）才会同源。
      await expect(waiting).resolves.toEqual({
        identity: expect.stringMatching(/:trusted$/),
        generation: 1,
      });
      await connecting;
    } finally {
      await lease.close();
      await pool.close();
    }
  });

  it("握手失败时把错误向上传播，而不是返回一个空快照", async () => {
    const handshake = createDeferred<McpServerStatus>();
    const { adapter } = createHandshakeAdapter(handshake.promise);
    const pool = createMcpConnectionPool({ createAdapter: () => adapter, idleGraceMs: 0 });
    const lease = pool.acquireLease({ sessionId: "a" });
    const wait = requireWaitForAppConnection(lease);
    try {
      const connecting = lease.connectServer("fixture", poolConfig, {
        workingDirectory: "/fixture",
      });
      const waiting = wait("fixture");
      await new Promise((resolve) => setTimeout(resolve, 20));
      handshake.reject(new Error("handshake failed"));
      await expect(waiting).rejects.toThrow("handshake failed");
      await expect(connecting).rejects.toThrow("handshake failed");
    } finally {
      await lease.close();
      await pool.close();
    }
  });

  it("lease 在等待期间被释放时返回 null，不复活已关闭的连接", async () => {
    const handshake = createDeferred<McpServerStatus>();
    const { adapter, markConnected } = createHandshakeAdapter(handshake.promise);
    const pool = createMcpConnectionPool({ createAdapter: () => adapter, idleGraceMs: 0 });
    const lease = pool.acquireLease({ sessionId: "a" });
    const wait = requireWaitForAppConnection(lease);
    const connecting = lease.connectServer("fixture", poolConfig, {
      workingDirectory: "/fixture",
    });
    const waiting = wait("fixture");
    await lease.close();
    markConnected();
    handshake.resolve(createStatus());
    // 新语义：lease 关闭会 abort 在途连接，acquire 侧以中止原因 reject；
    // 这里只关心 waitForAppConnection 不复活已关闭连接。
    await connecting.catch(() => undefined);
    await expect(waiting).resolves.toBeNull();
    await pool.close();
  });

  it("等待期间换成新代际连接时返回 null，旧等待不误用新连接的快照", async () => {
    const handshake = createDeferred<McpServerStatus>();
    const { adapter, markConnected } = createHandshakeAdapter(handshake.promise);
    const pool = createMcpConnectionPool({ createAdapter: () => adapter, idleGraceMs: 0 });
    const lease = pool.acquireLease({ sessionId: "a" });
    const wait = requireWaitForAppConnection(lease);
    try {
      const connecting = lease.connectServer("fixture", poolConfig, {
        workingDirectory: "/fixture",
      });
      const waiting = wait("fixture");
      await new Promise((resolve) => setTimeout(resolve, 20));

      // 配置变化 → 新 entry/key，旧等待必须作废。
      markConnected();
      const reacquired = lease.connectServer(
        "fixture",
        { ...poolConfig, command: "fixture-v2" },
        { workingDirectory: "/fixture" },
      );
      handshake.resolve(createStatus());
      await expect(waiting).resolves.toBeNull();
      await connecting;
      await reacquired;
    } finally {
      await lease.close();
      await pool.close();
    }
  });
});

describe("MCP waitForAppConnection（adapter 层）", () => {
  const cleanupRoots = new Set<string>();

  afterEach(async () => {
    await Promise.all(Array.from(cleanupRoots, (root) => rm(root, { force: true, recursive: true })));
    cleanupRoots.clear();
  });

  async function createServerFixture(body: string[]): Promise<{ env: object; serverPath: string }> {
    const root = await mkdtemp(join(tmpdir(), "quin-mcp-app-connection-"));
    cleanupRoots.add(root);
    const serverPath = join(root, "server.mjs");
    await writeFile(serverPath, body.join("\n"));
    return { env: {}, serverPath };
  }

  async function waitForStatus(
    adapter: McpPort,
    serverName: string,
    expected: McpServerStatus["status"],
  ): Promise<void> {
    const startedAt = Date.now();
    while (Date.now() - startedAt < 3_000) {
      const status = (await adapter.status())[serverName]?.status;
      if (status === expected) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error(`MCP server ${serverName} 未进入 ${expected} 状态`);
  }

  it("冷恢复先于握手完成时，等待握手结束并返回已建立的连接快照", async () => {
    const mcpServerModule = import.meta.resolve("@modelcontextprotocol/server");
    const stdioServerTransportModule = import.meta.resolve("@modelcontextprotocol/server/stdio");
    const fixture = await createServerFixture([
      `import { McpServer } from ${JSON.stringify(mcpServerModule)};`,
      `import { serveStdio } from ${JSON.stringify(stdioServerTransportModule)};`,
      // 握手延迟，模拟冷恢复时 session 先恢复、MCP initialize 尚未完成。
      "await new Promise((resolve) => setTimeout(resolve, 300));",
      "serveStdio(() => {",
      "  const server = new McpServer({ name: 'app-connection-test', version: '1.0.0' });",
      "  server.registerTool('ping', { description: 'ping', inputSchema: {} }, async () => ({ content: [{ type: 'text', text: 'pong' }] }));",
      "  return server;",
      "});",
    ]);
    const adapter = createMcpAdapter();
    try {
      const connecting = adapter.connectServer("slow", {
        args: [fixture.serverPath],
        command: process.execPath,
        env: fixture.env,
        timeoutMs: 5_000,
        type: "stdio",
      });
      await waitForStatus(adapter, "slow", "connecting");
      expect(adapter.appConnectionSnapshot("slow")).toBeNull();

      const wait = requireWaitForAppConnection(adapter);
      const snapshot = await wait("slow");
      expect(snapshot).not.toBeNull();
      await connecting;
      expect(adapter.appConnectionSnapshot("slow")).toEqual(snapshot);
    } finally {
      await adapter.close();
    }
  });

  it("等待期间连接被新代际取代时返回 null，不误用新连接的快照", async () => {
    const mcpServerModule = import.meta.resolve("@modelcontextprotocol/server");
    const stdioServerTransportModule = import.meta.resolve("@modelcontextprotocol/server/stdio");
    const fixture = await createServerFixture([
      `import { McpServer } from ${JSON.stringify(mcpServerModule)};`,
      `import { serveStdio } from ${JSON.stringify(stdioServerTransportModule)};`,
      "await new Promise((resolve) => setTimeout(resolve, 300));",
      "serveStdio(() => {",
      "  const server = new McpServer({ name: 'app-connection-test', version: '1.0.0' });",
      "  server.registerTool('ping', { description: 'ping', inputSchema: {} }, async () => ({ content: [{ type: 'text', text: 'pong' }] }));",
      "  return server;",
      "});",
    ]);
    const adapter = createMcpAdapter();
    const config: McpServerConfig = {
      args: [fixture.serverPath],
      command: process.execPath,
      env: fixture.env,
      timeoutMs: 5_000,
      type: "stdio",
    };
    try {
      const connecting = adapter.connectServer("swap", config);
      await waitForStatus(adapter, "swap", "connecting");
      const wait = requireWaitForAppConnection(adapter);
      const stale = wait("swap");

      const reconnecting = adapter.connectServer("swap", config);
      await expect(stale).resolves.toBeNull();
      await reconnecting;
      await connecting.catch(() => undefined);
      expect(adapter.appConnectionSnapshot("swap")).not.toBeNull();
    } finally {
      await adapter.close();
    }
  });
});
