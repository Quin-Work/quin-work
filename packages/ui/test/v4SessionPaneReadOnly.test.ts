// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ConversationSnapshot } from "@quin/shared/quin-protocol-v4";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { SessionPane } from "@/v4/SessionPane.js";
import type { ConversationShareSelectionDraft } from "@/store/conversationShareSelectionStore.js";
import type { ConversationRowRenderContext } from "@/v4/conversationRowContext.js";

const projectionState = vi.hoisted(() => ({
  current: null as {
    status: "live";
    snapshot: ConversationSnapshot;
    subscriptionId: string;
    lastError: string | null;
    optimisticCommands: readonly [];
    loadingOlder: boolean;
  } | null,
}));

const timelineState = vi.hoisted(() => ({
  apiRetry: null as ConversationSnapshot["control"]["apiRetry"],
  rowContext: null as unknown,
  backgroundScrollLocked: false,
  selectionActionsEnabled: null as boolean | null,
  scrollToQueryActionRef: null as { current: unknown } | null,
}));

// SSR 渲染不执行 effect，因此 zustand 的 getServerSnapshot（= 初始 state）看不到真实 store
// 的写入。这里直接替换 store，让测试能声明式地摆出任意 share draft。
const shareStoreState = vi.hoisted(() => ({
  draft: undefined as unknown,
}));

const sharePopoverState = vi.hoisted(() => ({
  open: null as boolean | null,
  publishing: null as boolean | null,
  selecting: null as boolean | null,
}));

vi.mock("@/store/conversationShareSelectionStore.js", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/store/conversationShareSelectionStore.js")>();
  const fakeState = () => ({
    drafts: shareStoreState.draft ? { "child-session": shareStoreState.draft } : {},
    // SessionPane 从 dockStates[sessionId] 读取发布中 dock 状态，
    // mock 缺这个字段会让 SSR selector 读 undefined[sessionId] 直接抛错。
    dockStates: {},
    openShare: vi.fn(),
    closeShare: vi.fn(),
    updateDockState: vi.fn(),
    beginSelectionEdit: vi.fn(),
    confirmSelectionEdit: vi.fn(),
    cancelSelectionEdit: vi.fn(),
    syncAvailableTurns: vi.fn(),
    togglePendingRow: vi.fn(),
    setAllPendingRowsSelected: vi.fn(),
    deselectProductTurn: vi.fn(),
    setAccessMode: vi.fn(),
  });
  // 只替换 hook 与 getState；派生 selector 保留真实实现，避免测试自证。
  const hook = (selector: (state: unknown) => unknown) => selector(fakeState());
  return {
    ...actual,
    useConversationShareSelectionStore: Object.assign(hook, { getState: fakeState }),
  };
});

// 浮窗内容走 Radix Portal，SSR 下不可渲染；接线测试只关心外部受控状态与选择面板。
vi.mock("@/conversation-share-interaction/ConversationSharePopover.js", async () => {
  const React = await import("react");
  return {
    ConversationSharePopover: ({
      open,
      publishing,
      selecting,
    }: {
      open: boolean;
      publishing: boolean;
      selecting: boolean;
    }) => {
      sharePopoverState.open = open;
      sharePopoverState.publishing = publishing;
      sharePopoverState.selecting = selecting;
      return React.createElement("div", { "data-testid": "mock-share-popover" });
    },
  };
});

vi.mock("@/v4/useConversationProjection.js", () => ({
  useConversationProjection: () => projectionState.current,
}));

vi.mock("@/v4/V4ConversationContext.js", () => ({
  useV4Conversation: () => ({
    attachmentPut: vi.fn(),
    layer: { acquire: vi.fn() },
    sendCommand: vi.fn(),
  }),
}));

vi.mock("@/store/StoreProvider.js", () => ({
  // 协作相关 hook 走可选 store：没有 StoreProvider 的宿主按未登录处理（fail-closed）。
  useOptionalQuinStore: () => null,
  useQuinStoreWithDefault: (_selector: unknown, fallback: unknown) => fallback,
}));

vi.mock("@/hooks/useSettingService.js", () => ({
  useSettings: () => ({
    error: null,
    loading: false,
    refresh: vi.fn(async () => {}),
    settings: { quinInteractionBehavior: "queue" },
    update: vi.fn(async () => {}),
  }),
}));

vi.mock("@/hooks/useServices.js", () => ({
  useOptionalServices: () => null,
  useServices: () => ({
    quinSessionService: {
      updateProviderRegistry: vi.fn(),
    },
    quinTaskService: {
      restartWorkspaceProcess: vi.fn(),
    },
  }),
}));

vi.mock("@/v4/composer/useDraftConfigControl.js", () => ({
  buildDraftCreateConfigPayload: () => ({}),
  useDraftConfigControl: () => ({
    modelSelectionRead: { state: { status: "loading" }, reload: vi.fn() },
    captureAcceptedModelSelection: () => vi.fn(),
    draftConfigRef: { current: {} },
    handleDraftSelectModel: vi.fn(),
    handleDraftSelectThought: vi.fn(),
    handleDraftSwitchMode: vi.fn(),
  }),
}));

vi.mock("@/v4/composer/useDraftSessionPrewarm.js", () => ({
  useDraftSessionPrewarm: () => ({
    binding: null,
  }),
}));

vi.mock("@/v4/ConversationComposer.js", async () => {
  const React = await import("react");
  return {
    ConversationComposer: () =>
      React.createElement("div", { "data-testid": "mock-composer" }, "composer"),
  };
});

vi.mock("@/v4/ConversationTimeline.js", async () => {
  const React = await import("react");
  return {
    ConversationTimeline: ({
      apiRetry,
      backgroundScrollLocked,
      bottomDock,
      rowContext,
      selectionActions,
      scrollToQueryActionRef,
    }: {
      apiRetry?: ConversationSnapshot["control"]["apiRetry"];
      backgroundScrollLocked?: boolean;
      bottomDock?: ReactNode;
      rowContext?: ConversationRowRenderContext;
      selectionActions?: { enabled: boolean };
      scrollToQueryActionRef?: { current: unknown };
    }) => {
      timelineState.apiRetry = apiRetry ?? null;
      timelineState.rowContext = rowContext ?? null;
      timelineState.backgroundScrollLocked = backgroundScrollLocked ?? false;
      timelineState.selectionActionsEnabled = selectionActions?.enabled ?? null;
      timelineState.scrollToQueryActionRef = scrollToQueryActionRef ?? null;
      return React.createElement("div", { "data-testid": "mock-timeline" }, bottomDock);
    },
  };
});

vi.mock("@/v4/ConversationHeader.js", async () => {
  const React = await import("react");
  return {
    ConversationHeader: () => React.createElement("div", { "data-testid": "mock-header" }),
  };
});

vi.mock("@/v4/ConversationStatusPanel.js", async () => {
  const React = await import("react");
  return {
    ComposerStatusRow: ({ children }: { children?: import("react").ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    ConversationStatusPanel: () => React.createElement("div", { "data-testid": "mock-status" }),
  };
});

vi.mock("@/v4/ConversationQueuePanel.js", async () => {
  const React = await import("react");
  return {
    ConversationQueuePanel: () => React.createElement("div", { "data-testid": "mock-queue" }),
  };
});

vi.mock("@/v4/V4InteractionDialogs.js", async () => {
  const React = await import("react");
  return {
    V4InteractionDialogs: () => React.createElement("div", { "data-testid": "mock-interactions" }),
  };
});

vi.mock("@/request-security-edition/V4ProviderRuntimeHeadersController.js", async () => {
  const React = await import("react");
  return {
    V4ProviderRuntimeHeadersController: () =>
      React.createElement("div", { "data-testid": "mock-runtime-headers" }),
  };
});

function makeSnapshot(
  lastError: ConversationSnapshot["control"]["lastError"] = null,
): ConversationSnapshot {
  return {
    availability: {
      fork: { allowed: true },
      compact: { allowed: true },
      queueEdit: { allowed: true },
      pauseGoal: { allowed: false, reasonCode: "noGoalToPause" },
      resumeGoal: { allowed: false, reasonCode: "noGoalToResume" },
      sendQueuedNow: { allowed: true },
      setFollowupMode: { allowed: true },
      switchModelConfig: { allowed: true },
    },
    backgroundWorks: [],
    config: { followupMode: "queue", model: "", provider: "", thought: "" },
    control: {
      activeWorks: [],
      apiRetry: null,
      canStop: false,
      lastError,
      phase: "completedSuccess",
      sessionEnded: true,
      stopState: "idle",
      stopTargetKind: "unknown",
    },
    goal: null,
    inputRouting: { mode: "startNow" },
    logEpoch: "epoch-1",
    meta: { title: "Subagent", titleSource: "generated" },
    pendingCommands: [],
    pendingInteractions: [],
    plan: null,
    protocolVersion: 1,
    queue: { autoDrain: true, items: [] },
    revision: 1,
    rows: { firstRowId: null, totalCount: 0, window: [] },
    seq: 1,
    sessionId: "child-session",
    usage: {
      contextWindow: null,
      cumulative: {
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        inputTokens: 0,
        outputTokens: 0,
      },
    },
  };
}

function renderReadOnlyPane({
  allowWorkspaceFileRewind = false,
  apiRetry = null,
  lastError = null,
  readOnly = true,
  workflowRuns,
  sharedContextImport,
}: {
  allowWorkspaceFileRewind?: boolean;
  apiRetry?: ConversationSnapshot["control"]["apiRetry"];
  lastError?: ConversationSnapshot["control"]["lastError"];
  readOnly?: boolean;
  workflowRuns?: ConversationSnapshot["workflowRuns"];
  sharedContextImport?: ConversationSnapshot["sharedContextImport"];
} = {}): string {
  const snapshot = makeSnapshot(lastError);
  snapshot.control.apiRetry = apiRetry;
  if (workflowRuns) snapshot.workflowRuns = workflowRuns;
  snapshot.sharedContextImport = sharedContextImport;
  projectionState.current = {
    lastError: null,
    loadingOlder: false,
    optimisticCommands: [],
    snapshot,
    status: "live",
    subscriptionId: "sub-1",
  };

  return renderToStaticMarkup(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(SessionPane, {
        allowWorkspaceFileRewind,
        paneId: "pane-1",
        readOnly,
        sessionId: "child-session",
        workspacePath: "/workspace",
        ...(readOnly ? {} : { onOpenWorkflowRun: () => {} }),
      }),
    ),
  );
}

describe("SessionPane read-only mode", () => {
  afterEach(() => {
    timelineState.apiRetry = null;
    timelineState.rowContext = null;
  });

  it("renders subagent child panes without composer or queue input affordances", () => {
    const html = renderReadOnlyPane();

    expect(html).toContain('data-testid="mock-timeline"');
    expect(html).not.toContain('data-testid="mock-composer"');
    expect(html).not.toContain('data-testid="mock-queue"');
    expect(timelineState.rowContext).toMatchObject({
      previewFileRewind: undefined,
      applyFileRewind: undefined,
    });
  });

  it("把 child snapshot 的 provider retry 传入只读时间线", () => {
    const apiRetry = {
      attempt: 2,
      maxAttempts: 6,
      nextRetryAt: 1_700_000_001_000,
      reasonCode: "fault.provider.requestFailed",
    };

    const html = renderReadOnlyPane({ apiRetry });

    expect(html).not.toContain('data-testid="mock-composer"');
    expect(timelineState.apiRetry).toEqual(apiRetry);
  });

  it("can expose workspace file rewind without making the child conversation editable", () => {
    const html = renderReadOnlyPane({ allowWorkspaceFileRewind: true });

    expect(html).not.toContain('data-testid="mock-composer"');
    expect(html).not.toContain('data-testid="mock-queue"');
    expect(timelineState.rowContext).toMatchObject({
      previewFileRewind: expect.any(Function),
      applyFileRewind: expect.any(Function),
    });
  });

  it("shows the current child projection error without adding an editable composer", () => {
    const html = renderReadOnlyPane({
      lastError: {
        at: 1_700_000_000_000,
        code: "fault.provider.requestFailed",
        message: "Provider connection failed",
        recoverable: true,
        source: "provider",
      },
    });

    expect(html).toContain('data-testid="v4-subagent-readonly-error"');
    expect(html).toContain("Provider connection failed");
    expect(html).not.toContain('data-testid="mock-composer"');
  });

  // 浮岛已删除（docs/dynamic-workflow/presentation.md「Other places a run appears」item 1）：运行态迁进状态胶囊的
  // Workflows 分区，composer 上方不再有任何 workflow 浮层。原来这里是「只读缺席 / 主对话在场」
  // 两个方向的用例，现在**两个方向都断言无岛**——留一条正向用例才能钉住"删除是全局的"，
  // 只删掉在场那条会让主对话 pane 重新长出浮岛而没人发现。
  const runningWorkflowRuns = {
    revision: 1,
    runs: [
      {
        runId: "dwfrun-1",
        toolCallId: "tool-wf-1",
        status: "running" as const,
        usage: { spentTokens: 0, nodesUsed: 0 },
        actors: [],
        nodes: [],
        lastEventSequence: 1,
      },
    ],
  };

  it("read-only panes never float the workflow run island", () => {
    const html = renderReadOnlyPane({ workflowRuns: runningWorkflowRuns });

    expect(html).not.toContain('data-testid="workflow-run-island"');
  });

  it("primary conversation panes no longer float the workflow run island either", () => {
    const html = renderReadOnlyPane({ readOnly: false, workflowRuns: runningWorkflowRuns });

    expect(html).toContain('data-testid="mock-composer"');
    expect(html).not.toContain('data-testid="workflow-run-island"');
    expect(html).not.toContain("workflow-run-island-pill");
  });

  it("does not show the legacy imported-share notice in read-only panes", () => {
    const html = renderReadOnlyPane({
      sharedContextImport: { title: "筛选近一年收益前10%的偏股混合基金" },
    });

    expect(html).not.toContain('data-testid="conversation-share-import-notice"');
    expect(html).not.toContain("shared_context");
  });
});

/**
 * 这些用例守护 SessionPane 到分享浮窗 / 选择面板的接线。
 *
 * 断言落在 SessionPane 真正传给浮窗与 Timeline 的状态上：浮窗始终由 store 的 open 驱动，
 * 范围编辑用 pendingExcludedRowIds 表示，分享不再替换输入区或锁定背景滚动。
 */
describe("SessionPane 分享模式接线", () => {
  afterEach(() => {
    timelineState.apiRetry = null;
    timelineState.rowContext = null;
    timelineState.backgroundScrollLocked = false;
    timelineState.selectionActionsEnabled = null;
    timelineState.scrollToQueryActionRef = null;
    sharePopoverState.open = null;
    sharePopoverState.publishing = null;
    sharePopoverState.selecting = null;
    shareStoreState.draft = undefined;
  });

  const shareDraft = (
    overrides: Partial<ConversationShareSelectionDraft> = {},
  ): ConversationShareSelectionDraft => ({
    open: true,
    pendingExcludedRowIds: null,
    availableRowIds: [1],
    excludedRowIds: [],
    productTurnIdByRowId: { 1: "product-turn-1" },
    accessMode: "private",
    ...overrides,
  });

  const renderSharePane = (draft?: ConversationShareSelectionDraft): string => {
    shareStoreState.draft = draft;
    projectionState.current = {
      lastError: null,
      loadingOlder: false,
      optimisticCommands: [],
      snapshot: makeSnapshot(null),
      status: "live",
      subscriptionId: "sub-1",
    };
    return renderToStaticMarkup(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(SessionPane, {
          paneId: "pane-1",
          readOnly: false,
          sessionId: "child-session",
          workspacePath: "/workspace",
        }),
      ),
    );
  };

  it("分享打开时浮窗受控显示，输入区 dock 保持 chat 模式", () => {
    const html = renderSharePane(shareDraft());

    expect(sharePopoverState.open).toBe(true);
    expect(sharePopoverState.selecting).toBe(false);
    expect(sharePopoverState.publishing).toBe(false);
    expect(html).toContain('data-conversation-bottom-dock-mode="chat"');
  });

  it("范围编辑由 pendingExcludedRowIds 表示，并打开左侧选择面板", () => {
    const html = renderSharePane(shareDraft({ pendingExcludedRowIds: [] }));

    expect(sharePopoverState.selecting).toBe(true);
    expect(html).toContain('data-testid="conversation-share-selection-panel"');
    expect(html).toContain('data-testid="conversation-share-selection-header"');
  });

  it("分享浮窗不再锁定背景滚动，定位 action ref 始终可用", () => {
    renderSharePane(shareDraft({ pendingExcludedRowIds: [] }));
    expect(timelineState.backgroundScrollLocked).toBe(false);
    expect(timelineState.scrollToQueryActionRef).not.toBeNull();

    renderSharePane(undefined);
    expect(timelineState.backgroundScrollLocked).toBe(false);
  });

  it("分享打开期间禁用全局 message 工具条，关闭后恢复", () => {
    renderSharePane(shareDraft());
    expect(timelineState.selectionActionsEnabled).toBe(false);

    renderSharePane(undefined);
    expect(timelineState.selectionActionsEnabled).toBe(true);
  });
});
