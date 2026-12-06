// 设置页插件管理薄服务实现——plugins/* 旧协议词的唯一 host 侧消费点。
// 插件安装/市场/启停的事实源在 quin-cli 进程（读写 ~/.quin 插件目录并热更新
// 运行态），host 无副本，故实现保持 agent 协议往返；收敛价值在 UI 层不再直触
// IQuinAgentService，词表消费面从 UI 散点收拢到本文件一处。
import type { IQuinAgentService } from "../agent-runtime/quinAgent.js";
import type { IPluginManagementService } from "./pluginManagement.js";

/**
 * 一次插件变更成功的事实（docs/plugins/extension-host.md §3.4、§13）。
 * 扩展进程据此重读插件清单；配置与重置还要通知该插件的 `settings.onDidChange`（§16.7）。
 */
export interface PluginMutationSucceededEvent {
  /** install、uninstall、update、restore、configure、reset_config、enable、disable、source_* 等。 */
  action: string;
  /** 插件名即插件 id（插件清单以 name 为唯一键）。 */
  pluginId?: string;
  scope?: "user" | "workspace";
}

/** 变更参数里与通知相关的可选字段；不同动作的 params 形状不同，按在场与否提取。 */
interface MutationSignal {
  dryRun?: boolean;
  /** 安装/卸载/更新等按插件名寻址。 */
  pluginName?: string;
  /** 启停等按插件 id 寻址。 */
  pluginId?: string;
  scope?: "user" | "workspace";
}

export interface PluginManagementServiceDependencies {
  quinAgentService: Pick<
    IQuinAgentService,
    | "listPlugins"
    | "getPluginReferenceCatalog"
    | "resolveSuggestedPluginReference"
    | "onDynamicPluginOperationProgress"
    | "getPluginsOverview"
    | "addPluginMarketplace"
    | "removePluginMarketplace"
    | "updatePluginMarketplace"
    | "installPlugin"
    | "cancelPluginOperation"
    | "uninstallPlugin"
    | "updatePlugin"
    | "restoreBuiltinPlugin"
    | "configurePlugin"
    | "resetPluginConfig"
    | "validatePlugin"
    | "describePlugin"
    | "setPluginEnabled"
    | "setPluginHookTrust"
    | "setWorkspacePluginTrust"
  >;
  /**
   * 变更成功返回后的 Window Host 侧信号：安装、卸载、启停、配置等成功才调用。
   * dryRun 不触发；通知方故障不能改变已成功的业务返回。
   */
  onMutationSucceeded?: (event: PluginMutationSucceededEvent) => void;
}

export function createPluginManagementService(
  dependencies: PluginManagementServiceDependencies,
): IPluginManagementService {
  const agent = dependencies.quinAgentService;

  /**
   * 变更收口：先跑 agent 往返，成功且非 dryRun 时通知观察者。
   * 观察者抛错只吞掉——业务已经成功，不能因为通知失败把结果退回成失败。
   */
  const mutate = async <T>(
    action: string,
    params: object,
    invoke: () => Promise<T>,
  ): Promise<T> => {
    // 各动作的 params 形状互不相同（有的只有 source 名），按字段在场与否取信号。
    const signal = params as MutationSignal;
    const pluginId = signal.pluginId ?? signal.pluginName;
    const result = await invoke();
    if (signal.dryRun !== true) {
      try {
        dependencies.onMutationSucceeded?.({
          action,
          ...(pluginId ? { pluginId } : {}),
          ...(signal.scope ? { scope: signal.scope } : {}),
        });
      } catch {
        /* 观察者自行记录错误。 */
      }
    }
    return result;
  };

  return {
    listPlugins: (params) => agent.listPlugins(params),
    getPluginReferenceCatalog: (params) => agent.getPluginReferenceCatalog(params),
    resolveSuggestedPluginReference: (params) => agent.resolveSuggestedPluginReference(params),
    onDynamicPluginOperationProgress: (operationId) =>
      agent.onDynamicPluginOperationProgress(operationId),
    getPluginsOverview: (params) => agent.getPluginsOverview(params),
    addPluginMarketplace: (params) =>
      mutate("source_add", params, () => agent.addPluginMarketplace(params)),
    removePluginMarketplace: (params) =>
      mutate("source_remove", params, () => agent.removePluginMarketplace(params)),
    updatePluginMarketplace: (params) =>
      mutate("source_refresh", params, () => agent.updatePluginMarketplace(params)),
    installPlugin: (params) => mutate("install", params, () => agent.installPlugin(params)),
    cancelPluginOperation: (params) => agent.cancelPluginOperation(params),
    uninstallPlugin: (params) => mutate("uninstall", params, () => agent.uninstallPlugin(params)),
    updatePlugin: (params) => mutate("update", params, () => agent.updatePlugin(params)),
    restoreBuiltinPlugin: (params) =>
      mutate("restore", params, () => agent.restoreBuiltinPlugin(params)),
    configurePlugin: (params) => mutate("configure", params, () => agent.configurePlugin(params)),
    resetPluginConfig: (params) =>
      mutate("reset_config", params, () => agent.resetPluginConfig(params)),
    validatePlugin: (params) => agent.validatePlugin(params),
    describePlugin: (params) => agent.describePlugin(params),
    setPluginEnabled: (params) =>
      mutate(params.enabled ? "enable" : "disable", params, () => agent.setPluginEnabled(params)),
    setPluginHookTrust: (params) => agent.setPluginHookTrust(params),
    // 信任不是插件清单变更：它只影响之后新建的会话，当前扩展进程无需重读清单，
    // 所以不走 mutate（不触发 onMutationSucceeded）。
    setWorkspacePluginTrust: (params) => agent.setWorkspacePluginTrust(params),
  };
}
