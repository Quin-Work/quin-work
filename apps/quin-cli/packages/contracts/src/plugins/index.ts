import type { CustomCommandRoot } from "../commands/index.js";
import type { HookEventName, HookMatcherConfig } from "../hooks/index.js";
import type { McpServerConfig } from "../interfaces/mcp.port.js";
import type { SkillRoot } from "../skills/index.js";
import type { ExecutionContext, TraceContext } from "../tracing/tracer.js";
import type { PluginUiContributions } from "@quin/shared";

// @brand-check-exempt: 官方市场 id 与 ZCode 插件市场完全对齐（用户要求保留该源标识）。
// bundled 分区、CDN 市场与插件身份（<name>@<此 id>）必须共享同一 id，
// 内置插件目录才能并入用户可见的同一个官方市场（对齐 ZCode 的 26+14=40 语义）。
export const QUIN_OFFICIAL_PLUGIN_MARKETPLACE = "zcode-plugins-official";
export const CLAUDE_OFFICIAL_PLUGIN_MARKETPLACE = "claude-plugins-official";
export const QUIN_INLINE_PLUGIN_MARKETPLACE = "inline";
export const QUIN_PLUGIN_HOST_COMMAND = "__quin-plugin-host";
/**
 * 隐藏子命令：dynamic workflow 的沙箱子进程入口（`__quin-dwf-child <entry path>`；argv 末位是
 * harness 写好的入口文件路径，payload 不过命令行）。
 *
 * 与 {@link QUIN_PLUGIN_HOST_COMMAND} 同族、同机制：SEA 单文件二进制不解释 Node CLI 旗标，
 * 于是 harness 默认的 `node --max-old-space-size=… <entry>` spawn 在 SEA 下会把旗标交给严格
 * parseArgs 而必然失败。SEA 下改为自 re-exec 本二进制并由 `run.ts` 在 parseArgs **之前**分派。
 * 常量放在 contracts 而非 dynamic-workflow-runtime：后者刻意不依赖 contracts（app-free 证明），
 * 由 bootstrap 在 SEA 判定后把它作为 argsPrefix 递给 harness。
 */
export const QUIN_DWF_CHILD_COMMAND = "__quin-dwf-child";

export function isOfficialMarketplaceId(id: string): boolean {
  return id === QUIN_OFFICIAL_PLUGIN_MARKETPLACE || id === CLAUDE_OFFICIAL_PLUGIN_MARKETPLACE;
}

/**
 * 插件 hook 是否允许执行（PRD-Quin-Work.md FR-6.12）。
 *
 * 判据（纯函数，配置与插件事实各来自一处，便于两端复用与测试）：
 *
 * 1. **显式决定优先**：`trustedHookPlugins[id]` 为 `true` 即授权、为 `false` 即撤销——
 *    撤销连官方插件也管用（用户看到某个官方 hook 的行为不合适时，必须能一键停）。
 * 2. **没有显式决定时只认"官方"这一种来源**，其余一律拒绝：
 *    - `source === "official"`（随包发布、随包审计的官方插件根）；
 *    - 或 `marketplace` 就是官方 marketplace（从官方商店安装的 `cache` 副本）。
 * 3. **`inline` 也是第三方**：这个名字指的是 `plugins.dirs` 里**用户手工加入的插件目录**
 *    （见 `resolveCandidates`：`dirs` → `marketplace: "inline"`, `source: "inline"`），
 *    不是"官方临时注入"。第一版判定曾按后者放行它，结果是把手工目录这条最大的口子留着——
 *    测试用例把它挡下来了，这里按真实语义纠正。
 *
 * 返回值里带 `reason` 而不是只给 boolean：界面要能说清"为什么这个 hook 不跑"，
 * 否则用户看到的只是"我装了插件但它没生效"。
 */
export type PluginHookTrustDecision =
  | { allowed: true; reason: "explicit-allow" | "official" }
  | { allowed: false; reason: "explicit-deny" | "third-party-not-trusted" };

export function decidePluginHookTrust(input: {
  marketplace: string | undefined;
  pluginId: string;
  /** plugin.json / 加载器给出的来源；缺省按最保守处理（= 第三方）。 */
  source: PluginSource | undefined;
  trustedHookPlugins: Record<string, boolean> | undefined;
}): PluginHookTrustDecision {
  const explicit = input.trustedHookPlugins?.[input.pluginId];
  if (explicit === true) return { allowed: true, reason: "explicit-allow" };
  if (explicit === false) return { allowed: false, reason: "explicit-deny" };
  if (input.source === "official") return { allowed: true, reason: "official" };
  if (input.marketplace !== undefined && isOfficialMarketplaceId(input.marketplace)) {
    return { allowed: true, reason: "official" };
  }
  return { allowed: false, reason: "third-party-not-trusted" };
}

export type PluginSource = "official" | "inline" | "cache";
export type PluginDiagnosticSeverity = "warning" | "error";

export type PluginDiagnosticCode =
  /** 插件准备超出进程启动预算：按空插件集降级，只有新进程能解除。 */
  | "plugin_startup_timeout"
  | "plugin_root_not_found"
  | "plugin_manifest_not_found"
  | "plugin_manifest_invalid"
  /**
   * 单个插件的组件准备（manifest/技能/命令/Hook/MCP）抛错。它是 error 但不致命：
   * 发现流程只移除这一个插件，其余插件与整轮发现继续（修复前异常会中断整轮发现）。
   */
  | "plugin_load_failed"
  | "plugin_component_path_invalid"
  | "plugin_unsupported_component"
  | "plugin_output_style_invalid"
  | "plugin_skill_root_empty"
  | "plugin_mcp_read_failed"
  | "plugin_mcp_invalid"
  | "plugin_mcp_server_disabled"
  | "plugin_hook_read_failed"
  | "plugin_hook_invalid"
  | "plugin_hook_unsupported_event"
  /**
   * 插件的 hook 已被解析但**未获授权执行**（FR-6.12）。它是 warning 而不是 error：
   * 插件本身没坏，只是需要用户显式授权（见 `decidePluginHookTrust`）。
   * 界面据此提示"这个插件的 hook 不会运行"，并把命令原样展示给用户。
   */
  | "plugin_hook_untrusted"
  | "plugin_dependency_invalid"
  | "plugin_dependency_missing"
  | "plugin_dependency_cycle"
  | "plugin_dependency_cross_marketplace"
  | "plugin_marketplace_invalid"
  | "plugin_marketplace_declaration_reserved"
  | "plugin_git_unavailable"
  | "plugin_archive_fetch_failed"
  | "plugin_marketplace_source_unsupported"
  | "plugin_validation_deferred"
  | "plugin_variable_missing"
  | "plugin_duplicate_id"
  | "plugin_not_found"
  | "plugin_ambiguous_name";

export interface PluginUserConfigOption {
  default?: string | number | boolean;
  description?: string;
  title?: string;
  required?: boolean;
  sensitive?: boolean;
  type?: "string" | "number" | "boolean" | "directory" | "file";
}

export type PluginOptionValue = string | number | boolean;
export type PluginOptionValues = Record<string, PluginOptionValue>;

export type PluginMarketplaceSourceConfig =
  | { source: "url"; headers?: Record<string, string>; url: string }
  | { path?: string; ref?: string; repo: string; source: "github"; sparsePaths?: string[] }
  | { path?: string; ref?: string; source: "git"; sparsePaths?: string[]; url: string }
  | { package: string; source: "npm" }
  | { source: "file"; path: string }
  | { source: "directory"; path: string };

export interface PluginMarketplaceConfig {
  source: PluginMarketplaceSourceConfig;
}

export interface PluginHookDetail {
  args?: string[];
  async?: boolean;
  command: string;
  event: HookEventName;
  matcher?: string;
  runnable: boolean;
  shell?: true | string;
  sourcePath: string;
  statusMessage?: string;
  timeout?: number;
  timeoutMs?: number;
  type: "command" | "process";
}

/** 详情 UI 的组件分组类型，顺序与展示一致：agent / command / skill / hook / mcp。 */
export type PluginComponentKind = "agent" | "command" | "skill" | "hook" | "mcp" | "outputStyle";

export interface PluginComponentItem {
  name: string;
  /** 来自组件 frontmatter / manifest 的描述；缺失时省略，绝不伪造。 */
  description?: string;
}

export interface PluginComponentGroup {
  kind: PluginComponentKind;
  items: PluginComponentItem[];
}

/**
 * 商店信息（Store Listing）：市场目录条目携带的展示性元数据，描述"如何在商店里呈现"，
 * 不影响插件功能。字段全部可选，缺失时 UI 按降级矩阵处理（字母头像 / 隐藏区块 / 省略信息行）。
 */
export interface PluginStoreListing {
  /** 卡片/详情显示名，缺失回退插件 name slug。 */
  displayName?: string;
  displayNameI18n?: Record<string, string>;
  /** 目录条目描述的多语言版本（description 本体已有独立字段）。 */
  descriptionI18n?: Record<string, string>;
  /** icon 图片：https URL 或内置插件的本地资源路径。 */
  icon?: string;
  category?: string;
  /** 官方市场内的维护归属；只用于商店分段展示，不参与执行权限和安装来源判定。 */
  publisherType?: "official" | "community";
  author?: string;
  authorUrl?: string;
  homepage?: string;
  privacyPolicy?: string;
  termsOfService?: string;
  /** 详情页 hero 横幅图。 */
  heroImage?: string;
  /** 详情页示例提示词胶囊；点击后新建会话预填。 */
  examplePrompts?: string[];
  examplePromptsI18n?: Record<string, string[]>;
  /**
   * 需要付费套餐才好用：目录条目声明 `requiresPaidPlan: true`，商店卡片与详情页
   * 标题右侧展示提示图标。表达「使用条件」，不代表插件本身是收费商品，
   * 因此不参与安装门禁与计费；命名不绑定具体套餐商品名，套餐改名不会让字段过期。
   */
  requiresPaidPlan?: boolean;
}

export interface PluginManifest {
  agents?: unknown;
  author?: unknown;
  channels?: unknown;
  commands?: unknown;
  dependencies?: unknown;
  description?: string;
  homepage?: string;
  hooks?: unknown;
  keywords?: unknown;
  license?: string;
  lspServers?: unknown;
  mcpServers?: unknown;
  name: string;
  outputStyles?: unknown;
  repository?: string;
  settings?: unknown;
  skills?: unknown;
  /** 插件 UI：`ui.surfaces[]` 面板入口声明，adapters 解析。 */
  ui?: unknown;
  userConfig?: Record<string, PluginUserConfigOption>;
  version?: string;
}

/** 面板生命周期：第一版只接受会话级；`draft` 留待需要时放开。 */
export type PluginUiSurfaceAvailability = "session";
/** 标题：单一字符串或按 locale 键的映射（`{ "zh-CN": "...", "en-US": "..." }`）。 */
export type PluginUiSurfaceTitle = string | Record<string, string>;
export interface PluginUiSurfaceDefinition {
  id: string;
  title: PluginUiSurfaceTitle;
  icon?: string;
  /** 运行时 namespaced MCP server 名（`plugin:${name}:${server}`），UI 直接用它调 mcp/uiReadResource。 */
  server: string;
  /** 清单里声明的原始 server 键，仅供诊断与展示。 */
  declaredServer: string;
  /** 必须以 `ui://` 开头。 */
  resourceUri: string;
  availability: PluginUiSurfaceAvailability;
}

export interface PluginConfig {
  dirs: string[];
  enabled: boolean;
  enabledPlugins: Record<string, boolean>;
  extraKnownMarketplaces: Record<string, PluginMarketplaceConfig>;
  options: Record<string, PluginOptionValues>;
  suppressedBuiltins: string[];
  /**
   * 逐插件 hook 授权（FR-6.12）：`true` 授权、`false` 撤销（连官方也停）。
   * 缺省（键不存在）时按来源判定，见 {@link decidePluginHookTrust}——第三方默认拒绝。
   *
   * 与 `enabledPlugins` 分开而不是合并：**"这个插件的技能/命令要不要出现"与
   * "它的 hook 可不可以执行任意本地命令"是两个不同后果的决定**。合并会让用户
   * 在只想关掉一个技能时顺手把任意命令执行的授权一起给出去。
   */
  trustedHookPlugins: Record<string, boolean>;
}

export interface PluginMetadata {
  /** manifest（plugin.json）里的作者名，规范化为字符串；商店信息缺失时作为详情页回退。 */
  author?: string;
  authorUrl?: string;
  commandRootCount: number;
  /**
   * 权威的组件清单（名称 + 可选描述），由 loader 在解析阶段对插件根目录枚举得出，
   * 与启用态无关。详情 UI 直接展示，无需再在 UI 侧 join Skills/Commands/Agents。
   */
  components: PluginComponentGroup[];
  configuredOptions?: PluginOptionValues;
  dataPath: string;
  declaredMcpServerNames: string[];
  description?: string;
  enabled: boolean;
  /** manifest（plugin.json）homepage；商店信息缺失时作为详情页回退。 */
  homepage?: string;
  id: string;
  manifestPath: string;
  marketplace: string;
  mcpServerNames: string[];
  name: string;
  hookDetails: PluginHookDetail[];
  /**
   * 该插件的 hook 当前是否获授权执行（FR-6.12）。`false` 时 `hookDetails[].runnable`
   * 也会是 `false`，界面据此展示"需要授权"+ 将要执行的命令；授权入口是
   * `quin plugins hooks trust <plugin>`。
   * 缺省（`undefined`）只出现在装配方没做这项判定的场景（例如直接构造元数据的测试）。
   */
  hookTrusted?: boolean;
  rootPath: string;
  skillCount: number;
  skillRootCount: number;
  source: PluginSource;
  /**
   * manifest（plugin.json）`ui` 字段解析出的声明式 UI 贡献（FR-11）。
   * 纯数据，宿主只渲染既有组件；解析失败的问题进 diagnostics，不进这里。
   * 无贡献时为 `undefined`（而不是空对象），让协议层与 UI 层都能用存在性判断。
   */
  ui?: PluginUiContributions;
  /** 清单 `ui.surfaces[]` 解析结果（已校验）；未声明或全部非法时缺省。 */
  uiSurfaces?: PluginUiSurfaceDefinition[];
  userConfig?: Record<string, PluginUserConfigOption>;
  version?: string;
  /** 只有项目配置 `plugins.dirs` 声明的目录插件才有；见「项目目录插件信任」规格。 */
  workspaceTrust?: PluginWorkspaceTrust;
}

/**
 * 项目目录插件的信任状态。pending 时插件强制停用、不解析任何组件；
 * trusted 表示本机用户域记录命中当前声明摘要，启停回到配置。
 */
export interface PluginWorkspaceTrust {
  state: "pending" | "trusted";
  /** 插件根相对工作区目录的路径（`/` 分隔），是信任记录的定位键。 */
  pluginRoot: string;
  declarationDigest: string;
}

/**
 * 项目目录插件的发现输入：候选目录来自项目配置 `plugins.dirs`，
 * 信任记录来自用户域存储。准入判定由发现侧按本结构的命中结果完成。
 *
 * 与上游的差异：Quin 的插件发现是同步链路（`discoverPluginsSync` 与异步版共用
 * 同一个 generator），无法在发现内部读文件算摘要。因此摘要由 bootstrap 在
 * `resolveWorkspacePluginDiscovery` 里按磁盘当前内容预读一次，发现侧只做纯比对；
 * 代价是「预读 → 同步加载」之间存在一个极小的 TOCTOU 窗口，见该函数的注释。
 */
export interface WorkspacePluginDiscovery {
  workspaceRoot: string;
  /** 候选：插件根绝对路径 + 相对工作区目录的键 + 预读的声明摘要。 */
  candidates: WorkspacePluginCandidate[];
  /** 本工作区已命中的用户域信任记录（插件根键 + 声明摘要）。 */
  trusted: ReadonlyArray<{ pluginRoot: string; declarationDigest: string }>;
}

/** 一个项目目录候选。没有可用 manifest 时 `declarationDigest` 缺省（该插件本来也加载不了）。 */
export interface WorkspacePluginCandidate {
  /** 候选根的绝对路径。 */
  rootPath: string;
  /** 相对工作区目录的插件根键（`/` 分隔），信任记录的定位键。 */
  pluginRoot: string;
  declarationDigest?: string;
}

export interface PluginDiagnostic {
  code: PluginDiagnosticCode;
  message: string;
  path?: string;
  pluginId?: string;
  severity: PluginDiagnosticSeverity;
}

// ============================================================
// Plugin 对话引用（@ Plugin capability hint）的身份 catalog 契约。
// 语义：catalog 在 Session（App）创建时冻结，
// 只承载身份与能力"声明"；实际注入能力每轮与 live inventory 取交集。
// ============================================================

export interface PluginReferenceCatalogEntry {
  /** 稳定 Plugin ID：`${manifest.name}@${marketplace}`，canonical plugin:// 链接的唯一身份。 */
  pluginId: string;
  /** manifest name（Skill/MCP/Subagent runtime 名字空间的基），仅用于展示与 provenance 匹配，不具权威性。 */
  name: string;
  marketplace: string;
  /** catalog 冻结时刻的启用态；disabled 条目保留用于 `disabled_in_session` 诊断，不可被引用。 */
  enabled: boolean;
  /**
   * 与本条目共享 manifest.name 的其他 enabled Plugin stable IDs。
   * 非空即 V1 fail closed 冲突：Picker 禁选、runtime 按 ambiguous 跳过，
   * 禁止 last-write-wins 或 display name 猜测。
   */
  conflictingPluginIds: string[];
  /** 身份声明的 Skill qualified names（`${name}:${skill}`）；来自组件枚举，与 live 发现解耦。 */
  skillQualifiedNames: string[];
  /** 身份声明的 namespaced MCP server names（`plugin:${name}:${server}`）。 */
  mcpServerNames: string[];
  /** 身份声明的 canonical Subagent names（`${name}:${agent}`）；来自组件枚举。 */
  subagentNames: string[];
  /**
   * Plugin 根目录，仅供 runtime 对 live Skill/Subagent 做 provenance 回溯（rootPath 前缀判定）。
   * 禁止进入 provider reminder 或协议投影——路径不属于 identifiers-only 契约。
   */
  rootPath: string;
  /** 面板入口声明（A5）；供 host 在 session 冻结 catalog 里查面板定义。 */
  uiSurfaces?: PluginUiSurfaceDefinition[];
}

export interface PluginReferenceCatalog {
  plugins: PluginReferenceCatalogEntry[];
}

export interface PluginLoadOutcome {
  commandRoots: CustomCommandRoot[];
  diagnostics: PluginDiagnostic[];
  hooks: Partial<Record<HookEventName, HookMatcherConfig[]>>;
  mcpServers: Record<string, McpServerConfig>;
  /**
   * 插件贡献的人设（FR-19.18），按 plugin id 分组，**只含启用中的插件**。
   *
   * 为什么不挂在 `PluginMetadata` 上：那里会跟着 `plugins list` 的协议 payload 一起下发，
   * 而人设正文单条可达 20k 字符——把提示词塞进列表响应是纯浪费。
   */
  outputStylesById?: Record<string, PluginOutputStyleRuntime[]>;
  /** 商店 listing 按完整 Plugin ID 关联，供 CLI/TUI 展示；不参与运行时身份判断。 */
  pluginListingsById?: Record<string, PluginStoreListing>;
  plugins: PluginMetadata[];
  skillRoots: SkillRoot[];
}

/** 运行时可用的一条插件人设（不含扫描结果——那是 UI 侧展示用的诊断信息）。 */
export interface PluginOutputStyleRuntime {
  /** 稳定键：`<pluginId>:<名字>`。 */
  id: string;
  name: string;
  prompt: string;
  keepCodingInstructions?: boolean;
}

export interface PluginDiscoverRequest {
  config: PluginConfig;
  env?: Record<string, string | undefined>;
  // bootstrap 可以把"安全到默认就开"的 official plugin id 列表传进来,
  // 让用户不必先 `quin plugins enable` 就能用 (例如纯内容型的 skill-creator)。
  // 默认空集合, 现有 plugin (含 ios-simulator/android-emulator 这种重负载) 行为不变。
  officialPluginsEnabledByDefault?: ReadonlySet<string>;
  officialPluginRoots?: string[];
  storageRoot: string;
  trace?: TraceContext;
  workingDirectory: string;
  /** 项目 `plugins.dirs` 候选；只有命中信任记录的目录才会启用。 */
  workspacePlugins?: WorkspacePluginDiscovery;
}

export interface PluginOperationOptions {
  context?: ExecutionContext;
  signal?: AbortSignal;
}

export interface PluginPort {
  discoverPlugins(
    request: PluginDiscoverRequest,
    options?: PluginOperationOptions,
  ): Promise<PluginLoadOutcome>;
}
