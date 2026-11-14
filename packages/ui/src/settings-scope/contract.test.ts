import { describe, expect, it } from "vitest";
import type { ConfigWorkspaceTarget } from "@/settings-scope/contract.js";
import {
  LOCAL_USER_SCOPE_KEY,
  buildSettingsScopeGroups,
  isPluginScopeWorkspaceConnected,
  isUserScopeKey,
  parseRemoteUserScopeKey,
  remoteUserScopeKey,
} from "@/settings-scope/domain/scope.js";

/**
 * 契约测试：Scope 的纯模型只负责「把设备/项目整理成菜单分组」和「解析 Scope key」，
 * 不读写配置、不发起连接。managed 模块必须自带本文件。
 */

function target(overrides: Partial<ConfigWorkspaceTarget> = {}): ConfigWorkspaceTarget {
  return {
    workspacePath: "/work/a",
    label: "a",
    availability: "available",
    ...overrides,
  };
}

const onlineDevice = { sourceServerId: "s1", name: "dev-1", online: true };
const offlineDevice = { sourceServerId: "s2", name: "dev-2", online: false };

describe("settings-scope 契约", () => {
  it("本机用户 key 保持旧值，远端用户 key 可逆", () => {
    expect(LOCAL_USER_SCOPE_KEY).toBe("user");
    expect(remoteUserScopeKey("s1")).toBe("source-user:s1");
    expect(parseRemoteUserScopeKey("source-user:s1")).toBe("s1");
    expect(parseRemoteUserScopeKey("user")).toBeNull();
    expect(isUserScopeKey("user")).toBe(true);
    expect(isUserScopeKey("source-user:s1")).toBe(true);
    expect(isUserScopeKey("/work/a")).toBe(false);
  });

  it("分组永远以本机组开头，离线设备整组不列出", () => {
    const groups = buildSettingsScopeGroups({
      targets: [],
      devices: [onlineDevice, offlineDevice],
      remoteUserAvailable: true,
    });

    expect(groups[0]?.device).toEqual({ kind: "local" });
    expect(groups[0]?.options).toEqual([{ key: LOCAL_USER_SCOPE_KEY, kind: "user" }]);
    expect(groups.some((group) => group.device.kind === "remote" && group.device.id === "s2")).toBe(
      false,
    );
  });

  it("在线设备的「用户」只在平台支持 source-settings attachment 时提供", () => {
    const withUser = buildSettingsScopeGroups({
      targets: [],
      devices: [onlineDevice],
      remoteUserAvailable: true,
    });
    const withoutUser = buildSettingsScopeGroups({
      targets: [],
      devices: [onlineDevice],
      remoteUserAvailable: false,
    });

    const remoteGroup = (groups: ReturnType<typeof buildSettingsScopeGroups>) =>
      groups.find((group) => group.device.kind === "remote");
    expect(remoteGroup(withUser)?.options.map((option) => option.key)).toEqual(["source-user:s1"]);
    expect(remoteGroup(withoutUser)).toBeUndefined();
  });

  it("项目按所属设备入组，本机项目留在本机组", () => {
    const groups = buildSettingsScopeGroups({
      targets: [
        target({ workspacePath: "/work/local" }),
        target({
          workspacePath: "/srv/app",
          workspaceIdentity: "remote:server:s1:/srv/app",
          remoteSessionId: "rs-1",
          remoteTarget: { kind: "ssh", host: "h", username: "u" },
        }),
      ],
      devices: [onlineDevice],
      remoteUserAvailable: true,
    });

    expect(groups[0]?.options.filter((option) => option.kind === "workspace")).toHaveLength(1);
    const remoteGroup = groups.find((group) => group.device.kind === "remote");
    expect(
      remoteGroup?.options
        .filter((option) => option.kind === "workspace")
        .map((option) => option.target?.workspacePath),
    ).toEqual(["/srv/app"]);
  });

  it("断连的远端项目不算可配置目标", () => {
    expect(
      isPluginScopeWorkspaceConnected(
        target({ remoteTarget: { kind: "ssh", host: "h", username: "u" } }),
      ),
    ).toBe(false);
    expect(isPluginScopeWorkspaceConnected(target({ configOnline: true, remoteSessionId: "rs" }))).toBe(
      true,
    );
    expect(isPluginScopeWorkspaceConnected(target({ availability: "unavailable-local-directory" }))).toBe(
      false,
    );
  });
});
