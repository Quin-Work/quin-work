/**
 * ToolSearch 的实时视图与「未注册 MCP 工具」的执行期解析。
 *
 * 两者都读**此刻**的会话（`McpSession.read()`），而不是请求开始时的快照：MCP server 可能在
 * 一个 step 之后才连上，目录与状态必须跟着走。判定仍只有一份（`classifyServer`）。
 */
import { resolveMcpToolVisibility, type McpToolDefinition } from "@quin/contracts";
import type { ToolSearchExecutionContext, ToolSearchLiveView } from "@quin/contracts";
import { createToolRegistry } from "../../tool/registry.js";
import { registerMcpTools, selectMcpTools } from "../../mcp/index.js";
import { collectToolSearchHistory } from "../../tool/search/history.js";
import type { ToolEntry } from "../../tool/types.js";
import type { AgentRuntimeInternal } from "../internal.js";
import { computeOfficialCuaServerNames } from "./mcp.js";
import { computeMcpServerStatusFacts, findServersOfTool } from "./mcp-server-wait.js";
import type { RegularTurnLoopState } from "./turn-loop-state.js";
import type { McpSessionView } from "../../mcp/runtime/session.js";

/** 未注册 MCP 工具等所属 server 首次连接的预算；同一条回复内的调用共用。 */
const MCP_PENDING_TOOL_WAIT_MS = 10_000;
/** 按回复记录已用预算的条数上限；超出时删除最早的记录。 */
const MCP_PENDING_TOOL_WAIT_RESPONSE_LIMIT = 50;

/**
 * 搜索执行期的实时视图：目录按当前视图重新投影（去掉本 step 已常驻的工具，避免重复），
 * MCP 状态来自本步事实之外的最新快照——server 刚连上时这次搜索就能命中。
 */
export function createLiveToolSearchContext(
  runtime: AgentRuntimeInternal,
  state: RegularTurnLoopState,
  context: ToolSearchExecutionContext,
): Pick<ToolSearchExecutionContext, "readLatest" | "waitForPending"> {
  const managed = new Set(runtime.registeredMcpToolNames ?? []);
  const resident = context.catalog.filter((tool) => !managed.has(tool.name));
  const { preCompactDiscoveredTools } = collectToolSearchHistory(state.turnRequestState.entries);
  return {
    readLatest: (): ToolSearchLiveView => {
      const view = runtime.mcpSession?.read();
      const selected = selectMcpTools(view?.tools ?? [], {
        allowedTools: runtime.config.toolAllowlist,
        disallowedTools: [
          ...(runtime.config.toolDisallowlist ?? []),
          ...(state.toolDisallowlist ?? []),
        ],
        officialCuaServerNames: computeOfficialCuaServerNames(
          view?.configuration.servers ?? {},
          new Set(view?.configuration.trustedOfficialCuaServerNames ?? []),
        ),
      });
      const catalog = [...selected]
        .filter(({ descriptor }) => resolveMcpToolVisibility(descriptor).includes("model"))
        .map(({ name, descriptor }) => ({
          name,
          description: descriptor.description,
          searchHint: descriptor.searchHint,
          mcp: { serverName: descriptor.serverName, toolName: descriptor.toolName },
          deferred:
            descriptor.alwaysLoad !== true &&
            !(context.mode === "local" && preCompactDiscoveredTools.has(name)),
        }))
        .sort((left, right) => left.name.localeCompare(right.name));
      const facts = computeMcpServerStatusFacts(view?.configuration ?? {}, view?.servers ?? {});
      return {
        catalog: state.automationCreateLimitReached ? [] : [...resident, ...catalog],
        pending: facts.pending,
        failed: facts.failed,
      };
    },
    waitForPending: async (servers, timeoutMs, signal) => {
      await Promise.all(
        servers.map((name) => runtime.mcpPort?.waitForServer?.(name, { timeoutMs, signal })),
      );
    },
  };
}

/**
 * 本 step registry 没有的 MCP 工具：最新视图已提供时直接返回（server 在 step 之后连上）。
 *
 * 所属 server 仍在**首次连接**（还没有目录）时等待它：同一回复内的调用共用 10 秒预算；
 * 某次等待用满完整预算仍没有工具，这次连接记为用尽，之后不再为它等待。恢复中的 server
 * 保留目录，不等待。
 */
export async function resolveUnregisteredMcpTool(
  runtime: AgentRuntimeInternal,
  toolName: string,
  options: { signal?: AbortSignal; responseId?: string },
): Promise<ToolEntry | undefined> {
  const session = runtime.mcpSession;
  const port = runtime.mcpPort;
  if (!session || !port || !toolName.startsWith("mcp__")) return undefined;
  const found = createLiveMcpToolEntry(runtime, session, port, toolName);
  if (found || !port.waitForServer) return found;
  const waiting = firstConnectionServers(runtime, session.read(), toolName);
  // 没有 responseId 的调用方（旧接线）按轮次记账：同一轮共享预算，比每次各给 10 秒更保守。
  const budgetKey = options.responseId ?? runtime.rootTraceContext?.turnId;
  const used = budgetKey ? (runtime.mcpPendingToolWaitByResponse.get(budgetKey) ?? 0) : 0;
  const budget = MCP_PENDING_TOOL_WAIT_MS - used;
  if (!waiting.length || budget <= 0) return undefined;
  const startedAt = Date.now();
  try {
    const results = await Promise.all(
      waiting.map(([name]) => port.waitForServer!(name, { timeoutMs: budget, signal: options.signal })),
    );
    const entry = createLiveMcpToolEntry(runtime, session, port, toolName);
    // 按等待结果判断是否等满：计时器按毫秒截断，墙钟可能少 1 ms。
    if (!entry && budget === MCP_PENDING_TOOL_WAIT_MS) {
      const servers = session.read().servers;
      waiting.forEach(([name, episode], index) => {
        if (results[index]?.timedOut && servers[name]?.status.updatedAt === episode)
          runtime.mcpPendingToolWaitExhausted.set(name, episode);
      });
    }
    return entry;
  } finally {
    if (budgetKey) recordPendingToolWait(runtime, budgetKey, used + Date.now() - startedAt);
  }
}

/** 临时 registry 只用于本次查找，不替换 step 的 registry，也不改变已提供工具的记录。 */
function createLiveMcpToolEntry(
  runtime: AgentRuntimeInternal,
  session: NonNullable<AgentRuntimeInternal["mcpSession"]>,
  port: NonNullable<AgentRuntimeInternal["mcpPort"]>,
  toolName: string,
): ToolEntry | undefined {
  const view = session.read();
  const registry = createToolRegistry();
  registerMcpTools(registry, port, view.tools, {
    allowedTools: runtime.config.toolAllowlist,
    disallowedTools: runtime.config.toolDisallowlist,
    officialCuaServerNames: computeOfficialCuaServerNames(
      view.configuration.servers ?? {},
      new Set(view.configuration.trustedOfficialCuaServerNames ?? []),
    ),
    resolveLiveDescriptor: (descriptor: McpToolDefinition, signal?: AbortSignal) =>
      session.resolve(descriptor, signal),
  });
  return registry.get(toolName);
}

/**
 * 仍在首次连接、尚未用尽等待的 server，附带这次连接的标识（连接状态的 `updatedAt`：每次开始
 * 连接时新建，连接中只在发布授权链接时更新，而那时已归类为 needs_auth）。没有目录即首次连接。
 */
function firstConnectionServers(
  runtime: AgentRuntimeInternal,
  view: McpSessionView,
  toolName: string,
): Array<[name: string, episode: string]> {
  return findServersOfTool(view, toolName).flatMap((name): Array<[string, string]> => {
    const row = view.servers[name];
    if (
      !row ||
      row.tools !== undefined ||
      row.status.status !== "connecting" ||
      runtime.mcpPendingToolWaitExhausted.get(name) === row.status.updatedAt
    )
      return [];
    return [[name, row.status.updatedAt]];
  });
}

function recordPendingToolWait(
  runtime: AgentRuntimeInternal,
  key: string,
  usedMs: number,
): void {
  const waits = runtime.mcpPendingToolWaitByResponse;
  // Map 按插入顺序迭代：重新插入使本回复成为最新，超出上限时删除最早的回复。
  waits.delete(key);
  waits.set(key, usedMs);
  for (const oldest of waits.keys()) {
    if (waits.size <= MCP_PENDING_TOOL_WAIT_RESPONSE_LIMIT) break;
    waits.delete(oldest);
  }
}
