import type {
  McpConnectionSnapshot,
  McpPort,
  McpServerConfig,
  McpServerStatus,
} from "@quin/contracts";
import { describe, expect, it, vi } from "vitest";
import { createMcpConnectionPool } from "../src/mcp/pool.js";
import { createMcpProcessRegistry } from "../src/mcp/process-registry.js";

describe("MCP connection pool isolation", () => {
  it("把内置插件 MCP 进程登记为本机资源管理器可读的 builtin 归属", async () => {
    let connectionId: string | undefined;
    const processRegistry = createMcpProcessRegistry();
    const pool = createMcpConnectionPool({
      createAdapter: ({ connectionContext, serverName }) => {
        connectionId = connectionContext.mcpConnectionId;
        return createFakeAdapter(serverName);
      },
      idleGraceMs: 0,
      processRegistry,
    });
    const session = pool.acquireLease({ leaseId: "session-a", sessionId: "session-a" });

    await session.connectServer("plugin:browser-use:browser", {
      command: "node",
      source: { kind: "builtin" },
      type: "stdio",
    });
    processRegistry.recordProcessStarted({ connectionId: connectionId!, pid: 10_001 });

    expect(processRegistry.listProcesses()).toEqual([
      {
        mcpSource: "builtin",
        pid: 10_001,
        pluginName: "browser-use",
        serverName: "plugin:browser-use:browser",
      },
    ]);

    await session.close();
    await pool.close();
  });

  it("shares only an explicitly workspace-isolated server in the same workspace", async () => {
    const created: Array<{
      adapter: McpPort;
      config: McpServerConfig;
      serverName: string;
    }> = [];
    const pool = createMcpConnectionPool({
      createAdapter: ({ config, serverName }) => {
        const adapter = createFakeAdapter(serverName);
        created.push({ adapter, config, serverName });
        return adapter;
      },
      idleGraceMs: 0,
    });
    const sessionA = pool.acquireLease({ leaseId: "session-a" });
    const sessionB = pool.acquireLease({ leaseId: "session-b" });
    const config: McpServerConfig = {
      command: "node",
      isolation: "workspace",
      protocolVersion: "2026-07-28",
      type: "stdio",
    };

    await sessionA.connectServer("browser_use", config, {
      workingDirectory: "/workspace",
      workspaceIdentity: "local-workspace-a",
    });
    await sessionB.connectServer("browser_use", config, {
      workingDirectory: "/workspace",
      workspaceIdentity: "local-workspace-a",
    });

    expect(created).toHaveLength(1);
    await sessionA.close();
    expect(created[0]?.adapter.close).not.toHaveBeenCalled();
    await sessionB.close();
    await Promise.resolve();
    expect(created[0]?.adapter.close).toHaveBeenCalledOnce();
    await pool.close();
  });

  it("workspace entry 在 idle grace 内被重获时登记表跟随新进程 pid 更新", async () => {
    let connectionId: string | undefined;
    const processRegistry = createMcpProcessRegistry();
    const createAdapter = vi.fn(
      ({
        connectionContext,
        serverName,
      }: Parameters<Parameters<typeof createMcpConnectionPool>[0]["createAdapter"]>[0]) => {
        connectionId = connectionContext.mcpConnectionId;
        return createFakeAdapter(serverName);
      },
    );
    const pool = createMcpConnectionPool({
      createAdapter,
      idleGraceMs: 60_000,
      processRegistry,
    });
    const config: McpServerConfig = {
      command: "node",
      isolation: "workspace",
      type: "stdio",
    };
    const connectOptions = {
      workingDirectory: "/workspace",
      workspaceIdentity: "local-workspace-a",
    };
    const sessionA = pool.acquireLease({ leaseId: "session-a", sessionId: "session-a" });

    await sessionA.connectServer("browser_use", config, connectOptions);
    expect(connectionId).toEqual(expect.any(String));
    processRegistry.recordProcessStarted({ connectionId: connectionId!, pid: 10_001 });
    processRegistry.recordProcessCrashed({ connectionId: connectionId! });
    expect(processRegistry.listProcesses()).toEqual([]);
    await sessionA.close();

    const sessionB = pool.acquireLease({ leaseId: "session-b", sessionId: "session-b" });
    await sessionB.connectServer("browser_use", config, connectOptions);
    processRegistry.recordProcessStarted({ connectionId: connectionId!, pid: 10_002 });

    expect(createAdapter).toHaveBeenCalledOnce();
    expect(processRegistry.listProcesses()).toEqual([
      { mcpSource: "custom", pid: 10_002, serverName: "browser_use" },
    ]);

    await sessionB.close();
    await pool.close();
  });

  it("does not share default/legacy servers or remote workspaces with different identities", async () => {
    const createAdapter = vi.fn(({ serverName }: { serverName: string }) =>
      createFakeAdapter(serverName),
    );
    const pool = createMcpConnectionPool({ createAdapter, idleGraceMs: 0 });
    const sessionA = pool.acquireLease({ leaseId: "session-a" });
    const sessionB = pool.acquireLease({ leaseId: "session-b" });
    const legacy: McpServerConfig = { command: "node", type: "stdio" };

    await sessionA.connectServer("legacy", legacy, {
      workingDirectory: "/same-path",
    });
    await sessionB.connectServer("legacy", legacy, {
      workingDirectory: "/same-path",
    });
    expect(createAdapter).toHaveBeenCalledTimes(2);

    const shared: McpServerConfig = {
      command: "node",
      isolation: "workspace",
      type: "stdio",
    };
    await sessionA.connectServer("browser_use", shared, {
      workingDirectory: "/same-path",
      workspaceIdentity: "ssh://host-a/workspace",
    });
    await sessionB.connectServer("browser_use", shared, {
      workingDirectory: "/same-path",
      workspaceIdentity: "ssh://host-b/workspace",
    });
    expect(createAdapter).toHaveBeenCalledTimes(4);

    await sessionA.close();
    await sessionB.close();
    await pool.close();
  });

  it("logs connection identity and each session lease for a shared workspace server", async () => {
    const info = vi.fn();
    const logger = {
      child: vi.fn(),
      debug: vi.fn(),
      error: vi.fn(),
      info,
      warn: vi.fn(),
    };
    logger.child.mockReturnValue(logger);
    const connectionContexts: unknown[] = [];
    const pool = createMcpConnectionPool({
      createAdapter: ({ connectionContext, serverName }) => {
        connectionContexts.push(connectionContext);
        return createFakeAdapter(serverName);
      },
      idleGraceMs: 0,
      logger,
    });
    const sessionA = pool.acquireLease({
      leaseId: "session-a",
      sessionId: "session-a",
    });
    const sessionB = pool.acquireLease({
      leaseId: "session-b",
      sessionId: "session-b",
    });
    const config: McpServerConfig = {
      command: "node",
      isolation: "workspace",
      protocolVersion: "2026-07-28",
      type: "stdio",
    };

    await sessionA.connectServer("browser_use", config, {
      workingDirectory: "/workspace/path",
      workspaceIdentity: "remote:workspace-a",
    });
    await sessionB.connectServer("browser_use", config, {
      workingDirectory: "/workspace/path",
      workspaceIdentity: "remote:workspace-a",
    });

    expect(connectionContexts).toEqual([
      {
        mcpConnectionId: expect.any(String),
        mcpIsolation: "workspace",
        workspaceKey: "remote:workspace-a",
      },
    ]);
    const connectionId = (connectionContexts[0] as { mcpConnectionId: string }).mcpConnectionId;
    expect(info).toHaveBeenCalledWith(
      "MCP pooled connection created",
      expect.objectContaining({
        event: "mcp.pool.connection.created",
        mcpConnectionId: connectionId,
        mcpIsolation: "workspace",
        workspaceKey: "remote:workspace-a",
      }),
    );
    expect(info).toHaveBeenCalledWith(
      "MCP connection lease acquired",
      expect.objectContaining({
        event: "mcp.pool.lease.acquired",
        mcpConnectionId: connectionId,
        refCount: 1,
        sessionId: "session-a",
      }),
    );
    expect(info).toHaveBeenCalledWith(
      "MCP connection lease acquired",
      expect.objectContaining({
        event: "mcp.pool.lease.acquired",
        mcpConnectionId: connectionId,
        refCount: 2,
        sessionId: "session-b",
      }),
    );

    await sessionA.close();
    expect(info).toHaveBeenCalledWith(
      "MCP connection lease released",
      expect.objectContaining({
        event: "mcp.pool.lease.released",
        mcpConnectionId: connectionId,
        refCount: 1,
        sessionId: "session-a",
      }),
    );
    await sessionB.close();
    await Promise.resolve();
    expect(info).toHaveBeenCalledWith(
      "MCP connection lease released",
      expect.objectContaining({
        event: "mcp.pool.lease.released",
        mcpConnectionId: connectionId,
        refCount: 0,
        sessionId: "session-b",
      }),
    );
    await pool.close();
  });

  it("binds a session-isolated connection to its session in diagnostics", async () => {
    const createAdapter = vi.fn(({ serverName }: { serverName: string }) =>
      createFakeAdapter(serverName),
    );
    const pool = createMcpConnectionPool({ createAdapter, idleGraceMs: 0 });
    const session = pool.acquireLease({
      leaseId: "session-a",
      sessionId: "session-a",
    });

    await session.connectServer(
      "node_repl",
      { command: "node", type: "stdio" },
      { workingDirectory: "/workspace" },
    );

    expect(createAdapter).toHaveBeenCalledWith(
      expect.objectContaining({
        connectionContext: {
          mcpConnectionId: expect.any(String),
          mcpIsolation: "session",
          sessionId: "session-a",
          workspaceKey: "/workspace",
        },
      }),
    );
    await session.close();
    await pool.close();
  });
});

// Bugfix 回归：设置页刷新走进程级 `protocol-settings` lease，配置不变时命中同一个 pool entry。
// 过去 acquire 直接返回首次连接那个 resolve 过的 promise，停掉的 HTTP MCP 永远显示已连接。
describe("MCP connection pool revalidation", () => {
  const config: McpServerConfig = { type: "http", url: "https://mcp.example/mcp" };

  it("delegates explicit revalidation to the connection owner without probing in the pool", async () => {
    const adapter = createFakeAdapter("docs");
    adapter.pingServer = vi.fn(async () => false);
    const createAdapter = vi.fn(() => adapter);
    const pool = createMcpConnectionPool({ createAdapter, idleGraceMs: 0 });
    const lease = pool.acquireLease();
    await lease.connectConfiguredServers({ docs: config });
    await lease.connectConfiguredServers({ docs: config }, { revalidate: true });
    expect(createAdapter).toHaveBeenCalledOnce();
    // pool 只附加本租约的取消信号，校验语义原样交给 adapter。
    expect(adapter.connectServer).toHaveBeenLastCalledWith(
      "docs",
      config,
      expect.objectContaining({ revalidate: true, signal: expect.any(AbortSignal) }),
    );
    expect(adapter.pingServer).not.toHaveBeenCalled();
    await pool.close();
  });

  it("does not restore an old lease after a delayed revalidation and configuration replacement", async () => {
    const probe = Promise.withResolvers<void>();
    const probing = Promise.withResolvers<void>();
    const oldAdapter = createFakeAdapter("docs");
    const status = (await oldAdapter.status()).docs!;
    vi.mocked(oldAdapter.connectServer)
      .mockResolvedValueOnce(status)
      .mockImplementationOnce(async () => {
        probing.resolve();
        await probe.promise;
        return status;
      });
    const nextAdapter = createFakeAdapter("docs");
    const pool = createMcpConnectionPool({
      createAdapter: ({ config }) =>
        config.type === "http" && config.url.endsWith("new") ? nextAdapter : oldAdapter,
      idleGraceMs: 0,
    });
    const lease = pool.acquireLease();
    await lease.connectConfiguredServers({ docs: config });
    const pending = lease.connectConfiguredServers({ docs: config }, { revalidate: true });
    await probing.promise;
    await lease.connectConfiguredServers({ docs: { ...config, url: "https://mcp.example/new" } });
    probe.resolve();
    await pending;
    await lease.callTool({ serverName: "docs", toolName: "ping", arguments: {} });
    expect(nextAdapter.callTool).toHaveBeenCalledOnce();
    expect(oldAdapter.connectServer).toHaveBeenCalledTimes(2);
    await pool.close();
  });

  it("reuses the connection without revalidation for ordinary session startup", async () => {
    const adapter = createFakeAdapter("docs");
    const pool = createMcpConnectionPool({ createAdapter: () => adapter, idleGraceMs: 0 });
    const lease = pool.acquireLease();
    await lease.connectConfiguredServers({ docs: config });
    await lease.connectConfiguredServers({ docs: config });
    expect(adapter.connectServer).toHaveBeenCalledTimes(2);
    // 相同配置的普通请求由 adapter 复用当前记录，pool 只附加本租约的取消信号。
    expect(adapter.connectServer).toHaveBeenLastCalledWith("docs", config, {
      signal: expect.any(AbortSignal),
    });
    await pool.close();
  });
});

function createFakeAdapter(serverName: string): McpPort {
  const status: McpServerStatus = {
    status: "connected",
    toolCount: 1,
    transport: "stdio",
    updatedAt: new Date(0).toISOString(),
  };
  return {
    callTool: vi.fn(async () => ({ content: [{ text: "ok", type: "text" }] })),
    close: vi.fn(async () => undefined),
    connectConfiguredServers: vi.fn(
      async (): Promise<McpConnectionSnapshot> => ({
        statuses: { [serverName]: status },
        tools: [],
      }),
    ),
    connectServer: vi.fn(async () => status),
    disconnectServer: vi.fn(async () => ({
      ...status,
      status: "disconnected",
    })),
    listTools: vi.fn(async () => []),
    status: vi.fn(async () => ({ [serverName]: status })),
    getToolSnapshot: () => ({ [serverName]: { status, tools: [], toolsVersion: "1" } }),
  };
}

function createFakeAdapterWithStatus(
  serverName: string,
  transport: McpServerStatus["transport"],
  statusKind: McpServerStatus["status"],
): McpPort {
  const status: McpServerStatus = {
    status: statusKind,
    toolCount: statusKind === "connected" ? 1 : 0,
    transport,
    updatedAt: new Date(0).toISOString(),
  };
  return {
    callTool: vi.fn(async () => ({ content: [{ text: "ok", type: "text" }] })),
    close: vi.fn(async () => undefined),
    connectConfiguredServers: vi.fn(async () => ({
      statuses: { [serverName]: status },
      tools: [],
    })),
    connectServer: vi.fn(async () => status),
    disconnectServer: vi.fn(async () => ({ ...status, status: "disconnected" })),
    listTools: vi.fn(async () => []),
    status: vi.fn(async () => ({ [serverName]: status })),
    getToolSnapshot: () => ({ [serverName]: { status, tools: [], toolsVersion: "1" } }),
  };
}

it("cancels one session waiter without cancelling the pooled connection or another waiter", async () => {
  const connected = Promise.withResolvers<McpServerStatus>();
  let signal: AbortSignal | undefined;
  const adapter = {
    connectServer: vi.fn((_name, _config, options) => {
      signal = options?.signal;
      return connected.promise;
    }),
    close: vi.fn(async () => {}),
  } as unknown as McpPort;
  const pool = createMcpConnectionPool({ createAdapter: () => adapter, idleGraceMs: 0 });
  const a = pool.acquireLease({ sessionId: "a" }),
    b = pool.acquireLease({ sessionId: "b" });
  const abort = new AbortController();
  const config: McpServerConfig = { type: "stdio", command: "fixture", isolation: "workspace" };
  const openingA = a.connectServer("fixture", config, { signal: abort.signal });
  const checked = expect(openingA).rejects.toThrow();
  const openingB = b.connectServer("fixture", config);
  abort.abort(new Error("session closed"));
  expect(signal?.aborted).not.toBe(true);
  await checked;
  await a.close();
  connected.resolve({ status: "connected", transport: "stdio", toolCount: 0, updatedAt: "now" });
  expect((await openingB).status).toBe("connected");
  expect(adapter.close).not.toHaveBeenCalled();
  await expect(a.connectServer("fixture", config)).rejects.toThrow();
  await b.close();
  await pool.close();
});

it("lease close interrupts an in-flight connection wait and forbids late reacquisition", async () => {
  const connecting = Promise.withResolvers<McpServerStatus>();
  const adapter = {
    connectServer: () => connecting.promise,
    close: async () => {},
  } as unknown as McpPort;
  const pool = createMcpConnectionPool({ createAdapter: () => adapter, idleGraceMs: 0 });
  const lease = pool.acquireLease();
  const pending = lease.connectServer("fixture", { type: "stdio", command: "fixture" });
  const checked = expect(pending).rejects.toThrow();
  await lease.close();
  await checked;
  connecting.resolve({ status: "connected", transport: "stdio", toolCount: 0, updatedAt: "now" });
  await expect(
    lease.connectServer("fixture", { type: "stdio", command: "fixture" }),
  ).rejects.toThrow();
  await pool.close();
});

function createSnapshotAdapter(serverName: string, gate?: Promise<void>): McpPort {
  let status: McpServerStatus | undefined;
  const connected = (): McpServerStatus => ({
    status: "connected",
    toolCount: 1,
    transport: "stdio",
    updatedAt: new Date(0).toISOString(),
  });
  const adapter = createFakeAdapter(serverName);
  return {
    ...adapter,
    connectServer: vi.fn(async () => {
      status = { ...connected(), status: "connecting", toolCount: 0 };
      await gate;
      status = connected();
      return status;
    }),
    getToolSnapshot: () =>
      status
        ? {
            [serverName]: {
              status,
              ...(status.status === "connected"
                ? { tools: [{ name: "echo", serverName } as never], toolsVersion: "1" }
                : {}),
            },
          }
        : {},
  };
}
