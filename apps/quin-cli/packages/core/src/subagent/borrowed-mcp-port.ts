import type { McpConnectionSnapshot, McpPort, McpServerToolSnapshot } from "@quin/contracts";
import { toMcpToolName } from "../mcp/name.js";
import { SUBAGENT_COMPUTER_USE_UNAVAILABLE_MESSAGE } from "./computer-use-policy.js";

const BORROWED_MCP_PORT = Symbol("quin.borrowedMcpPort");

export interface BorrowedSubagentMcpAccess {
  port: McpPort;
  snapshot: McpConnectionSnapshot;
}

/**
 * child 的 MCP 所有权由端口本身决定：借用端口只读父连接，不订阅配置、不收敛或关闭连接。
 * 修复前所有权是可选参数、默认 owned，漏传的 child 入口会把继承的配置重新提交给父连接
 * （= 子代理接管父连接）。判断一律走本函数，不要再看调用方传的布尔值。
 */
export function isBorrowedMcpPort(port: McpPort | undefined): boolean {
  return port !== undefined && BORROWED_MCP_PORT in port;
}

export function createBorrowedSubagentMcpAccess(
  parentPort: McpPort,
  parentStartupSnapshot: McpConnectionSnapshot,
  scopedServerNames?: readonly string[],
  deniedServerNames?: ReadonlySet<string>,
): BorrowedSubagentMcpAccess {
  const scope = scopedServerNames === undefined ? undefined : new Set(scopedServerNames);
  const isDenied = (serverName: string): boolean => deniedServerNames?.has(serverName) === true;
  const isInScope = (serverName: string): boolean =>
    (scope === undefined || scope.has(serverName)) && !isDenied(serverName);
  const statuses = Object.fromEntries(
    Object.entries(parentStartupSnapshot.statuses).filter(([serverName]) => isInScope(serverName)),
  );
  const connectedServerNames = new Set(
    Object.entries(statuses)
      .filter(([, status]) => status.status === "connected")
      .map(([serverName]) => serverName),
  );
  const snapshot: McpConnectionSnapshot = {
    statuses,
    tools: parentStartupSnapshot.tools.filter(
      (descriptor) =>
        isInScope(descriptor.serverName) && connectedServerNames.has(descriptor.serverName),
    ),
  };
  const toolNames = new Set(snapshot.tools.map(toMcpToolName));
  // 父连接可能同配置重连到另一个进程：执行前要确认「还是启动时那一份源」。
  const sources = new Map(
    [...connectedServerNames].map((name) => [
      name,
      parentPort.appConnectionSnapshot?.(name)?.identity,
    ]),
  );
  const currentConnection = (name: string) => parentPort.appConnectionSnapshot?.(name) ?? null;
  const sourceIsCurrent = (name: string): boolean => {
    const identity = sources.get(name);
    const current = currentConnection(name);
    // pending 恢复阶段可能暂时没有 live client；只有已确认换源才移出借用目录。
    return identity === undefined || current === null || current.identity === identity;
  };
  // 借用范围固定，但工具列表要按启动时的工具名收窄（父连接后来新增的工具不属于本 child）。
  void toolNames;
  const rejectLifecycleMutation = (): never => {
    // child 借用 parent adapter，不拥有 MCP 连接生命周期。
    throw new Error("Subagent MCP port cannot mutate parent connection lifecycle");
  };

  const port: McpPort = {
      async callTool(request, options) {
        if (isDenied(request.serverName)) {
          throw new Error(SUBAGENT_COMPUTER_USE_UNAVAILABLE_MESSAGE);
        }
        if (!connectedServerNames.has(request.serverName)) {
          throw new Error(`Subagent MCP server is outside visible scope: ${request.serverName}`);
        }
        // 换源后旧范围不再可用；同配置重连由父连接晚绑定，执行准入已复查目标。
        if (!sourceIsCurrent(request.serverName)) throw new Error("Subagent MCP connection changed");
        return parentPort.callTool(request, options);
      },
      async close() {
        // child 结束时不向 parent adapter 传播 close。
      },
      async connectConfiguredServers() {
        return rejectLifecycleMutation();
      },
      async connectServer() {
        return rejectLifecycleMutation();
      },
      async disconnectServer() {
        return rejectLifecycleMutation();
      },
      ...(parentPort.onSnapshotChanged
        ? { onSnapshotChanged: parentPort.onSnapshotChanged.bind(parentPort) }
        : {}),
      ...(parentPort.appConnectionSnapshot
        ? {
            appConnectionSnapshot: (name: string) =>
              connectedServerNames.has(name) && sourceIsCurrent(name)
                ? currentConnection(name)
                : null,
          }
        : {}),
      async listTools() {
        return [...snapshot.tools];
      },
      // 借用的目录同样只读父连接：范围外的 server 与已换源的连接都不出现在 child 视图里。
      getToolSnapshot() {
        const parentRows = parentPort.getToolSnapshot();
        const rows: Record<string, McpServerToolSnapshot> = {};
        for (const [serverName, row] of Object.entries(parentRows)) {
          if (!isInScope(serverName) || !sourceIsCurrent(serverName)) continue;
          rows[serverName] = row;
        }
        return rows;
      },
      // 等待是只读的：范围外的 server 一律当作「没有启动任务」，不把父连接的等待面暴露出去。
      async waitForServer(serverName, options) {
        if (!isInScope(serverName) || !parentPort.waitForServer) return { timedOut: false };
        return await parentPort.waitForServer(serverName, options);
      },
    async status() {
      return { ...snapshot.statuses };
    },
  };
  return { snapshot, port: Object.assign(port, { [BORROWED_MCP_PORT]: true }) };
}
