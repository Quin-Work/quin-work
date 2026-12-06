// 平台能力面收敛：设置页「插件管理」的薄服务接口。
//
// 背景：pluginManagementStore / usePluginUninstall 过去直接注入 IQuinAgentService，
// UI 层因此散布 13 个 plugins/* 旧协议词的消费点。收敛为独立薄 service 后，UI 只依赖
// 本接口；plugins/* 词表的 host 侧消费点收拢到 pluginManagementService 一处（插件的
// 事实源在 quin-cli 进程，服务实现仍经 agent 协议往返——plugins 词表的收口归属
// 插件能力面自身的协议演进，不在会话 v4 词表范围内）。
// 注意与既有 IPluginsService（已 retired 的 marketplace pluginStore 通道）区分：
// 那套接口按 pluginName+marketplace 寻址且方法语义过时，不复用避免签名冲突。
import type { Event } from "@quin/rpc";
import type {
  QuinPluginOperationProgressNotification,
  QuinPluginsConfigureResult,
  QuinPluginsCancelOperationResult,
  QuinPluginsDescribeResult,
  QuinPluginsInstallResult,
  QuinPluginsListResult,
  QuinPluginsMarketplaceMutationResult,
  QuinPluginsOverviewResult,
  QuinPluginsReferenceCatalogResult,
  QuinPluginsRestoreBuiltinResult,
  QuinPluginsSetEnabledResult,
  QuinPluginsSetHookTrustResult,
  QuinPluginsWorkspaceTrustResult,
  QuinPluginsUninstallResult,
  QuinPluginsValidateResult,
} from "@quin/shared";
import { ServiceChannels } from "@quin/shared";
import { createServiceDescriptor } from "../descriptors.js";
import type {
  QuinAgentAddPluginMarketplaceParams,
  QuinAgentConfigurePluginParams,
  QuinAgentCancelPluginOperationParams,
  QuinAgentDescribePluginParams,
  QuinAgentInstallPluginParams,
  QuinAgentPluginReferenceCatalogParams,
  QuinAgentResolveSuggestedPluginReferenceParams,
  QuinAgentResetPluginConfigParams,
  QuinAgentPluginViewParams,
  QuinAgentRemovePluginMarketplaceParams,
  QuinAgentRestoreBuiltinPluginParams,
  QuinAgentSetPluginEnabledParams,
  QuinAgentSetPluginHookTrustParams,
  QuinAgentSetWorkspacePluginTrustParams,
  QuinAgentUninstallPluginParams,
  QuinAgentUpdatePluginMarketplaceParams,
  QuinAgentUpdatePluginParams,
  QuinAgentValidatePluginParams,
} from "../agent-runtime/quinAgentPluginParams.js";

export interface IPluginManagementService {
  listPlugins(params: QuinAgentPluginViewParams): Promise<QuinPluginsListResult>;
  /**
   * Plugin 对话引用 catalog：
   * 带 sessionId → session-owned 冻结 catalog；不带 → workspace 当前 catalog。
   * 实现路由到 workspace 级 agent client，不走插件管理独立进程。
   */
  getPluginReferenceCatalog(
    params: QuinAgentPluginReferenceCatalogParams,
  ): Promise<QuinPluginsReferenceCatalogResult>;
  resolveSuggestedPluginReference(
    params: QuinAgentResolveSuggestedPluginReferenceParams,
  ): Promise<import("@quin/shared").QuinPluginsResolveSuggestedReferenceResult>;
  onDynamicPluginOperationProgress(
    operationId: string,
  ): Event<QuinPluginOperationProgressNotification>;
  getPluginsOverview(params: QuinAgentPluginViewParams): Promise<QuinPluginsOverviewResult>;
  addPluginMarketplace(
    params: QuinAgentAddPluginMarketplaceParams,
  ): Promise<QuinPluginsMarketplaceMutationResult>;
  removePluginMarketplace(
    params: QuinAgentRemovePluginMarketplaceParams,
  ): Promise<QuinPluginsMarketplaceMutationResult>;
  updatePluginMarketplace(
    params: QuinAgentUpdatePluginMarketplaceParams,
  ): Promise<QuinPluginsMarketplaceMutationResult>;
  installPlugin(params: QuinAgentInstallPluginParams): Promise<QuinPluginsInstallResult>;
  cancelPluginOperation(
    params: QuinAgentCancelPluginOperationParams,
  ): Promise<QuinPluginsCancelOperationResult>;
  uninstallPlugin(params: QuinAgentUninstallPluginParams): Promise<QuinPluginsUninstallResult>;
  updatePlugin(params: QuinAgentUpdatePluginParams): Promise<QuinPluginsInstallResult>;
  restoreBuiltinPlugin(
    params: QuinAgentRestoreBuiltinPluginParams,
  ): Promise<QuinPluginsRestoreBuiltinResult>;
  configurePlugin(params: QuinAgentConfigurePluginParams): Promise<QuinPluginsConfigureResult>;
  resetPluginConfig(params: QuinAgentResetPluginConfigParams): Promise<QuinPluginsConfigureResult>;
  validatePlugin(params: QuinAgentValidatePluginParams): Promise<QuinPluginsValidateResult>;
  describePlugin(params: QuinAgentDescribePluginParams): Promise<QuinPluginsDescribeResult>;
  setPluginEnabled(params: QuinAgentSetPluginEnabledParams): Promise<QuinPluginsSetEnabledResult>;
  /**
   * 授权 / 撤销某插件 hook 的执行（FR-6.12）。只能写用户配置：工作区配置随仓库分发，
   * 允许项目层授权会让"克隆一个仓库"等于"获得执行任意本地命令的授权"。
   * 结果带回 `hooks`（将要执行的命令），界面在授权前展示给用户核对。
   */
  setPluginHookTrust(
    params: QuinAgentSetPluginHookTrustParams,
  ): Promise<QuinPluginsSetHookTrustResult>;
  /**
   * 信任 / 撤销项目 `.quin` 的 `plugins.dirs` 目录插件（规格：项目目录插件信任）。
   *
   * 只写目标 Host 的用户域记录，不写仓库也不写用户 config.json，对之后新建的会话生效。
   * `declarationDigest` 必须原样回传列表里展示的那份：CLI 在文件锁内按磁盘当前内容重算，
   * 不一致就拒绝（`workspace_plugin_declaration_changed`）。
   */
  setWorkspacePluginTrust(
    params: QuinAgentSetWorkspacePluginTrustParams,
  ): Promise<QuinPluginsWorkspaceTrustResult>;
}

export const IPluginManagementService = createServiceDescriptor<IPluginManagementService>(
  ServiceChannels.PluginManagement,
);
