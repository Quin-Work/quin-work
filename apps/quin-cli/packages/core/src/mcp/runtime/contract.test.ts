import type {
  McpConfigurationSnapshot,
  McpConfigurationSource,
  McpPort,
  McpServerConfig,
  McpServerStatus,
  McpServerToolSnapshot,
  McpToolDescriptor,
} from "@quin/contracts";
import { describe, expect, it, vi } from "vitest";
import { classifyServer, createMcpSession, mcpUnavailableReason } from "./session.js";

/**
 * mcp-runtime 契约：一个会话只有一个配置/连接所有者，可用性判定只有一个出口。
 * 这些用例错了的后果分别是——同一状态在不同出口给出相反结论、已释放的连接复活工具、
 * 借用会话把继承的配置重新提交给父连接、关闭后仍通知订阅者。
 */
const connected = (): McpServerStatus => ({
  status: "connected",
  toolCount: 1,
  transport: "stdio",
  updatedAt: new Date(0).toISOString(),
});

const stdio = (command = "docs"): McpServerConfig => ({ type: "stdio", command });

const tool = (serverName: string, toolName = "run"): McpToolDescriptor => ({
  serverName,
  toolName,
  inputSchema: { type: "object" },
});

function createPort(rows: Record<string, McpServerToolSnapshot>) {
  const snapshot = new Map(Object.entries(rows));
  const connectConfiguredServers = vi.fn(async () => ({ statuses: {}, tools: [] }));
  const port: McpPort = {
    connectConfiguredServers,
    connectServer: vi.fn(async () => connected()),
    disconnectServer: vi.fn(async () => undefined),
    getToolSnapshot: () => Object.fromEntries(snapshot),
    status: async () => Object.fromEntries([...snapshot].map(([name, row]) => [name, row.status])),
    listTools: async () => [...snapshot.values()].flatMap((row) => row.tools ?? []),
    callTool: vi.fn(async () => ({ content: [] })),
    close: vi.fn(async () => undefined),
  };
  return { port, connectConfiguredServers };
}

function createSource(initial: McpConfigurationSnapshot) {
  let snapshot = initial;
  const listeners = new Set<() => void>();
  const source: McpConfigurationSource = {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    close: vi.fn(),
  };
  return {
    source,
    listeners,
    publish(next: McpConfigurationSnapshot) {
      snapshot = next;
      for (const listener of listeners) listener();
    },
  };
}

describe("classifyServer 七态", () => {
  it("按固定顺序判定：用户关闭优先，其次是未配置、无记录、授权、连接中、已连接、失败", () => {
    const servers = { docs: stdio() };
    expect(classifyServer({ enabled: false, servers }, "docs", connected())).toBe("disabled");
    expect(
      classifyServer({ servers: { docs: { ...stdio(), enabled: false } } }, "docs", connected()),
    ).toBe("disabled");
    expect(classifyServer({ servers }, "docs", { ...connected(), status: "disabled" })).toBe(
      "disabled",
    );
    expect(classifyServer({ servers }, "other")).toBe("not_configured");
    expect(classifyServer({ servers }, "docs")).toBe("absent");
    expect(
      classifyServer({ servers }, "docs", {
        ...connected(),
        status: "connecting",
        authorization: {
          type: "oauth_authorization_code",
          authorizationUrl: "https://example.test/auth",
          startedAt: new Date(0).toISOString(),
        },
      }),
    ).toBe("needs_auth");
    expect(
      classifyServer({ servers }, "docs", {
        ...connected(),
        status: "connecting",
        failureKind: "oauth_authorization_failed",
      }),
    ).toBe("needs_auth");
    expect(classifyServer({ servers }, "docs", { ...connected(), status: "connecting" })).toBe(
      "pending",
    );
    expect(classifyServer({ servers }, "docs", connected())).toBe("connected");
    expect(classifyServer({ servers }, "docs", { ...connected(), status: "failed" })).toBe(
      "failed",
    );
  });

  it("每种状态都有固定原因文本；除「本会话没有这个 server」外都点名该 server", () => {
    expect(mcpUnavailableReason("not_configured", "docs")).toBe(
      "No MCP server in this session provides it; continue without this tool.",
    );
    for (const serverClass of [
      "disabled",
      "needs_auth",
      "pending",
      "connected",
      "absent",
      "failed",
    ] as const) {
      expect(mcpUnavailableReason(serverClass, "docs")).toContain("docs");
    }
  });
});

describe("McpSession 视图投影", () => {
  it("只列当前可用 server 的工具；授权中的 server 保留最后有效目录", () => {
    const { port } = createPort({
      docs: { status: connected(), tools: [tool("docs")] },
      offline: { status: { ...connected(), status: "disconnected" } },
      auth: {
        status: {
          ...connected(),
          status: "connecting",
          failureKind: "oauth_authorization_failed",
        },
        tools: [tool("auth")],
      },
    });
    const session = createMcpSession({
      port,
      configuration: { enabled: true, servers: { docs: stdio(), offline: stdio(), auth: stdio() } },
      connectOptions: {},
      trackStartup: (promise) => promise,
    });
    expect(session.read().tools.map((entry) => entry.serverName)).toEqual(["docs", "auth"]);
    session.close();
  });

  it("用户关闭的 server 不提供工具", () => {
    const { port } = createPort({ docs: { status: connected(), tools: [tool("docs")] } });
    const session = createMcpSession({
      port,
      configuration: { enabled: true, servers: { docs: { ...stdio(), enabled: false } } },
      connectOptions: {},
      trackStartup: (promise) => promise,
    });
    expect(session.read().tools).toEqual([]);
    session.close();
  });
});

describe("McpSession 执行期晚绑定", () => {
  it("已连接时返回 live 定义，checkTarget 无原因；配置被替换后报不可用", async () => {
    const { source, publish } = createSource({ enabled: true, servers: { docs: stdio() } });
    const { port } = createPort({ docs: { status: connected(), tools: [tool("docs")] } });
    const session = createMcpSession({
      port,
      source,
      connectOptions: {},
      trackStartup: (promise) => promise,
    });
    await session.start();
    const resolved = await session.resolve(tool("docs"));
    if ("unavailableReason" in resolved) throw new Error(resolved.unavailableReason);
    expect(resolved.checkTarget()).toBeUndefined();

    // 同 server 名换了命令：这次授权不能继续用于新目标。
    publish({ enabled: true, servers: { docs: stdio("docs-changed") } });
    expect(resolved.checkTarget()).toContain("docs");
    session.close();
  });

  it("全局关闭时只提交空 map（收敛删除），且直接给出不可用原因", async () => {
    const { port, connectConfiguredServers } = createPort({});
    const session = createMcpSession({
      port,
      configuration: { enabled: false, servers: { docs: stdio() } },
      connectOptions: {},
      trackStartup: (promise) => promise,
    });
    await session.start();
    const resolved = await session.resolve(tool("docs"));
    expect("unavailableReason" in resolved && resolved.unavailableReason).toContain(
      "was disabled by the user",
    );
    // 关闭不是"什么都不做"：显式空 map 让 owner 收敛删除既有连接。
    expect(connectConfiguredServers).toHaveBeenCalledWith({}, expect.anything());
    session.close();
  });
});

describe("McpSession 所有权", () => {
  it("借用会话只投影已有连接，不把配置提交给端口", async () => {
    const { port, connectConfiguredServers } = createPort({
      docs: { status: connected(), tools: [tool("docs")] },
    });
    const session = createMcpSession({
      port,
      borrowed: true,
      configuration: { enabled: true, servers: { docs: stdio() } },
      connectOptions: {},
      trackStartup: (promise) => promise,
    });
    await session.start();
    expect(connectConfiguredServers).not.toHaveBeenCalled();
    session.close();
  });

  it("关闭后退订配置源，之后的变化不再触发对账", async () => {
    const { source, listeners, publish } = createSource({
      enabled: true,
      servers: { docs: stdio() },
    });
    const { port, connectConfiguredServers } = createPort({});
    const session = createMcpSession({
      port,
      source,
      connectOptions: {},
      trackStartup: (promise) => promise,
    });
    await session.start();
    expect(connectConfiguredServers).toHaveBeenCalledTimes(1);

    session.close();
    expect(listeners.size).toBe(0);
    expect(source.close).toHaveBeenCalledTimes(1);

    publish({ enabled: true, servers: {} });
    expect(connectConfiguredServers).toHaveBeenCalledTimes(1);
  });
});
