import { describe, expect, it } from "vitest";
import type { QuinMcpServer } from "@quin/shared";
import { resolveWorkspaceMcpTrustView } from "../src/settings/workspaceMcpTrustView.js";

/**
 * 工作区 MCP 信任态的界面投影。
 *
 * 这一层决定「手机远控页看到什么」：`untrusted` 必须保持为明确状态（不能塌成「未知」），
 * 文案在桌面与手机各说各的落点——桌面能就地批准，手机只能看到「去桌面端批准」。
 */

const digest = "a".repeat(64);

function server(overrides: Partial<QuinMcpServer> = {}): Pick<QuinMcpServer, "scope" | "workspaceTrust"> {
  return {
    scope: "workspace",
    workspaceTrust: {
      declarationDigest: digest,
      sourcePaths: ["/ws/.quin/config.json"],
      display: "[]",
      trusted: false,
      configuredEnabled: true,
      transport: "stdio",
    },
    ...overrides,
  };
}

describe("resolveWorkspaceMcpTrustView", () => {
  it("未授权声明保持 untrusted 并给出桌面端可批准的文案", () => {
    expect(resolveWorkspaceMcpTrustView(server())).toEqual({
      state: "untrusted",
      copyId: "settings.mcp.trust.pending",
      canDecide: true,
    });
  });

  it("手机远控页只展示：同一状态换成桌面端指引，且不给决定权", () => {
    const view = resolveWorkspaceMcpTrustView(server(), { isWebRemoteControl: true });
    expect(view.state).toBe("untrusted");
    expect(view.copyId).toBe("settings.mcp.trust.pendingRemote");
    expect(view.canDecide).toBe(false);
  });

  it("已授权的摘要两边都是 trusted，手机仍然不给撤销入口", () => {
    const trusted = server({
      workspaceTrust: { ...server().workspaceTrust!, trusted: true },
    });
    expect(resolveWorkspaceMcpTrustView(trusted)).toMatchObject({
      state: "trusted",
      copyId: "settings.mcp.trust.trusted",
      canDecide: true,
    });
    expect(resolveWorkspaceMcpTrustView(trusted, { isWebRemoteControl: true })).toMatchObject({
      state: "trusted",
      copyId: "settings.mcp.trust.trusted",
      canDecide: false,
    });
  });

  it("用户级 MCP 没有工作区声明：不显示信任状态也不给入口", () => {
    const userServer = server({ scope: "user", workspaceTrust: undefined });
    expect(resolveWorkspaceMcpTrustView(userServer)).toEqual({
      state: "not_declared",
      canDecide: false,
    });
  });
});
