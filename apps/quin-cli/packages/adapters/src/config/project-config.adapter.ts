import { basename, dirname, isAbsolute, resolve } from "node:path";
import type { McpServerConfig, RuntimeConfigPatch } from "@quin/contracts";
import {
  createWorkspaceHookSourceInput,
  discoverWorkspaceHookConfigPaths,
  workspaceHooksConfigSchema,
  type WorkspaceHookSourceInput,
} from "@quin/shared/workspace-hook-discovery";
import { loadFileConfig, type LoadedConfig } from "./file-config.adapter.js";

const CURRENT_DIRECTORY = ".";

export interface ProjectConfigFile {
  baseDir: string;
  config: RuntimeConfigPatch;
  diagnostics: LoadedConfig["diagnostics"];
  hookCandidate?: WorkspaceHookSourceInput;
  loaded: boolean;
  path: string;
  /**
   * 项目 `plugins.dirs` 解析成的绝对目录，只是待信任候选，不在可执行 config 里。
   * 插件发现按用户域信任记录逐个准入（规格：文档「项目目录插件信任」）。
   */
  pluginDirCandidates?: string[];
  /**
   * 项目 `plugins.options` 出现过的键（只留键名，不留值）。
   *
   * 值必须私有化：插件选项可以展开成解释器、命令或请求地址，仓库文件不能成为运行参数来源。
   * 但「这个工作区为哪个插件配了哪个键」这一事实仍要保留——它决定叠加私有文件时**哪个 scope 生效**，
   * 没有它，用户为项目保存的私有值永远不会被读出来。
   */
  pluginOptionKeys?: Record<string, string[]>;
}

export interface ProjectConfigDiscovery {
  files: ProjectConfigFile[];
  diagnostics: LoadedConfig["diagnostics"];
  hookCandidates: WorkspaceHookSourceInput[];
  loaded: boolean;
  paths: string[];
  mcpServerNames: string[];
}

export function loadProjectConfigs(
  workingDirectory?: string,
  explicitProjectConfigPath?: string,
): ProjectConfigDiscovery {
  const resolvedWorkingDirectory = resolve(workingDirectory ?? process.cwd());
  const files = discoverWorkspaceHookConfigPaths({
    workingDirectory: resolvedWorkingDirectory,
    ...(explicitProjectConfigPath ? { explicitProjectConfigPath } : {}),
  }).map((ref, discoveryOrder) =>
    loadProjectConfigFile(ref.path, {
      discoveryOrder,
      explicitProjectConfig: ref.explicitProjectConfig,
      workingDirectory: resolvedWorkingDirectory,
    }),
  );

  return summarizeProjectConfigs(files);
}

export function loadProjectConfigFile(
  path: string,
  options: {
    discoveryOrder?: number;
    explicitProjectConfig?: boolean;
    workingDirectory?: string;
  } = {},
): ProjectConfigFile {
  // 项目文件走宽松的项目 schema：仓库写坏的一条值不会让整份配置 loaded=false。
  const result = loadFileConfig(path, { scope: "project" });
  const baseDir = getProjectConfigBaseDir(result.path);
  const diagnostics = [...result.diagnostics];
  const hooks = result.loaded ? result.config.hooks : undefined;
  // 目录候选取自剥离前的可执行视图，选项键名取自校验前记录的原始声明：
  // normalizeProjectConfig 之后这两项都不在可执行配置里了。
  const pluginDirCandidates = result.loaded
    ? (result.config.plugins?.dirs ?? []).map((dir) =>
        isAbsolute(dir) ? resolve(dir) : resolve(baseDir, dir),
      )
    : [];
  const pluginOptionKeys = result.loaded ? (result.projectPluginOptionKeys ?? {}) : {};

  if (hooks) {
    diagnostics.push({
      code: "config_project_hooks_pending_trust",
      filePath: result.path,
      message: "Project hooks are pending workspace trust and remain blocked",
      path: "hooks",
      severity: "warning",
    });
  }

  return {
    baseDir,
    config: result.loaded ? normalizeProjectConfig(result.config, baseDir) : {},
    diagnostics,
    ...(hooks
      ? {
          hookCandidate: createWorkspaceHookSourceInput({
            path: result.path,
            workingDirectory: resolve(options.workingDirectory ?? baseDir),
            // hooks 字段已由 loadFileConfig 经 QuinConfigFileSchema（shared 单源
            // schema）完成运行时校验；这里的 parse 仅做类型桥接——HooksRuntimeConfigPatch
            // 与 WorkspaceHooksConfig 是两个领域类型（执行 side vs 配置 side，字段语义有
            // 微差），不共享 TS 结构。禁止改成 as 断言绕过校验。
            hooks: workspaceHooksConfigSchema.parse(hooks),
            discoveryOrder: options.discoveryOrder ?? 0,
            explicitProjectConfig: options.explicitProjectConfig,
          }),
        }
      : {}),
    loaded: result.loaded,
    path: result.path,
    ...(pluginDirCandidates.length > 0 ? { pluginDirCandidates } : {}),
    ...(Object.keys(pluginOptionKeys).length > 0 ? { pluginOptionKeys } : {}),
  };
}

export function summarizeProjectConfigs(files: ProjectConfigFile[]): ProjectConfigDiscovery {
  const loadedFiles = files.filter((file) => file.loaded);
  const mcpServerNames = new Set<string>();

  for (const file of loadedFiles) {
    for (const name of Object.keys(file.config.mcp?.servers ?? {})) {
      mcpServerNames.add(name);
    }
  }

  return {
    diagnostics: files.flatMap((file) => file.diagnostics),
    files: loadedFiles,
    hookCandidates: loadedFiles.flatMap((file) => (file.hookCandidate ? [file.hookCandidate] : [])),
    loaded: loadedFiles.length > 0,
    paths: loadedFiles.map((file) => file.path),
    mcpServerNames: [...mcpServerNames],
  };
}

export function getProjectConfigBaseDir(path: string): string {
  const configDirectory = dirname(path);
  return basename(configDirectory) === ".quin" ? dirname(configDirectory) : configDirectory;
}

export function normalizeProjectConfig(config: RuntimeConfigPatch, baseDir: string): RuntimeConfigPatch {
  const normalized: RuntimeConfigPatch = config.hooks
    ? (() => {
        const { hooks: _hooks, ...safeConfig } = config;
        // Project Hook declarations are retained only in the immutable candidate side-channel.
        // The executable RuntimeConfigPatch remains hook-free until a later admission phase.
        return safeConfig;
      })()
    : { ...config };

  // 项目配置里这两项都不进可执行配置，只走各自的候选 side-channel：
  // - `dirs` 是待信任候选（ProjectConfigFile.pluginDirCandidates）；
  // - `options` 的值可能展开成解释器、命令或请求地址，仓库文件不能成为运行参数来源；
  //   键名作为 scope 事实保留（pluginOptionKeys），值只能来自用户私有存储。
  const executable = stripProjectPluginFields(normalized);

  if (!executable.mcp?.servers) return executable;

  return {
    ...executable,
    mcp: {
      ...executable.mcp,
      servers: Object.fromEntries(
        Object.entries(executable.mcp.servers).map(([name, server]) => [
          name,
          normalizeProjectMcpServer(server, baseDir),
        ]),
      ),
    },
  };
}

/** 剥离项目层不可执行的插件字段；没有 `plugins` 时原样返回，避免凭空造出空对象。 */
function stripProjectPluginFields(config: RuntimeConfigPatch): RuntimeConfigPatch {
  if (!config.plugins) return config;
  const { dirs: _dirs, options: _options, ...plugins } = config.plugins;
  return { ...config, plugins };
}

export function normalizeProjectMcpServer(server: McpServerConfig, baseDir: string): McpServerConfig {
  if (server.type !== "stdio") return server;

  const cwd = server.cwd ?? CURRENT_DIRECTORY;
  return {
    ...server,
    cwd: isAbsolute(cwd) ? cwd : resolve(baseDir, cwd),
  };
}
