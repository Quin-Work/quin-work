const BUILTIN_NODE_REPL_SERVER_NAME = "node_repl";
const PLUGIN_MCP_NAMESPACE_PREFIX = "plugin:";

/** MCP 子进程来源：官方内置、插件、用户自定义（无 source 声明即自定义）。 */
export type McpProcessSource = "builtin" | "plugin" | "custom";

/**
 * 资源管理器用的 MCP 子进程视图：只回 pid 与归属，不含任何采样值。
 * 这里保留明文 serverName / pluginName——只在本机 host ↔ CLI 之间流转，
 * 不出本机，无需脱敏；Host 用它把 ps 进程树上的 pid 归到具体插件。
 */
export interface McpTrackedProcess {
  pid: number;
  serverName: string;
  mcpSource: McpProcessSource;
  /** `plugin:<name>:<key>` 命名空间里的插件名；builtin host MCP（node_repl）由调用方按官方插件表补齐 */
  pluginName?: string;
}

/**
 * CLI 进程内维护的 MCP 子进程归属登记表。
 *
 * 只服务 `process/childProcesses` 这一条本机资源管理器查询：Host 拿到 pid 后自行完成
 * CPU / 内存采样与界面展示。登记表是纯内存结构，不做任何 I/O，也不把数据送出本机。
 */
export interface McpProcessRegistry {
  /** 当前仍有存活进程记录的 MCP 连接（纯内存，无 I/O） */
  listProcesses(): McpTrackedProcess[];
  recordProcessClosed(input: { connectionId: string }): void;
  recordProcessCrashed(input: { connectionId: string }): void;
  recordProcessStarted(input: { connectionId: string; pid: number }): void;
  registerConnection(input: {
    connectionId: string;
    serverName: string;
    source?: McpProcessSource;
  }): void;
  unregisterConnection(input: { connectionId: string }): void;
}

interface RegisteredConnection {
  pid?: number;
  serverName: string;
  source: McpProcessSource;
}

export function createMcpProcessRegistry(): McpProcessRegistry {
  const connections = new Map<string, RegisteredConnection>();
  return {
    listProcesses() {
      const processes: McpTrackedProcess[] = [];
      for (const connection of connections.values()) {
        if (connection.pid === undefined) continue;
        const pluginName = resolvePluginName(connection.serverName);
        processes.push({
          pid: connection.pid,
          serverName: connection.serverName,
          mcpSource: connection.source,
          ...(pluginName ? { pluginName } : {}),
        });
      }
      return processes;
    },
    recordProcessClosed(input) {
      const connection = connections.get(input.connectionId);
      if (!connection) return;
      connection.pid = undefined;
    },
    recordProcessCrashed(input) {
      const connection = connections.get(input.connectionId);
      if (!connection) return;
      connection.pid = undefined;
    },
    recordProcessStarted(input) {
      const connection = connections.get(input.connectionId);
      if (!connection || !Number.isInteger(input.pid) || input.pid <= 0) return;
      connection.pid = input.pid;
    },
    registerConnection(input) {
      connections.set(input.connectionId, {
        serverName: input.serverName,
        source: input.source ?? resolveMcpSource(input.serverName),
      });
    },
    unregisterConnection(input) {
      // pool entry 已进入终态（adapter 已 close、进程树已回收），登记表随之删除，
      // 避免 workspace entry 复用后残留陈旧 pid 被资源管理器误报。
      connections.delete(input.connectionId);
    },
  };
}

/** `plugin:<name>:<key>` → `<name>`；非插件命名空间返回 undefined */
export function resolvePluginName(serverName: string): string | undefined {
  if (!serverName.startsWith(PLUGIN_MCP_NAMESPACE_PREFIX)) return undefined;
  const name = serverName.slice(PLUGIN_MCP_NAMESPACE_PREFIX.length).split(":")[0]?.trim();
  return name ? name : undefined;
}

function resolveMcpSource(serverName: string): McpProcessSource {
  if (serverName === BUILTIN_NODE_REPL_SERVER_NAME) return "builtin";
  return serverName.startsWith(PLUGIN_MCP_NAMESPACE_PREFIX) ? "plugin" : "custom";
}
