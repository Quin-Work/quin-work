import type { ConfigResult } from "@quin/adapters/config";
import { GEN_UI_OUTPUT_ROOT_ENV } from "@quin/shared/node";
import { resolveInitialModelSelection, type ModelSelectionOptions } from "@quin/provider";
import {
  resolveBashTimeoutPolicy,
  type AgentIdentityPromptConfig,
  type AgentProfile,
  type AgentRuntimeConfig,
} from "@quin/core";
import {
  type BuiltInSubagentModelSelectionOverrides,
  type BuiltInSubagentName,
  DEFAULT_ASSISTANT_NAME,
} from "@quin/shared";
import type { CapabilityPricing } from "@quin/shared/model-pricing";
import {
  type CollaborationMode,
  type HookConfigSource,
  type HookEventName,
  type HookMatcherConfig,
  type HooksRuntimeConfig,
  type McpConfigurationSnapshot,
  type McpServerConfig,
  type PluginOutputStyleRuntime,
} from "@quin/contracts";
import { resolveEffectiveMcpConfiguration } from "../mcp-config.js";
import { resolveDefaultEmbeddedSearchBackend } from "./embedded-search-backend.js";
import { getProjectMemoryRoot } from "./paths.js";
import { loadIdentityFromFiles } from "./identity-files.js";
import { resolveSelectedPluginOutputStyle } from "./output-style-selection.js";
import { resolvePersona } from "./persona.js";
import type { QuinAppOptions } from "./types.js";
import {
  resolveRegistryOwnedModelSelection,
  resolveRegistryModelSelection,
  type ResolvedRegistrySelection,
} from "./provider-registry-selection.js";

interface ResolvedAppRuntimeConfig {
  configuredMcpServers: Record<string, McpServerConfig>;
  runtimeConfig: AgentRuntimeConfig;
  untrustedProjectMcpServers: Set<string>;
}

interface ResolvedInitialRegistrySelection extends ResolvedRegistrySelection {
  readonly selectionOptions?: ModelSelectionOptions;
}

export async function resolveAppRuntimeConfig(input: {
  cliStorageRoot: string;
  configResult: ConfigResult;
  options: QuinAppOptions;
  /** 受管 worktree 会话回指的源仓库路径；由 create-app 解析，普通会话缺省。 */
  projectDirectory?: string;
  persistedMode?: CollaborationMode;
  builtInMcpServers?: Record<string, McpServerConfig>;
  builtInSubagentModelSelectionOverrides?: BuiltInSubagentModelSelectionOverrides;
  builtInSubagentModelInheritParent?: readonly BuiltInSubagentName[];
  pluginHooks?: Partial<Record<HookEventName, HookMatcherConfig[]>>;
  pluginMcpServers?: Record<string, McpServerConfig>;
  /** 启用中的插件贡献的人设（FR-19.18），按 plugin id 分组；用于解析 `outputStyleRef`。 */
  pluginOutputStyles?: Record<string, PluginOutputStyleRuntime[]>;
  /**
   * 定价解析器（FR-10.3）：按 `(providerId, modelId)` 取价格表。
   *
   * 由 create-app 用 provider registry 构造——**只有那里知道用户配了哪些模型与价格**；
   * 运行时拿到的是解析后的 Model，不含价格。缺席即"不知道价格"（账本留空）。
   */
  resolveModelUsagePricing?: (input: {
    providerId: string;
    modelId: string;
  }) => CapabilityPricing | null | undefined;
  pluginRuntimeFeatures?: AgentRuntimeConfig["runtimeFeatures"];
  subagentOutputRootDir: string;
  subagentProfiles?: readonly AgentProfile[];
  storageRoot?: string;
  /**
   * 待用户确认的工作区 MCP 声明（由 `../workspace-mcp-trust` 的 authority 产出）。
   *
   * 这些 server 不进自动连接集合；执行面还会由 guard 再拦一次。
   *
   * 允许传函数：authority 的读取是异步的，会话内授权后集合也会变。但**本函数只在
   * App 创建时求值一次**——启动自动连接集合是首轮快照，不随会话内授权重算
   * （重算会让已连接集合在运行中被替换）。
   */
  untrustedProjectMcpServers?: ReadonlySet<string> | (() => Promise<ReadonlySet<string>>);
  /**
   * 配置源算出的首轮 MCP 快照。给定时直接用它：热更新路径与启动路径必须是同一份结果，
   * 否则首个文件事件到来前会话看到的配置会与之后的不一致。
   */
  mcpConfiguration?: McpConfigurationSnapshot;
  workingDirectory: string;
  workspaceIdentity?: string;
}): Promise<ResolvedAppRuntimeConfig> {
  const {
    cliStorageRoot,
    configResult,
    options,
    persistedMode,
    builtInMcpServers,
    pluginMcpServers,
    pluginRuntimeFeatures,
    subagentOutputRootDir,
    subagentProfiles = [],
    workingDirectory,
    workspaceIdentity,
  } = input;
  const userInstructions = options.runtimeConfig?.userInstructions ?? { workingDirectory };
  const registrySelection = resolveInitialRegistrySelection(options);
  // 恢复历史不等于开始执行：失效/缺失选择保持未绑定，不能借 configured default 补齐。
  const initialModelSelection = options.resume
    ? registrySelection?.selection
    : (options.runtimeConfig?.modelSelection ?? registrySelection?.selection);
  // 空白会话先创建、再应用本次 Submission 的选择；强制初始默认模型会
  // 让未配置 default 的用户在 switch/send 前就创建失败。未绑定 Runtime 可以存在，
  // 真正执行仍由 admission/ModelFactory 校验完整选择，不能在这里偷偷选择 Registry 首项。
  const requestedTitleGeneration = options.runtimeConfig?.titleGeneration;
  const requestedTitleModelSelection = requestedTitleGeneration?.modelSelection;
  const titleGeneration =
    requestedTitleGeneration === undefined
      ? undefined
      : {
          ...requestedTitleGeneration,
          // 标题生成 sidecar 默认 15s 在慢模型/代理链路下容易超时，
          // 入口层统一补 60s，避免旧 core 默认值或空配置让桌面端继续回落到 15s。
          timeoutMs: requestedTitleGeneration.timeoutMs ?? 60_000,
          // 空 titleGeneration 表示启用默认标题生成，模型必须跟随会话当前模型。
          // 如果这里在草稿 session 创建时固化另一份标题模型，之后切模型只会更新主链路，
          // 首发时的 generate title sidecar 会继续使用切换前的旧 provider/model。
          ...(requestedTitleModelSelection
            ? {
                modelSelection: requestedTitleModelSelection,
              }
            : {}),
        };
  // 2026-11-27 用户拍板：工作区声明默认待确认（推翻「project MCP 默认 trusted 自动连接」）。
  // 待确认集合由 `../workspace-mcp-trust` 的 authority 真实产出（保存在用户存储，
  // 按 workspaceIdentity + server 名 + 声明摘要精确匹配）；未授权的声明不参与自动连接，
  // 连接准入还会被 guard 复查一次。
  const untrustedProjectMcpServers = new Set(
    typeof input.untrustedProjectMcpServers === "function"
      ? await input.untrustedProjectMcpServers()
      : (input.untrustedProjectMcpServers ?? []),
  );
  // 来源合并顺序、内建 server identity、退役 CUA 清理、broker 注入与未信任剔除只有一份实现：
  // 配置热更新路径（`./dynamic-mcp-config.ts` 的 prepare）调用的是同一个函数。
  const effectiveMcp = resolveEffectiveMcpConfiguration({
    enabled: configResult.config.features.mcp,
    servers: configResult.config.mcp.servers,
    pluginServers: pluginMcpServers ?? {},
    explicit: options.runtimeConfig?.mcp,
    builtInServers: builtInMcpServers,
    untrustedProjectMcpServers,
    computerUse: pluginRuntimeFeatures?.computerUse === true,
  });
  const configuredMcpServers = effectiveMcp.configuredServers;
  const runtimeBuiltInModelSelectionOverrides =
    options.runtimeConfig?.subagents?.builtInModelSelectionOverrides ?? {};
  // 称呼与身份（N7）：调用方显式传的优先，其次配置文件；两者都没有就不注入 persona 段。
  const personaFromConfig = resolvePersona(
    options.runtimeConfig?.persona,
    configResult.config.persona,
  );
  // 身份文件（FR-19.11）：设置项优先、文件补位。读盘失败或没建过文件都返回 undefined，
  // 此时注入内容与历史行为逐字一致。
  const identityFiles = await loadIdentityFromFiles({
    cliStorageRoot,
    ...(options.env === undefined ? {} : { env: options.env }),
  });
  const resolvedPersona = personaFromConfig ?? identityFiles?.personaFromFiles;
  // 用量预算（FR-10.6）：与 persona 同一优先级（调用方 → 配置文件）。空对象 = 没设预算。
  const usageBudgetCandidate =
    options.runtimeConfig?.usageBudget ?? configResult.config.usageBudget;
  const resolvedUsageBudget =
    usageBudgetCandidate === undefined || Object.keys(usageBudgetCandidate).length === 0
      ? undefined
      : usageBudgetCandidate;
  // 助手名有默认值（DEFAULT_ASSISTANT_NAME，FR-19.1）：名字是 agent 自我认知的一部分，
  // 而称呼没有默认值——凭空给用户安一个称呼正是 PRD 禁止的。
  const assistantName =
    resolvedPersona?.assistantName ??
    identityFiles?.identity.assistantName ??
    DEFAULT_ASSISTANT_NAME;
  const identityConfig: AgentIdentityPromptConfig = {
    assistantName,
    ...(identityFiles?.identity.selfIntroduction === undefined
      ? {}
      : { selfIntroduction: identityFiles.identity.selfIntroduction }),
    ...(identityFiles?.identity.soulName === undefined
      ? {}
      : { soulName: identityFiles.identity.soulName }),
    ...(identityFiles?.identity.soulPrompt === undefined
      ? {}
      : { soulPrompt: identityFiles.identity.soulPrompt }),
    ...(identityFiles?.identity.userProfile === undefined
      ? {}
      : { userProfile: identityFiles.identity.userProfile }),
  };
  // 插件人设（FR-19.18）：配置里的引用 → 可注入的输出风格。
  // 会话显式传的 outputStyle 优先级更高，所以只在它缺席时才落到这里（见下面的展开）。
  const selectedOutputStyle = resolveSelectedPluginOutputStyle({
    ref: configResult.config.outputStyleRef,
    stylesById: input.pluginOutputStyles,
  });
  const runtimeConfig: AgentRuntimeConfig = {
    ...options.runtimeConfig,
    ...(input.projectDirectory ? { projectDirectory: input.projectDirectory } : {}),
    genUiOutputRoot: (options.env ?? process.env)[GEN_UI_OUTPUT_ROOT_ENV],
    bashTimeoutPolicy:
      options.runtimeConfig?.bashTimeoutPolicy ??
      resolveBashTimeoutPolicy(options.env ?? process.env),
    mode: options.runtimeConfig?.mode ?? persistedMode ?? configResult.config.permission.mode,
    modelSelection: initialModelSelection,
    // 仅接受显式传入的会话级工具面（Quin Protocol session/create 或 CLI
    // --allowed-tools/--disallowed-tools）。不要从 config.permission.allowedTools
    // 回落：那个键的既有语义是“免审批清单”，把它投影到注册面会让老配置里
    // 只写了几个 allowedTools 的用户突然丢失其余全部工具。
    toolAllowlist: options.runtimeConfig?.toolAllowlist,
    toolDisallowlist: options.runtimeConfig?.toolDisallowlist,
    embeddedSearchBackend:
      options.runtimeConfig?.embeddedSearchBackend ??
      resolveDefaultEmbeddedSearchBackend({
        env: options.env,
      }),
    runtimeFeatures: pluginRuntimeFeatures,
    // 称呼与身份（N7）：调用方显式传的优先，其次配置文件，再次身份文件。
    ...(resolvedPersona === undefined ? {} : { persona: resolvedPersona }),
    identity: identityConfig,
    ...(input.resolveModelUsagePricing === undefined
      ? {}
      : { resolveModelUsagePricing: input.resolveModelUsagePricing }),
    // 用量预算（FR-10.6）：调用方显式传的优先，其次配置文件（设置同步写入的那一份）；
    // 空对象等于没设预算，不注入——否则运行时会拿一份空预算去做无意义的判定。
    ...(resolvedUsageBudget === undefined ? {} : { usageBudget: resolvedUsageBudget }),
    // 所选插件人设只补会话**没传**的那一档：显式 outputStyle 永远压过配置里的引用。
    ...(options.runtimeConfig?.outputStyle === undefined && selectedOutputStyle.style !== undefined
      ? { outputStyle: selectedOutputStyle.style }
      : {}),
    titleGeneration,
    workingDirectory,
    // 附加目录不是权限层：它只投影到环境 prompt 与 skill/agent/命令的发现根。
    additionalDirectories: options.additionalDirectories,
    userInstructions: {
      ...userInstructions,
      workingDirectory: userInstructions.workingDirectory ?? workingDirectory,
    },
    skillMetadataBudget:
      options.runtimeConfig?.skillMetadataBudget ?? configResult.config.skills.metadataBudget,
    toolConcurrency: {
      maxConcurrency:
        options.runtimeConfig?.toolConcurrency?.maxConcurrency ??
        configResult.config.toolConcurrency.maxConcurrency,
    },
    modelAnomalyGuard: {
      ...configResult.config.modelAnomalyGuard,
      ...options.runtimeConfig?.modelAnomalyGuard,
    },
    mcp: input.mcpConfiguration ?? effectiveMcp.mcp,
    hooks: mergeRuntimeHooks(
      options.runtimeConfig?.hooks
        ? withHookConfigSource(options.runtimeConfig.hooks, { kind: "internal" })
        : configResult.config.hooks,
      input.pluginHooks,
    ),
    subagents: {
      ...options.runtimeConfig?.subagents,
      enabled: options.runtimeConfig?.subagents?.enabled ?? configResult.config.features.subagent,
      outputRootDir: options.runtimeConfig?.subagents?.outputRootDir ?? subagentOutputRootDir,
      builtInModelSelectionOverrides: {
        ...(input.builtInSubagentModelSelectionOverrides ?? {}),
        ...runtimeBuiltInModelSelectionOverrides,
      },
      builtInModelInheritParent: [
        ...(input.builtInSubagentModelInheritParent ?? []),
        ...(options.runtimeConfig?.subagents?.builtInModelInheritParent ?? []),
      ],
      profiles: [...(options.runtimeConfig?.subagents?.profiles ?? []), ...subagentProfiles],
    },
    memory: {
      cliStorageRoot,
      enabled: options.runtimeConfig?.memory?.enabled ?? configResult.config.features.memory,
      ...(options.runtimeConfig?.memory?.extractionEnabled === undefined
        ? {}
        : { extractionEnabled: options.runtimeConfig.memory.extractionEnabled }),
      ...(input.storageRoot ? { storageRoot: input.storageRoot } : {}),
      use: options.runtimeConfig?.memory?.use ?? configResult.config.memory.use,
      workspaceIdentity: workspaceIdentity?.trim() || undefined,
    },
  };
  return {
    configuredMcpServers,
    runtimeConfig,
    untrustedProjectMcpServers,
  };
}

function withHookConfigSource(
  config: HooksRuntimeConfig,
  source: HookConfigSource,
): HooksRuntimeConfig {
  return {
    ...config,
    events: Object.fromEntries(
      Object.entries(config.events).map(([eventName, matchers]) => [
        eventName,
        matchers?.map((matcher) => ({
          ...matcher,
          hooks: matcher.hooks.map((hook) => ({ ...hook, source: hook.source ?? source })),
        })),
      ]),
    ) as HooksRuntimeConfig["events"],
  };
}

function resolveInitialRegistrySelection(
  options: QuinAppOptions,
): ResolvedInitialRegistrySelection | undefined {
  const registry = options.providerRegistry;
  if (!registry) return undefined;

  if (options.runtimeConfig?.modelSelection) {
    const selection = options.runtimeConfig.modelSelection;
    if (options.resume && !registry.validateSelection(selection).ok) return undefined;
    const resolved = resolveRegistryOwnedModelSelection(registry, selection);
    return resolved
      ? {
          ...resolved,
          ...(selection.options ? { selectionOptions: selection.options } : {}),
        }
      : undefined;
  }

  if (options.resume) return undefined;
  const initial = resolveInitialModelSelection({
    configuredDefault: options.configuredDefaultModelSelection,
    registry: registry.getView(),
  });
  if (initial.source === "none") return undefined;
  const resolved = resolveRegistryOwnedModelSelection(registry, initial.selection);
  return resolved
    ? {
        ...resolved,
        ...(initial.selection.options ? { selectionOptions: initial.selection.options } : {}),
      }
    : undefined;
}

function mergeRuntimeHooks(
  base: HooksRuntimeConfig | undefined,
  pluginHooks: Partial<Record<HookEventName, HookMatcherConfig[]>> | undefined,
): HooksRuntimeConfig | undefined {
  if (!pluginHooks || Object.values(pluginHooks).every((matchers) => !matchers?.length)) {
    return base;
  }

  const mergedEvents: HooksRuntimeConfig["events"] = {
    ...base?.events,
  };
  for (const [eventName, matchers] of Object.entries(pluginHooks) as Array<
    [HookEventName, HookMatcherConfig[]]
  >) {
    if (matchers.length === 0) continue;
    mergedEvents[eventName] = [...(mergedEvents[eventName] ?? []), ...matchers];
  }

  return {
    enabled: true,
    events: mergedEvents,
    maxOutputBytes: base?.maxOutputBytes ?? 32768,
    timeoutMs: base?.timeoutMs ?? 60000,
  };
}

export function runtimeConfigLogContext(
  runtimeConfig: AgentRuntimeConfig,
  workingDirectory: string,
) {
  const memoryRoot = runtimeConfig.memory?.cliStorageRoot
    ? getProjectMemoryRoot(
        runtimeConfig.memory.cliStorageRoot,
        workingDirectory,
        runtimeConfig.memory.workspaceIdentity,
      )
    : undefined;
  return {
    mcpEnabled: runtimeConfig.mcp?.enabled !== false,
    memoryEnabled: runtimeConfig.memory?.enabled !== false,
    memoryExtractionEnabled: runtimeConfig.memory?.extractionEnabled !== false,
    memoryRoot,
    memoryUse: runtimeConfig.memory?.use !== false,
    mcsMode: runtimeConfig.midConversationSystem?.mode,
    mode: runtimeConfig.mode,
    model: runtimeConfig.modelSelection
      ? `${runtimeConfig.modelSelection.providerId}/${runtimeConfig.modelSelection.modelId}`
      : undefined,
    runtimeFeatureBrowserUse: runtimeConfig.runtimeFeatures?.browserUse === true,
    runtimeFeatureNodeRepl: runtimeConfig.runtimeFeatures?.nodeRepl === true,
    // 评测时据此确认 Agent 是否总在后台运行（缺省开启）。
    agentAlwaysBackground: runtimeConfig.subagents?.alwaysBackground !== false,
    // 评测时据此确认 runtime 实际用的 token 预算提醒开关。
    totalTokensReminder: runtimeConfig.totalTokensReminder?.enabled === true,
    workingDirectory,
  };
}
