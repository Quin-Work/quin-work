import { describe, expect, it } from "vitest";
import type { QuinPluginInfo } from "@quin/shared";
import {
  resolveWorkspacePluginTrustCanDecide,
  resolveWorkspacePluginTrustView,
} from "../src/settings/workspacePluginTrustView.js";

/**
 * 项目目录插件信任态的界面投影。
 *
 * 这一层与 MCP 信任（`workspaceMcpTrustView`）同口径：手机远控页只展示状态、不给决定权。
 * 信任写入会解锁项目声明里的 Hook / MCP / 技能 / 命令，远端代为批准等于权限提升。
 */

const digest = "b".repeat(64);

function plugin(overrides: Partial<QuinPluginInfo> = {}): Pick<QuinPluginInfo, "workspaceTrust"> {
  return {
    workspaceTrust: {
      state: "pending",
      pluginRoot: ".quin/plugins/lint",
      declarationDigest: digest,
    },
    ...overrides,
  };
}

describe("resolveWorkspacePluginTrustView", () => {
  it("待信任的声明在桌面侧给出信任入口", () => {
    expect(resolveWorkspacePluginTrustView(plugin())).toEqual({
      state: "pending",
      copyId: "settings.plugins.workspaceTrust.pending",
      canDecide: true,
    });
  });

  it("手机远控页只展示：同一状态换成桌面端指引，且不给决定权", () => {
    const view = resolveWorkspacePluginTrustView(plugin(), {
      isWebRemoteControl: true,
    });
    expect(view.state).toBe("pending");
    expect(view.copyId).toBe("settings.plugins.workspaceTrust.pendingRemote");
    expect(view.canDecide).toBe(false);
  });

  it("已信任的声明两边都是 trusted，手机仍然不给撤销入口", () => {
    const trusted = plugin({
      workspaceTrust: {
        state: "trusted",
        pluginRoot: ".quin/plugins/lint",
        declarationDigest: digest,
      },
    });
    expect(resolveWorkspacePluginTrustView(trusted)).toEqual({
      state: "trusted",
      canDecide: true,
    });
    expect(resolveWorkspacePluginTrustView(trusted, { isWebRemoteControl: true })).toEqual({
      state: "trusted",
      canDecide: false,
    });
  });

  it("用户安装的插件没有项目声明：不显示信任状态也不给入口", () => {
    expect(resolveWorkspacePluginTrustView({ workspaceTrust: undefined })).toEqual({
      state: "not_declared",
      canDecide: false,
    });
  });
});

describe("resolveWorkspacePluginTrustCanDecide", () => {
  it("缺省（桌面本地窗口）可以决定", () => {
    expect(resolveWorkspacePluginTrustCanDecide()).toBe(true);
  });

  it("手机远控页恒为 false，与单项视图一致", () => {
    expect(resolveWorkspacePluginTrustCanDecide({ isWebRemoteControl: true })).toBe(false);
  });
});
