// 文件浏览搬进右侧面板后，tab 的打开/多开/关闭语义钉在这里。
// 关键约束：同一个 workspace 连续打开两次必须是 **两个** tab（多标签页是这个入口的全部价值），
// 因此 id 必须是每次新铸的，而不是按 workspaceKey 去重。
import { describe, expect, it } from "vitest";
import {
  closeSidePaneTab,
  getActiveSidePaneTab,
  getVisibleSidePaneTabs,
  openWorkspaceFileTreeSidePane,
  stampSidePaneTabsOwnership,
  type WorkspaceFileTreeSidePaneTab,
} from "../src/lib/workspaceSidePane.js";

const WORKSPACE = "/work/repo";

function openRepo(
  current: ReturnType<typeof openWorkspaceFileTreeSidePane> | null,
  overrides: Partial<WorkspaceFileTreeSidePaneTab> = {},
) {
  return openWorkspaceFileTreeSidePane(current, {
    workspacePath: WORKSPACE,
    workspaceName: "repo",
    ...overrides,
  });
}

describe("workspace-file-tree side pane tab", () => {
  it("appends a new tab for every open, including the same workspace twice", () => {
    const first = openRepo(null);
    const second = openRepo(first);

    expect(first.tabs).toHaveLength(1);
    expect(second.tabs).toHaveLength(2);
    const ids = second.tabs.map((tab) => tab.id);
    expect(new Set(ids).size).toBe(2);
    // 最后打开的那个成为活动 tab。
    expect(second.activeTabId).toBe(ids[1]);
    expect(second.tabs.every((tab) => tab.type === "workspace-file-tree")).toBe(true);
    expect(second.tabs.every((tab) => tab.workspacePath === WORKSPACE)).toBe(true);
  });

  it("freezes the browsing target (reveal path, remote identity, temp directory) on the tab", () => {
    const state = openRepo(null, {
      workspaceIdentity: "ssh://host/work/repo",
      workspaceRemoteSessionId: "remote-1",
      revealPath: "/work/repo/src/index.ts",
      temporaryExternalDirectory: true,
    });

    expect(state.tabs[0]).toMatchObject({
      type: "workspace-file-tree",
      workspacePath: WORKSPACE,
      workspaceName: "repo",
      workspaceIdentity: "ssh://host/work/repo",
      workspaceRemoteSessionId: "remote-1",
      revealPath: "/work/repo/src/index.ts",
      temporaryExternalDirectory: true,
      title: "repo",
    });
  });

  it("falls back to the directory leaf as title when the caller has no workspace name", () => {
    const state = openWorkspaceFileTreeSidePane(null, { workspacePath: WORKSPACE });
    expect((state.tabs[0] as WorkspaceFileTreeSidePaneTab).title).toBe("repo");
  });

  it("closing one tab keeps the sibling file tree tab and moves the active tab", () => {
    const opened = openRepo(openRepo(null));
    const [firstTab, secondTab] = opened.tabs;

    const closed = closeSidePaneTab(opened, firstTab!.id);
    expect(closed?.tabs.map((tab) => tab.id)).toEqual([secondTab!.id]);
    expect(closed?.activeTabId).toBe(secondTab!.id);

    // 最后一个关闭后整块面板状态归零（与其它 tab 类型一致）。
    expect(closeSidePaneTab(closed, secondTab!.id)).toBeNull();
  });

  it("is scoped to the workspace/owner frozen at open time", () => {
    const opened = openRepo(openRepo(null));
    const stamped = stampSidePaneTabsOwnership(opened, {
      ownerTaskId: "task-a",
      workspaceKey: WORKSPACE,
    });

    expect(stamped?.tabs).toHaveLength(2);
    expect(getActiveSidePaneTab(stamped)?.type).toBe("workspace-file-tree");
    // 面板按 scope 过滤可见 tab（workspaceKey + ownerTaskId），所以这里传 tabs 数组。
    const visibleInScope = (workspaceKey: string, ownerTaskId: string | null) =>
      getVisibleSidePaneTabs(stamped!.tabs, { workspaceKey, ownerTaskId });
    expect(visibleInScope(WORKSPACE, "task-a")).toHaveLength(2);
    // 别的 workspace 看不到；别的对话也看不到（不是 workspace 全局 tab）。
    expect(visibleInScope("/other", "task-a")).toHaveLength(0);
    expect(visibleInScope(WORKSPACE, "task-b")).toHaveLength(0);
  });
});
