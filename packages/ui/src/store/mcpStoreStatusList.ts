import type { McpServerStatus, QuinMcpServer, QuinMcpServerStatusSnapshot } from "@quin/shared";

type MappedMcpServerStatus = {
  authorization?: QuinMcpServerStatusSnapshot["authorization"];
  error?: string;
  failureKind?: QuinMcpServerStatusSnapshot["failureKind"];
  serverRequestId?: string;
  status: McpServerStatus;
};

function mapRuntimeStatusToUi(snapshot: QuinMcpServerStatusSnapshot): MappedMcpServerStatus {
  switch (snapshot.status) {
    case "connected":
    case "connecting":
      return {
        authorization: snapshot.authorization,
        status: snapshot.status,
      };
    case "disconnected":
      return {
        authorization: snapshot.authorization,
        status: snapshot.status,
        error: snapshot.error,
        failureKind: snapshot.failureKind,
        serverRequestId: snapshot.serverRequestId,
      };
    case "failed":
      return {
        status: "error",
        error: snapshot.error,
        failureKind: snapshot.failureKind ?? "connection_failed",
        serverRequestId: snapshot.serverRequestId,
      };
    case "disabled":
      return { status: "unknown", error: snapshot.error };
    case "untrusted":
      // 未授权是明确状态，不能降成「未知」：降级后既没有授权入口，用户还会被
      // 引导去排查连接问题，而真实原因是没有批准这条工作区声明。
      return { status: "untrusted" };
  }
}

export function mergeMcpServerStatusSnapshots(
  servers: QuinMcpServer[],
  statuses: Record<string, QuinMcpServerStatusSnapshot>,
  options: { markMissingConnectingAsError?: boolean } = {},
): QuinMcpServer[] {
  const markMissingConnectingAsError = options.markMissingConnectingAsError ?? true;
  return servers.map((server) => {
    if (server.source !== "quinagentmcp") {
      return server;
    }
    const snapshot = statuses[server.name];
    if (!snapshot) {
      if (markMissingConnectingAsError && server.enabled && server.status === "connecting") {
        return {
          ...server,
          // mcp/list 正常返回但缺少当前行时，继续保留 connecting 会让设置页无限转圈。
          status: "error",
          failureKind: "status_unavailable",
          toolCount: undefined,
        };
      }
      return server;
    }
    const mapped = mapRuntimeStatusToUi(snapshot);
    return {
      ...server,
      status: mapped.status,
      authorization: mapped.authorization,
      error: mapped.error,
      failureKind: mapped.failureKind,
      serverRequestId: mapped.serverRequestId,
      toolCount: snapshot.toolCount,
      // 工作区行带上审核视图：设置页据此渲染「待信任 / 已信任」与信任按钮，
      // 并把 declarationDigest 原样回传（摘要变了服务端会拒绝）。
      workspaceTrust: server.scope === "workspace" ? snapshot.workspaceTrust : undefined,
      changed: false,
      lastConnected:
        mapped.status === "connected" ? new Date(snapshot.updatedAt) : server.lastConnected,
    };
  });
}
