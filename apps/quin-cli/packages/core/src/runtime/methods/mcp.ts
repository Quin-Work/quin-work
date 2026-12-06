import {
  getCapturedQuinCuaBrokerCredentials,
  QUIN_CUA_OFFICIAL_PLUGIN_ID,
  QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY,
  QUIN_PLUGIN_ID_ENV_KEY,
} from "@quin/shared";
import { registerMcpTools, traceContextToLogContext } from "../deps.js";
import type { McpConnectionSnapshot, McpPort, McpServerConfig, TraceContext } from "../deps.js";
import type { AgentRuntimeInternal } from "../internal.js";
import type { McpSession } from "../../mcp/runtime/session.js";
import { selectMcpTools } from "../../mcp/index.js";
import { computeMcpServerStatusFacts } from "./mcp-server-wait.js";
import type { McpToolDefinition, PluginReferenceCatalog } from "@quin/contracts";

/**
 * 只有同时携带 resolver 注入的官方 plugin id 和本进程私有 authority 的 server 才能共享
 * Computer Use 项目授权。server 名、tool 名和 manifest env 都可被第三方仿造，不能单独作为信任依据。
 */
export function computeOfficialCuaServerNames(
  servers: Record<string, McpServerConfig>,
  trustedServerNames: ReadonlySet<string>,
): Set<string> {
  const expectedAuthority = getCapturedQuinCuaBrokerCredentials().pluginAuthority;
  const names = new Set<string>();
  if (!expectedAuthority) return names;

  for (const [name, config] of Object.entries(servers)) {
    if (!trustedServerNames.has(name)) continue;
    if (config.type !== "stdio") continue;
    if (
      config.env?.[QUIN_PLUGIN_ID_ENV_KEY]?.trim().toLowerCase() !==
        QUIN_CUA_OFFICIAL_PLUGIN_ID ||
      config.env?.[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY]?.trim() !== expectedAuthority
    ) {
      continue;
    }
    names.add(name);
  }
  return names;
}

/**
 * 启动（或复用）本会话的 MCP 启动任务。
 *
 * 从 3.3 起启动任务归 `McpSession`：它自己持有配置、reconcile 与代际，重复调用只返回同一个
 * Promise。这里额外缓存一份到 `mcpStartupPromise`，供借用端口（子代理）与 `plugin://` 解析
 * 在同步时机读取。
 */
export function startMcpStartup(
  this: AgentRuntimeInternal,
  _traceContext: TraceContext,
): Promise<McpConnectionSnapshot> | undefined {
  if (this.mcpStartupPromise) return this.mcpStartupPromise;
  const startup = this.mcpSession?.start();
  if (startup) this.mcpStartupPromise = startup;
  return startup;
}

/**
 * 把会话当前的 MCP 工具目录投影进 registry。
 *
 * 会话是配置与连接的唯一所有者，这里只做投影：读视图 → 比签名 → 变了才注销旧的、注册新的。
 * 首次输入、回合开始、显式刷新走的都是这一条路径，因此它是幂等的。
 */
export async function initializeMcp(
  this: AgentRuntimeInternal,
  traceContext: TraceContext,
): Promise<void> {
  const session = this.mcpSession;
  const mcpPort = this.mcpPort;
  if (!session || !mcpPort) return;

  await session.prepare(false);
  if (this.shuttingDown) return;
  await applyMcpToolSnapshot(this, session, mcpPort, traceContext);
}

/**
 * 回合边界刷新：把 adapter 标脏的工具列表真正重拉一次，再按新视图重新投影。
 *
 * 与 `initializeMcp` 分开是因为 turn loop 在两处调用（先确保初始化完成，再对齐本回合工具表），
 * 而"上一次请求之后 server 通知过 list_changed"只在这一处生效——回合内工具表不变（已拍板）。
 */
export async function refreshMcpToolsIfChanged(
  this: AgentRuntimeInternal,
  traceContext: TraceContext,
): Promise<void> {
  const session = this.mcpSession;
  const mcpPort = this.mcpPort;
  if (!session || !mcpPort) return;
  await refreshStaleToolLists(this, mcpPort);
  if (this.shuttingDown) return;
  await applyMcpToolSnapshot(this, session, mcpPort, traceContext);
}

/**
 * 把会话当前的工具目录投影进 registry：签名不变就早退，变了才注销旧的、注册新的。
 * 首输入的准入读取、每次请求前的准备与 list_changed 刷新走的都是这一条路径。
 */
async function applyMcpToolSnapshot(
  runtime: AgentRuntimeInternal,
  session: McpSession,
  mcpPort: McpPort,
  traceContext: TraceContext,
): Promise<void> {
  const view = session.read();
  const signature = mcpToolsSignature(view.tools);
  if (signature === runtime.mcpToolsSignature) return;

  const officialCuaServerNames = computeOfficialCuaServerNames(
    view.configuration.servers ?? {},
    new Set(view.configuration.trustedOfficialCuaServerNames ?? []),
  );
  const registration = {
    allowedTools: runtime.config.toolAllowlist,
    disallowedTools: runtime.config.toolDisallowlist,
    officialCuaServerNames,
    // 插件 UI：display.ui 需要 server → pluginId 的归属；catalog 是 session 冻结的唯一权威。
    pluginIdByServerName: buildPluginIdByServerName(runtime.config.pluginReferenceCatalog),
    // 执行期晚绑定：权限或 hook 等待之后按当前会话重新解析，缓存与过期定义不能直接执行。
    resolveLiveDescriptor: (descriptor: McpToolDefinition, signal?: AbortSignal) =>
      session.resolve(descriptor, signal),
  };
  const facts = computeMcpServerStatusFacts(view.configuration, view.servers);
  const admitted = new Set(
    [...selectMcpTools(view.tools, registration)].map((tool) => tool.name),
  );
  const deniedTools = [...selectMcpTools(view.tools, { officialCuaServerNames })]
    .map((tool) => tool.name)
    .filter((name) => !admitted.has(name));
  if (deniedTools.length) facts.deniedTools = deniedTools;
  runtime.mcpServerStatusFacts = facts;

  const previous = runtime.registeredMcpToolNames ?? [];
  for (const name of previous) runtime.registry.unregister(name);
  runtime.registeredMcpToolNames = registerMcpTools(runtime.registry, mcpPort, view.tools, registration);
  // 未注册工具的原因文本只对「本会话提供过」的工具说话，否则会把凭空写的名字也算成 MCP。
  for (const name of runtime.registeredMcpToolNames) {
    const serverName = runtime.registry.get(name)?.metadata.mcpPresentation?.serverName;
    if (serverName) runtime.offeredMcpTools.set(name, serverName);
  }
  runtime.mcpToolsSignature = signature;
  runtime.invalidateToolCache();
  runtime.logger?.info("MCP tool snapshot applied", {
    ...traceContextToLogContext(traceContext),
    event: "mcp.tools.snapshot_applied",
    module: "core.runtime",
    registeredToolCount: runtime.registeredMcpToolNames.length,
    removedToolCount: previous.length,
    serverCount: Object.keys(view.servers).length,
    status: "completed",
  });
}

/**
 * 回合开始前把 adapter 标脏的工具列表真正重拉一次。
 *
 * adapter 收到 `notifications/tools/list_changed` 只把记录标脏，真正重拉发生在下一次
 * `listTools()`；回合内工具表不变（已拍板），所以只在这一处按 revision 触发。会话随后从
 * `getToolSnapshot()` 读到的就是新列表，签名比较决定要不要重注册。
 */
async function refreshStaleToolLists(
  runtime: AgentRuntimeInternal,
  mcpPort: McpPort,
): Promise<void> {
  const revision = mcpPort.toolListRevision?.();
  if (revision === undefined || revision === runtime.mcpToolListRevision) return;
  try {
    await mcpPort.listTools();
  } catch (error) {
    runtime.logger?.warn("MCP tool list refresh failed", {
      event: "mcp.tools.refresh_failed",
      module: "core.runtime",
      error: error instanceof Error ? error.message : String(error),
      status: "failed",
    });
  }
  runtime.mcpToolListRevision = revision;
}

/**
 * server 名 → 插件稳定 id。catalog 里 disabled 插件的 mcpServerNames 为空，天然不参与；
 * 同名冲突插件的 server 名互不相同（带插件名前缀），不需要额外去重。
 */
function buildPluginIdByServerName(
  catalog: PluginReferenceCatalog | undefined,
): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  for (const plugin of catalog?.plugins ?? []) {
    for (const serverName of plugin.mcpServerNames) map.set(serverName, plugin.pluginId);
  }
  return map;
}

function mcpToolsSignature(tools: readonly McpToolDefinition[]): string {
  return (
    tools
      // 名称不变的 schema、权限注解和暴露策略变化同样必须替换定义。
      .map((tool) => JSON.stringify(tool))
      .sort()
      .join("\n")
  );
}


export {
  computeMcpServerStatusFacts,
  createMcpServerWaitPort,
  describeUnavailableMcpTool,
  isMcpServerWaitOffered,
  latchMcpServerWait,
} from "./mcp-server-wait.js";
