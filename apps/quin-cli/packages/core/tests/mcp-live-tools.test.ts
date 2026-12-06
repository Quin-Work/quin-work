import type { McpServerStatus, McpServerToolSnapshot, McpToolDescriptor } from "@quin/contracts";
import { describe, expect, it, vi } from "vitest";
import type { AgentRuntimeInternal } from "../src/runtime/internal.js";
import type { McpSessionView } from "../src/mcp/runtime/session.js";
import type { RegularTurnLoopState } from "../src/runtime/methods/turn-loop-state.js";
import {
  createLiveToolSearchContext,
  resolveUnregisteredMcpTool,
} from "../src/runtime/methods/mcp-live-tools.js";
import { computeMcpServerStatusFacts } from "../src/runtime/methods/mcp-server-wait.js";
import { createToolRegistry } from "../src/tool/registry.js";

/**
 * ToolSearch 实时视图与未注册 MCP 工具的执行期解析：
 * 目录必须跟着「此刻」的连接走，不能在 step 开始时就冻住。
 */
const status = (extra: Partial<McpServerStatus> = {}): McpServerStatus => ({
  status: "connected",
  transport: "stdio",
  toolCount: 1,
  updatedAt: new Date(0).toISOString(),
  ...extra,
});

const tool = (serverName: string, toolName: string): McpToolDescriptor => ({
  serverName,
  toolName,
  inputSchema: { type: "object" },
});

const configuration = {
  enabled: true,
  servers: Object.fromEntries(
    ["docs", "slow", "broken"].map((name) => [name, { type: "stdio" as const, command: "node" }]),
  ),
};

function runtimeWith(
  rows: Record<string, McpServerToolSnapshot>,
  overrides: Partial<AgentRuntimeInternal> = {},
): AgentRuntimeInternal {
  const view: McpSessionView = { configuration, servers: rows, tools: [] };
  return {
    config: { taskType: "interactive" },
    rootTraceContext: { turnId: "turn-1" },
    mcpSession: { read: () => ({ ...view, tools: [...rows.docs?.tools ?? []] }) },
    mcpPort: {
      waitForServer: vi.fn(async () => ({ timedOut: true })),
      callTool: vi.fn(async () => ({ content: [] })),
      getToolSnapshot: () => rows,
    },
    registry: createToolRegistry(),
    registeredMcpToolNames: [],
    mcpPendingToolWaitByResponse: new Map<string, number>(),
    mcpPendingToolWaitExhausted: new Map<string, string>(),
    logger: { debug: vi.fn(), warn: vi.fn() },
    ...overrides,
  } as unknown as AgentRuntimeInternal;
}

function turnState(overrides: Partial<RegularTurnLoopState> = {}): RegularTurnLoopState {
  return { turnRequestState: { entries: [] }, ...overrides } as unknown as RegularTurnLoopState;
}

describe("createLiveToolSearchContext", () => {
  it("readLatest 按实时视图重投影目录，并带上 pending 状态", () => {
    const runtime = runtimeWith({
      docs: { status: status(), tools: [tool("docs", "lookup")] },
      slow: { status: status({ status: "connecting" }), tools: undefined },
    });
    const live = createLiveToolSearchContext(
      runtime,
      turnState(),
      { mode: "local", enabled: true, catalog: [], discovered: new Set() },
    );
    const view = live.readLatest!();
    expect(view.catalog.map((entry) => entry.name)).toContain("mcp__docs__lookup");
    expect(view.pending).toEqual(["slow"]);
    expect(view.failed).toEqual([]);
  });

  it("常驻的非 MCP 工具来自请求目录，MCP 工具一律来自实时视图", () => {
    const runtime = runtimeWith(
      { docs: { status: status(), tools: [tool("docs", "lookup")] } },
      { registeredMcpToolNames: ["mcp__docs__lookup"] },
    );
    const live = createLiveToolSearchContext(
      runtime,
      turnState(),
      {
        mode: "local",
        enabled: true,
        // 请求目录里的 MCP 工具是 step 开始时的快照；实时视图以会话为准重新投影。
        catalog: [
          { name: "Read", deferred: false },
          { name: "mcp__docs__lookup", deferred: true },
        ],
        discovered: new Set(),
      },
    );
    const names = live.readLatest!().catalog.map((entry) => entry.name);
    expect(names).toContain("Read");
    expect(names).toContain("mcp__docs__lookup");
    expect(names.filter((name) => name === "mcp__docs__lookup")).toHaveLength(1);
  });
});

describe("computeMcpServerStatusFacts 与实时视图一致", () => {
  it("失败项只报分类失败且带诊断的 server", () => {
    const facts = computeMcpServerStatusFacts(configuration, {
      docs: { status: status() },
      broken: {
        status: status({ status: "failed", failureKind: "process_start_failed", error: "boom" }),
      },
    });
    expect(facts.failed).toEqual([
      { name: "broken", errorCode: "process_start_failed", error: "boom" },
    ]);
  });
});

describe("resolveUnregisteredMcpTool", () => {
  it("实时视图已经提供该工具时直接给出 entry（server 在 step 之后连上）", async () => {
    const runtime = runtimeWith({ docs: { status: status(), tools: [tool("docs", "lookup")] } });
    const entry = await resolveUnregisteredMcpTool(runtime, "mcp__docs__lookup", {});
    expect(entry?.metadata.name).toBe("mcp__docs__lookup");
    expect(runtime.mcpPort?.waitForServer).not.toHaveBeenCalled();
  });

  it("首次连接中会等一次；等满仍没有工具就记为用尽，之后不再等", async () => {
    const runtime = runtimeWith({
      docs: { status: status({ status: "connecting" }), tools: undefined },
    });
    const first = await resolveUnregisteredMcpTool(runtime, "mcp__docs__lookup", {});
    expect(first).toBeUndefined();
    expect(runtime.mcpPort?.waitForServer).toHaveBeenCalledTimes(1);
    expect(runtime.mcpPendingToolWaitExhausted.get("docs")).toBe(
      runtime.mcpSession!.read().servers.docs?.status.updatedAt,
    );

    const second = await resolveUnregisteredMcpTool(runtime, "mcp__docs__lookup", {});
    expect(second).toBeUndefined();
    // 预算已用尽：这次连等待都不发起。
    expect(runtime.mcpPort?.waitForServer).toHaveBeenCalledTimes(1);
  });

  it("非 MCP 名字或没有会话时不介入", async () => {
    const runtime = runtimeWith({});
    expect(await resolveUnregisteredMcpTool(runtime, "Read", {})).toBeUndefined();
    const noSession = runtimeWith({}, { mcpSession: undefined });
    expect(await resolveUnregisteredMcpTool(noSession, "mcp__docs__lookup", {})).toBeUndefined();
  });
});
