import { readFile } from "node:fs/promises";
import { join, normalize, resolve } from "node:path";
import {
  QUIN_OFFICIAL_PLUGIN_MARKETPLACE,
  QUIN_PLUGIN_HOST_COMMAND,
  type McpServerConfig,
} from "@quin/contracts";
import { QUIN_PLUGIN_ID_ENV_KEY } from "@quin/shared";
import {
  createOfficialPluginCacheRetryBudget,
  type OfficialPluginCacheRetryBudget,
  writeTextFileAtomicallyWithRetry,
} from "./official-plugin-cache-fs.js";

type SeaModule = typeof import("node:sea");

const MCP_SERVER_RELATIVE_PATH = ["dist", "mcp", "server.js"] as const;

// 内置插件 manifest 里的插件根占位符：官方 manifest 沿用 Claude 兼容写法（args 中使用），
// Quin 自有写法出现在 env 中；两者都指向插件运行根目录。
const PLUGIN_ROOT_PLACEHOLDERS = ["${CLAUDE_PLUGIN_ROOT}", "${QUIN_PLUGIN_ROOT}"] as const;

export function createBundledMcpRuntimeConfig(input: {
  cwd: string;
  env?: Record<string, string>;
  relativeServerPath?: readonly string[];
  rootPath: string;
  timeoutMs?: number;
}): McpServerConfig | undefined {
  const hostPrefixArgs = officialPluginHostPrefixArgs();
  if (!hostPrefixArgs) return undefined;
  return {
    args: [
      ...hostPrefixArgs,
      join(input.rootPath, ...(input.relativeServerPath ?? MCP_SERVER_RELATIVE_PATH)),
    ],
    command: process.execPath,
    cwd: input.cwd,
    env: {
      ...input.env,
      // 桌面打包态 process.execPath 是 Quin Helper；缺少 Node 模式会误进 Electron main。
      ELECTRON_RUN_AS_NODE: "1",
    },
    timeoutMs: input.timeoutMs,
    type: "stdio",
  };
}

interface OfficialRuntimeManifestInput {
  pluginName: string;
  retryBudget?: OfficialPluginCacheRetryBudget;
  rootPath: string;
  /**
   * 内置源 manifest 原文。缓存里的入口可能已被旧客户端覆盖，
   * 传入时必须从原始 manifest 重新生成，而不是沿用缓存内容。
   */
  sourceManifestContents?: string;
}

export async function writeOfficialPluginRuntimeManifest(
  input: OfficialRuntimeManifestInput,
): Promise<void> {
  const manifestPath = join(input.rootPath, ".quin-plugin", "plugin.json");
  const currentContents = await readFile(manifestPath, "utf8");
  const manifest = JSON.parse(input.sourceManifestContents ?? currentContents) as Record<
    string,
    unknown
  >;
  // skill-only / command-only 类型的 official plugin 不带 mcpServers，直接跳过 rewrite。
  // 之前这里无脑 asRecord(manifest.mcpServers) 会对 undefined 抛错，
  // 把 seed 流程整个阻断，连带 listQuinSkills 拉不出 plugin skill。
  if (manifest.mcpServers === undefined) return;
  const mcpServers = asRecord(manifest.mcpServers);
  const hostPrefixArgs = officialPluginHostPrefixArgs();
  if (!hostPrefixArgs) return;

  // 保留对其他历史 official plugin MCP 的通用重写；quin-cua 当前是 skill/SDK-only，
  // 不会进入这个分支，也不会生成独立的 CUA MCP server。
  for (const [serverKey, serverRaw] of Object.entries(mcpServers)) {
    const mcpServer = asRecord(serverRaw);
    // HTTP/SSE 插件没有本地入口；按 stdio 校验会让 image-search 阻断整个会话初始化。
    if (mcpServer.type !== undefined && mcpServer.type !== "stdio") continue;
    const mcpServerEnv = isRecord(mcpServer.env) ? mcpServer.env : {};
    // 未提供源 manifest 时保持旧行为；提供时以 manifest 原始 args 为准，
    // 不能统一覆盖成 dist/mcp/server.js（部分插件入口是 dist/server.mjs）。
    const serverArgs =
      input.sourceManifestContents === undefined
        ? [join(input.rootPath, ...MCP_SERVER_RELATIVE_PATH)]
        : mcpServer.args;
    if (
      !Array.isArray(serverArgs) ||
      !serverArgs.every((arg): arg is string => typeof arg === "string") ||
      serverArgs.length === 0
    ) {
      throw new Error("Official plugin manifest has invalid MCP server args.");
    }
    mcpServer.command = process.execPath;
    mcpServer.args = [
      ...hostPrefixArgs,
      ...serverArgs.map((arg) => replacePluginRootPlaceholders(arg, input.rootPath)),
    ];
    mcpServer.env = {
      ...mcpServerEnv,
      // 桌面打包态的 process.execPath 是 Quin Helper。
      // 官方插件 MCP server 缺少 Node 模式 env 时会误进 Electron main，触发 deep-link 注册等桌面副作用。
      ELECTRON_RUN_AS_NODE: "1",
      // 权威写入插件身份（pluginName@marketplace，来自本地 plugin registry，manifest/user env 不可覆盖）。
      // 其他 official plugin 仍带上不可伪造的 plugin identity；CUA broker 凭据由 shared
      // node_repl 的可信配置注入，不再写入独立 server。
      [QUIN_PLUGIN_ID_ENV_KEY]: `${input.pluginName}@${QUIN_OFFICIAL_PLUGIN_MARKETPLACE}`,
    };
    mcpServers[serverKey] = mcpServer;
  }
  manifest.mcpServers = mcpServers;

  const nextContents = `${JSON.stringify(manifest, null, 2)}\n`;
  // 启动时无条件 rename 同内容的 plugin.json 会放大 Windows 杀毒/索引器
  // 的短暂文件占用。字节完全一致时不触碰文件；真正有更新时仍保持原子的失败语义。
  if (nextContents === currentContents) return;
  await writeTextFileAtomicallyWithRetry(
    manifestPath,
    nextContents,
    input.retryBudget ?? createOfficialPluginCacheRetryBudget(),
  );
}

export function officialPluginHostPrefixArgs(): string[] | undefined {
  if (isSeaRuntime()) return [QUIN_PLUGIN_HOST_COMMAND];

  const entrypoint = process.argv[1];
  if (!entrypoint) return undefined;

  return [...process.execArgv, resolve(entrypoint), QUIN_PLUGIN_HOST_COMMAND];
}

function isSeaRuntime(): boolean {
  const getBuiltinModule = process.getBuiltinModule as ((id: "node:sea") => SeaModule) | undefined;
  try {
    return getBuiltinModule?.("node:sea").isSea() === true;
  } catch {
    return false;
  }
}

/** 把 manifest args 中的插件根占位符替换为实际 rootPath；用 split/join 避免 `$` 被当作替换模式。 */
function replacePluginRootPlaceholders(value: string, rootPath: string): string {
  const replaced = PLUGIN_ROOT_PLACEHOLDERS.reduce(
    (result, placeholder) => result.split(placeholder).join(rootPath),
    value,
  );
  // 源 manifest 用 POSIX 分隔符书写（`${ROOT}/dist/mcp/server.js`）。逐字替换会在
  // Windows 上得到 `C:\...\0.1.0/dist/mcp/server.js` 这种混合路径：spawn 能跑，但路径
  // 比较、缓存键与日志出现两种形态。命中占位符的值必然是路径，统一归一。
  return replaced === value ? value : normalize(replaced);
}

function asRecord(value: unknown): Record<string, unknown> {
  if (isRecord(value)) {
    return value as Record<string, unknown>;
  }
  throw new Error("Official plugin manifest has invalid mcpServers.");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
