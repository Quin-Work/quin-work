import { describe, expect, it, vi } from "vitest";
import { ServiceChannels } from "@quin/shared";
import {
  ServiceCollection,
  createServiceDescriptor,
  type IMcpSyncService,
} from "@quin/services";
import {
  resolveWindowHostServiceExposurePolicy,
  scopeMcpSyncServiceForMobile,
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
        .register(
          createServiceDescriptor<{ ok(): void }>(ServiceChannels.SourceServerManagement),
          { ok() {} },
        );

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
        await expect(call()).rejects.toMatchObject({ kind: "feature_disabled" });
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
});
