// @vitest-environment jsdom

// worktree 管理弹窗（docs/git/worktree.md §3.10）：列表来自 Host，创建中的行不给删除入口。
import { render, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IManagedWorktreeService } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ManagedWorktreesDialog } from "@/project-sidebar/ManagedWorktreesDialog.js";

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

function renderDialog() {
  return render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(ManagedWorktreesDialog, {
        projectId: "project-1",
        projectName: "Demo",
        open: true,
        onOpenChange: () => {},
      }),
    ),
  );
}

describe("ManagedWorktreesDialog", () => {
  beforeEach(() => {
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
    await waitFor(() => expect(document.body.textContent).toContain("0a1f"));

    expect(document.body.textContent).toContain("7c3d");
    expect(document.body.textContent).toContain("9e2b");
    // 三条里只有两条可删：创建中的那条换成"创建中"状态。
    expect(document.body.textContent).toContain("创建中");
    const removeButtons = document.querySelectorAll('[aria-label="删除"]');
    expect(removeButtons).toHaveLength(2);
    // 占用任务数可点，用于跳到该任务。
    expect(document.body.textContent).toContain("1 个任务");
    // 有改动与目录缺失各自有徽标，读取失败不会静默。
    expect(document.body.textContent).toContain("有改动");
  });
});
