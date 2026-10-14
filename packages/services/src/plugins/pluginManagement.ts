// 平台能力面收敛：设置页「插件管理」的薄服务接口。
//
// 背景：pluginManagementStore / usePluginUninstall 过去直接注入 ILuanAgentService，
// UI 层因此散布 13 个 plugins/* 旧协议词的消费点。收敛为独立薄 service 后，UI 只依赖
// 本接口；plugins/* 词表的 host 侧消费点收拢到 pluginManagementService 一处（插件的
// 事实源在 luan-cli 进程，服务实现仍经 agent 协议往返——plugins 词表的收口归属
// 插件能力面自身的协议演进，不在会话 v4 词表范围内）。
// 注意与既有 IPluginsService（已 retired 的 marketplace pluginStore 通道）区分：
// 那套接口按 pluginName+marketplace 寻址且方法语义过时，不复用避免签名冲突。
import type { Event } from "@luan/rpc";
import type {
  LuanPluginOperationProgressNotification,
  LuanPluginsConfigureResult,
  LuanPluginsCancelOperationResult,
  LuanPluginsDescribeResult,
  LuanPluginsInstallResult,
  LuanPluginsListResult,
  LuanPluginsMarketplaceMutationResult,
  LuanPluginsOverviewResult,
  LuanPluginsReferenceCatalogResult,
  LuanPluginsRestoreBuiltinResult,
  LuanPluginsSetEnabledResult,
  LuanPluginsSetHookTrustResult,
  LuanPluginsUninstallResult,
  LuanPluginsValidateResult,
} from "@luan/shared";
import { ServiceChannels } from "@luan/shared";
import { createServiceDescriptor } from "../descriptors.js";
import type {
  LuanAgentAddPluginMarketplaceParams,
  LuanAgentConfigurePluginParams,
  LuanAgentCancelPluginOperationParams,
  LuanAgentDescribePluginParams,
  LuanAgentInstallPluginParams,
  LuanAgentPluginReferenceCatalogParams,
  LuanAgentResolveSuggestedPluginReferenceParams,
  LuanAgentResetPluginConfigParams,
  LuanAgentPluginViewParams,
  LuanAgentRemovePluginMarketplaceParams,
  LuanAgentRestoreBuiltinPluginParams,
  LuanAgentSetPluginEnabledParams,
  LuanAgentSetPluginHookTrustParams,
  LuanAgentUninstallPluginParams,
  LuanAgentUpdatePluginMarketplaceParams,
  LuanAgentUpdatePluginParams,
  LuanAgentValidatePluginParams,
} from "../agent-runtime/luanAgentPluginParams.js";

export interface IPluginManagementService {
  listPlugins(params: LuanAgentPluginViewParams): Promise<LuanPluginsListResult>;
  /**
   * Plugin 对话引用 catalog：
   * 带 sessionId → session-owned 冻结 catalog；不带 → workspace 当前 catalog。
   * 实现路由到 workspace 级 agent client，不走插件管理独立进程。
   */
  getPluginReferenceCatalog(
    params: LuanAgentPluginReferenceCatalogParams,
  ): Promise<LuanPluginsReferenceCatalogResult>;
  resolveSuggestedPluginReference(
    params: LuanAgentResolveSuggestedPluginReferenceParams,
  ): Promise<import("@luan/shared").LuanPluginsResolveSuggestedReferenceResult>;
  onDynamicPluginOperationProgress(
    operationId: string,
  ): Event<LuanPluginOperationProgressNotification>;
  getPluginsOverview(params: LuanAgentPluginViewParams): Promise<LuanPluginsOverviewResult>;
  addPluginMarketplace(
    params: LuanAgentAddPluginMarketplaceParams,
  ): Promise<LuanPluginsMarketplaceMutationResult>;
  removePluginMarketplace(
    params: LuanAgentRemovePluginMarketplaceParams,
  ): Promise<LuanPluginsMarketplaceMutationResult>;
  updatePluginMarketplace(
    params: LuanAgentUpdatePluginMarketplaceParams,
  ): Promise<LuanPluginsMarketplaceMutationResult>;
  installPlugin(params: LuanAgentInstallPluginParams): Promise<LuanPluginsInstallResult>;
  cancelPluginOperation(
    params: LuanAgentCancelPluginOperationParams,
  ): Promise<LuanPluginsCancelOperationResult>;
  uninstallPlugin(params: LuanAgentUninstallPluginParams): Promise<LuanPluginsUninstallResult>;
  updatePlugin(params: LuanAgentUpdatePluginParams): Promise<LuanPluginsInstallResult>;
  restoreBuiltinPlugin(
    params: LuanAgentRestoreBuiltinPluginParams,
  ): Promise<LuanPluginsRestoreBuiltinResult>;
  configurePlugin(params: LuanAgentConfigurePluginParams): Promise<LuanPluginsConfigureResult>;
  resetPluginConfig(params: LuanAgentResetPluginConfigParams): Promise<LuanPluginsConfigureResult>;
  validatePlugin(params: LuanAgentValidatePluginParams): Promise<LuanPluginsValidateResult>;
  describePlugin(params: LuanAgentDescribePluginParams): Promise<LuanPluginsDescribeResult>;
  setPluginEnabled(params: LuanAgentSetPluginEnabledParams): Promise<LuanPluginsSetEnabledResult>;
  /**
   * 授权 / 撤销某插件 hook 的执行（FR-6.12）。只能写用户配置：工作区配置随仓库分发，
   * 允许项目层授权会让"克隆一个仓库"等于"获得执行任意本地命令的授权"。
   * 结果带回 `hooks`（将要执行的命令），界面在授权前展示给用户核对。
   */
  setPluginHookTrust(
    params: LuanAgentSetPluginHookTrustParams,
  ): Promise<LuanPluginsSetHookTrustResult>;
}

export const IPluginManagementService = createServiceDescriptor<IPluginManagementService>(
  ServiceChannels.PluginManagement,
);
