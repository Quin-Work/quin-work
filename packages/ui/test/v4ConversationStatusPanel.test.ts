// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import type { GitRepositorySummary, QuinSessionRunningSubagent } from "@quin/shared";
import type {
  BackgroundWorkSummary,
  GoalState,
  PlanState,
  WorkflowRunState,
} from "@quin/shared/quin-protocol-v4";

/**
 * 会话状态胶囊（3.15）：面板不再占用消息列右侧，而是渲染成输入框上方的胶囊行。
 * 这里守的是胶囊契约——有哪些胶囊、计数/次要信息从哪来、展开后的行与控制入口如何接线。
 */

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", ResizeObserverStub);

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: (descriptor: { id: string }, values?: Record<string, string>) => {
        const durationUnits: Record<string, string> = {
          "chat.summaryPanel.duration.hours": "小时",
          "chat.summaryPanel.duration.minutes": "分",
          "chat.summaryPanel.duration.seconds": "秒",
        };
        return (
          durationUnits[descriptor.id] ??
          (values ? `${descriptor.id} ${Object.values(values).join("/")}` : descriptor.id)
        );
      },
    },
    locale: "zh-CN",
  }),
}));

vi.mock("@/ControlHintTooltip.js", () => ({
  ControlHintTooltip: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@/GitActionMenu.js", () => ({
  GitActionMenu: () => createElement("div", { "data-testid": "mock-git-action-menu" }),
}));

vi.mock("@/GitBranchSwitcher.js", () => ({
  GitBranchSwitcher: (props: Record<string, unknown>) =>
    createElement("div", { "data-testid": "mock-git-branch-switcher", ...props }),
  HostedGitBranchSwitcher: (props: Record<string, unknown>) =>
    createElement("div", { "data-testid": "mock-hosted-git-branch-switcher", ...props }),
  GitBranchActionsHost: ({ children }: { children: ReactNode }) =>
    createElement("div", null, children),
}));

// 胶囊内容默认展开，静态渲染才能验证行与控制入口；真实 Popover 只在点击后挂载。
vi.mock("@/components/ui/popover.js", () => ({
  // 点击胶囊触发按钮即展开：StatusCapsule 自己按 open 条件渲染内容，mock 只需把点击变成 onOpenChange(true)。
  Popover: ({ children, onOpenChange }: { children: ReactNode; onOpenChange?: (open: boolean) => void }) =>
    createElement("div", { onClick: () => onOpenChange?.(true) }, children),
  PopoverTrigger: ({ children }: { children: ReactNode }) => children,
  PopoverContent: ({ children, ...props }: { children: ReactNode; [key: string]: unknown }) =>
    createElement("div", { "data-slot": "popover-content", ...props }, children),
}));

function gitSummary(overrides: Partial<GitRepositorySummary> = {}): GitRepositorySummary {
  return {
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
    ...overrides,
  };
}

function goalState(overrides: Partial<GoalState> = {}): GoalState {
  return {
    targetId: "goal-1",
    objective: "修好状态胶囊",
    summaryTitle: null,
    timeUsedSeconds: 0,
    activeRunStartedAtMs: null,
    status: "active",
    iteration: 1,
    verifications: [],
    iterations: [],
    ...overrides,
  };
}

function planState(overrides: Partial<PlanState> = {}): PlanState {
  return {
    updatedAt: 1_700_000_000_000,
    items: [
      { id: "1", content: "盘点旧面板", status: "completed" },
      { id: "2", content: "复刻胶囊", status: "inProgress" },
    ],
    ...overrides,
  };
}

function runningSubagent(
  overrides: Partial<QuinSessionRunningSubagent> = {},
): QuinSessionRunningSubagent {
  return {
    childSessionId: "child-session",
    subagentType: "Explore",
    title: "探索渲染逻辑",
    status: "running",
    startedAt: Date.now() - 8_000,
    ...overrides,
  };
}

function subagentWork(overrides: Partial<BackgroundWorkSummary> = {}): BackgroundWorkSummary {
  return {
    workId: "work-agent",
    kind: "subagent",
    title: "探索渲染逻辑",
    status: "running",
    startedAt: Date.now() - 8_000,
    anchorRowId: null,
    childSessionId: "child-session",
    ...overrides,
  };
}

function workflowRun(overrides: Partial<WorkflowRunState> = {}): WorkflowRunState {
  return {
    runId: "dwfrun-1",
    toolCallId: "tool-wf-1",
    status: "running",
    usage: { spentTokens: 0, nodesUsed: 0 },
    actors: [],
    nodes: [],
    lastEventSequence: 1,
    ...overrides,
  };
}

async function renderPanel(props: Record<string, unknown> = {}) {
  const { ConversationStatusPanel } = await import("@/v4/ConversationStatusPanel.js");
  return renderToStaticMarkup(
    createElement(ConversationStatusPanel, {
      workspacePath: "/repo",
      ...props,
    }),
  );
}

async function mountPanel(props: Record<string, unknown> = {}) {
  const { ConversationStatusPanel } = await import("@/v4/ConversationStatusPanel.js");
  return render(createElement(ConversationStatusPanel, { workspacePath: "/repo", ...props }));
}

describe("ConversationStatusPanel 胶囊", () => {
  it("没有任何状态时不渲染任何胶囊", async () => {
    await expect(renderPanel()).resolves.toBe("");
  });

  it("Git 胶囊显示变更文件数与增删行，展开后保留分支切换入口", async () => {
    const props = {
      gitSummary: gitSummary(),
      gitDirtyFileCount: 2,
      gitWorktreeChangeSummary: { added: 12, removed: 3 },
      onRefreshGit: vi.fn(),
      onOpenGitReview: vi.fn(),
    };
    const html = await renderPanel(props);
    expect(html).toContain('data-status-capsule="git"');
    expect(html).toContain("chat.capsule.files");
    expect(html).toContain("+12");
    expect(html).toContain("−3");

    const view = await mountPanel(props);
    act(() => view.container.querySelector<HTMLElement>('[data-status-capsule="git"]')?.click());
    expect(view.getByTestId("status-git-view-all")).toBeTruthy();
    expect(view.getByTestId("mock-hosted-git-branch-switcher")).toBeTruthy();
  });

  it("Todo 胶囊用运行态文案与完成比例", async () => {
    const html = await renderPanel({ plan: planState() });

    expect(html).toContain('data-status-capsule="todo"');
    expect(html).toContain("chat.capsule.todo.running");
    expect(html).toContain("1/2");
  });

  it("Goal 胶囊把标题放在主文案", async () => {
    const html = await renderPanel({ goal: goalState() });

    expect(html).toContain('data-status-capsule="goal"');
    expect(html).toContain("修好状态胶囊");
  });

  it("活动胶囊把三个运行分区计数写在触发按钮上", async () => {
    const html = await renderPanel({
      backgroundWorks: [subagentWork()],
      runningSubagents: [runningSubagent()],
      workflowRuns: [workflowRun()],
    });

    expect(html).toContain('data-status-capsule="activity"');
    expect(html).toContain('data-background-subagent-count="1"');
    expect(html).toContain('data-background-workflow-count="1"');
    expect(html).toContain("chat.capsule.activity.running");
  });

  it("运行中的 Agent 行按 controlWorkId 提供停止入口", async () => {
    const onCancelBackgroundWork = vi.fn();
    const view = await mountPanel({
      backgroundWorks: [subagentWork()],
      runningSubagents: [runningSubagent()],
      onCancelBackgroundWork,
    });

    act(() => view.container.querySelector<HTMLElement>('[data-status-capsule="activity"]')?.click());
    const row = view.container.querySelector('[data-child-session-id="child-session"]');
    expect(row?.getAttribute("data-work-id")).toBe("work-agent");
    const stop = view.getByTestId("v4-background-work-cancel-work-agent");
    act(() => stop.click());

    expect(onCancelBackgroundWork).toHaveBeenCalledWith("work-agent");
  });

  it("目录投影滞后时用唯一 childSessionId 补回停止资格", async () => {
    const view = await mountPanel({
      backgroundWorks: [subagentWork()],
      runningSubagents: [],
    });

    act(() => view.container.querySelector<HTMLElement>('[data-status-capsule="activity"]')?.click());
    expect(view.container.querySelector('[data-child-session-id="child-session"]')).not.toBeNull();
    expect(view.getByTestId("v4-background-work-cancel-work-agent")).toBeTruthy();
  });

  it("有已结束历史时提供子代理目录入口", async () => {
    const onOpenSubagentDirectory = vi.fn();
    const view = await mountPanel({
      parentSessionId: "session-1",
      rootSessionId: "session-1",
      endedSubagentCount: 3,
      activitySummaryDismissed: {
        at: Date.now(),
        workIds: [],
        subagentIds: ["ended-1"],
        workflowRunIds: [],
      },
      endedSubagents: [
        {
          childSessionId: "ended-1",
          subagentType: "Explore",
          title: "已完成的探索",
          status: "success",
        },
      ],
      onOpenSubagentDirectory,
    });

    act(() => view.container.querySelector<HTMLElement>('[data-status-capsule="activity"]')?.click());
    act(() => view.getByTestId("activity-subagent-directory").click());
    expect(onOpenSubagentDirectory).toHaveBeenCalledWith({
      parentSessionId: "session-1",
      rootSessionId: "session-1",
    });
  });

  it("工作流 run 行沿用同一份打开意图", async () => {
    const view = await mountPanel({
      backgroundWorks: [
        {
          workId: "dwfrun-1",
          kind: "workflow",
          title: "发布前检查",
          status: "running",
          startedAt: Date.now() - 3_000,
          anchorRowId: null,
        },
      ],
      workflowRuns: [workflowRun()],
      onOpenWorkflowRun: vi.fn(),
    });

    act(() => view.container.querySelector<HTMLElement>('[data-status-capsule="activity"]')?.click());
    const trigger = view.container.querySelector('[data-activity-id="workflow:dwfrun-1"]');
    expect(trigger).not.toBeNull();
  });

  it("ComposerStatusRow 把胶囊行包进输入框上方的共享容器", async () => {
    const { ComposerStatusRow } = await import("@/v4/ConversationStatusPanel.js");
    const html = renderToStaticMarkup(
      createElement(ComposerStatusRow, null, createElement("span", null, "capsules")),
    );

    expect(html).toContain('data-testid="composer-status-row"');
    expect(html).toContain("capsules");
  });
});
