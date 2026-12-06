/**
 * MCP 的「等待 / 状态事实 / 未注册工具原因」：WaitForMcpServers 与未注册 MCP 工具报错共用。
 *
 * 与 `mcp.ts`（会话投影 + 注册）拆开只是文件长度；两者读的是同一个 `McpSessionView`，
 * 判定一律走 `classifyServer`，不在这里做第二次分类。
 */
import type { McpServerToolSnapshot, Model } from "../deps.js";
import type { AgentRuntimeInternal, McpServerStatusFacts } from "../internal.js";
import type { McpSessionView } from "../../mcp/runtime/session.js";
import {
  classifyServer,
  mcpUnavailableReason,
  type McpServerClass,
} from "../../mcp/runtime/session.js";
import { QUIN_CUA_CANONICAL_MODEL_PREFIX } from "../../mcp/index.js";
import {
  isMcpToolName,
  MCP_TOOL_NAME_PREFIX,
  toModelVisibleMcpNamePart,
} from "../../mcp/name.js";
import { resolveToolSearchMode } from "../../tool/search/exposure.js";
import { sanitizeMcpDiagnostic } from "../../tool/search/mcp-diagnostics.js";
import type { McpServerWaitPort } from "../../tool/types.js";
import { QUIN_CUA_OFFICIAL_MCP_NAMESPACE_NAME } from "@quin/shared";
import {
  WAIT_FOR_MCP_SERVERS_TOOL_NAME,
  type WaitForMcpServersOutput,
} from "@quin/contracts";

/** WaitForMcpServers 等目标离开连接状态的上限。 */
const MCP_SERVER_WAIT_MS = 5_000;

/**
 * 按配置顺序给每个 server 分类。
 *
 * 受管连接在启动开始时同步登记连接记录，所以「没有记录」表示租约已释放或尚未启动，
 * 既不算失败也不报告给模型。
 */
export function computeMcpServerStatusFacts(
  configuration: McpSessionView["configuration"],
  snapshot: Readonly<Record<string, McpServerToolSnapshot>>,
): McpServerStatusFacts {
  const facts: McpServerStatusFacts = { pending: [], needsAuth: [], failed: [], sources: {} };
  for (const name of new Set([...Object.keys(configuration.servers ?? {}), ...Object.keys(snapshot)])) {
    const status = snapshot[name]?.status;
    const serverClass = classifyServer(configuration, name, status);
    facts.sources[name] = serverClass;
    // 后台恢复仍是 pending；不能生成「下一条用户消息会重试」的失败承诺。
    if (serverClass === "pending") facts.pending.push(name);
    else if (serverClass === "needs_auth") facts.needsAuth.push(name);
    else if (serverClass === "failed" && status)
      // 比较与展示使用同一诊断事实，避免控制字符差异触发内容相同的重复公告。
      facts.failed.push({
        name: sanitizeMcpDiagnostic(name),
        ...(status.failureKind === undefined
          ? {}
          : { errorCode: sanitizeMcpDiagnostic(status.failureKind) }),
        ...(status.error === undefined ? {} : { error: sanitizeMcpDiagnostic(status.error) }),
      });
  }
  return facts;
}

/**
 * 未注册工具报错的原因后缀。主 agent 本次请求提供了 WaitForMcpServers 且所属 server 仍在连接时，
 * 提示先等待；否则只对本会话**提供过**的 MCP 工具说明所属 server 的当前状态，其余名称保持原报错。
 * 修复前模型只看到 "No such tool available"，无法区分 server 断开与工具下线。
 */
export function describeUnavailableMcpTool(
  runtime: AgentRuntimeInternal,
  toolName: string,
  model?: Model,
): string {
  const view = runtime.mcpSession?.read();
  if (!view) return "";
  const connecting =
    runtime.config.taskType !== "subagent_child" && isMcpServerWaitOffered(runtime, model)
      ? findServersOfTool(view, toolName).find(
          (name) =>
            classifyServer(view.configuration, name, view.servers[name]?.status) === "pending",
        )
      : undefined;
  if (connecting)
    return `. The MCP server '${connecting}' is still connecting. Call ${WAIT_FOR_MCP_SERVERS_TOOL_NAME} to wait for it, then try again.`;
  const serverName = runtime.offeredMcpTools.get(toolName);
  if (!serverName) return "";
  return `. ${mcpUnavailableReason(
    classifyServer(view.configuration, serverName, view.servers[serverName]?.status),
    serverName,
  )}`;
}

/**
 * WaitForMcpServers 是否进入本 step 的工具列表。
 *
 * ToolSearch 可用时由公告说明连接中的 server，不提供它；否则本 step 状态事实有 pending，
 * 或主 agent 请求已经发送过它（锁存）时提供。状态事实只在普通 step 准备时刷新，因此重试、
 * 续写看到同一份列表。
 */
export function isMcpServerWaitOffered(runtime: AgentRuntimeInternal, model?: Model): boolean {
  // 工具名单（allowlist）可能没有注册它；没有注册时报错后缀也不能让模型去调用它。
  if (!runtime.registry.has(WAIT_FOR_MCP_SERVERS_TOOL_NAME)) return false;
  if (model && resolveToolSearchMode(model, runtime.config.toolSearch?.mode) !== "off") return false;
  return runtime.mcpServerWaitDeclared || (runtime.mcpServerStatusFacts?.pending.length ?? 0) > 0;
}

/**
 * 主 agent 的普通请求发送了 WaitForMcpServers 后锁存：server 连上后工具列表不变，缓存前缀不变。
 * 子 agent 不锁存，只按自己的 pending 判定。
 */
export function latchMcpServerWait(
  runtime: AgentRuntimeInternal,
  tools: readonly { name: string }[],
): void {
  if (runtime.config.taskType === "subagent_child") return;
  if (tools.some((tool) => tool.name === WAIT_FOR_MCP_SERVERS_TOOL_NAME))
    runtime.mcpServerWaitDeclared = true;
}

function mcpServerNames(view: McpSessionView): string[] {
  return [
    ...new Set([...Object.keys(view.configuration.servers ?? {}), ...Object.keys(view.servers)]),
  ];
}

/** 官方 CUA 工具的规范名前缀里的 server 段；连接记录名带插件命名空间。 */
const OFFICIAL_CUA_MODEL_SERVER_PART = QUIN_CUA_CANONICAL_MODEL_PREFIX.slice(
  MCP_TOOL_NAME_PREFIX.length,
  -"__".length,
);

/** 按配置名或模型可见名匹配；官方 CUA 也认规范名里的 server 段。 */
function matchesMcpServerName(serverName: string, requested: string): boolean {
  const part = toModelVisibleMcpNamePart(requested);
  return (
    serverName === requested ||
    toModelVisibleMcpNamePart(serverName) === part ||
    (serverName === QUIN_CUA_OFFICIAL_MCP_NAMESPACE_NAME && part === OFFICIAL_CUA_MODEL_SERVER_PART)
  );
}

/** 工具名中的 server 段（模型可见名不含 "__"）对应的连接记录名。 */
export function findServersOfTool(view: McpSessionView, toolName: string): string[] {
  if (!isMcpToolName(toolName)) return [];
  const part = toolName.slice(MCP_TOOL_NAME_PREFIX.length).split("__")[0];
  if (!part) return [];
  return Object.keys(view.servers).filter((name) => matchesMcpServerName(name, part));
}

/**
 * WaitForMcpServers 的端口。目标：传入名称时按名称匹配；否则取全部 pending，没有 pending 时取全部
 * 失败的 server。只等仍在连接的目标（≤5 s），不发起连接或授权；之后按当前分类分组。
 */
export function createMcpServerWaitPort(runtime: AgentRuntimeInternal): McpServerWaitPort {
  return {
    async waitForServers(servers, signal): Promise<WaitForMcpServersOutput> {
      const initial = runtime.mcpSession?.read();
      const classOf = (view: McpSessionView | undefined, name: string) =>
        view ? classifyServer(view.configuration, name, view.servers[name]?.status) : "absent";
      const names = initial ? mcpServerNames(initial) : [];
      const requested = servers?.length ? servers : undefined;
      const pending = names.filter((name) => classOf(initial, name) === "pending");
      const targets = requested
        ? names.filter((name) => requested.some((value) => matchesMcpServerName(name, value)))
        : pending.length
          ? pending
          : names.filter((name) => classOf(initial, name) === "failed");
      const startedAt = Date.now();
      await Promise.all(
        targets
          .filter((name) => pending.includes(name))
          .map((name) =>
            runtime.mcpPort?.waitForServer?.(name, { timeoutMs: MCP_SERVER_WAIT_MS, signal }),
          ),
      );
      const view = runtime.mcpSession?.read();
      const result: Omit<WaitForMcpServersOutput, "ready" | "isError"> = {
        connected: [],
        failed: [],
        stillPending: [],
        needsAuth: [],
        disabled: [],
        unknown: [],
      };
      const groupOf = {
        connected: result.connected,
        pending: result.stillPending,
        needs_auth: result.needsAuth,
        disabled: result.disabled,
        not_configured: result.unknown,
        // 没有连接记录的已配置 server 归入失败。
        absent: result.failed,
        failed: result.failed,
      } satisfies Record<McpServerClass, string[]>;
      for (const name of targets) groupOf[classOf(view, name)].push(name);
      for (const value of requested ?? [])
        if (!targets.some((name) => matchesMcpServerName(name, value))) result.unknown.push(value);
      const ready =
        result.stillPending.length +
          result.failed.length +
          result.needsAuth.length +
          result.disabled.length +
          result.unknown.length ===
        0;
      runtime.logger?.debug("WaitForMcpServers finished", {
        event: "mcp.server_wait.completed",
        module: "core.runtime",
        waitedMs: Date.now() - startedAt,
        ready,
        targetCount: targets.length,
        pendingCount: result.stillPending.length,
        failedCount: result.failed.length,
      });
      return { ready, ...result, isError: !ready };
    },
  };
}
