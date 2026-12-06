// @vitest-environment jsdom

// worktree 管理弹窗（docs/git/worktree.md §3.10）：列表来自 Host，
// 创建中的行不给删除入口，任务入口把点击回传给侧栏导航。
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IManagedWorktreeService, IPlatformService } from "@quin/shared";
import { PlatformProvider } from "@/hooks/usePlatform.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ManagedWorktreesDialog } from "@/project-sidebar/ManagedWorktreesDialog.js";
import { SidebarTooltipProvider } from "@/project-sidebar/SidebarTooltip.js";

const listWorktrees = vi.fn();

vi.mock("@/project-sidebar/useManagedWorktrees.js", async () => {
  const actual = await vi.importActual<
    typeof import("../src/project-sidebar/useManagedWorktrees.js")
  >("@/project-sidebar/useManagedWorktrees.js");
  return {
    ...actual,
    useManagedWorktreeService: () =>
      ({ listWorktrees } as unknown as IManagedWorktreeService),
  };
});

function platform(): IPlatformService {
  return {
    getInstalledEditors: vi.fn(async () => []),
    openInEditor: vi.fn(async () => ({ success: true })),
  } as unknown as IPlatformService;
}

function entry(overrides: Record<string, unknown>) {
  return {
    path: "/data/.quin/worktrees/0a1f/repo",
    bucket: "0a1f",
    sourceRoot: "/work/repo",
    head: "9e6d2f72d4",
    branchName: "main",
    state: "ok",
    dirty: false,
    creating: false,
    tasks: [],
    ...overrides,
  };
}

/** 弹窗在侧栏里就要靠这层 tooltip 边界；portal 不改 React 上下文，按真实结构包起来。 */
function withProviders(node: ReactElement) {
  return createElement(
    QuinIntlProvider,
    { initialLocale: "zh-CN" },
    createElement(
      SidebarTooltipProvider,
      null,
      createElement(PlatformProvider, { platform: platform() }, node),
    ),
  );
}

function renderDialog(onSelectTask?: (task: { workspacePath: string; taskId: string }) => void) {
  return render(
    withProviders(
      createElement(ManagedWorktreesDialog, {
        projectId: "project-1",
        projectName: "Demo",
        open: true,
        onOpenChange: () => {},
        onSelectTask,
      }),
    ),
  );
}

describe("ManagedWorktreesDialog", () => {
  beforeEach(() => {
    // 弹窗走 portal 挂在 body 上：不清掉上一条用例的残留，查询会命中已卸载的节点。
    cleanup();
    listWorktrees.mockReset();
  });

  it("按源仓库分组列出 worktree，创建中的行不给删除入口", async () => {
    listWorktrees.mockResolvedValue({
      groups: [
        {
          sourceRoot: "/work/repo",
          worktrees: [
            entry({ bucket: "0a1f" }),
            entry({ path: "/data/.quin/worktrees/7c3d/repo", bucket: "7c3d", creating: true }),
            entry({
              path: "/data/.quin/worktrees/9e2b/repo",
              bucket: "9e2b",
              dirty: true,
              tasks: [{ taskId: "t1", workspacePath: "/work/repo", title: "任务一", archived: false }],
            }),
          ],
        },
      ],
    });

    renderDialog();
    // 弹窗内容走 portal，挂在 document.body 下。
    await waitFor(() => expect(document.body.textContent).toContain("repo · 0a1f"));

    expect(document.body.textContent).toContain("repo · 7c3d");
    expect(document.body.textContent).toContain("repo · 9e2b");
    // 三条里只有两条可删：创建中的那条不渲染删除按钮。
    expect(document.querySelectorAll('[aria-label="删除 worktree"]')).toHaveLength(2);
    // 有任务的行提供任务入口，有改动与目录缺失各自有徽标。
    expect(document.body.textContent).toContain("打开任务");
    expect(document.body.textContent).toContain("有改动");
    expect(document.querySelectorAll('[data-testid="managed-worktree-row"]')).toHaveLength(3);
  });

  it("点任务入口回传 workspace 与任务 id，并关闭弹窗", async () => {
    const onSelectTask = vi.fn();
    const onOpenChange = vi.fn();
    listWorktrees.mockResolvedValue({
      groups: [
        {
          sourceRoot: "/work/repo",
          worktrees: [
            entry({
              tasks: [{ taskId: "t1", workspacePath: "/work/repo", title: "任务一", archived: false }],
            }),
          ],
        },
      ],
    });

    render(
      withProviders(
        createElement(ManagedWorktreesDialog, {
          projectId: "project-1",
          projectName: "Demo",
          open: true,
          onOpenChange,
          onSelectTask,
        }),
      ),
    );
    const openTask = await waitFor(() => {
      const button = document.querySelector('[data-testid="managed-worktree-open-task"]');
      expect(button).not.toBeNull();
      return button as HTMLElement;
    });
    fireEvent.click(openTask);

    expect(onSelectTask).toHaveBeenCalledWith({
      workspacePath: "/work/repo",
      taskId: "t1",
      workspaceIdentity: undefined,
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("目录缺失的行只提供移除记录，不再给删除入口", async () => {
    listWorktrees.mockResolvedValue({
      groups: [
        {
          sourceRoot: "/work/repo",
          worktrees: [
            entry({
              state: "missing",
              head: null,
              branchName: null,
              dirty: null,
            }),
          ],
        },
      ],
    });

    renderDialog();
    await waitFor(() => expect(document.body.textContent).toContain("目录缺失"));

    expect(document.body.textContent).toContain("移除记录");
    expect(document.querySelector('[data-testid="managed-worktree-delete"]')).toBeNull();
  });
});
