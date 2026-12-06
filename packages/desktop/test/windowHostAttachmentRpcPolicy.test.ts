import { describe, expect, it, vi } from "vitest";
import { ServiceChannels } from "@quin/shared";
import {
  ServiceCollection,
  createServiceDescriptor,
  type IHooksService,
  type IMcpSyncService,
  type IPluginManagementService,
  type IQuinAgentService,
} from "@quin/services";
import {
  resolveWindowHostServiceExposurePolicy,
  scopeHooksServiceForMobile,
  scopeMcpSyncServiceForMobile,
  scopePluginManagementServiceForMobile,
  scopeQuinAgentServiceForMobile,
  exposeWindowHostAttachmentServices,
} from "../src/host/windowHostAttachmentRpcPolicy.js";

/** 构造只记录注册动作的 channel server 桩 */
function createChannelServer() {
  const registered: string[] = [];
  return {
    registered,
    server: {
      registerChannel(name: string) {
        registered.push(name);
      },
    } as unknown as Parameters<typeof exposeWindowHostAttachmentServices>[0]["server"],
  };
}

/** 构造最小可用的 MCP 同步服务桩 */
function createMcpSyncStub(): IMcpSyncService {
  return {
    loadMcpFromUserDirectory: vi.fn(async () => ({}) as never),
    listWorkspaceMcpServerStatuses: vi.fn(async () => ({}) as never),
    saveMcpToUserDirectory: vi.fn(async () => undefined),
    listLocalUserMcpCandidates: vi.fn(async () => ({}) as never),
    listRemoteUserMcpStatuses: vi.fn(async () => ({}) as never),
    exportMcpServers: vi.fn(async () => ({}) as never),
    checkRemoteUserMcpWriteAccess: vi.fn(async () => ({}) as never),
    importMcpServers: vi.fn(async () => ({}) as never),
  };
}

/** 构造只覆盖本次判定相关方法的插件管理服务桩 */
function createPluginManagementStub(): IPluginManagementService & {
  describePlugin: ReturnType<typeof vi.fn>;
  listPlugins: ReturnType<typeof vi.fn>;
  setPluginHookTrust: ReturnType<typeof vi.fn>;
  setWorkspacePluginTrust: ReturnType<typeof vi.fn>;
} {
  return {
    describePlugin: vi.fn(async () => ({}) as never),
    listPlugins: vi.fn(async () => ({ plugins: [], diagnostics: [] })),
    setPluginHookTrust: vi.fn(async () => ({
      plugin: {} as never,
      trusted: true,
      hooks: [],
    })),
    setWorkspacePluginTrust: vi.fn(async () => ({ accepted: true })),
  } as unknown as IPluginManagementService & {
    describePlugin: ReturnType<typeof vi.fn>;
    listPlugins: ReturnType<typeof vi.fn>;
    setPluginHookTrust: ReturnType<typeof vi.fn>;
    setWorkspacePluginTrust: ReturnType<typeof vi.fn>;
  };
}

/** 构造只覆盖本次判定相关方法的 hooks 服务桩 */
type HooksStub = IHooksService & {
  grantWorkspaceHookTrust: ReturnType<typeof vi.fn>;
  loadHooks: ReturnType<typeof vi.fn>;
};

function createHooksStub(): HooksStub {
  return {
    loadHooks: vi.fn(async () => ({ hooks: [], hooksEnabled: true })),
    saveHooks: vi.fn(async () => undefined),
    grantWorkspaceHookTrust: vi.fn(async () => ({ accepted: true })),
  } as unknown as HooksStub;
}

/** 构造只覆盖本次判定相关方法的 Agent 服务桩 */
type QuinAgentStub = IQuinAgentService & {
  createSession: ReturnType<typeof vi.fn>;
  listMcpServerStatuses: ReturnType<typeof vi.fn>;
  setWorkspaceMcpTrust: ReturnType<typeof vi.fn>;
  setWorkspacePluginTrust: ReturnType<typeof vi.fn>;
  setPluginHookTrust: ReturnType<typeof vi.fn>;
  grantWorkspaceHookTrust: ReturnType<typeof vi.fn>;
};

function createQuinAgentStub(): QuinAgentStub {
  return {
    createSession: vi.fn(async () => ({}) as never),
    listMcpServerStatuses: vi.fn(async () => ({ servers: [] }) as never),
    setWorkspaceMcpTrust: vi.fn(async () => ({ accepted: true })),
    setWorkspacePluginTrust: vi.fn(async () => ({ accepted: true })),
    setPluginHookTrust: vi.fn(async () => ({ accepted: true })),
    grantWorkspaceHookTrust: vi.fn(async () => ({ accepted: true })),
  } as unknown as QuinAgentStub;
}

/** 抓取 exposeWindowHostAttachmentServices 实际交给 channel server 的 overrides */
function captureExposure(
  clientMode: "desktop-continuous" | "web-remote-replayable",
  pluginManagement: IPluginManagementService,
  hooks?: IHooksService,
  quinAgent?: IQuinAgentService,
): {
  overridesInput: ReadonlyMap<string, unknown>;
  overrides?: ReadonlyMap<string, unknown>;
} {
  const overridesInput = new Map<string, unknown>([
    [ServiceChannels.PluginManagement, pluginManagement],
  ]);
  if (hooks) overridesInput.set(ServiceChannels.Hooks, hooks);
  if (quinAgent) overridesInput.set(ServiceChannels.QuinAgent, quinAgent);
  const captured: {
    overridesInput: ReadonlyMap<string, unknown>;
    overrides?: ReadonlyMap<string, unknown>;
  } = { overridesInput };
  const services = {
    getOptional: () => undefined,
    exposeOnChannelServer: (_server: unknown, overrides?: ReadonlyMap<string, unknown>): void => {
      captured.overrides = overrides;
    },
  } as unknown as ServiceCollection;

  exposeWindowHostAttachmentServices({
    server: createChannelServer().server,
    services,
    clientMode,
    overrides: overridesInput,
  });
  return captured;
}

describe("windowHostAttachmentRpcPolicy", () => {
  describe("resolveWindowHostServiceExposurePolicy", () => {
    it("桌面 attachment 不施加策略", () => {
      expect(resolveWindowHostServiceExposurePolicy("desktop-continuous")).toBeUndefined();
    });

    it("手机 attachment 必须是显式白名单", () => {
      const policy = resolveWindowHostServiceExposurePolicy("web-remote-replayable");
      expect(policy).toBeDefined();
      expect(policy?.allowedChannels.has(ServiceChannels.Terminal)).toBe(true);
      expect(policy?.allowedChannels.has(ServiceChannels.Skills)).toBe(true);
      expect(policy?.allowedChannels.has(ServiceChannels.McpSync)).toBe(true);
    });

    it("同步类与设备管理类频道不进手机白名单", () => {
      const policy = resolveWindowHostServiceExposurePolicy("web-remote-replayable");
      for (const channel of [
        ServiceChannels.SkillSync,
        ServiceChannels.PluginSync,
        ServiceChannels.SourceServerManagement,
        ServiceChannels.ProviderProvisioningTarget,
        ServiceChannels.PluginUiBridge,
      ]) {
        expect(policy?.allowedChannels.has(channel)).toBe(false);
      }
    });

    it("无法识别的来源默认收敛到手机白名单（fail-closed）", () => {
      // 模拟运行期飘进来、schema 尚未审阅的来源值：不能因此获得完整服务面。
      const policy = resolveWindowHostServiceExposurePolicy("future-unknown-mode" as never);
      expect(policy).toBeDefined();
      expect(policy?.allowedChannels.has(ServiceChannels.Terminal)).toBe(true);
      expect(policy?.allowedChannels.has(ServiceChannels.SkillSync)).toBe(false);
      expect(policy?.allowedChannels.has(ServiceChannels.SourceServerManagement)).toBe(false);
    });
  });

  describe("exposeWindowHostAttachmentServices", () => {
    it("桌面模式暴露全部已注册频道", () => {
      const { server, registered } = createChannelServer();
      const services = new ServiceCollection()
        .register(createServiceDescriptor<{ ok(): void }>(ServiceChannels.Terminal), {
          ok() {},
        })
        .register(createServiceDescriptor<{ ok(): void }>(ServiceChannels.SkillSync), {
          ok() {},
        });

      exposeWindowHostAttachmentServices({
        server,
        services,
        clientMode: "desktop-continuous",
      });

      expect(registered.sort()).toEqual(
        [ServiceChannels.SkillSync, ServiceChannels.Terminal].sort(),
      );
    });

    it("手机模式跳过白名单外频道（fail-closed）", () => {
      const { server, registered } = createChannelServer();
      const services = new ServiceCollection()
        .register(createServiceDescriptor<{ ok(): void }>(ServiceChannels.Terminal), {
          ok() {},
        })
        .register(createServiceDescriptor<{ ok(): void }>(ServiceChannels.SkillSync), {
          ok() {},
        })
        .register(createServiceDescriptor<{ ok(): void }>(ServiceChannels.SourceServerManagement), {
          ok() {},
        });

      exposeWindowHostAttachmentServices({
        server,
        services,
        clientMode: "web-remote-replayable",
      });

      expect(registered).toEqual([ServiceChannels.Terminal]);
    });

    it("无法识别的来源不获得完整服务面（fail-closed）", () => {
      const { server, registered } = createChannelServer();
      const services = new ServiceCollection()
        .register(createServiceDescriptor<{ ok(): void }>(ServiceChannels.Terminal), {
          ok() {},
        })
        .register(createServiceDescriptor<{ ok(): void }>(ServiceChannels.SkillSync), {
          ok() {},
        });

      exposeWindowHostAttachmentServices({
        server,
        services,
        clientMode: "future-unknown-mode" as never,
      });

      // 与手机同等收敛：白名单外的 SkillSync 不暴露。
      expect(registered).toEqual([ServiceChannels.Terminal]);
    });

    it("手机模式下 MCP 频道仍暴露，但同步方法被代理拦截", async () => {
      const { server, registered } = createChannelServer();
      const mcpSync = createMcpSyncStub();
      const services = new ServiceCollection().register(
        createServiceDescriptor<IMcpSyncService>(ServiceChannels.McpSync),
        mcpSync,
      );

      exposeWindowHostAttachmentServices({
        server,
        services,
        clientMode: "web-remote-replayable",
      });

      expect(registered).toEqual([ServiceChannels.McpSync]);
    });
  });

  describe("scopeMcpSyncServiceForMobile", () => {
    it("放行 MCP 设置页的配置方法", async () => {
      const stub = createMcpSyncStub();
      const scoped = scopeMcpSyncServiceForMobile(stub);

      await scoped.loadMcpFromUserDirectory({});
      await scoped.saveMcpToUserDirectory({} as never);
      await scoped.listWorkspaceMcpServerStatuses({ workspacePath: "/tmp/ws" });

      expect(stub.loadMcpFromUserDirectory).toHaveBeenCalledTimes(1);
      expect(stub.saveMcpToUserDirectory).toHaveBeenCalledTimes(1);
      expect(stub.listWorkspaceMcpServerStatuses).toHaveBeenCalledTimes(1);
    });

    it("拒绝同步方法并标记 feature_disabled", async () => {
      const scoped = scopeMcpSyncServiceForMobile(createMcpSyncStub());

      for (const call of [
        () => scoped.exportMcpServers({ serverIds: [] }),
        () => scoped.importMcpServers({} as never),
        () => scoped.listLocalUserMcpCandidates(),
        () => scoped.checkRemoteUserMcpWriteAccess(),
      ]) {
        await expect(call()).rejects.toMatchObject({
          kind: "feature_disabled",
        });
      }
    });

    it("thenable 探测与事件键不被伪装成方法", () => {
      const scoped = scopeMcpSyncServiceForMobile(createMcpSyncStub()) as unknown as Record<
        string,
        unknown
      >;

      expect(scoped.then).toBeUndefined();
      expect(scoped.onDynamicUpdate).toBeUndefined();
    });
  });

  describe("scopePluginManagementServiceForMobile", () => {
    it("拒绝信任项目目录插件，并给出可判别的原因码（远端只读）", async () => {
      const stub = createPluginManagementStub();
      const scoped = scopePluginManagementServiceForMobile(stub);

      const result = await scoped.setWorkspacePluginTrust({
        workspacePath: "/tmp/ws",
        pluginRoot: ".quin/plugins/lint",
        declarationDigest: "c".repeat(64),
        trusted: true,
      });

      expect(result).toEqual({
        accepted: false,
        reasonCode: "workspace_plugin_trust_remote_read_only",
      });
      // 关键是「没有落盘」：拒绝不能只是返回值，底层服务一次都不能被调用。
      expect(stub.setWorkspacePluginTrust).not.toHaveBeenCalled();
    });

    it("读取清单仍原样透传（远端只读不等于看不到）", async () => {
      const stub = createPluginManagementStub();
      const scoped = scopePluginManagementServiceForMobile(stub);

      await scoped.listPlugins({ workspacePath: "/tmp/ws" });

      expect(stub.listPlugins).toHaveBeenCalledTimes(1);
    });

    it("拒绝插件 Hook 信任写入：远端只读原因码，且底层一次都不被调用", async () => {
      const stub = createPluginManagementStub();
      const scoped = scopePluginManagementServiceForMobile(stub);

      const result = await scoped.setPluginHookTrust({
        workspacePath: "/tmp/ws",
        pluginId: "lint",
        trusted: true,
      });

      expect(result).toEqual({
        accepted: false,
        reasonCode: "workspace_hook_trust_remote_read_only",
      });
      // 授权写入没有落盘：拒绝必须是拦截，而不是「先写再报错」。
      expect(stub.setPluginHookTrust).not.toHaveBeenCalled();
    });

    it("Hook 读取仍原样透传（能看状态，只是不能授权）", async () => {
      const stub = createPluginManagementStub();
      const scoped = scopePluginManagementServiceForMobile(stub);

      await scoped.describePlugin({ workspacePath: "/tmp/ws", pluginId: "lint" });

      expect(stub.describePlugin).toHaveBeenCalledTimes(1);
    });

    it("thenable 探测不被伪装成方法", () => {
      const scoped = scopePluginManagementServiceForMobile(
        createPluginManagementStub(),
      ) as unknown as Record<string, unknown>;

      expect(scoped.then).toBeUndefined();
    });
  });

  describe("插件管理通道的 attachment 包装", () => {
    it("桌面 attachment 不做包装：本机窗口的信任写入照旧走真实实现", async () => {
      const stub = createPluginManagementStub();
      const captured = captureExposure("desktop-continuous", stub);

      // 同一个 overrides 对象原样透传，说明没有被换成远端只读代理。
      expect(captured.overrides).toBe(captured.overridesInput);

      // 桌面本地写入必须直达真实实现，不能被远端只读规则误伤。
      const exposed = captured.overrides?.get(
        ServiceChannels.PluginManagement,
      ) as IPluginManagementService;
      await exposed.setPluginHookTrust({
        workspacePath: "/tmp/ws",
        pluginId: "lint",
        trusted: true,
      });
      expect(stub.setPluginHookTrust).toHaveBeenCalledTimes(1);
    });

    it("手机 attachment 把信任写入换成只读代理，读方法保持可用", async () => {
      const stub = createPluginManagementStub();
      const captured = captureExposure("web-remote-replayable", stub);
      const exposed = captured.overrides?.get(
        ServiceChannels.PluginManagement,
      ) as IPluginManagementService;

      await expect(
        exposed.setWorkspacePluginTrust({
          workspacePath: "/tmp/ws",
          pluginRoot: ".quin/plugins/lint",
          declarationDigest: "c".repeat(64),
          trusted: false,
        }),
      ).resolves.toMatchObject({
        accepted: false,
        reasonCode: "workspace_plugin_trust_remote_read_only",
      });
      await expect(
        exposed.setPluginHookTrust({
          workspacePath: "/tmp/ws",
          pluginId: "lint",
          trusted: true,
        }),
      ).resolves.toMatchObject({
        accepted: false,
        reasonCode: "workspace_hook_trust_remote_read_only",
      });
      expect(stub.setWorkspacePluginTrust).not.toHaveBeenCalled();
      expect(stub.setPluginHookTrust).not.toHaveBeenCalled();

      await exposed.listPlugins({ workspacePath: "/tmp/ws" });
      expect(stub.listPlugins).toHaveBeenCalledTimes(1);
    });
  });

  describe("scopeHooksServiceForMobile", () => {
    it("拒绝工作区 Hook 预信任：远端只读原因码，且底层一次都不被调用", async () => {
      const stub = createHooksStub();
      const scoped = scopeHooksServiceForMobile(stub);

      const result = await scoped.grantWorkspaceHookTrust?.({
        workspacePath: "/tmp/ws",
        bundleDigest: "a".repeat(64),
        hookDeclarationDigest: "b".repeat(64),
      });

      expect(result).toEqual({
        accepted: false,
        reasonCode: "workspace_hook_trust_remote_read_only",
      });
      // 授权写入没有落盘：拒绝必须是拦截，而不是「先写再报错」。
      expect(stub.grantWorkspaceHookTrust).not.toHaveBeenCalled();
    });

    it("读取 Hook 与信任状态仍原样透传（能看状态，只是不能授权）", async () => {
      const stub = createHooksStub();
      const scoped = scopeHooksServiceForMobile(stub);

      await scoped.loadHooks({ workspacePath: "/tmp/ws" });
      await scoped.saveHooks({ workspacePath: "/tmp/ws", hooks: [] });

      expect(stub.loadHooks).toHaveBeenCalledTimes(1);
      expect(stub.saveHooks).toHaveBeenCalledTimes(1);
    });

    it("底层未实现预信任时不伪造该方法", () => {
      const scoped = scopeHooksServiceForMobile({
        loadHooks: vi.fn(async () => ({ hooks: [], hooksEnabled: true })),
        saveHooks: vi.fn(async () => undefined),
      });

      expect(scoped.grantWorkspaceHookTrust).toBeUndefined();
    });

    it("thenable 探测不被伪装成方法", () => {
      const scoped = scopeHooksServiceForMobile(createHooksStub()) as unknown as Record<
        string,
        unknown
      >;

      expect(scoped.then).toBeUndefined();
    });
  });

  describe("hooks 通道的 attachment 包装", () => {
    it("桌面 attachment 不做包装：本机窗口的预信任照旧走真实实现", async () => {
      const hooks = createHooksStub();
      const captured = captureExposure("desktop-continuous", createPluginManagementStub(), hooks);

      // 同一个 overrides 对象原样透传，说明没有被换成远端只读代理。
      expect(captured.overrides).toBe(captured.overridesInput);

      const exposed = captured.overrides?.get(ServiceChannels.Hooks) as IHooksService;
      await exposed.grantWorkspaceHookTrust?.({
        workspacePath: "/tmp/ws",
        bundleDigest: "a".repeat(64),
        hookDeclarationDigest: "b".repeat(64),
      });
      expect(hooks.grantWorkspaceHookTrust).toHaveBeenCalledTimes(1);
    });

    it("手机 attachment 把预信任换成只读代理，读方法保持可用", async () => {
      const hooks = createHooksStub();
      const captured = captureExposure("web-remote-replayable", createPluginManagementStub(), hooks);
      const exposed = captured.overrides?.get(ServiceChannels.Hooks) as IHooksService;

      await expect(
        exposed.grantWorkspaceHookTrust?.({
          workspacePath: "/tmp/ws",
          bundleDigest: "a".repeat(64),
          hookDeclarationDigest: "b".repeat(64),
        }),
      ).resolves.toMatchObject({
        accepted: false,
        reasonCode: "workspace_hook_trust_remote_read_only",
      });
      expect(hooks.grantWorkspaceHookTrust).not.toHaveBeenCalled();

      await exposed.loadHooks({ workspacePath: "/tmp/ws" });
      expect(hooks.loadHooks).toHaveBeenCalledTimes(1);
    });
  });

  describe("scopeQuinAgentServiceForMobile", () => {
    it("拒绝工作区 MCP 信任写入：远端只读原因码，且底层一次都不被调用", async () => {
      const stub = createQuinAgentStub();
      const scoped = scopeQuinAgentServiceForMobile(stub);

      const result = await scoped.setWorkspaceMcpTrust({
        workspacePath: "/tmp/ws",
        serverName: "fs",
        declarationDigest: "d".repeat(64),
        trusted: true,
      });

      expect(result).toEqual({
        accepted: false,
        reasonCode: "workspace_mcp_trust_remote_read_only",
      });
      // 授权写入没有落盘：拒绝必须是拦截，而不是「先写再报错」。
      expect(stub.setWorkspaceMcpTrust).not.toHaveBeenCalled();
    });

    it("撤销信任同样被拦截（不是只挡 trusted:true）", async () => {
      const stub = createQuinAgentStub();
      const scoped = scopeQuinAgentServiceForMobile(stub);

      await expect(
        scoped.setWorkspaceMcpTrust({
          workspacePath: "/tmp/ws",
          serverName: "fs",
          declarationDigest: "d".repeat(64),
          trusted: false,
        }),
      ).resolves.toMatchObject({
        accepted: false,
        reasonCode: "workspace_mcp_trust_remote_read_only",
      });
      expect(stub.setWorkspaceMcpTrust).not.toHaveBeenCalled();
    });

    // 三类信任授权在 Agent 通道上各有一份同名入口；只拦 PluginManagement / Hooks 通道
    // 会被这里原样绕过，所以这条用例钉住「四个写入方法在 Agent 通道也要被封」。
    it("Agent 通道上的其余三类信任写入同样被拦截（否则可绕过专属通道）", async () => {
      const stub = createQuinAgentStub();
      const scoped = scopeQuinAgentServiceForMobile(stub);
      const call = (method: keyof IQuinAgentService) =>
        (scoped[method] as unknown as (params: unknown) => Promise<unknown>)({});

      await expect(call("setWorkspacePluginTrust")).resolves.toMatchObject({
        accepted: false,
        reasonCode: "workspace_plugin_trust_remote_read_only",
      });
      expect(stub.setWorkspacePluginTrust).not.toHaveBeenCalled();
      await expect(call("setPluginHookTrust")).resolves.toMatchObject({
        accepted: false,
        reasonCode: "workspace_hook_trust_remote_read_only",
      });
      expect(stub.setPluginHookTrust).not.toHaveBeenCalled();
      await expect(call("grantWorkspaceHookTrust")).resolves.toMatchObject({
        accepted: false,
        reasonCode: "workspace_hook_trust_remote_read_only",
      });
      expect(stub.grantWorkspaceHookTrust).not.toHaveBeenCalled();
    });

    it("读状态与会话操作原样透传（远端只读不等于不能用）", async () => {
      const stub = createQuinAgentStub();
      const scoped = scopeQuinAgentServiceForMobile(stub);

      await scoped.listMcpServerStatuses({ workspacePath: "/tmp/ws" } as never);
      await scoped.createSession({ workspacePath: "/tmp/ws" } as never);

      expect(stub.listMcpServerStatuses).toHaveBeenCalledTimes(1);
      expect(stub.createSession).toHaveBeenCalledTimes(1);
    });

    it("thenable 探测不被伪装成方法", () => {
      const scoped = scopeQuinAgentServiceForMobile(createQuinAgentStub()) as unknown as Record<
        string,
        unknown
      >;

      expect(scoped.then).toBeUndefined();
    });
  });

  describe("Agent 通道的 attachment 包装", () => {
    it("桌面 attachment 不做包装：本机窗口的 MCP 信任写入照旧走真实实现", async () => {
      const quinAgent = createQuinAgentStub();
      const captured = captureExposure(
        "desktop-continuous",
        createPluginManagementStub(),
        undefined,
        quinAgent,
      );

      // 同一个 overrides 对象原样透传，说明没有被换成远端只读代理。
      expect(captured.overrides).toBe(captured.overridesInput);

      const exposed = captured.overrides?.get(ServiceChannels.QuinAgent) as IQuinAgentService;
      await exposed.setWorkspaceMcpTrust({
        workspacePath: "/tmp/ws",
        serverName: "fs",
        declarationDigest: "d".repeat(64),
        trusted: true,
      });
      expect(quinAgent.setWorkspaceMcpTrust).toHaveBeenCalledTimes(1);
    });

    it("手机 attachment 把 MCP 信任写入换成只读代理，其余方法透传", async () => {
      const quinAgent = createQuinAgentStub();
      const captured = captureExposure(
        "web-remote-replayable",
        createPluginManagementStub(),
        undefined,
        quinAgent,
      );
      const exposed = captured.overrides?.get(ServiceChannels.QuinAgent) as IQuinAgentService;

      await expect(
        exposed.setWorkspaceMcpTrust({
          workspacePath: "/tmp/ws",
          serverName: "fs",
          declarationDigest: "d".repeat(64),
          trusted: true,
        }),
      ).resolves.toMatchObject({
        accepted: false,
        reasonCode: "workspace_mcp_trust_remote_read_only",
      });
      expect(quinAgent.setWorkspaceMcpTrust).not.toHaveBeenCalled();

      await exposed.listMcpServerStatuses({ workspacePath: "/tmp/ws" } as never);
      expect(quinAgent.listMcpServerStatuses).toHaveBeenCalledTimes(1);
    });
  });
});
