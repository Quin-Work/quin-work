// Config Factory - Load and merge all config sources

import { readFile, realpath, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { resolve } from "node:path";
import type {
  ConfigPort,
  HookConfigSource,
  LoggerFactory,
  McpServerConfig,
  RuntimeConfig,
  RuntimeConfigPatch,
  WorkspaceHookBundleSnapshot,
} from "@quin/contracts";
import {
  ConfigScope,
  DefaultRuntimeConfig,
  createWorkspaceHookBundleSnapshot,
} from "@quin/contracts";
import { remoteWorkspaceTrustIdentity } from "@quin/shared";
import {
  buildWorkspaceHookBundleSnapshot,
  readWorkspaceHookScriptStates,
  resolveWorkspaceHookRuntimeRoot,
  type WorkspaceHookRuntimeRoot,
  type WorkspaceHookSourceInput,
} from "@quin/shared/workspace-hook-discovery";
import {
  parseManagedWorktreePath,
  resolveManagedWorktreeRoot,
  resolveWorkspaceHookTrustIdentity,
  type WorkspaceHookTrustIdentityFs,
} from "@quin/shared/managed-worktree";
import { createConfigPort } from "./index.js";
import { loadFileConfig, getDefaultConfigPath, type LoadedConfig } from "./file-config.adapter.js";
import { parseEnvConfig } from "./env-config.adapter.js";
import { mergeConfigs, createPrioritizedConfig } from "./config-merger.js";
import { createNodeLoggerFactory } from "../logging/index.js";
import {
  loadManagedPolicyCached,
  mergeManagedPolicy,
  type ManagedPolicyApplication,
} from "./managed-policy.js";
import { readRegistryValuesForPolicy } from "./managed-policy-registry.js";
import { readPreferencesValuesForPolicy } from "./managed-policy-macos-read.js";
import {
  loadProjectConfigFile,
  loadProjectConfigs,
  summarizeProjectConfigs,
  type ProjectConfigDiscovery,
  type ProjectConfigFile,
} from "./project-config.adapter.js";

export interface ConfigFactoryOptions {
  /** Path to user config file (default: ~/.quin/cli/config.json) */
  userConfigPath?: string;
  /** Path to project config file */
  projectConfigPath?: string;
  /** Working directory used to discover project config files */
  workingDirectory?: string;
  /** Opaque workspace identity supplied by the existing Host resolver; local callers fall back to workspacePath. */
  workspaceIdentity?: string;
  /**
   * Hook Trust identity（D23），由调用方经 resolveWorkspaceHookTrustIdentityForWorkspace 预先算好。
   * createConfig 是同步函数，而 resolver 需要异步读取 .git 链接，所以不在这里解析。
   * 缺省时沿用旧规则（远程 identity 优先，否则工作目录）。
   */
  workspaceHookTrustIdentity?: string;
  /** Environment variables (default: process.env) */
  env?: Record<string, string | undefined>;
  /** CLI overrides (highest priority) */
  cliOverrides?: RuntimeConfigPatch;
  /** Skip loading user config file */
  skipUserConfig?: boolean;
  /** Optional logger factory for tests or embedding runtimes. Defaults to the node JSONL logger. */
  loggerFactory?: LoggerFactory;
  /**
   * 跳过托管策略（FR-9.11）。
   *
   * **只给测试用**：策略是**机器状态**，而用例必须与所在机器无关——否则同一份用例在
   * 企业的托管机器上会得到不同结果。生产代码一律走默认（应用策略）。
   */
  skipManagedPolicy?: boolean;
}

export interface ConfigResult {
  configPort: ConfigPort;
  config: RuntimeConfig;
  /**
   * 托管策略的生效结果（FR-9.11）：来自哪个载体、强制了哪些值。
   * 没有策略时为 `undefined`；策略坏掉时 `createConfig` 直接抛（不返回这种结果）。
   */
  managedPolicy?: {
    readonly applied: readonly ManagedPolicyApplication[];
    readonly path: string;
    readonly shadowedRegistry: boolean;
  };
  sources: {
    user: {
      diagnostics: LoadedConfig["diagnostics"];
      path: string;
      loaded: boolean;
      hasMcpServers: boolean;
      hasUiLocale: boolean;
      hasUiTheme: boolean;
      mcpServerNames: string[];
    };
    project: {
      diagnostics: LoadedConfig["diagnostics"];
      path: string | undefined;
      paths: string[];
      loaded: boolean;
      hasUiLocale: boolean;
      hasUiTheme: boolean;
      hasMcpServers: boolean;
      mcpServerNames: string[];
      uiLocalePath: string | undefined;
      uiThemePath: string | undefined;
      workspaceHookSnapshot?: WorkspaceHookBundleSnapshot;
      /**
       * 本次构建快照实际使用的 Hook 候选配置源（D24）。异步入口据此补读入口脚本状态并重建
       * snapshot：必须复用同一批 sources，否则 reviewItemId 的下标映射会错位。
       */
      hookCandidates: readonly WorkspaceHookSourceInput[];
      /**
       * 审核请求与「审核中 toggle」曾各自推导 runtimeRoot（前者遍历
       * default/user/project/env/cli 全部层，后者只读单层 runtimeConfig.hooks），
       * 两者只要有一处不同就产生不同 bundleDigest，toggle 会被误判为
       * workspace_hooks_snapshot_mismatch。这里导出快照实际使用的 runtimeRoot，
       * 让下游复用同一个值，把一致性变成结构性约束而不是巧合。
       */
      workspaceHookRuntimeRoot?: WorkspaceHookRuntimeRoot;
    };
    plugins: PluginConfigSources;
    mcp: {
      serverSources: Record<string, McpServerConfigSource>;
    };
    env: boolean;
    cli: boolean;
  };
}

type OptionalPathLoadedConfig = Omit<LoadedConfig, "path"> & {
  path: string | undefined;
};

export type McpServerConfigSource = "system" | "project" | "user" | "env" | "cli";
export type PluginConfigScope = "user" | "workspace";

export interface PluginConfigSources {
  dirs: {
    user: string[];
    workspace: string[];
  };
  enabled: Record<string, PluginConfigScope>;
  marketplaces: Record<string, PluginConfigScope>;
  options: Record<string, Record<string, PluginConfigScope>>;
  paths: {
    user: string;
    workspace: string | undefined;
  };
}

/**
 * Create ConfigPort with all sources merged
 *
 * Priority (lowest to highest):
 * 1. System defaults
 * 2. User config file (~/.quin/cli/config.json)
 * 3. Project config files (root to cwd, then explicit projectConfigPath)
 * 4. Environment variables (QUIN_*)
 * 5. CLI overrides
 */
export function createConfig(options: ConfigFactoryOptions = {}): ConfigResult {
  // 1. System defaults
  const configs: ReturnType<typeof createPrioritizedConfig>[] = [
    createPrioritizedConfig(DefaultRuntimeConfig, ConfigScope.System),
  ];

  // 2. User config file
  const userConfigResult: LoadedConfig = options.skipUserConfig
    ? { config: {}, diagnostics: [], path: getDefaultConfigPath(), loaded: false }
    : loadFileConfig(options.userConfigPath);

  if (userConfigResult.loaded) {
    configs.push(
      createPrioritizedConfig(
        withHookConfigSource(userConfigResult.config, {
          kind: "user",
          path: userConfigResult.path,
        }),
        ConfigScope.User,
      ),
    );
  }

  // 3. Project config files
  const discoveredProjectConfigs: ProjectConfigDiscovery = options.workingDirectory
    ? loadProjectConfigs(options.workingDirectory, options.projectConfigPath)
    : options.projectConfigPath
      ? summarizeProjectConfigs([
          loadProjectConfigFile(options.projectConfigPath, {
            discoveryOrder: 0,
            explicitProjectConfig: true,
          }),
        ])
      : summarizeProjectConfigs([]);
  // explicit 配置曾在 auto-discovery 之后手工追加并自行编号，绕过 shared
  // canonical-path dedup；同一文件会进入 snapshot 两次并使既有 Trust 全部 stale。
  // 修法：有 workspace 时由 loadProjectConfigs 统一走 discoverWorkspaceHookConfigPaths，
  // 去重、失败候选占位和 discoveryOrder 均与 Settings builder 同源。
  const projectConfigFiles = discoveredProjectConfigs.files;
  const projectSummary = discoveredProjectConfigs;
  const projectDiagnostics = discoveredProjectConfigs.diagnostics;
  // 配置 diagnostics 过去只返回给调用方，用户导出日志时看不到加载失败或被跳过的 MCP server。
  // 在汇总入口统一写 warn，保留具体文件路径和 JSON path，方便定位迁移配置问题。
  logConfigDiagnostics({
    env: options.env,
    loggerFactory: options.loggerFactory,
    projectDiagnostics,
    userDiagnostics: userConfigResult.diagnostics,
  });
  const projectConfigResult: OptionalPathLoadedConfig =
    summarizeOptionalProjectConfig(projectConfigFiles);
  const projectUiLocalePath = [...projectConfigFiles]
    .reverse()
    .find((file) => file.config.ui?.locale !== undefined)?.path;
  const projectUiThemePath = [...projectConfigFiles]
    .reverse()
    .find((file) => file.config.ui?.theme !== undefined)?.path;

  for (const projectConfig of projectConfigFiles) {
    configs.push(createPrioritizedConfig(projectConfig.config, ConfigScope.Project));
  }

  // 4. Environment variables
  const envConfig = parseEnvConfig(options.env ?? process.env);
  if (Object.keys(envConfig).length > 0) {
    configs.push(
      createPrioritizedConfig(
        withHookConfigSource(envConfig, { kind: "internal" }),
        ConfigScope.Env,
      ),
    );
  }

  // 5. CLI overrides (applied last = highest priority)
  if (options.cliOverrides) {
    configs.push(
      createPrioritizedConfig(
        withHookConfigSource(options.cliOverrides, { kind: "internal" }),
        ConfigScope.Cli,
      ),
    );
  }

  const workspaceHookRuntimeRoot = resolveWorkspaceHookRuntimeRoot([
    DefaultRuntimeConfig.hooks,
    userConfigResult.config.hooks,
    ...projectSummary.hookCandidates.map((candidate) => candidate.hooks),
    envConfig.hooks,
    options.cliOverrides?.hooks,
  ]);
  const workspacePath = resolve(options.workingDirectory ?? process.cwd());
  const fallbackIdentity = options.workspaceIdentity?.trim();
  const workspaceHookSnapshotData = buildWorkspaceHookBundleSnapshot({
    // 未经解析的 identity 与共享 resolver 同一规则：远程保留 host 命名空间、路径取执行目录，
    // 其他自报 identity 忽略。
    workspaceIdentity:
      options.workspaceHookTrustIdentity?.trim() ||
      (fallbackIdentity && remoteWorkspaceTrustIdentity(fallbackIdentity, workspacePath)) ||
      workspacePath,
    workspacePath,
    sources: projectSummary.hookCandidates,
    runtimeRoot: workspaceHookRuntimeRoot,
  });
  const workspaceHookSnapshot = workspaceHookSnapshotData
    ? createWorkspaceHookBundleSnapshot(workspaceHookSnapshotData)
    : undefined;

  // Project Hook events stay outside this executable merge. The snapshot above is the only
  // Phase 1 side-channel and cannot be consumed by configured-runner.
  const merged = mergeConfigs(...configs);
  const pluginConfigSources = resolvePluginConfigSources({
    projectConfig: projectConfigResult.config,
    projectFiles: projectConfigFiles,
    projectPath: projectConfigResult.path,
    userConfig: userConfigResult.config,
    userPath: userConfigResult.path,
  });
  const mcpServerResolution = resolveEffectiveMcpServers({
    cliOverrides: options.cliOverrides,
    envConfig,
    projectConfig: projectConfigResult.config,
    userConfig: userConfigResult.config,
  });
  merged.mcp = {
    ...merged.mcp,
    servers: mcpServerResolution.servers,
  };

  /**
   * 托管策略（FR-9.11）：**在配置工厂里合并**，而不是在某个入口单独接一次。
   *
   * 这里改的原因很具体：`createConfig` 有二十多处调用（sessions、skills、plugins、memory、
   * usage 导出、bot 平台……），只在 `createQuinApp` 里合并等于"策略只对一部分命令生效"——
   * 而一个只在部分入口生效的约束，会给人"已经被约束了"的错觉，比没有约束更危险。
   *
   * 策略坏了时**抛**：坏的载体不能当成没有策略（`loadManagedPolicy` 的三态语义）。
   */
  const managedPolicy = options.skipManagedPolicy === true ? { kind: "none" as const } : loadManagedPolicyCached({
    ...(options.env === undefined ? {} : { env: options.env as NodeJS.ProcessEnv }),
    registryValues: readRegistryValuesForPolicy,
    preferenceValues: readPreferencesValuesForPolicy,
  });
  if (managedPolicy.kind === "invalid") {
    throw new Error(`托管策略不可用：${managedPolicy.path} — ${managedPolicy.reason}`);
  }
  // 先落到一份**完整**配置（含默认值）再合并策略：策略的判据是"当前值是不是更松"，
  // 拿半成品（patch 形状，字段可能缺失）去比会把"缺省"当成"用户设成了 false"。
  const baseConfig = createConfigPort(merged).getAll();
  const policyOutcome =
    managedPolicy.kind === "loaded" ? mergeManagedPolicy(baseConfig, managedPolicy.policy) : undefined;

  // Create ConfigPort with merged config
  const configPort = createConfigPort(policyOutcome ? policyOutcome.config : merged);

  return {
    configPort,
    config: configPort.getAll(),
    ...(policyOutcome === undefined
      ? {}
      : {
          managedPolicy: {
            applied: policyOutcome.applied,
            path: managedPolicy.kind === "loaded" ? managedPolicy.path : "",
            shadowedRegistry: managedPolicy.kind === "loaded" ? managedPolicy.shadowedRegistry : false,
          },
        }),
    sources: {
      user: {
        diagnostics: userConfigResult.diagnostics,
        path: userConfigResult.path,
        loaded: userConfigResult.loaded,
        hasMcpServers: userConfigResult.config.mcp?.servers !== undefined,
        hasUiLocale: userConfigResult.config.ui?.locale !== undefined,
        hasUiTheme: userConfigResult.config.ui?.theme !== undefined,
        mcpServerNames: Object.keys(userConfigResult.config.mcp?.servers ?? {}),
      },
      project: {
        diagnostics: projectDiagnostics,
        path: projectConfigResult.path,
        paths: projectSummary.paths,
        loaded: projectConfigResult.loaded,
        hasUiLocale: projectConfigResult.config.ui?.locale !== undefined,
        hasUiTheme: projectConfigResult.config.ui?.theme !== undefined,
        hasMcpServers: projectConfigResult.config.mcp?.servers !== undefined,
        mcpServerNames: projectSummary.mcpServerNames,
        uiLocalePath: projectUiLocalePath,
        uiThemePath: projectUiThemePath,
        hookCandidates: projectSummary.hookCandidates,
        ...(workspaceHookSnapshot ? { workspaceHookSnapshot } : {}),
        workspaceHookRuntimeRoot,
      },
      plugins: pluginConfigSources,
      mcp: {
        serverSources: mcpServerResolution.sources,
      },
      env: Object.keys(envConfig).length > 0,
      cli: !!options.cliOverrides,
    },
  };
}

/**
 * 补齐 Workspace Hook 入口脚本内容绑定（D24）。
 *
 * Hook Trust 的声明摘要包含入口脚本的 sha256。`createConfig` 是纯同步入口，不能读文件，
 * 可识别的入口脚本一律记为 `unverifiable`（fail closed）。任何真正要执行项目 Hook 的
 * 异步入口都必须经过本函数重建 snapshot——否则 Runtime 算出的 digest 与 Settings、
 * CLI trust 命令的 digest 分叉，用户刚授权的 Hook 会被判为 `workspace_hook_declaration_changed`
 * 或 `workspace_hook_script_unavailable` 而永久无法执行。
 *
 * 只重建 `workspaceHookSnapshot`，其余 config 与 sources 原样透传（不改写既有结果对象）。
 */
export async function withWorkspaceHookScriptStates(
  result: ConfigResult,
  options: { workingDirectory?: string } = {},
): Promise<ConfigResult> {
  const snapshot = result.sources.project.workspaceHookSnapshot;
  const runtimeRoot = result.sources.project.workspaceHookRuntimeRoot;
  if (!snapshot || !runtimeRoot) return result;
  const workspacePath = resolve(options.workingDirectory ?? process.cwd());
  const sources = result.sources.project.hookCandidates;
  const scriptStates = await readWorkspaceHookScriptStates({ workspacePath, sources });
  const data = buildWorkspaceHookBundleSnapshot({
    workspaceIdentity: snapshot.workspaceIdentity,
    workspacePath,
    sources,
    runtimeRoot,
    scriptStates,
    // 保留原发现时间：discoveredAt 不参与 digest，但保持结果稳定，避免下游看到无谓抖动。
    discoveredAt: snapshot.discoveredAt,
  });
  if (!data) return result;
  return {
    ...result,
    sources: {
      ...result.sources,
      project: {
        ...result.sources.project,
        workspaceHookSnapshot: createWorkspaceHookBundleSnapshot(data),
      },
    },
  };
}

function resolvePluginConfigSources(input: {
  projectConfig: RuntimeConfigPatch;
  /** 逐文件的项目配置（已过 normalize），提供目录候选与选项键名两个 side-channel。 */
  projectFiles: readonly ProjectConfigFile[];
  projectPath: string | undefined;
  userConfig: RuntimeConfigPatch;
  userPath: string;
}): PluginConfigSources {
  const enabled: Record<string, PluginConfigScope> = {};
  const marketplaces: Record<string, PluginConfigScope> = {};
  const options: Record<string, Record<string, PluginConfigScope>> = {};

  for (const pluginId of Object.keys(input.userConfig.plugins?.enabledPlugins ?? {})) {
    enabled[pluginId] = "user";
  }
  for (const pluginId of Object.keys(input.projectConfig.plugins?.enabledPlugins ?? {})) {
    enabled[pluginId] = "workspace";
  }

  for (const marketplaceId of Object.keys(input.userConfig.plugins?.extraKnownMarketplaces ?? {})) {
    marketplaces[marketplaceId] = "user";
  }
  for (const [pluginId, pluginOptions] of Object.entries(input.userConfig.plugins?.options ?? {})) {
    options[pluginId] = {};
    for (const key of Object.keys(pluginOptions)) options[pluginId][key] = "user";
  }
  // 项目 options 的值不进可执行配置，但「哪个插件在本工作区配了哪个键」仍是 scope 事实：
  // 没有它，用户为项目保存的私有值永远不会被叠加（见 bootstrap 的 applyPluginSecrets）。
  for (const file of input.projectFiles) {
    for (const [pluginId, keys] of Object.entries(file.pluginOptionKeys ?? {})) {
      const sourceByKey = (options[pluginId] ??= {});
      for (const key of keys) sourceByKey[key] = "workspace";
    }
  }

  return {
    dirs: {
      user: input.userConfig.plugins?.dirs ?? [],
      // 项目目录只是待信任候选：`config.plugins.dirs` 不含它们，发现时按用户域信任记录准入。
      workspace: [
        ...new Set(input.projectFiles.flatMap((file) => file.pluginDirCandidates ?? [])),
      ],
    },
    enabled,
    marketplaces,
    options,
    paths: {
      user: input.userPath,
      workspace: input.projectPath,
    },
  };
}

function withHookConfigSource(
  config: RuntimeConfigPatch,
  source: HookConfigSource,
): RuntimeConfigPatch {
  if (!config.hooks?.events) return config;
  return {
    ...config,
    hooks: {
      ...config.hooks,
      events: Object.fromEntries(
        Object.entries(config.hooks.events).map(([eventName, matchers]) => [
          eventName,
          matchers?.map((matcher) => ({
            ...matcher,
            hooks: matcher.hooks.map((hook) => ({ ...hook, source: hook.source ?? source })),
          })),
        ]),
      ) as NonNullable<RuntimeConfigPatch["hooks"]>["events"],
    },
  };
}

export function resolveWorkspaceStorageDir(input: {
  env?: Record<string, string | undefined>;
  workingDirectory: string;
}): string {
  const baseStorageDir = createConfig({ env: input.env }).config.storage.dir;
  const projectConfig = loadProjectConfigs(input.workingDirectory);
  let projectStorageDir: string | undefined;
  for (const file of projectConfig.files) {
    projectStorageDir = file.config.storage?.dir ?? projectStorageDir;
  }
  const envStorageDir = parseEnvConfig(input.env ?? process.env).storage?.dir;
  return envStorageDir ?? projectStorageDir ?? baseStorageDir;
}

// ── Hook Trust identity（docs/specs/workspace-hook-trust.md D23）──
// 唯一 resolver 在 @quin/shared/managed-worktree；这里只提供 Node 只读文件端口与数据根目录。

const QUIN_DATA_BASE_DIR_ENV_KEY = "QUIN_DATA_BASE_DIR";

/** 与 Host getDataBaseDir 同规则：QUIN_DATA_BASE_DIR 优先，空值回落 homedir。 */
export function resolveQuinDataBaseDir(
  env: Record<string, string | undefined> = process.env,
): string {
  return env[QUIN_DATA_BASE_DIR_ENV_KEY]?.trim() || homedir();
}

/**
 * 受管 worktree 根目录的两种写法（原路径与 realpath）：会话 cwd 落盘时是 realpath，受管根目录本身
 * 可能经过软链（例如 macOS 的 /var → /private/var）。只给"是否位于受管布局内"的路径判断使用，
 * 归属仍由 classifyLocalSessionDirectory 的严格校验决定（docs/git/worktree.md §9.3）。
 */
export async function resolveManagedWorktreeRoots(
  env?: Record<string, string | undefined>,
): Promise<string[]> {
  const root = resolveManagedWorktreeRoot(resolveQuinDataBaseDir(env));
  const real = (await realpathOrNull(root)) ?? root;
  return real === root ? [root] : [root, real];
}

async function realpathOrNull(path: string): Promise<string | null> {
  try {
    return await realpath(path);
  } catch {
    return null;
  }
}

export type LocalSessionDirectoryRelation = "same" | "worktree" | "removed-worktree" | "other";

/**
 * 判定「会话 cwd」与「请求的项目 workspace」的关系（docs/git/worktree.md §9.3）。
 *
 * 删除等归属校验不能只比较字符串：受管 worktree 会话的 cwd 是 worktree，请求方传的是
 * 源仓库；软链、realpath 与已删除的 worktree 目录也都要能识别。
 */
export async function classifyLocalSessionDirectory(input: {
  directory: string;
  workspacePath: string;
  env?: Record<string, string | undefined>;
}): Promise<LocalSessionDirectoryRelation> {
  const directory = resolve(input.directory);
  const workspacePath = resolve(input.workspacePath);
  if (directory === workspacePath) return "same";
  const [realDirectory, realWorkspace] = await Promise.all([
    realpathOrNull(directory),
    realpathOrNull(workspacePath),
  ]);
  if (realDirectory !== null && realDirectory === realWorkspace) return "same";
  const dataBaseDir = resolveQuinDataBaseDir(input.env);
  if (realDirectory === null) {
    // 会话 cwd 落盘时就是 realpath；受管根目录本身可能经过软链，两种形态都认。
    const managedRoot = resolveManagedWorktreeRoot(dataBaseDir);
    const realManagedRoot = (await realpathOrNull(managedRoot)) ?? managedRoot;
    return parseManagedWorktreePath(realManagedRoot, directory) ||
      parseManagedWorktreePath(managedRoot, directory)
      ? "removed-worktree"
      : "other";
  }
  if (realWorkspace === null) return "other";
  const mapped = await resolveWorkspaceHookTrustIdentity(
    { workspacePath: directory, dataBaseDir },
    nodeTrustIdentityFs,
  );
  if (mapped === directory) return "other";
  return (await realpathOrNull(mapped)) === realWorkspace ? "worktree" : "other";
}

const nodeTrustIdentityFs: WorkspaceHookTrustIdentityFs = {
  readFile: (path) => readFile(path, "utf8"),
  realpath: (path) => realpath(path),
  stat: async (path) => {
    try {
      const info = await stat(path);
      return { isFile: info.isFile(), isDirectory: info.isDirectory() };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  },
};

/**
 * 计算 workspace 的 Hook Trust identity。远程 identity 保留 host 命名空间、路径取执行目录；本地受管 worktree 严格校验通过后
 * 归一为源仓库对应路径；其余情况返回 workspacePath（调用方负责传入已规范化的路径）。
 */
export function resolveWorkspaceHookTrustIdentityForWorkspace(input: {
  workspacePath: string;
  workspaceIdentity?: string;
  env?: Record<string, string | undefined>;
}): Promise<string> {
  return resolveWorkspaceHookTrustIdentity(
    {
      workspacePath: input.workspacePath,
      ...(input.workspaceIdentity ? { workspaceIdentity: input.workspaceIdentity } : {}),
      dataBaseDir: resolveQuinDataBaseDir(input.env),
    },
    nodeTrustIdentityFs,
  );
}

function resolveEffectiveMcpServers(input: {
  cliOverrides?: RuntimeConfigPatch;
  envConfig: RuntimeConfigPatch;
  projectConfig: RuntimeConfigPatch;
  userConfig: RuntimeConfigPatch;
}): {
  servers: Record<string, McpServerConfig>;
  sources: Record<string, McpServerConfigSource>;
} {
  const servers: Record<string, McpServerConfig> = {};
  const sources: Record<string, McpServerConfigSource> = {};
  const apply = (source: McpServerConfigSource, patch: RuntimeConfigPatch | undefined) => {
    for (const [name, server] of Object.entries(patch?.mcp?.servers ?? {})) {
      servers[name] = server;
      sources[name] = source;
    }
  };

  apply("system", DefaultRuntimeConfig);
  // MCP server discovery has an extension-specific rule: user config shadows project config.
  // This does not change the global config precedence for model/permission/UI fields.
  apply("project", input.projectConfig);
  apply("user", input.userConfig);
  apply("env", input.envConfig);
  apply("cli", input.cliOverrides);
  return { servers, sources };
}

function logConfigDiagnostics(input: {
  env?: Record<string, string | undefined>;
  loggerFactory?: LoggerFactory;
  projectDiagnostics: LoadedConfig["diagnostics"];
  userDiagnostics: LoadedConfig["diagnostics"];
}): void {
  const diagnostics = [
    ...input.userDiagnostics.map((diagnostic) => ({ ...diagnostic, configScope: "user" })),
    ...input.projectDiagnostics.map((diagnostic) => ({ ...diagnostic, configScope: "project" })),
  ];
  if (diagnostics.length === 0) return;

  const loggerFactory = input.loggerFactory ?? createNodeLoggerFactory({ env: input.env });
  const logger = loggerFactory.createLogger("quin").child({
    module: "adapters.config",
  });

  for (const diagnostic of diagnostics) {
    logger.warn(resolveConfigDiagnosticLogMessage(diagnostic.code), {
      configPath: diagnostic.filePath,
      configScope: diagnostic.configScope,
      diagnosticCode: diagnostic.code,
      diagnosticMessage: diagnostic.message,
      diagnosticPath: diagnostic.path,
      event: resolveConfigDiagnosticLogEvent(diagnostic.code),
      severity: diagnostic.severity,
    });
  }
}

function resolveConfigDiagnosticLogMessage(
  code: LoadedConfig["diagnostics"][number]["code"],
): string {
  if (code === "config_mcp_server_invalid") return "MCP server config skipped";
  if (code === "config_project_hooks_pending_trust") {
    return "Project hooks pending workspace trust";
  }
  return "Config file failed to load";
}

function resolveConfigDiagnosticLogEvent(
  code: LoadedConfig["diagnostics"][number]["code"],
): string {
  if (code === "config_mcp_server_invalid") return "config.mcp_server.skipped";
  if (code === "config_project_hooks_pending_trust") {
    return "config.project_hooks.pending_trust";
  }
  return "config.file.invalid";
}

function summarizeOptionalProjectConfig(files: ProjectConfigFile[]): OptionalPathLoadedConfig {
  if (files.length === 0) {
    return { config: {}, diagnostics: [], path: undefined, loaded: false };
  }

  const path = files[files.length - 1]?.path;
  const config = mergeConfigs(
    ...files.map((file) => createPrioritizedConfig(file.config, ConfigScope.Project)),
  );

  return {
    config,
    diagnostics: files.flatMap((file) => file.diagnostics),
    path,
    loaded: true,
  };
}
