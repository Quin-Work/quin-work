import type {
  CustomCommandRoot,
  HookEventName,
  HookMatcherConfig,
  McpServerConfig,
  PluginHookDetail,
  PluginManifest,
  PluginSource,
  SkillRoot,
} from "@quin/contracts";

export interface PluginCandidate {
  defaultEnabled: boolean;
  marketplace: string;
  rootPath: string;
  source: PluginSource;
  /**
   * 来自项目配置 `plugins.dirs` 的候选：必须先命中用户域信任记录才允许启用。
   * 用户自己登记的目录不带这个标记，按既有规则直接启用。
   */
  workspace?: boolean;
  /** 项目候选的声明摘要（bootstrap 预读）；没有可用 manifest 时缺省。 */
  workspaceDeclarationDigest?: string;
  /** 项目候选相对工作区目录的插件根键，信任记录的定位键。 */
  workspacePluginRoot?: string;
}

export interface LoadedPlugin {
  id: string;
  manifest: PluginManifest;
  manifestPath: string;
  marketplace: string;
  rootPath: string;
  source: PluginSource;
}

export interface PluginComponents {
  commandRoots: CustomCommandRoot[];
  hooks: Partial<Record<HookEventName, HookMatcherConfig[]>>;
  hookDetails: PluginHookDetail[];
  mcpServers: Record<string, McpServerConfig>;
  skillCount: number;
  skillRoots: SkillRoot[];
}

export interface PluginAbortOptions {
  signal?: AbortSignal;
}
