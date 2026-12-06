import type { IChannelServer } from "@quin/rpc";
import {
  ServiceCollection,
  IHooksService,
  IMcpSyncService,
  IPluginManagementService,
  IQuinAgentService,
  type ServiceExposurePolicy,
  type QuinAgentV4ClientMode,
} from "@quin/services";
import { ServiceChannels } from "@quin/shared";
import type {
  QuinPluginsSetHookTrustReasonCode,
  QuinPluginsWorkspaceTrustResult,
  QuinWorkspaceHookTrustGrantReasonCode,
  QuinWorkspaceMcpTrustSetReasonCode,
} from "@quin/shared";

/**
 * 手机（web-remote-replayable）attachment 可用的频道白名单。
 *
 * 手机必须使用显式 allowlist：任何新注册的 channel 默认 fail-closed，
 * 桌面 attachment 不受影响（见 resolveWindowHostServiceExposurePolicy）。
 *
 * Quin 自有、上游没有的频道（Identity / Canvas / Library / Evolution /
 * SourceServerManagement / NetworkActivity / ToolArtifacts / AuditLog /
 * HostFacts / LocalFeatureConfig / HighspeedCard / PluginUi* 等）默认不放行。
 * 手机端若要新增能力，必须在这里逐项审阅后追加，禁止改成默认放行。
 */
const WEB_REMOTE_REPLAYABLE_ALLOWED_CHANNELS = new Set<string>([
  ServiceChannels.File,
  ServiceChannels.MediaPreview,
  ServiceChannels.System,
  // 手机终端此前被白名单挡在服务调用前并超时；已配对 attachment 复用原终端服务。
  ServiceChannels.Terminal,
  ServiceChannels.Git,
  ServiceChannels.GitCheckpoint,
  ServiceChannels.Setting,
  // 引导记录与 settings 同属该 attachment 的 owner；漏放行时手机调用超时，回退 settings 判定误弹引导。
  ServiceChannels.OnboardingRecord,
  ServiceChannels.Credential,
  ServiceChannels.CuaPermission,
  ServiceChannels.CuaPipSession,
  ServiceChannels.Broadcast,
  ServiceChannels.QuinTask,
  ServiceChannels.WindowController,
  ServiceChannels.QuinAgent,
  ServiceChannels.QuinSession,
  ServiceChannels.RemoteProjects,
  // 手机左栏与桌面同为 ProjectSidebar（对齐上游）：项目树与任务分组必须可读，
  // 否则手机只能停在旧任务区、看不到任何项目。
  ServiceChannels.Project,
  ServiceChannels.TaskGroups,
  // ConversationShare 由 scopeConversationShareServiceForAttachment 按 clientMode 包装：手机只保留
  // getCapabilities/getPreview 只读透传，发布/导入/续写一律 feature_disabled。
  ServiceChannels.ConversationShare,
  ServiceChannels.FileWatcher,
  ServiceChannels.OAuth,
  ServiceChannels.ProviderSettings,
  ServiceChannels.ModelSelection,
  // ProviderProvisioningTarget 携带跨 Environment 凭据写入，只允许受信 Desktop Host 调用，绝不进手机 allowlist。
  ServiceChannels.SourceServerWorkspace,
  ServiceChannels.UsageStats,
  ServiceChannels.CodingPlanSubscription,
  ServiceChannels.ClientScenes,
  ServiceChannels.Skills,
  // 手机端没有同步 UI，只在 UI 层隐藏不足以阻止写入：导入方法在 RPC 层仍可调用。
  // 因此 SkillSync、PluginSync 及后续新增的同步通道一律不进手机 allowlist。
  // McpSync 例外：通道里混有手机 MCP 设置页在用的配置方法，按方法放行，见 scopeMcpSyncServiceForMobile。
  ServiceChannels.McpSync,
  ServiceChannels.Plugins,
  ServiceChannels.PluginManagement,
  ServiceChannels.Subagents,
  ServiceChannels.Commands,
  ServiceChannels.Hooks,
  ServiceChannels.Memory,
  ServiceChannels.OutputStyle,
  ServiceChannels.SettingsSync,
  ServiceChannels.Bots,
  ServiceChannels.Feedback,
  ServiceChannels.PromptAttachmentTransfer,
  ServiceChannels.OffPeakTask,
  // 扩展门面（docs/plugins/extension-host.md §3.5）：手机端用它读贡献表与扩展进程状态。
  // ExtensionViews 依赖 MCP App 沙箱（手机端没有 PluginUi* 通道，放行也渲染不了），
  // ExtensionGrants 是授权面（手机无审批 UI 且敏感），两者仍 fail-closed。
  // 这里不引入登录门禁：Quin 不要求登录即可使用，鉴权只按 attachment 的配对凭据判定。
  ServiceChannels.Extensions,
]);

const WEB_REMOTE_REPLAYABLE_EXPOSURE_POLICY: ServiceExposurePolicy = {
  allowedChannels: WEB_REMOTE_REPLAYABLE_ALLOWED_CHANNELS,
};

/** 唯一受信任、可获得完整服务面的 attachment 来源。 */
const DESKTOP_CLIENT_MODE = "desktop-continuous" satisfies QuinAgentV4ClientMode;

/**
 * 判断来源是否为受信桌面控制端。
 *
 * fail-closed：只有明确识别为桌面连续会话才返回 true；手机、未来新增的
 * 来源以及运行期飘进来的无法识别值一律按「受限制来源」处理。
 */
function isTrustedDesktopSource(clientMode: QuinAgentV4ClientMode): boolean {
  return clientMode === DESKTOP_CLIENT_MODE;
}

/**
 * 解析 attachment 的服务暴露策略。
 *
 * 返回 `undefined` 表示不限制（仅桌面 attachment）；
 * 其余所有来源（含无法识别的值）都拿到显式白名单，保证新来源默认不被放开。
 */
export function resolveWindowHostServiceExposurePolicy(
  clientMode: QuinAgentV4ClientMode,
): ServiceExposurePolicy | undefined {
  return isTrustedDesktopSource(clientMode) ? undefined : WEB_REMOTE_REPLAYABLE_EXPOSURE_POLICY;
}

// 手机 MCP 设置页（状态列表、远端 workspace MCP 目录读写）在用的配置方法；其余都是同步方法。
const MOBILE_MCP_SYNC_ALLOWED_METHODS = new Set<string>([
  "loadMcpFromUserDirectory",
  "saveMcpToUserDirectory",
  "listWorkspaceMcpServerStatuses",
] satisfies ReadonlyArray<keyof IMcpSyncService>);

/**
 * 手机侧 MCP 服务只保留配置方法，同步方法一律 feature_disabled。
 *
 * 用 allowlist 而不是逐个列出同步方法：McpSync 以后新增的方法默认在手机上拒绝。
 */
export function scopeMcpSyncServiceForMobile(service: IMcpSyncService): IMcpSyncService {
  const rejectMobileSync = async (): Promise<never> => {
    throw Object.assign(new Error("Remote sync is only available from Desktop"), {
      kind: "feature_disabled" as const,
    });
  };
  return new Proxy({} as IMcpSyncService, {
    get: (_target, key) => {
      // 非字符串键、thenable 探测和 on* 事件键不伪装成方法，避免被当作 Promise 或事件订阅。
      if (typeof key !== "string" || key === "then" || /^on[A-Z]/.test(key)) return undefined;
      if (!MOBILE_MCP_SYNC_ALLOWED_METHODS.has(key)) return rejectMobileSync;
      const method = service[key as keyof IMcpSyncService] as (...args: unknown[]) => unknown;
      return (...args: unknown[]) => method.apply(service, args);
    },
  });
}

/** 远端只读拒绝的原因码：与协议 `quinPluginsWorkspaceTrustResultSchema.reasonCode` 同名。 */
const WORKSPACE_PLUGIN_TRUST_REMOTE_READ_ONLY: NonNullable<
  QuinPluginsWorkspaceTrustResult["reasonCode"]
> = "workspace_plugin_trust_remote_read_only";

/** Hook 信任写入的远端只读原因码：与协议 `quinPluginsSetHookTrustReasonCodeSchema` 同名。 */
const WORKSPACE_HOOK_TRUST_REMOTE_READ_ONLY: QuinPluginsSetHookTrustReasonCode =
  "workspace_hook_trust_remote_read_only";

// 手机端插件管理面上必须拒绝的方法 → 拒绝原因码。
//
// 「信任项目目录插件」（`setWorkspacePluginTrust`）不是配置项，而是对**将执行代码**的授权：
// 信任后，项目 `.quin/plugins.dirs` 里的 Hook / MCP / 技能 / 命令 / Agent 会在新会话里运行。
// 这与 MCP 信任同一口径——远端（手机远控）只能看状态、不能代为决定（见 UI 侧
// `workspacePluginTrustView.canDecide`）；UI 已不渲染入口，但「只在 UI 隐藏不足以阻止写入」，
// 绕过 UI 直接调通道仍然能落盘，因此必须在 RPC 层再拒一次。
//
// 「插件 Hook 信任」（`setPluginHookTrust`）是同一类风险的另一扇门：它解锁的是 hook 执行，
// 等于允许插件声明的命令在本机被触发时执行。授权主体同样必须是本机桌面用户，远端只能看。
//
// 这里用 denylist 而不是 allowlist：插件管理通道本身已按频道白名单放行（见上），
// 其余方法（清单/详情/启停/安装…）是手机设置页现有能力，逐项搬进 allowlist 只会
// 把这次安全收口扩大成一次手机插件设置页的回归面。后续若给手机补插件写能力，
// 应改为 allowlist 并把这段拒绝保留。
const MOBILE_PLUGIN_MANAGEMENT_DENIED_METHODS = new Map<string, string>([
  [
    "setWorkspacePluginTrust" satisfies keyof IPluginManagementService,
    WORKSPACE_PLUGIN_TRUST_REMOTE_READ_ONLY,
  ],
  [
    "setPluginHookTrust" satisfies keyof IPluginManagementService,
    WORKSPACE_HOOK_TRUST_REMOTE_READ_ONLY,
  ],
]);

/**
 * 手机 attachment 的插件管理服务：除信任类写入外原样透传。
 *
 * 拒绝返回 `{ accepted: false, reasonCode }` 而不是抛错：信任 RPC 的既有契约就是
 * 「拒绝要带可判别原因码」，调用方（设置页 store）据此区分「声明变了」和「远端无权写」，
 * 不会把它错报成加载失败。读方法（清单/详情/状态）保持可用——只看不写是允许的。
 */
export function scopePluginManagementServiceForMobile(
  service: IPluginManagementService,
): IPluginManagementService {
  return new Proxy(service, {
    get: (target, key) => {
      // thenable 探测不能伪装成方法，否则代理对象被 await 时会被当成 Promise。
      if (typeof key !== "string" || key === "then") return undefined;
      const reasonCode = MOBILE_PLUGIN_MANAGEMENT_DENIED_METHODS.get(key);
      if (reasonCode) {
        return async () => ({ accepted: false, reasonCode });
      }
      const value = Reflect.get(target, key) as unknown;
      // 方法要用原对象接收者调用：内部实现依赖 this 时透传代理会改变语义。
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

/** 工作区 Hook 预信任写入的远端只读原因码：与协议 `quinWorkspaceHookTrustGrantReasonCodeSchema` 同名。 */
const WORKSPACE_HOOK_GRANT_TRUST_REMOTE_READ_ONLY: QuinWorkspaceHookTrustGrantReasonCode =
  "workspace_hook_trust_remote_read_only";

// 手机端 hooks 面上必须拒绝的方法 → 拒绝原因码。
//
// `grantWorkspaceHookTrust` 与上面插件侧的 `setPluginHookTrust` 是同一类风险，
// 只是走另一条通道：它跳过会话、直接把本项目声明的 Hook 脚本标记为可信，
// 之后这些脚本会在新会话里被自动执行。授权主体必须是本机桌面用户，远端只能看状态。
// 该方法在 `IHooksService` 上是可选的，所以只在底层确实实现时才替换成拒绝函数，
// 避免把一个不存在的能力伪装成「存在但被拒」。
const MOBILE_HOOKS_DENIED_METHODS = new Map<string, string>([
  [
    "grantWorkspaceHookTrust" satisfies NonNullable<keyof IHooksService>,
    WORKSPACE_HOOK_GRANT_TRUST_REMOTE_READ_ONLY,
  ],
]);

/**
 * 手机 attachment 的 hooks 服务：除信任写入外原样透传。
 *
 * 与 `scopePluginManagementServiceForMobile` 同口径，返回 `{ accepted: false, reasonCode }`
 * 而不是抛错：预信任 RPC 的契约本身就是「拒绝要带可判别原因码」，调用方据此区分
 * 「声明变了」和「远端无权写」。读方法（`loadHooks` 查看信任状态）保持可用。
 */
export function scopeHooksServiceForMobile(service: IHooksService): IHooksService {
  return new Proxy(service, {
    get: (target, key) => {
      // thenable 探测不能伪装成方法，否则代理对象被 await 时会被当成 Promise。
      if (typeof key !== "string" || key === "then") return undefined;
      const reasonCode = MOBILE_HOOKS_DENIED_METHODS.get(key);
      const denied = reasonCode ? Reflect.get(target, key) : undefined;
      if (reasonCode && typeof denied === "function") {
        return async () => ({ accepted: false, reasonCode });
      }
      const value = Reflect.get(target, key) as unknown;
      // 方法要用原对象接收者调用：内部实现依赖 this 时透传代理会改变语义。
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

/** 工作区 MCP 信任决定写入的远端只读原因码：与协议 `quinWorkspaceMcpTrustSetReasonCodeSchema` 同名。 */
const WORKSPACE_MCP_TRUST_REMOTE_READ_ONLY: QuinWorkspaceMcpTrustSetReasonCode =
  "workspace_mcp_trust_remote_read_only";

// 手机端 Agent 通道面上必须拒绝的方法 → 拒绝原因码。
//
// `setWorkspaceMcpTrust` 是三类信任授权（插件/Hook/MCP）的最后一处，风险最高：
// 它落盘的是「本项目这条 MCP server 声明可以被自动连接并运行」的持久授权，
// 批准后本机会真实拉起第三方声明的进程。授权主体必须是本机桌面用户，
// 远端（手机远控）只能看审核状态（`workspace/mcp/trust/inspect`）、不能代为决定。
// UI 侧已有 `workspaceMcpTrustView.canDecide === false` 的只读判定，但「只在 UI 隐藏
// 不足以阻止写入」，绕过 UI 直接调 `ServiceChannels.QuinAgent` 通道仍能落盘，
// 因此必须在 RPC 层再拒一次。
//
// 与插件/Hook 两处一致用 denylist：Agent 通道是会话主通道（创建/恢复会话、发消息、
// 读用量…），改成 allowlist 会把这次安全收口扩大成整条手机会话链路的回归面。
//
// 三类信任授权在 Agent 通道上各有一份同名入口：只拦 PluginManagement / Hooks 两个通道会被
// 这里原样绕过（手机走 Agent 通道调用同样能写），所以这里必须把四个写入方法一并封住。
const MOBILE_QUIN_AGENT_DENIED_METHODS = new Map<string, string>([
  [
    "setWorkspaceMcpTrust" satisfies keyof IQuinAgentService,
    WORKSPACE_MCP_TRUST_REMOTE_READ_ONLY,
  ],
  [
    "setWorkspacePluginTrust" satisfies keyof IQuinAgentService,
    WORKSPACE_PLUGIN_TRUST_REMOTE_READ_ONLY,
  ],
  [
    "setPluginHookTrust" satisfies keyof IQuinAgentService,
    WORKSPACE_HOOK_TRUST_REMOTE_READ_ONLY,
  ],
  [
    "grantWorkspaceHookTrust" satisfies keyof IQuinAgentService,
    WORKSPACE_HOOK_TRUST_REMOTE_READ_ONLY,
  ],
]);

/**
 * 手机 attachment 的 Agent 服务：除 MCP 信任写入外原样透传。
 *
 * 返回 `{ accepted: false, reasonCode }` 而不是抛错：`workspace/mcp/trust/set` 的既有契约
 * 就是「拒绝带可判别原因码」，调用方据此区分「声明变了」和「远端无权写」，不会把它
 * 错报成连接失败。读方法（`listMcpServerStatuses`、审核列表）与会话操作全部保持可用。
 */
export function scopeQuinAgentServiceForMobile(service: IQuinAgentService): IQuinAgentService {
  return new Proxy(service, {
    get: (target, key) => {
      // thenable 探测不能伪装成方法，否则代理对象被 await 时会被当成 Promise。
      if (typeof key !== "string" || key === "then") return undefined;
      const reasonCode = MOBILE_QUIN_AGENT_DENIED_METHODS.get(key);
      if (reasonCode) {
        return async () => ({ accepted: false, reasonCode });
      }
      const value = Reflect.get(target, key) as unknown;
      // 方法要用原对象接收者调用：内部实现依赖 this 时透传代理会改变语义。
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

function resolveAttachmentOverrides(
  services: ServiceCollection,
  clientMode: QuinAgentV4ClientMode,
  overrides: ReadonlyMap<string, unknown> | undefined,
): ReadonlyMap<string, unknown> | undefined {
  if (isTrustedDesktopSource(clientMode)) return overrides;
  let next: Map<string, unknown> | undefined = overrides ? new Map(overrides) : undefined;
  const mcpSync =
    (overrides?.get(IMcpSyncService.channelName) as IMcpSyncService | undefined) ??
    services.getOptional(IMcpSyncService);
  if (mcpSync) {
    next = (next ?? new Map()).set(
      IMcpSyncService.channelName,
      scopeMcpSyncServiceForMobile(mcpSync),
    );
  }
  const pluginManagement =
    (overrides?.get(IPluginManagementService.channelName) as
      | IPluginManagementService
      | undefined) ?? services.getOptional(IPluginManagementService);
  if (pluginManagement) {
    next = (next ?? new Map()).set(
      IPluginManagementService.channelName,
      scopePluginManagementServiceForMobile(pluginManagement),
    );
  }
  const hooks =
    (overrides?.get(IHooksService.channelName) as IHooksService | undefined) ??
    services.getOptional(IHooksService);
  if (hooks) {
    next = (next ?? new Map()).set(IHooksService.channelName, scopeHooksServiceForMobile(hooks));
  }
  const quinAgent =
    (overrides?.get(IQuinAgentService.channelName) as IQuinAgentService | undefined) ??
    services.getOptional(IQuinAgentService);
  if (quinAgent) {
    next = (next ?? new Map()).set(
      IQuinAgentService.channelName,
      scopeQuinAgentServiceForMobile(quinAgent),
    );
  }
  return next;
}

/**
 * 把 attachment 的服务集合暴露到 channel server，并按 clientMode 施加暴露策略。
 */
export function exposeWindowHostAttachmentServices(params: {
  server: IChannelServer;
  services: ServiceCollection;
  clientMode: QuinAgentV4ClientMode;
  overrides?: ReadonlyMap<string, unknown>;
}): void {
  params.services.exposeOnChannelServer(
    params.server,
    resolveAttachmentOverrides(params.services, params.clientMode, params.overrides),
    resolveWindowHostServiceExposurePolicy(params.clientMode),
  );
}
