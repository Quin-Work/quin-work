import { createConfig, resolvePath } from "@quin/adapters/config";
import type { Logger, McpConnectionSnapshot, McpPort, McpServerStatus } from "@quin/contracts";
import {
  quinMcpListParamsSchema,
  quinMcpListResultSchema,
  quinWorkspaceMcpTrustInspectParamsSchema,
  quinWorkspaceMcpTrustInspectResultSchema,
  quinWorkspaceMcpTrustSetParamsSchema,
  quinWorkspaceMcpTrustSetResultSchema,
  type QuinMcpListResult,
  type QuinWorkspaceMcpTrustInspectResult,
  type QuinWorkspaceMcpTrustSetReasonCode,
  type QuinWorkspaceMcpTrustSetResult,
  type QuinWorkspaceRef,
} from "@quin/shared";
import {
  listMcpServerStatuses,
  omitMcpServers,
  resolveTrustedOfficialCuaServerNames,
  withWorkspaceTrust,
} from "../mcp-config.js";
import { StartupTimer, startupNow } from "../startup-logging.js";
import { getCliStorageRoot } from "../app/paths.js";
import { resolveStartupPlugins } from "../app/startup-marks.js";
import {
  createWorkspaceMcpTrust,
  pendingWorkspaceMcpServerNames,
  type WorkspaceMcpTrustContract,
} from "../workspace-mcp-trust/index.js";
import { protocolMcpServersToRuntimeMcpConfig } from "./protocol-mcp-config.js";
import { parseParams, type QuinProtocolAgentServerContext } from "./server-types.js";

const noopLogger: Logger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
  child: () => noopLogger,
};

const MCP_OAUTH_AUTHORIZATION_STATUS_WAIT_MS = 5_000;
const MCP_OAUTH_AUTHORIZATION_STATUS_POLL_MS = 100;

export async function listMcpServers(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinMcpListResult> {
  const params = parseParams(quinMcpListParamsSchema, rawParams);
  const workingDirectory = params.workspace.workspacePath;
  const configResult = createConfig({
    env: context.deps.env,
    workingDirectory,
  });
  const cliStorageRoot = getCliStorageRoot(resolvePath(configResult.config.storage.dir));
  const startupTimer = new StartupTimer(
    context.logger ?? noopLogger,
    {
      module: "bootstrap.quin_protocol.mcp",
      workspaceKey: params.workspace.workspaceKey,
      workspacePath: params.workspace.workspacePath,
    },
    startupNow(),
  );
  const pluginOutcome = await resolveStartupPlugins({
    cliStorageRoot,
    configResult,
    env: context.deps.env,
    logger: context.logger,
    options: {},
    startupTimer,
    workingDirectory,
  });
  const explicitMcpServersProvided = params.mcpServers !== undefined;
  const explicitRuntimeMcp = protocolMcpServersToRuntimeMcpConfig(params.mcpServers);
  const configuredMcpServers = {
    ...pluginOutcome.mcpServers,
    // 设置页的本地 MCP 列表由 desktop main 解析 `.quin` / `.agents` fallback，
    // session runtime 也使用这批 params.mcpServers。mcp/list 不能再只靠 agent createConfig，
    // 否则 `.agents` fallback 行会缺少 status snapshot 并被 UI 误标红。
    ...(explicitMcpServersProvided
      ? (explicitRuntimeMcp?.servers ?? {})
      : configResult.config.mcp.servers),
  };
  const trustedOfficialCuaServerNames = resolveTrustedOfficialCuaServerNames(
    configuredMcpServers,
    pluginOutcome.mcpServers,
  );
  // 2026-11-27 用户拍板：工作区声明默认待确认（推翻「project MCP 默认 trusted 自动连接」）。
  // 待确认项由信任闸门按持久授权真实产出：这里既不能自动连接它们，也要让设置页
  // 显示为 untrusted；会话内实际连接还有 create-app 的 guard 复查一次。
  const workspaceMcpTrust = resolveWorkspaceMcpTrust(context, params.workspace);
  // 一次 inspect 同时产出「待确认集合」与「审核视图」：分两次读取会让设置页显示
  // 已信任、执行面却仍当未授权，两处口径对不上。
  const workspaceTrustReviews = await workspaceMcpTrust.inspect();
  const untrustedProjectMcpServers = pendingWorkspaceMcpServerNames(workspaceTrustReviews);
  const mcpPort = context.deps.mcpPort;
  if (mcpPort) {
    if (params.mode === "status") {
      // OAuth 轮询只需要读取当前运行态。传入 pending 子集会落到
      // connectConfiguredServers 的 replace 语义，导致未列出的 MCP 被断开。
      const statuses = await listMcpServerStatuses(
        mcpPort,
        configuredMcpServers,
        untrustedProjectMcpServers,
        workspaceTrustReviews,
      );
      return quinMcpListResultSchema.parse({ statuses });
    }

    // OAuth 轮询已由 mode=status 隔离；默认/connect 必须继续执行 replace 收敛，
    // 否则任一 server 待授权时，配置新增/删除和 stale MCP 清理都会被跳过。
    // 默认/connect 模式服务的是设置页刷新这类"重新探测"诉求，而 mcpPort 是进程级
    // `protocol-settings` lease；不带 revalidate 时连接池会直接复用旧 entry 并返回陈旧快照，
    // 停掉的 HTTP MCP 会永远显示已连接（见 adapters/src/mcp/pool.ts revalidateEntry）。
    const connectPromise = mcpPort.connectConfiguredServers(
      omitMcpServers(
        configuredMcpServers,
        untrustedProjectMcpServers,
        trustedOfficialCuaServerNames,
      ),
      {
        revalidate: true,
        workingDirectory,
      },
    );
    const pendingAuthorizationSnapshot = await waitForOAuthAuthorizationSnapshot(
      mcpPort,
      connectPromise,
    );
    if (pendingAuthorizationSnapshot) {
      void connectPromise.catch((error) => {
        context.logger?.warn("MCP background authorization connection failed", {
          error: error instanceof Error ? error.message : String(error),
          event: "mcp.authorization.background.failed",
          workspaceKey: params.workspace.workspaceKey,
          workspacePath: params.workspace.workspacePath,
        });
      });
      return quinMcpListResultSchema.parse({
        statuses: Object.fromEntries(
          Object.entries(pendingAuthorizationSnapshot.statuses).map(([name, status]) => [
            name,
            withWorkspaceTrust(status, workspaceTrustReviews[name]),
          ]),
        ),
      });
    }

    await connectPromise;
  }
  const statuses = await listMcpServerStatuses(
    mcpPort,
    configuredMcpServers,
    untrustedProjectMcpServers,
    workspaceTrustReviews,
  );
  return quinMcpListResultSchema.parse({ statuses });
}

/**
 * 按 workspace 取工作区 MCP 信任 authority。
 *
 * 生产走 `deps.workspaceMcpTrustFactory`（测试注入临时存储，避免授权记录落进
 * 真实用户目录）；缺省按进程环境指向真实用户存储。inspect / set / mcp-list 三处
 * 必须共用这一个入口，否则摘要或 workspaceIdentity 口径会分叉。
 */
function resolveWorkspaceMcpTrust(
  context: QuinProtocolAgentServerContext,
  workspace: QuinWorkspaceRef,
): WorkspaceMcpTrustContract {
  const workingDirectory = workspace.workspacePath;
  const workspaceIdentity = workspace.workspaceIdentity;
  return (
    context.deps.workspaceMcpTrustFactory?.({
      workingDirectory,
      ...(workspaceIdentity === undefined ? {} : { workspaceIdentity }),
    }) ??
    createWorkspaceMcpTrust({
      env: context.deps.env,
      workingDirectory,
      ...(workspaceIdentity === undefined ? {} : { workspaceIdentity }),
    })
  );
}

/**
 * 读工作区 MCP 声明的审核列表（只读，不连接 MCP）。
 *
 * 设置页用它渲染「待信任 / 已信任」；拿到的 `declarationDigest` 既可以回传给
 * {@link setWorkspaceMcpTrust}，也是「声明已变化」判定的唯一依据。
 */
export async function inspectWorkspaceMcpTrust(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinWorkspaceMcpTrustInspectResult> {
  const params = parseParams(quinWorkspaceMcpTrustInspectParamsSchema, rawParams);
  const reviews = await resolveWorkspaceMcpTrust(context, params.workspace).inspect();
  return quinWorkspaceMcpTrustInspectResultSchema.parse({ reviews });
}

/**
 * 授权 / 撤销（拒绝）一条工作区 MCP 声明。
 *
 * 落盘成功后**不**在这里连接 MCP：连接仍由后续 mcp/list 的 connect 语义与执行面
 * guard 复查。声明在锁内被重读，摘要不符即拒绝，避免用户批准的内容与将要执行的
 * 内容不是同一份。
 */
export async function setWorkspaceMcpTrust(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinWorkspaceMcpTrustSetResult> {
  const params = parseParams(quinWorkspaceMcpTrustSetParamsSchema, rawParams);
  try {
    await resolveWorkspaceMcpTrust(context, params.workspace).decide(
      params.serverName,
      params.declarationDigest,
      params.trusted,
    );
    return quinWorkspaceMcpTrustSetResultSchema.parse({ accepted: true });
  } catch (error) {
    // 不透传底层文本：配置文件绝对路径与用户名不能越过 Agent/Host 边界。
    const reasonCode: QuinWorkspaceMcpTrustSetReasonCode =
      error instanceof Error && error.message === "workspace_mcp_declaration_changed"
        ? "workspace_mcp_declaration_changed"
        : "workspace_mcp_trust_unavailable";
    return quinWorkspaceMcpTrustSetResultSchema.parse({ accepted: false, reasonCode });
  }
}

async function waitForOAuthAuthorizationSnapshot(
  mcpPort: McpPort,
  connectPromise: Promise<McpConnectionSnapshot>,
): Promise<McpConnectionSnapshot | undefined> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < MCP_OAUTH_AUTHORIZATION_STATUS_WAIT_MS) {
    const race = await Promise.race([
      connectPromise.then(
        (snapshot) => ({ kind: "completed" as const, snapshot }),
        (error: unknown) => ({ kind: "failed" as const, error }),
      ),
      delay(MCP_OAUTH_AUTHORIZATION_STATUS_POLL_MS).then(() => ({ kind: "poll" as const })),
    ]);

    if (race.kind === "completed") {
      return undefined;
    }
    if (race.kind === "failed") {
      throw race.error;
    }

    const statuses = await mcpPort.status();
    if (hasPendingOAuthAuthorization(statuses)) {
      return {
        statuses,
        tools: await mcpPort.listTools(),
      };
    }
  }

  return undefined;
}

function hasPendingOAuthAuthorization(statuses: Record<string, McpServerStatus>): boolean {
  return Object.values(statuses).some((status) => Boolean(status.authorization?.authorizationUrl));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
