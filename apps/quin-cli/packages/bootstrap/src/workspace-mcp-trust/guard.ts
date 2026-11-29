import type { McpPort, McpServerConfig, McpServerStatus } from "@quin/contracts";

import type {
  WorkspaceMcpAdmissionUpdatedPayload,
  WorkspaceMcpTrustContract,
  WorkspaceMcpTrustGuardedPort,
  WorkspaceMcpTrustReview,
} from "./contract.js";
import { hash } from "./digest.js";

/**
 * 一条工作区声明是否仍待用户确认：声明启用、但当前摘要没有持久授权。
 *
 * 自动连接过滤、状态投影与准入发布必须共用这一条判定，否则「显示待确认却不拦」
 * 或「拦了却显示已连接」会在不同入口之间漂移。
 */
export function isWorkspaceMcpTrustPending(review: WorkspaceMcpTrustReview): boolean {
  return review.configuredEnabled && !review.trusted;
}

/** 待确认的 server 名集合（自动连接过滤 / 状态投影共用）。 */
export function pendingWorkspaceMcpServerNames(
  reviews: Record<string, WorkspaceMcpTrustReview>,
): Set<string> {
  return new Set(
    Object.entries(reviews)
      .filter(([, review]) => isWorkspaceMcpTrustPending(review))
      .map(([name]) => name),
  );
}

/**
 * 准入包住 lease 而非 UI：subagent、旧连接和资源读取也必须经过同一权限边界。
 *
 * 语义要点：
 * - 连接前默认拒绝：`allows` 还没给结论时只把 server 记为「待准入」（工具面不可见），
 *   只有明确拒绝才进入 `blocked` 并对外报 `untrusted`；
 * - 授权结果只在「连接准入」时重读，连接内不逐次读配置；
 * - 配置替换只有一个 owner（`mutate` 串行），配置 A 的迟到握手不能覆盖配置 B；
 * - gate 失效（close / signal.aborted）立即阻止后续操作，但**不**关闭共享 raw lease，
 *   清理由上层 owner 串行完成后再交给下一工作区。
 */
export function guardPort(
  port: McpPort,
  authority: WorkspaceMcpTrustContract,
  target: {
    workingDirectory: string;
    workspaceIdentity: string;
  },
  signal?: AbortSignal,
  onAdmissionChanged?: (state: WorkspaceMcpAdmissionUpdatedPayload) => Promise<void>,
): WorkspaceMcpTrustGuardedPort {
  const configurations = new Map<string, McpServerConfig>();
  const blocked = new Map<string, McpServerStatus>();
  /**
   * 准入结论尚未产生的 server（连接已登记、`allows` 还在等磁盘）。
   *
   * 与 `blocked` 分开：这类 server 必须对工具面不可见（保守拒绝），但**不能**在
   * 状态里报告成 `untrusted` —— 用户/插件 MCP 在启动连接完成前会被误标成
   * 「工作区声明待信任」，而它们根本没有工作区声明。
   */
  const awaitingAdmission = new Set<string>();
  let mutationTail: Promise<unknown> = Promise.resolve();
  let closed = false;
  const isClosed = () => closed || signal?.aborted === true;
  let admissionTail = Promise.resolve();
  let publishedAdmission: string | undefined;
  const refreshWorkspaceTrustAdmission = (reannounce = false): Promise<void> => {
    if (!onAdmissionChanged || isClosed()) return Promise.resolve();
    // 重读与发布共用一个顺序，避免设置授权后的清零被较早的 pending 读取覆盖。
    const next = admissionTail.then(async () => {
      if (isClosed()) return;
      const pending = Object.entries(await authority.inspect())
        .filter(([, review]) => isWorkspaceMcpTrustPending(review))
        .map(([name, review]) => [name, review.declarationDigest] as const)
        .sort(([left], [right]) => left.localeCompare(right));
      if (!reannounce && publishedAdmission === undefined && pending.length === 0) return;
      const state = {
        pendingCount: pending.length,
        bundleDigest: hash(pending),
        workspaceIdentity: target.workspaceIdentity,
      };
      const serialized = JSON.stringify(state);
      if (isClosed() || (!reannounce && publishedAdmission === serialized)) return;
      await onAdmissionChanged(state);
      publishedAdmission = serialized;
    });
    admissionTail = next.catch(() => undefined);
    return next;
  };
  // 连接替换只有一个 owner；配置 A 的迟到握手不能覆盖配置 B 的执行映射。
  const mutate = <T>(operation: () => Promise<T>): Promise<T> => {
    const result = mutationTail.then(() => {
      if (isClosed()) throw new Error("MCP port is closed");
      return operation();
    });
    mutationTail = result.catch(() => undefined);
    return result;
  };
  const blockedStatus = (config: McpServerConfig): McpServerStatus => ({
    status: config.enabled === false ? "disabled" : "untrusted",
    transport: config.type,
    toolCount: 0,
    updatedAt: new Date().toISOString(),
  });
  // 授权变化允许延迟到下次连接准入；连接内只查已有结果，避免逐次同步读配置。
  const isAdmitted = (name: string) =>
    !isClosed() &&
    configurations.has(name) &&
    !blocked.has(name) &&
    !awaitingAdmission.has(name);
  async function admitted(name: string): Promise<boolean> {
    const config = configurations.get(name);
    if (!config) return false;
    const allowed = config.enabled !== false && (await authority.allows(name, config));
    if (isClosed() || configurations.get(name) !== config) return false;
    awaitingAdmission.delete(name);
    if (allowed) {
      blocked.delete(name);
      return true;
    }
    blocked.set(name, blockedStatus(config));
    return false;
  }
  const requestMethods = new Set([
    "callTool",
    "readResource",
    "listResources",
    "listResourceTemplates",
    "subscribeResource",
    "unsubscribeResource",
  ]);
  const guarded = new Proxy(port, {
    get(raw, key) {
      if (key === "refreshWorkspaceTrustAdmission") return refreshWorkspaceTrustAdmission;
      if (key === "close")
        return async () => {
          closed = true;
          configurations.clear();
          blocked.clear();
          awaitingAdmission.clear();
          await raw.close();
        };
      if (key === "disconnectServer")
        return (name: string) =>
          mutate(async () => {
            configurations.delete(name);
            blocked.delete(name);
            awaitingAdmission.delete(name);
            return raw.disconnectServer(name);
          });
      if (key === "connectServer")
        return async (name: string, config: McpServerConfig, options = {}) => {
          // 审核、摘要与传输使用同一不可变副本，调用方修改原对象不能批准 A 后执行 B。
          const frozen = JSON.parse(JSON.stringify(config)) as McpServerConfig;
          return mutate(async () => {
            configurations.set(name, frozen);
            // 工作区声明检查完成前默认拒绝；插件与内建来源保持原准入语义。
            // 只标记「待准入」，状态投影在准入结论出来前保持原样（未连接 ≠ 未授权）。
            if (frozen.enabled === false) blocked.set(name, blockedStatus(frozen));
            else if (!frozen.source) awaitingAdmission.add(name);
            else blocked.delete(name);
            if (!(await admitted(name)) || isClosed()) {
              if (isClosed()) throw new Error("MCP port is closed");
              await raw.disconnectServer(name);
              return blocked.get(name)!;
            }
            return raw.connectServer(name, frozen, { ...options, ...target });
          });
        };
      if (key === "connectConfiguredServers")
        return async (servers: Record<string, McpServerConfig>, options = {}) => {
          const frozen = JSON.parse(JSON.stringify(servers)) as Record<string, McpServerConfig>;
          return mutate(async () => {
            configurations.clear();
            blocked.clear();
            awaitingAdmission.clear();
            for (const [name, config] of Object.entries(frozen)) {
              configurations.set(name, config);
              if (config.enabled === false) blocked.set(name, blockedStatus(config));
              else if (!config.source) awaitingAdmission.add(name);
            }
            const accepted: Record<string, McpServerConfig> = {};
            const workspaceServers: Record<string, McpServerConfig> = {};
            // 一次读盘判断整批，避免逐条 inspect 让慢握手串在前面的授权检查后面。
            const reviews = Object.values(frozen).some((config) => !config.source)
              ? await authority.inspect()
              : {};
            for (const [name, config] of Object.entries(frozen)) {
              if (!(await admitted(name))) continue;
              // 无 source 且有工作区声明 = 工作区声明行：放到授权复查之后再连。
              if (!config.source && reviews[name]) workspaceServers[name] = config;
              else accepted[name] = config;
            }
            if (isClosed()) throw new Error("MCP port is closed");
            await raw.connectConfiguredServers(accepted, { ...options, ...target });
            // 每个实际连接前再验一次。
            await Promise.all(
              Object.entries(workspaceServers).map(async ([name, config]) => {
                if ((await admitted(name)) && !isClosed())
                  await raw.connectServer(name, config, { ...options, ...target });
              }),
            );
            const statuses = { ...(await raw.status()), ...Object.fromEntries(blocked) };
            const tools = (await raw.listTools()).filter(
              (tool) => !blocked.has(tool.serverName) && configurations.has(tool.serverName),
            );
            return { statuses, tools };
          });
        };
      if (key === "status")
        return async () => {
          return { ...(await raw.status()), ...Object.fromEntries(blocked) };
        };
      if (key === "listTools")
        return async () => {
          const allowed = new Set<string>();
          for (const name of configurations.keys()) if (isAdmitted(name)) allowed.add(name);
          return (await raw.listTools()).filter((tool) => allowed.has(tool.serverName));
        };
      const method = Reflect.get(raw, key, raw);
      if (typeof method !== "function") return method;
      if (requestMethods.has(String(key)))
        return async (request: { serverName: string }, ...args: unknown[]) => {
          const observed = mutationTail;
          await observed;
          if (!isAdmitted(request.serverName) || observed !== mutationTail)
            throw new Error("workspace_mcp_pending_trust");
          return method.call(raw, request, ...args);
        };
      if (key === "pingServer")
        return async (name: string, ...args: unknown[]) => {
          const observed = mutationTail;
          await observed;
          return isAdmitted(name) && observed === mutationTail
            ? method.call(raw, name, ...args)
            : false;
        };
      if (key === "appConnectionSnapshot")
        return (name: string) => (blocked.has(name) ? null : method.call(raw, name));
      if (key === "waitForAppConnection")
        return async (name: string) => (isAdmitted(name) ? method.call(raw, name) : null);
      // 按 subscriber 释放只清理已有订阅；执行授权失败不能阻止 MCP App 生命周期收尾。
      return method.bind(raw);
    },
  });
  return guarded as WorkspaceMcpTrustGuardedPort;
}
