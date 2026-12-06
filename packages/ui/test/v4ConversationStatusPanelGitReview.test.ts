/** @vitest-environment jsdom */

import { createElement, type ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GitRepositorySummary } from "@quin/shared";

// jsdom 没有 ResizeObserver；胶囊标题的溢出测量需要它。
class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
vi.stubGlobal("ResizeObserver", ResizeObserverStub);

vi.mock("@/ControlHintTooltip.js", () => ({
  ControlHintTooltip: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@/GitActionMenu.js", () => ({
  GitActionMenu: () => createElement("div", { "data-testid": "mock-git-action-menu" }),
}));

vi.mock("@/GitBranchSwitcher.js", () => ({
  GitBranchSwitcher: () => createElement("div", { "data-testid": "mock-git-branch-switcher" }),
  HostedGitBranchSwitcher: () =>
    createElement("div", { "data-testid": "mock-hosted-git-branch-switcher" }),
  GitBranchActionsHost: ({ children }: { children: ReactNode }) => createElement("div", null, children),
}));

vi.mock("@/components/ui/dropdown-menu.js", () => ({
  DropdownMenu: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  DropdownMenuContent: ({ children }: { children: ReactNode }) =>
    createElement("div", null, children),
  DropdownMenuRadioGroup: ({ children }: { children: ReactNode }) =>
    createElement("div", null, children),
  DropdownMenuRadioItem: ({ children }: { children: ReactNode }) =>
    createElement("div", null, children),
  DropdownMenuTrigger: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@/components/ui/collapsible.js", () => ({
  Collapsible: ({ children, ...props }: { children: ReactNode }) =>
    createElement("div", props, children),
  CollapsibleTrigger: ({ children }: { children: ReactNode }) => children,
  CollapsibleContent: ({ children }: { children: ReactNode }) =>
    createElement("div", null, children),
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: ({ id }: { id: string }) => id,
    },
    locale: "zh-CN",
  }),
}));

const repositorySummary: GitRepositorySummary = {
  workspacePath: "/repo",
  repoRoot: "/repo",
  workspaceInRepoPath: "",
  autoRefreshWatchPaths: [],
  branchName: "main",
  trackingBranchName: "origin/main",
  headRefType: "branch",
  ahead: 0,
  behind: 0,
  isDirty: true,
  isGitAvailable: true,
  isRepository: true,
};

afterEach(() => {
  cleanup();
});

describe("ConversationStatusPanel Git review entry", () => {
  it("opens the preferred worktree source when Changes is clicked", async () => {
    const onOpenGitReview = vi.fn();
    const { ConversationStatusPanel } = await import("@/v4/ConversationStatusPanel.js");

    const { container } = render(
      createElement(ConversationStatusPanel, {
        workspacePath: "/repo",
        gitSummary: repositorySummary,
        gitDirtyFileCount: 1,
        gitWorktreeReviewSourceId: "staged",
        gitWorktreeChangeSummary: { added: 12, removed: 3 },
        onRefreshGit: vi.fn(),
        onOpenGitReview,
      }),
    );

    // 3.15 起 Git 入口在胶囊展开后的详情里。
    fireEvent.click(container.querySelector<HTMLElement>('[data-status-capsule="git"]')!);
    fireEvent.click(screen.getByTestId("status-git-view-all"));

    expect(onOpenGitReview).toHaveBeenCalledOnce();
    expect(onOpenGitReview).toHaveBeenCalledWith("staged");
  });
});
