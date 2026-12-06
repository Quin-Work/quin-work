import type { McpServerStatus, McpServerToolSnapshot } from "@quin/contracts";
import { WAIT_FOR_MCP_SERVERS_TOOL_NAME } from "@quin/contracts";
import { describe, expect, it, vi } from "vitest";
import type { AgentRuntimeInternal } from "../src/runtime/internal.js";
import type { McpSessionView } from "../src/mcp/runtime/session.js";
import {
  computeMcpServerStatusFacts,
  createMcpServerWaitPort,
  describeUnavailableMcpTool,
  isMcpServerWaitOffered,
  latchMcpServerWait,
} from "../src/runtime/methods/mcp-server-wait.js";

/**
 * WaitForMcpServers 与未注册 MCP 工具原因：判定只有一份（`classifyServer`），
 * 这些用例锁的是「谁在连、报什么、什么时候给模型这个工具」三件事。
 */
const status = (extra: Partial<McpServerStatus> = {}): McpServerStatus => ({
  status: "connected",
  transport: "stdio",
  toolCount: 1,
  updatedAt: new Date(0).toISOString(),
  ...extra,
});

const servers: Record<string, McpServerToolSnapshot> = {
  docs: { status: status() },
  slow: { status: status({ status: "connecting" }) },
  auth: { status: status({ status: "connecting", failureKind: "oauth_authorization_failed" }) },
  broken: { status: status({ status: "failed", failureKind: "process_start_failed", error: "boom" }) },
};

const configuration = {
  enabled: true,
  servers: Object.fromEntries(
    Object.keys(servers).map((name) => [name, { type: "stdio" as const, command: "node" }]),
  ),
};

function view(): McpSessionView {
  return { configuration, servers, tools: [] };
}

function createRuntime(overrides: Partial<AgentRuntimeInternal> = {}): AgentRuntimeInternal {
  const runtime = {
    config: { taskType: "interactive" },
    mcpSession: { read: () => view() },
    mcpServerStatusFacts: undefined,
    mcpServerWaitDeclared: false,
    offeredMcpTools: new Map<string, string>(),
    registry: {
      has: (name: string) => name === WAIT_FOR_MCP_SERVERS_TOOL_NAME,
      get: () => undefined,
    },
    mcpPort: { waitForServer: vi.fn(async () => ({ timedOut: false })) },
    logger: { debug: vi.fn() },
    ...overrides,
  };
  return runtime as unknown as AgentRuntimeInternal;
}

describe("computeMcpServerStatusFacts", () => {
  it("按 classifyServer 分类，失败项带脱敏后的诊断", () => {
    const facts = computeMcpServerStatusFacts(configuration, servers);
    expect(facts.pending).toEqual(["slow"]);
    expect(facts.needsAuth).toEqual(["auth"]);
    expect(facts.failed).toEqual([
      { name: "broken", errorCode: "process_start_failed", error: "boom" },
    ]);
    expect(facts.sources.docs).toBe("connected");
    expect(facts.sources.broken).toBe("failed");
  });
});

describe("isMcpServerWaitOffered", () => {
  it("有 pending 才给；ToolSearch 打开时不给；锁存后一直给", () => {
    const runtime = createRuntime({
      mcpServerStatusFacts: { pending: [], needsAuth: [], failed: [], sources: {} },
    });
    expect(isMcpServerWaitOffered(runtime)).toBe(false);

    runtime.mcpServerStatusFacts = { pending: ["slow"], needsAuth: [], failed: [], sources: {} };
    expect(isMcpServerWaitOffered(runtime)).toBe(true);
    // ToolSearch 可用时由公告说明连接中的 server，不单独提供该工具。
    runtime.config.toolSearch = { mode: "local" };
    const model = { properties: { supportsToolCall: true } } as never;
    expect(isMcpServerWaitOffered(runtime, model)).toBe(false);
    runtime.config.toolSearch = undefined;

    // 锁存后即使没有 pending 也保留（工具列表不变，缓存前缀不变）。
    runtime.mcpServerStatusFacts = { pending: [], needsAuth: [], failed: [], sources: {} };
    runtime.mcpServerWaitDeclared = true;
    expect(isMcpServerWaitOffered(runtime)).toBe(true);
  });

  it("注册表里没有该工具时一律不给（allowlist 可能把它挡掉）", () => {
    const runtime = createRuntime({
      registry: { has: () => false, get: () => undefined } as never,
      mcpServerStatusFacts: { pending: ["slow"], needsAuth: [], failed: [], sources: {} },
    });
    expect(isMcpServerWaitOffered(runtime)).toBe(false);
  });
});

describe("latchMcpServerWait", () => {
  it("主 agent 的请求带过它就锁存；子代理不锁存", () => {
    const runtime = createRuntime();
    latchMcpServerWait(runtime, [{ name: "Read" }]);
    expect(runtime.mcpServerWaitDeclared).toBe(false);
    latchMcpServerWait(runtime, [{ name: WAIT_FOR_MCP_SERVERS_TOOL_NAME }]);
    expect(runtime.mcpServerWaitDeclared).toBe(true);

    const child = createRuntime({ config: { taskType: "subagent_child" } as never });
    latchMcpServerWait(child, [{ name: WAIT_FOR_MCP_SERVERS_TOOL_NAME }]);
    expect(child.mcpServerWaitDeclared).toBe(false);
  });
});

describe("createMcpServerWaitPort", () => {
  it("不传名称时只等全部 pending，并按当前分类分组", async () => {
    const runtime = createRuntime();
    const port = createMcpServerWaitPort(runtime);
    const result = await port.waitForServers(undefined);

    expect(runtime.mcpPort?.waitForServer).toHaveBeenCalledWith(
      "slow",
      expect.objectContaining({ timeoutMs: 5_000 }),
    );
    // 没有 pending 才会回落到「全部失败」；有 pending 时目标就只有 pending。
    expect(result.ready).toBe(false);
    expect(result.isError).toBe(true);
    expect(result.connected).toEqual([]);
    expect(result.stillPending).toEqual(["slow"]);
    expect(result.needsAuth).toEqual([]);
    expect(result.failed).toEqual([]);
  });

  it("传入未知名称进 unknown，已知名称按分类进对应组", async () => {
    const runtime = createRuntime();
    const port = createMcpServerWaitPort(runtime);
    const result = await port.waitForServers(["docs", "nope"]);
    expect(result.connected).toEqual(["docs"]);
    expect(result.unknown).toEqual(["nope"]);
    // 只等仍在连接的目标：两个都不是 pending，所以没有发起等待。
    expect(runtime.mcpPort?.waitForServer).not.toHaveBeenCalled();
  });
});

describe("describeUnavailableMcpTool", () => {
  it("server 仍在连接且本次提供了等待工具时，提示去等", () => {
    const runtime = createRuntime({
      mcpServerStatusFacts: { pending: ["slow"], needsAuth: [], failed: [], sources: {} },
    });
    expect(describeUnavailableMcpTool(runtime, "mcp__slow__run")).toContain(
      WAIT_FOR_MCP_SERVERS_TOOL_NAME,
    );
  });

  it("提供过的工具给出所属 server 的当前状态原因", () => {
    const runtime = createRuntime();
    runtime.offeredMcpTools.set("mcp__broken__run", "broken");
    expect(describeUnavailableMcpTool(runtime, "mcp__broken__run")).toContain(
      "has disconnected",
    );
  });

  it("凭空写的名字不给 MCP 文案，交给内置工具那条判定", () => {
    const runtime = createRuntime();
    expect(describeUnavailableMcpTool(runtime, "mcp__whatever__nope")).toBe("");
    expect(describeUnavailableMcpTool(runtime, "Read")).toBe("");
  });
});
