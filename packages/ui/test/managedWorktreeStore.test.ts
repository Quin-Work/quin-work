// 受管 worktree 的草稿态与交接（docs/git/worktree.md §3.2、§3.3）：
// 开关每次新建草稿重置；查看创建记录时进入草稿态；交接只由属于该会话的事件清除。
import { describe, expect, it } from "vitest";
import type { ManagedWorktreeCreation } from "@quin/shared";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";

const WS = "/work/worktree-store-test";

const CREATION: ManagedWorktreeCreation = {
  id: "creation-1",
  projectId: "project-1",
  workspacePath: WS,
  kind: "new-task",
  phase: "starting-session",
  output: "",
  promptText: "do the thing",
  createdAt: 1,
};

function workspace() {
  return useQuinSessionStore.getState().getWorkspaceState(WS);
}

describe("managed worktree store", () => {
  it("开关写入所选起点，关闭时整条清空", () => {
    const store = useQuinSessionStore.getState();
    store.setDraftWorktree(WS, { ref: "origin/main" });
    expect(workspace().draftWorktree).toEqual({ ref: "origin/main" });
    store.setDraftWorktree(WS, { ref: null });
    expect(workspace().draftWorktree).toEqual({ ref: null });
    store.setDraftWorktree(WS, null);
    expect(workspace().draftWorktree).toBeNull();
  });

  it("新建草稿重置开关与正在查看的创建记录", () => {
    const store = useQuinSessionStore.getState();
    store.setDraftWorktree(WS, { ref: "main" });
    store.viewWorktreeCreation(WS, "creation-1");
    expect(workspace().draftWorktreeCreationId).toBe("creation-1");

    store.startDraft(WS);
    expect(workspace().draftWorktree).toBeNull();
    expect(workspace().draftWorktreeCreationId).toBeNull();
  });

  it("查看创建记录时进入草稿态并关掉 worktree 开关", () => {
    const store = useQuinSessionStore.getState();
    store.setActiveTaskId(WS, "task-1");
    store.setDraftWorktree(WS, { ref: "main" });

    store.viewWorktreeCreation(WS, "creation-1");
    expect(workspace().activeTaskId).toBeNull();
    expect(workspace().draftWorktree).toBeNull();
    expect(workspace().draftWorktreeCreationId).toBe("creation-1");

    // 传 null 只清展示位，不改动其他草稿状态。
    store.viewWorktreeCreation(WS, null);
    expect(workspace().draftWorktreeCreationId).toBeNull();
  });

  it("交接只由属于该会话的结束事件清除", () => {
    const store = useQuinSessionStore.getState();
    store.beginWorktreeHandoff(WS, { sessionId: "session-1", creation: CREATION });
    expect(workspace().worktreeHandoff?.sessionId).toBe("session-1");

    // 别的会话到达内容事件：不清，避免把正在展示的交接提前拿掉。
    store.finishWorktreeHandoff(WS, "session-2");
    expect(workspace().worktreeHandoff?.sessionId).toBe("session-1");

    store.finishWorktreeHandoff(WS, "session-1");
    expect(workspace().worktreeHandoff).toBeNull();
  });
});
