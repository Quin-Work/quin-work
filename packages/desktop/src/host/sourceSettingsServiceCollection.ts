import {
  ServiceCollection,
  ICredentialService,
  IOAuthService,
  ICodingPlanSubscriptionService,
  ISettingService,
  ISystemService,
  ISourceServerWorkspaceService,
  ISkillsService,
  ISkillSyncService,
  IMcpSyncService,
  IPluginSyncService,
  IPluginsService,
  IPluginManagementService,
  ICommandsService,
  IHooksService,
  ISubagentsService,
  IMemoryService,
  IOutputStyleService,
  ISettingsSyncService,
  type IServiceAccessor,
  type ServiceDescriptor,
} from "@quin/services";
import type { SourceServerConnectionState } from "@quin/shared";

/** 只有 online generation 可继续服务设置；updating 也可能已经 dispose 旧连接。 */
export function shouldDetachSourceSettingsAttachment(
  state: SourceServerConnectionState,
): boolean {
  return state !== "online";
}

/**
 * Source settings attachment 只暴露 skills/MCP/plugins/hooks/settings-sync 等远端配置面。
 *
 * 模型 Provider 设置永远绑定本地 Environment，远端 Provider 事实只经 Provisioning 单向下发，
 * 因此这里不注册 provider-settings / model-selection。
 *
 * 注：`IUserConfigSyncService`（子代理/命令/钩子的数据同步通道）尚未迁移，等数据同步服务层落地后补注册。
 */
export function createSourceSettingsServiceCollection(
  services: IServiceAccessor | ServiceCollection,
): ServiceCollection {
  const read = <T>(descriptor: ServiceDescriptor<T>, get: (accessor: IServiceAccessor) => T) =>
    services instanceof ServiceCollection ? services.get(descriptor) : get(services);
  const optional = <T>(
    descriptor: ServiceDescriptor<T>,
    get: (accessor: IServiceAccessor) => T | undefined,
  ): T | undefined => {
    try {
      return read(descriptor, get);
    } catch {
      // 远端 accessor 缺该服务时整块缺席，比注册 undefined 更早暴露给调用方。
      return undefined;
    }
  };

  const collection = new ServiceCollection()
    .register(
      ICredentialService,
      read(ICredentialService, (accessor) => accessor.credentialService),
    )
    .register(
      IOAuthService,
      read(IOAuthService, (accessor) => accessor.oauthService),
    )
    .register(
      ISettingService,
      read(ISettingService, (accessor) => accessor.settingService),
    )
    .register(
      ISystemService,
      read(ISystemService, (accessor) => accessor.systemService),
    )
    .register(
      ISkillsService,
      read(ISkillsService, (accessor) => accessor.skillsService),
    )
    .register(
      ISkillSyncService,
      read(ISkillSyncService, (accessor) => accessor.skillSyncService),
    )
    .register(
      IMcpSyncService,
      read(IMcpSyncService, (accessor) => accessor.mcpSyncService),
    )
    .register(
      IPluginSyncService,
      read(IPluginSyncService, (accessor) => accessor.pluginSyncService),
    )
    .register(
      IPluginsService,
      read(IPluginsService, (accessor) => accessor.pluginsService),
    )
    .register(
      IPluginManagementService,
      read(IPluginManagementService, (accessor) => accessor.pluginManagementService),
    )
    .register(
      ICommandsService,
      read(ICommandsService, (accessor) => accessor.commandsService),
    )
    .register(
      IHooksService,
      read(IHooksService, (accessor) => accessor.hooksService),
    )
    .register(
      ISubagentsService,
      read(ISubagentsService, (accessor) => accessor.subagentsService),
    )
    .register(
      IMemoryService,
      read(IMemoryService, (accessor) => accessor.memoryService),
    )
    .register(
      IOutputStyleService,
      read(IOutputStyleService, (accessor) => accessor.outputStyleService),
    );

  // 可选面：远端旧版本可能不提供，缺失时整块不注册（fail-closed）。
  const codingPlan = optional(
    ICodingPlanSubscriptionService,
    (accessor) => accessor.codingPlanSubscriptionService,
  );
  if (codingPlan) collection.register(ICodingPlanSubscriptionService, codingPlan);
  const workspaceIdentity = optional(
    ISourceServerWorkspaceService,
    (accessor) => accessor.sourceServerWorkspaceService,
  );
  if (workspaceIdentity) collection.register(ISourceServerWorkspaceService, workspaceIdentity);
  const settingsSync = optional(ISettingsSyncService, (accessor) => accessor.settingsSyncService);
  if (settingsSync) collection.register(ISettingsSyncService, settingsSync);

  return collection;
}
