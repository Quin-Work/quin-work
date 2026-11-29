import { describe, expect, it } from "vitest";
import { isRemoteConversationWorkspace } from "@/conversation-workspace-target/purpose.js";

/**
 * 远端无项目聊天（workspacePurpose = "conversation" 且来自某台设备）
 * 只保留历史数据，不进入 Command Center 的会话搜索与「最近任务」候选。
 */
describe("isRemoteConversationWorkspace", () => {
  it("无项目 + 远端会话/设备身份时为真", () => {
    expect(
      isRemoteConversationWorkspace({
        workspacePurpose: "conversation",
        remoteSessionId: "session-1",
      }),
    ).toBe(true);
    expect(
      isRemoteConversationWorkspace({
        workspacePurpose: "conversation",
        workspaceIdentity: "authority:/home/user",
      }),
    ).toBe(true);
    expect(
      isRemoteConversationWorkspace({
        workspacePurpose: "conversation",
        remoteTarget: { kind: "server", serverUrl: "http://127.0.0.1:1" },
      }),
    ).toBe(true);
    expect(isRemoteConversationWorkspace({ workspacePurpose: "conversation", kind: "remote" })).toBe(
      true,
    );
  });

  it("本机无项目聊天为假：仍应出现在候选里", () => {
    expect(isRemoteConversationWorkspace({ workspacePurpose: "conversation" })).toBe(false);
    // 空白 identity 不是设备身份（旧记录会把空串写进来）。
    expect(
      isRemoteConversationWorkspace({ workspacePurpose: "conversation", workspaceIdentity: "   " }),
    ).toBe(false);
    expect(isRemoteConversationWorkspace({ workspacePurpose: "conversation", kind: "workspace" })).toBe(
      false,
    );
  });

  it("项目工作区即便是远端也为假", () => {
    expect(
      isRemoteConversationWorkspace({
        workspacePurpose: "project",
        workspaceIdentity: "authority:/repo",
        remoteSessionId: "session-1",
      }),
    ).toBe(false);
    // 缺省 purpose 按项目处理，与 tab 的默认归属一致。
    expect(
      isRemoteConversationWorkspace({ workspaceIdentity: "authority:/repo" }),
    ).toBe(false);
  });
});
