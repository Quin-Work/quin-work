import { describe, expect, it } from "vitest";
import {
  ServiceCollection,
  ICredentialService,
  IOAuthService,
  ISettingService,
  ISystemService,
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
  IProviderSettingsService,
  IModelSelectionService,
} from "@quin/services";
import { ServiceChannels } from "@quin/shared";
import {
  createSourceSettingsServiceCollection,
  shouldDetachSourceSettingsAttachment,
} from "../src/host/sourceSettingsServiceCollection.js";

/** 远端连接暴露的完整配置面；每个 descriptor 一个空桩。 */
function createRemoteConfigServices(options?: { withSettingsSync?: boolean }) {
  const stub = () => ({});
  const collection = new ServiceCollection()
    .register(ICredentialService, stub() as never)
    .register(IOAuthService, stub() as never)
    .register(ISettingService, stub() as never)
    .register(ISystemService, stub() as never)
    .register(ISkillsService, stub() as never)
    .register(ISkillSyncService, stub() as never)
    .register(IMcpSyncService, stub() as never)
    .register(IPluginSyncService, stub() as never)
    .register(IPluginsService, stub() as never)
    .register(IPluginManagementService, stub() as never)
    .register(ICommandsService, stub() as never)
    .register(IHooksService, stub() as never)
    .register(ISubagentsService, stub() as never)
    .register(IMemoryService, stub() as never)
    .register(IOutputStyleService, stub() as never);
  if (options?.withSettingsSync !== false) {
    collection.register(ISettingsSyncService, stub() as never);
  }
  return collection;
}

/** 记录暴露了哪些 channel：ServiceCollection 不提供枚举，用假的 channel server 观测。 */
function exposedChannels(collection: ServiceCollection): string[] {
  const channels: string[] = [];
  collection.exposeOnChannelServer({
    registerChannel(name: string) {
      channels.push(name);
    },
  } as never);
  return channels.sort();
}

describe("sourceSettingsServiceCollection", () => {
  it("只暴露远端配置面，不含模型 Provider 设置", () => {
    const collection = createSourceSettingsServiceCollection(createRemoteConfigServices());

    const channels = exposedChannels(collection);
    expect(channels).toContain(ServiceChannels.Skills);
    expect(channels).toContain(ServiceChannels.McpSync);
    expect(channels).toContain(ServiceChannels.SettingsSync);
    expect(channels).not.toContain(ServiceChannels.ProviderSettings);
    expect(channels).not.toContain(ServiceChannels.ModelSelection);
  });

  it("远端缺 settings-sync 时整块不注册，而不是注册 undefined", () => {
    const collection = createSourceSettingsServiceCollection(
      createRemoteConfigServices({ withSettingsSync: false }),
    );
    expect(exposedChannels(collection)).not.toContain(ServiceChannels.SettingsSync);
  });

  it("非 online 连接状态一律回收配置 attachment", () => {
    expect(shouldDetachSourceSettingsAttachment("online")).toBe(false);
    for (const state of [
      "offline",
      "bootstrapping",
      "updating",
      "retrying",
      "failed",
      "identity-change-pending",
    ] as const) {
      expect(shouldDetachSourceSettingsAttachment(state)).toBe(true);
    }
  });

  it("从 accessor 读取时跳过缺席的可选服务", () => {
    const accessor = {
      credentialService: {},
      oauthService: {},
      settingService: {},
      systemService: {},
      skillsService: {},
      skillSyncService: {},
      mcpSyncService: {},
      pluginSyncService: {},
      pluginsService: {},
      pluginManagementService: {},
      commandsService: {},
      hooksService: {},
      subagentsService: {},
      memoryService: {},
      outputStyleService: {},
      // 可选面全部缺席
    };
    const collection = createSourceSettingsServiceCollection(accessor as never);
    const channels = exposedChannels(collection);
    expect(channels).toContain(ServiceChannels.Skills);
    expect(channels).not.toContain(ServiceChannels.CodingPlanSubscription);
    expect(channels).not.toContain(ServiceChannels.SettingsSync);
  });
});

describe("provider settings 不走远端配置面", () => {
  it("即使来源集合里有 ProviderSettings 也不会被带出来", () => {
    const services = createRemoteConfigServices().register(
      IProviderSettingsService,
      {} as never,
    );
    services.register(IModelSelectionService, {} as never);
    const channels = exposedChannels(createSourceSettingsServiceCollection(services));
    expect(channels).not.toContain(ServiceChannels.ProviderSettings);
    expect(channels).not.toContain(ServiceChannels.ModelSelection);
  });
});
