import { describe, expect, it, vi } from "vitest";
import { createWindowHostAttachmentRegistry } from "../src/host/windowHostAttachmentRegistry.js";

/** 构造一个最小 port：只记录 close 监听，便于模拟物理连接断开。 */
function createPort() {
  let closeListener: (() => void) | null = null;
  return {
    port: {
      once(event: "close", listener: () => void) {
        if (event === "close") closeListener = listener;
      },
    },
    close() {
      closeListener?.();
    },
  };
}

function createRegistry() {
  const disposed: string[] = [];
  const registry = createWindowHostAttachmentRegistry<
    { name: string },
    ReturnType<typeof createPort>["port"]
  >({
    resolveScope: (scope) => ({
      services: { name: scope.kind },
      generation: 1,
    }),
    expose: ({ attachmentId }) => ({
      dispose: () => {
        disposed.push(attachmentId);
      },
    }),
  });
  return { registry, disposed };
}

describe("WindowHostAttachmentRegistry · source-settings", () => {
  it("手机（web-remote-replayable）不得挂源设备配置 attachment", () => {
    const { registry } = createRegistry();
    const { port } = createPort();

    expect(() =>
      registry.attach({
        requestId: "r1",
        attachmentId: "a1",
        clientMode: "web-remote-replayable",
        scope: { kind: "source-settings", sourceServerId: "server-1" },
        port,
      }),
    ).toThrow(/Source settings attachments are Desktop-only/);
    expect(registry.size()).toBe(0);
  });

  it("无法识别的来源同样不得挂源设备配置 attachment（fail-closed）", () => {
    const { registry } = createRegistry();
    const { port } = createPort();

    expect(() =>
      registry.attach({
        requestId: "r1",
        attachmentId: "a1",
        clientMode: "future-unknown-mode" as never,
        scope: { kind: "source-settings", sourceServerId: "server-1" },
        port,
      }),
    ).toThrow(/Source settings attachments are Desktop-only/);
    expect(registry.size()).toBe(0);
  });

  it("无法识别的 scope 种类在解析前就被拒绝（fail-closed）", () => {
    const { registry } = createRegistry();
    const { port } = createPort();

    expect(() =>
      registry.attach({
        requestId: "r1",
        attachmentId: "a1",
        clientMode: "desktop-continuous",
        // 模拟未来新增但未在本仓库审阅登记的 scope。
        scope: { kind: "config-remote" } as never,
        port,
      }),
    ).toThrow(/Unknown attachment scope/);
    expect(registry.size()).toBe(0);
  });

  it("手机仍可挂 remote scope（仅 source-settings 被挡）", () => {
    const { registry } = createRegistry();
    const { port } = createPort();

    registry.attach({
      requestId: "r1",
      attachmentId: "a1",
      clientMode: "web-remote-replayable",
      scope: {
        kind: "remote",
        remoteSessionId: "s1",
        workspacePath: "/w",
        workspaceIdentity: "id",
      },
      port,
    });

    expect(registry.size()).toBe(1);
  });

  it("桌面端可以挂源设备配置 attachment", () => {    const { registry } = createRegistry();
    const { port } = createPort();

    registry.attach({
      requestId: "r1",
      attachmentId: "a1",
      clientMode: "desktop-continuous",
      scope: { kind: "source-settings", sourceServerId: "server-1" },
      port,
    });

    expect(registry.size()).toBe(1);
    expect(registry.list()[0]?.scope).toEqual({
      kind: "source-settings",
      sourceServerId: "server-1",
    });
  });

  it("回收只影响指定设备，不误伤其它 attachment", () => {
    const { registry, disposed } = createRegistry();
    const first = createPort();
    const second = createPort();
    const other = createPort();

    registry.attach({
      requestId: "r1",
      attachmentId: "a1",
      clientMode: "desktop-continuous",
      scope: { kind: "source-settings", sourceServerId: "server-1" },
      port: first.port,
    });
    registry.attach({
      requestId: "r2",
      attachmentId: "a2",
      clientMode: "desktop-continuous",
      scope: { kind: "source-settings", sourceServerId: "server-1" },
      port: second.port,
    });
    registry.attach({
      requestId: "r3",
      attachmentId: "a3",
      clientMode: "desktop-continuous",
      scope: { kind: "source-settings", sourceServerId: "server-2" },
      port: other.port,
    });

    registry.detachSourceSettingsAttachments("server-1");

    expect(disposed.sort()).toEqual(["a1", "a2"]);
    expect(registry.list().map((item) => item.attachmentId)).toEqual(["a3"]);
  });

  it("物理连接关闭后自动回收对应 attachment", () => {
    const { registry, disposed } = createRegistry();
    const { port, close } = createPort();

    registry.attach({
      requestId: "r1",
      attachmentId: "a1",
      clientMode: "desktop-continuous",
      scope: { kind: "source-settings", sourceServerId: "server-1" },
      port,
    });
    close();

    expect(disposed).toEqual(["a1"]);
    expect(registry.size()).toBe(0);
  });
});

describe("WindowHostAttachmentRegistry · source-settings 与其它 scope 互不影响", () => {
  it("回收源设备配置不会动 local / remote attachment", () => {
    const { registry, disposed } = createRegistry();
    const local = createPort();
    const remote = createPort();

    registry.attach({
      requestId: "r1",
      attachmentId: "local-1",
      clientMode: "desktop-continuous",
      scope: { kind: "local" },
      port: local.port,
    });
    registry.attach({
      requestId: "r2",
      attachmentId: "remote-1",
      clientMode: "desktop-continuous",
      scope: {
        kind: "remote",
        remoteSessionId: "s1",
        workspacePath: "/w",
        workspaceIdentity: "id",
      },
      port: remote.port,
    });

    registry.detachSourceSettingsAttachments("server-1");

    expect(disposed).toEqual([]);
    expect(registry.size()).toBe(2);
  });
});
