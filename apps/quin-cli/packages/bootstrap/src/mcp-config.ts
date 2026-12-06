import type {
  McpConfigurationSnapshot,
  McpPort,
  McpServerConfig,
  McpServerStatus,
  McpStdioServerConfig,
} from "@quin/contracts";
import type { WorkspaceMcpTrustReview } from "./workspace-mcp-trust/index.js";
import {
  getCapturedQuinCuaBrokerCredentials,
  isQuinCuaMcpCommand,
  isQuinCuaMcpPackageArg,
  QUIN_CUA_BROKER_SOCKET_ENV_KEY,
  QUIN_CUA_NODE_REPL_HOST_ENV_KEY,
  QUIN_CUA_OFFICIAL_PLUGIN_ID,
  QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY,
  QUIN_PLUGIN_ID_ENV_KEY,
} from "@quin/shared";

export {
  QUIN_CUA_BROKER_SOCKET_ENV_KEY as QUIN_CUA_BROKER_SOCKET_ENV,
} from "@quin/shared";
// 保留环境变量名供旧诊断脚本读取；迁移后的配置路径不会据此启动独立 CUA MCP。
export const QUIN_CUA_BROKER_UNAVAILABLE_ENV = "QUIN_CUA_PERMISSION_BROKER_UNAVAILABLE";
// CLI 入口会先清理 broker 凭据；shared node_repl 的可信配置随后从进程内捕获快照恢复它们。
function resolveQuinCuaBrokerSocket(): string | undefined {
  // captured 优先；运行时残留的 stale socket 不能覆盖可信快照。
  return (
    getCapturedQuinCuaBrokerCredentials().socket ||
    process.env[QUIN_CUA_BROKER_SOCKET_ENV_KEY]?.trim()
  );
}

function resolveQuinCuaBrokerToken(): string | undefined {
  return (
    undefined
  );
}

const NODE_REPL_SERVER_NAME = "node_repl";
const REFRESH_MARKER_ENV = "QUIN_CUA_PERMISSION_BROKER_REFRESH_MARKER";

/**
 * Derive official CUA provenance from the in-memory plugin registry rather than
 * from serializable MCP fields. A user/project override replaces the config
 * object in `configuredServers`, so copied names, commands, and env values do
 * not inherit the bundled plugin's authority.
 */
export function resolveTrustedOfficialCuaServerNames(
  configuredServers: Record<string, McpServerConfig>,
  pluginServers: Record<string, McpServerConfig>,
): Set<string> {
  return new Set(
    Object.entries(pluginServers)
      .filter(
        ([name, config]) =>
          configuredServers[name] === config &&
          config.type === "stdio" &&
          config.env?.[QUIN_PLUGIN_ID_ENV_KEY]?.trim().toLowerCase() ===
            QUIN_CUA_OFFICIAL_PLUGIN_ID,
      )
      .map(([name]) => name),
  );
}

/**
 * 状态快照 + 工作区信任审核视图。
 *
 * `workspaceTrust` 是本模块在 `contracts` 快照之上追加的投影：`contracts` 的
 * `McpServerStatus` 不承载授权信息（它是执行面事实），授权审核属于 Quin Protocol
 * 的 mcp/list 出口，因此在 bootstrap 侧以交叉类型附加，不改上游契约。
 */
export type McpServerStatusWithWorkspaceTrust = McpServerStatus & {
  workspaceTrust?: WorkspaceMcpTrustReview;
};

export async function listMcpServerStatuses(
  mcpPort: McpPort | undefined,
  servers: Record<string, McpServerConfig>,
  untrustedServerNames: ReadonlySet<string> = new Set(),
  workspaceTrustReviews: Record<string, WorkspaceMcpTrustReview> = {},
): Promise<Record<string, McpServerStatusWithWorkspaceTrust>> {
  const liveStatuses = mcpPort ? await mcpPort.status() : {};
  const updatedAt = new Date().toISOString();
  const statuses: Record<string, McpServerStatusWithWorkspaceTrust> = {};

  for (const [name, config] of Object.entries(servers)) {
    // 迁移后旧的 quin-cua MCP 只是历史配置，不再进入状态投影；CUA
    // 由 shared node_repl 承载，避免设置页继续把已删除的 server 显示为可用。
    if (isRetiredCuaMcpServer(name, config)) continue;
    const configuredStatus = getConfiguredServerStatus(name, config, untrustedServerNames);
    statuses[name] = withWorkspaceTrust(
      liveStatuses[name] ?? {
        status: configuredStatus,
        transport: config.type,
        toolCount: 0,
        updatedAt,
        error: getConfiguredServerError(name, config, untrustedServerNames),
        ...(configuredStatus === "untrusted" ? { failureKind: "status_unavailable" as const } : {}),
      },
      workspaceTrustReviews[name],
    );
  }

  for (const [name, status] of Object.entries(liveStatuses)) {
    if (!(name in statuses) && !isRetiredCuaMcpServer(name, servers[name]))
      statuses[name] = withWorkspaceTrust(status, workspaceTrustReviews[name]);
  }

  return statuses;
}

/**
 * 给一条快照挂上工作区信任审核视图。
 *
 * OAuth 授权等待路径直接从 port 取运行态快照（不经本模块的投影），
 * 那里也要用同一函数补齐，否则设置页在授权窗口内会丢掉「待信任」行。
 */
export function withWorkspaceTrust(
  status: McpServerStatus,
  review: WorkspaceMcpTrustReview | undefined,
): McpServerStatusWithWorkspaceTrust {
  return review === undefined ? status : { ...status, workspaceTrust: review };
}

export function omitMcpServers(
  servers: Record<string, McpServerConfig>,
  omittedNames: ReadonlySet<string>,
  trustedOfficialCuaServerNames: ReadonlySet<string> = new Set(),
): Record<string, McpServerConfig> {
  const kept = Object.fromEntries(
    Object.entries(servers).filter(
      ([name, config]) => !omittedNames.has(name) && !isRetiredCuaMcpServer(name, config),
    ),
  );

  return injectQuinCuaBrokerMcpServers(
    kept,
    resolveQuinCuaBrokerSocket(),
    resolveQuinCuaBrokerToken(),
    trustedOfficialCuaServerNames,
  );
}

export interface EffectiveMcpConfigurationInput {
  /** 磁盘（用户 + 项目层合并后）的 MCP 总开关。 */
  enabled: boolean;
  /** 磁盘上的 server（用户与项目层已合并）。 */
  servers: Record<string, McpServerConfig>;
  /** 启用中的插件贡献的 server。 */
  pluginServers: Record<string, McpServerConfig>;
  /** 会话显式传入的 MCP 配置（Quin Protocol session/create 或 CLI）。 */
  explicit?: { enabled?: boolean; servers?: Record<string, McpServerConfig> };
  /** 宿主内建 server（node_repl 等）：最后合并并保留 identity。 */
  builtInServers?: Record<string, McpServerConfig>;
  /** 待用户确认的工作区声明：不参与自动连接（执行面还会由 guard 再拦一次）。 */
  untrustedProjectMcpServers: ReadonlySet<string>;
  /** Computer Use 打开时 node_repl 需要 broker 凭据注入。 */
  computerUse: boolean;
}

/**
 * 一次会话真正生效的 MCP 配置：来源合并、退役 CUA 清理、未信任声明剔除、broker 注入、
 * 官方 CUA 来源判定全在这里。
 *
 * 只有这一份实现：启动路径（`resolveAppRuntimeConfig`）与配置热更新路径
 * （`app/dynamic-mcp-config.ts` 的 `prepare`）都调用它，否则两条路径会在优先级、
 * 内建 server identity 与信任口径上漂移。
 */
export function resolveEffectiveMcpConfiguration(input: EffectiveMcpConfigurationInput): {
  /** 未剔除未信任声明的合并结果，供设置页 / mcp-list 展示「未连接但已声明」的行。 */
  configuredServers: Record<string, McpServerConfig>;
  /** 会话实际用来连接的快照。 */
  mcp: McpConfigurationSnapshot;
} {
  // 协议 session/create 传入的 mcp.servers 只包含 UI MCP 设置里的用户配置，不包含插件注册的
  // MCP。宿主内建 server 最后合并并保留其 identity，避免用户或第三方用同名配置劫持
  // mcp__node_repl__*；普通 plugin MCP 仍允许显式用户配置覆盖。
  const configuredServers: Record<string, McpServerConfig> = {
    ...input.pluginServers,
    ...(input.explicit?.servers ?? input.servers),
    ...input.builtInServers,
  };
  const trustedOfficialCuaServerNames = resolveTrustedOfficialCuaServerNames(
    configuredServers,
    input.pluginServers,
  );
  const cuaBridgeServerNames = new Set(trustedOfficialCuaServerNames);
  if (input.computerUse && configuredServers.node_repl) {
    // node_repl 需要 broker 注入，但不是 CUA MCP server。注入资格与官方 CUA 图片
    // authority 必须分开；把它塞进 trustedOfficialCuaServerNames 会让整个
    // 通用 node_repl 结果被误送进 exact-raster gate，Browser 截图和 console 日志都会失败。
    cuaBridgeServerNames.add("node_repl");
  }
  return {
    configuredServers,
    mcp: {
      enabled: input.explicit?.enabled ?? input.enabled,
      servers: omitMcpServers(configuredServers, input.untrustedProjectMcpServers, cuaBridgeServerNames),
      trustedOfficialCuaServerNames: [...trustedOfficialCuaServerNames],
    },
  };
}

export function injectQuinCuaBrokerMcpServers(
  servers: Record<string, McpServerConfig>,
  socketPath: string | undefined,
  token: string | undefined = undefined,
  trustedOfficialCuaServerNames: ReadonlySet<string> = new Set(),
): Record<string, McpServerConfig> {
  const normalizedSocketPath = socketPath?.trim();
  const normalizedToken = token?.trim();

  let changed = false;
  const next: Record<string, McpServerConfig> = {};
  for (const [name, config] of Object.entries(servers)) {
    if (isRetiredCuaMcpServer(name, config)) {
      changed = true;
      continue;
    }
    if (
      name !== NODE_REPL_SERVER_NAME ||
      !normalizedSocketPath ||
      !trustedOfficialCuaServerNames.has(name)
    ) {
      next[name] = config;
      continue;
    }
    const injected = injectCuaCredentialsIntoNodeRepl(
      config,
      normalizedSocketPath,
      normalizedToken,
    );
    next[name] = injected;
    changed ||= injected !== config;
  }

  return changed ? next : servers;
}

function injectCuaCredentialsIntoNodeRepl(
  config: McpServerConfig,
  socketPath: string,
  token: string | undefined,
): McpServerConfig {
  if (config.type !== "stdio") return config;
  const captured = getCapturedQuinCuaBrokerCredentials();
  const pluginAuthority = captured.pluginAuthority;
  // CLI runtime env 会在 bootstrap 前被清理。marker 必须和 socket/token 一样取自私有凭据快照，
  // 否则 SDK 迁移后 broker 虽然存活，权限刷新仍会静默停止。
  const refreshMarker = captured.refreshMarker || process.env[REFRESH_MARKER_ENV]?.trim();
  return {
    ...config,
    env: {
      ...config.env,
      [QUIN_CUA_BROKER_SOCKET_ENV_KEY]: socketPath,
      ...(refreshMarker ? { [REFRESH_MARKER_ENV]: refreshMarker } : {}),
      ...(pluginAuthority ? { [QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY]: pluginAuthority } : {}),
      [QUIN_CUA_NODE_REPL_HOST_ENV_KEY]: "1",
      [QUIN_PLUGIN_ID_ENV_KEY]: QUIN_CUA_OFFICIAL_PLUGIN_ID,
    },
  };
}

function isQuinCuaStdioServer(
  name: string,
  config: McpServerConfig,
): config is McpStdioServerConfig {
  if (config.type !== "stdio") return false;
  if (name === "computer-use") return true;
  // 内置 official quin-cua plugin 的 MCP server 走 __quin-plugin-host，command 是 Helper
  // (非 quin-cua)、args 是 [quin.cjs, __quin-plugin-host, server.js]（非 quin-cua package arg），
  // 上面的 name/command/args 三条都匹配不到。_plugin id 由 adapters resolver 权威写入 env
  // （manifest/user env 不可覆盖），用它识别 official plugin server。
  if (
    config.env?.[QUIN_PLUGIN_ID_ENV_KEY]?.trim().toLowerCase() === QUIN_CUA_OFFICIAL_PLUGIN_ID
  ) {
    return true;
  }
  // 判定与 desktop/services 共用 @quin/shared 的单一事实源，避免两条注入入口漂移。
  if (isQuinCuaMcpCommand(config.command)) return true;
  return (config.args ?? []).some(isQuinCuaMcpPackageArg);
}

function isRetiredCuaMcpServer(name: string, config: McpServerConfig | undefined): boolean {
  // node_repl is the single supported CUA host and may share the CUA plugin's
  // authority marker; all other CUA-shaped MCP entries are retired.
  return name !== NODE_REPL_SERVER_NAME && config !== undefined && isQuinCuaStdioServer(name, config);
}

function getConfiguredServerStatus(
  name: string,
  config: McpServerConfig,
  untrustedServerNames: ReadonlySet<string>,
): McpServerStatus["status"] {
  if (config.enabled === false) return "disabled";
  return untrustedServerNames.has(name) ? "untrusted" : "disconnected";
}

function getConfiguredServerError(
  name: string,
  config: McpServerConfig,
  untrustedServerNames: ReadonlySet<string>,
): string | undefined {
  if (config.enabled === false || !untrustedServerNames.has(name)) return undefined;
  return "Project MCP server requires explicit connection before use.";
}
