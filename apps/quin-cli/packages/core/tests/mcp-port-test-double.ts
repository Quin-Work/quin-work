import type { McpConnectionSnapshot, McpServerToolSnapshot } from "@quin/contracts";

/**
 * 测试用 MCP 端口的同步快照投影。
 *
 * `McpSession.read()` 只读 `port.getToolSnapshot()`（同步、按 server 分组），mock 端口必须给出
 * 同一份事实，否则"连接成功但工具目录为空"会被静默当成没连上。这里把一次
 * `connectConfiguredServers()` 的返回值投影成端口快照，保持与 adapter 同语义：
 * - 每个出现在 `statuses` 里的 server 都有一行；
 * - 只有带工具、或曾经连上的 server 才写 `tools`，其余不写（= 还没拿到列表）。
 */
export function toolSnapshotFromConnection(
  snapshot: McpConnectionSnapshot,
): Record<string, McpServerToolSnapshot> {
  const rows: Record<string, McpServerToolSnapshot> = {};
  for (const [name, status] of Object.entries(snapshot.statuses)) rows[name] = { status };
  for (const tool of snapshot.tools) {
    const row = rows[tool.serverName] ?? {
      status: {
        status: "connected" as const,
        transport: "stdio" as const,
        toolCount: 0,
        updatedAt: new Date(0).toISOString(),
      },
    };
    rows[tool.serverName] = { ...row, tools: [...(row.tools ?? []), tool] };
  }
  return rows;
}
