import type { IChannelServer } from "@quin/rpc";
import {
  ServiceCollection,
  IMcpSyncService,
  type ServiceExposurePolicy,
  type QuinAgentV4ClientMode,
} from "@quin/services";
import { ServiceChannels } from "@quin/shared";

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

function resolveAttachmentOverrides(
  services: ServiceCollection,
  clientMode: QuinAgentV4ClientMode,
  overrides: ReadonlyMap<string, unknown> | undefined,
): ReadonlyMap<string, unknown> | undefined {
  if (isTrustedDesktopSource(clientMode)) return overrides;
  const mcpSync =
    (overrides?.get(IMcpSyncService.channelName) as IMcpSyncService | undefined) ??
    services.getOptional(IMcpSyncService);
  if (!mcpSync) return overrides;
  return new Map(overrides).set(IMcpSyncService.channelName, scopeMcpSyncServiceForMobile(mcpSync));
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
