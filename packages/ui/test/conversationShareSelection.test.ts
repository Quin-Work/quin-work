// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: ({ id }: { id: string }, values?: Record<string, string | number>) =>
        values ? `${id}:${JSON.stringify(values)}` : id,
    },
    locale: "zh-CN",
  }),
}));

// 面板里的定位按钮包在 ControlHintTooltip 里；这里只关心点击接线，避免依赖 TooltipProvider。
vi.mock("@/ControlHintTooltip.js", () => ({
  ControlHintTooltip: ({ children }: { children: unknown }) => children,
}));

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const READY_PREFLIGHT = {
  status: "ready" as const,
  revision: 1,
  logEpoch: "epoch",
  capabilitiesFingerprint: "caps",
  supportedArtifactTypes: [],
  turnResults: [],
  blockingIssues: [],
  skippableWarnings: [],
  deferredIssues: [],
};

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", ResizeObserverMock);
  // 确认按钮在未勾选披露时会读取 matchMedia 决定是否播放提示动画；motion 也会订阅它。
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      media: "",
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("conversation share selection store", () => {
  beforeEach(async () => {
    const { useConversationShareSelectionStore } =
      await import("@/store/conversationShareSelectionStore.js");
    useConversationShareSelectionStore.getState().resetForTests();
  });

  it("打开分享即默认全选，补齐历史时新候选仍默认选中", async () => {
    const {
      getConversationShareDraft,
      getConversationShareSelectedRowIds,
      useConversationShareSelectionStore,
    } = await import("@/store/conversationShareSelectionStore.js");
    const store = useConversationShareSelectionStore.getState();

    store.openShare("task-a");
    expect(getConversationShareDraft(useConversationShareSelectionStore.getState(), "task-a")).toMatchObject(
      { open: true, pendingExcludedRowIds: null, accessMode: "public_importable" },
    );
    store.syncAvailableTurns("task-a", [
      { rowId: 11, productTurnId: "turn-1" },
      { rowId: 22, productTurnId: "turn-2" },
    ]);
    store.beginSelectionEdit("task-a");
    store.togglePendingRow("task-a", 22);
    store.confirmSelectionEdit("task-a");
    store.syncAvailableTurns("task-a", [
      { rowId: 5, productTurnId: "turn-0" },
      { rowId: 11, productTurnId: "turn-1" },
      { rowId: 22, productTurnId: "turn-2" },
    ]);

    expect(
      getConversationShareSelectedRowIds(useConversationShareSelectionStore.getState(), "task-a"),
    ).toEqual([5, 11]);
  });

  it("按 productTurnId 整轮取消：同一轮的多条 query 一起移除，其他轮不受影响", async () => {
    const {
      getConversationShareSelectedProductTurnIds,
      getConversationShareSelectedRowIds,
      useConversationShareSelectionStore,
    } = await import("@/store/conversationShareSelectionStore.js");
    const store = useConversationShareSelectionStore.getState();

    store.openShare("task-a");
    // product-turn-1 含两条 steer query，UI 目录里是两项，但「取消该轮」必须整轮生效。
    store.syncAvailableTurns("task-a", [
      { rowId: 11, productTurnId: "product-turn-1" },
      { rowId: 12, productTurnId: "product-turn-1" },
      { rowId: 21, productTurnId: "product-turn-2" },
    ]);

    store.deselectProductTurn("task-a", "product-turn-1");

    let state = useConversationShareSelectionStore.getState();
    expect(getConversationShareSelectedRowIds(state, "task-a")).toEqual([21]);
    expect(getConversationShareSelectedProductTurnIds(state, "task-a")).toEqual(["product-turn-2"]);

    // 幂等：重复取消不改变状态，也不会把已排除的行再翻回来（toggle 语义的老 bug）。
    store.deselectProductTurn("task-a", "product-turn-1");
    state = useConversationShareSelectionStore.getState();
    expect(getConversationShareSelectedRowIds(state, "task-a")).toEqual([21]);
  });

  it("未处于范围编辑时 deselectProductTurn 只改已确认范围，不产生 pending 草稿", async () => {
    const {
      getConversationShareDraft,
      getConversationShareSelectedProductTurnIds,
      useConversationShareSelectionStore,
    } = await import("@/store/conversationShareSelectionStore.js");
    const store = useConversationShareSelectionStore.getState();

    store.openShare("task-a");
    store.syncAvailableTurns("task-a", [{ rowId: 11, productTurnId: "turn-1" }]);
    store.updateDockState("task-a", { disclosureAccepted: true });
    store.deselectProductTurn("task-a", "turn-1");

    const state = useConversationShareSelectionStore.getState();
    expect(getConversationShareDraft(state, "task-a").pendingExcludedRowIds).toBeNull();
    expect(getConversationShareSelectedProductTurnIds(state, "task-a")).toEqual([]);
    // 选择变化必须让披露确认失效，避免沿用旧确认。
    expect(state.dockStates["task-a"]?.disclosureAccepted).toBe(false);
  });

  it("编辑期间的问题详情与列表共用 pending 范围，取消不泄漏到已确认范围", async () => {
    const {
      getConversationShareDraft,
      getConversationShareSelectedProductTurnIds,
      useConversationShareSelectionStore,
    } = await import("@/store/conversationShareSelectionStore.js");
    const store = useConversationShareSelectionStore.getState();

    store.openShare("task-a");
    store.syncAvailableTurns("task-a", [
      { rowId: 11, productTurnId: "turn-1" },
      { rowId: 21, productTurnId: "turn-2" },
    ]);
    store.beginSelectionEdit("task-a");
    store.deselectProductTurn("task-a", "turn-1");

    let state = useConversationShareSelectionStore.getState();
    expect(getConversationShareDraft(state, "task-a").pendingExcludedRowIds).toEqual([11]);
    expect(getConversationShareSelectedProductTurnIds(state, "task-a")).toEqual([
      "turn-1",
      "turn-2",
    ]);
    expect(getConversationShareSelectedProductTurnIds(state, "task-a", "pending")).toEqual([
      "turn-2",
    ]);

    store.cancelSelectionEdit("task-a");
    state = useConversationShareSelectionStore.getState();
    expect(getConversationShareSelectedProductTurnIds(state, "task-a")).toEqual([
      "turn-1",
      "turn-2",
    ]);
  });

  it("批量全选/取消全选只作用于 pending，且确认前不改最终范围", async () => {
    const {
      getConversationShareSelectedRowIds,
      useConversationShareSelectionStore,
    } = await import("@/store/conversationShareSelectionStore.js");
    const store = useConversationShareSelectionStore.getState();

    store.openShare("task-a");
    store.syncAvailableTurns("task-a", [
      { rowId: 11, productTurnId: "turn-1" },
      { rowId: 22, productTurnId: "turn-2" },
      { rowId: 33, productTurnId: "turn-3" },
    ]);
    store.beginSelectionEdit("task-a");
    store.setAllPendingRowsSelected("task-a", false);
    expect(
      getConversationShareSelectedRowIds(useConversationShareSelectionStore.getState(), "task-a"),
    ).toEqual([11, 22, 33]);

    store.setAllPendingRowsSelected("task-a", true);
    store.confirmSelectionEdit("task-a");
    expect(
      getConversationShareSelectedRowIds(useConversationShareSelectionStore.getState(), "task-a"),
    ).toEqual([11, 22, 33]);
  });

  it("关闭与再次打开：在途发布期间拒绝关闭，成功后再打开会重置本轮结果", async () => {
    const { useConversationShareSelectionStore } =
      await import("@/store/conversationShareSelectionStore.js");
    const store = useConversationShareSelectionStore.getState();

    store.openShare("task-a");
    store.updateDockState("task-a", { publishing: true });
    store.closeShare("task-a");
    expect(useConversationShareSelectionStore.getState().drafts["task-a"]?.open).toBe(true);

    useConversationShareSelectionStore
      .getState()
      .updateDockState("task-a", { publishing: false, publishedShareUrl: "https://example.com/s" });
    useConversationShareSelectionStore.getState().closeShare("task-a");
    expect(useConversationShareSelectionStore.getState().drafts["task-a"]?.open).toBe(false);

    useConversationShareSelectionStore.getState().openShare("task-a");
    const state = useConversationShareSelectionStore.getState();
    expect(state.drafts["task-a"]?.open).toBe(true);
    expect(state.dockStates["task-a"]?.publishedShareUrl).toBeNull();
  });

  it("分享权限在打开期间保留，不同 session 的草稿互不覆盖", async () => {
    const { getConversationShareDraft, useConversationShareSelectionStore } =
      await import("@/store/conversationShareSelectionStore.js");
    const store = useConversationShareSelectionStore.getState();

    store.setAccessMode("task-a", "private");
    store.openShare("task-a");
    store.openShare("task-b");

    const state = useConversationShareSelectionStore.getState();
    expect(getConversationShareDraft(state, "task-a")).toMatchObject({
      open: true,
      accessMode: "private",
    });
    expect(getConversationShareDraft(state, "task-b")).toMatchObject({
      open: true,
      accessMode: "public_importable",
    });
  });
});

describe("ConversationShareSelectionPanel", () => {
  it("按会话容器和底部 dock 的实时位置计算面板最大高度", async () => {
    const {
      CONVERSATION_SHARE_SELECTION_PANEL_CENTER_Y_PROPERTY,
      CONVERSATION_SHARE_SELECTION_PANEL_MAX_HEIGHT_PROPERTY,
      resolveConversationShareSelectionPanelLayout,
      syncConversationShareSelectionPanelLayout,
    } = await import("@/v4/conversationShareSelectionPanelLayout.js");

    expect(
      resolveConversationShareSelectionPanelLayout({
        containerHeightPx: 891,
        dockStartPx: 647,
      }),
    ).toEqual({
      centerYPx: 327.5,
      maxHeightPx: 607,
      topPx: 24,
      bottomPx: 631,
    });
    expect(
      resolveConversationShareSelectionPanelLayout({
        containerHeightPx: 1200,
        dockStartPx: 1000,
      }),
    ).toEqual({
      centerYPx: 504,
      maxHeightPx: 960,
      topPx: 24,
      bottomPx: 984,
    });
    const expanded = resolveConversationShareSelectionPanelLayout({
      containerHeightPx: 1200,
      dockStartPx: 1000,
    });
    const shrunk = resolveConversationShareSelectionPanelLayout({
      containerHeightPx: 700,
      dockStartPx: 500,
    });
    expect(expanded.maxHeightPx).toBeGreaterThan(shrunk.maxHeightPx);
    expect(shrunk.bottomPx).toBeLessThanOrEqual(484);

    // 短视口/高 dock 下先回收顶部安全距，再保底最小高度，不允许压成零高度薄片。
    const collided = resolveConversationShareSelectionPanelLayout({
      containerHeightPx: 400,
      dockStartPx: 100,
    });
    expect(collided.topPx).toBe(0);
    expect(collided.maxHeightPx).toBe(120);

    // 容器本身比最小高度还矮时，面板仍必须留在容器内。
    const tiny = resolveConversationShareSelectionPanelLayout({
      containerHeightPx: 100,
      dockStartPx: 60,
    });
    expect(tiny.maxHeightPx).toBe(52);
    expect(tiny.bottomPx).toBeLessThanOrEqual(100);

    const container = document.createElement("div");
    const dock = document.createElement("div");
    vi.spyOn(container, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 53,
      left: 0,
      top: 53,
      right: 1241,
      bottom: 944,
      width: 1241,
      height: 891,
      toJSON: () => ({}),
    });
    vi.spyOn(dock, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 700,
      left: 0,
      top: 700,
      right: 1241,
      bottom: 944,
      width: 1241,
      height: 244,
      toJSON: () => ({}),
    });

    syncConversationShareSelectionPanelLayout(container, dock);

    expect(
      container.style.getPropertyValue(CONVERSATION_SHARE_SELECTION_PANEL_MAX_HEIGHT_PROPERTY),
    ).toBe("607px");
    expect(
      container.style.getPropertyValue(CONVERSATION_SHARE_SELECTION_PANEL_CENTER_Y_PROPERTY),
    ).toBe("327.5px");
  });

  it("把减半后的可见 thumb 映射到完整轨道", async () => {
    const { resolveConversationShareScrollbarIndicatorMetrics } =
      await import("@/v4/conversationShareScrollbarMetrics.js");
    const input = {
      trackSize: 400,
      viewportSize: 400,
      contentSize: 800,
    };

    expect(
      resolveConversationShareScrollbarIndicatorMetrics({ ...input, scrollOffset: 0 }),
    ).toEqual({ visible: true, size: 100, offset: 0 });
    expect(
      resolveConversationShareScrollbarIndicatorMetrics({ ...input, scrollOffset: 200 }),
    ).toEqual({ visible: true, size: 100, offset: 150 });
    expect(
      resolveConversationShareScrollbarIndicatorMetrics({ ...input, scrollOffset: 400 }),
    ).toEqual({ visible: true, size: 100, offset: 300 });
  });

  it("编辑态提供全选、逐项勾选、定位与确认/取消", async () => {
    const { ConversationShareSelectionPanel } =
      await import("@/v4/ConversationShareSelectionPanel.js");
    const onToggle = vi.fn();
    const onInspect = vi.fn();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const onSelectAllChange = vi.fn();
    const items = [
      {
        key: "turn-1:query:11",
        turnId: "turn-1",
        unitIndex: 0,
        rowId: 11,
        userPreview: "第一条用户问题",
        assistantPreview: "第一条回答摘要",
        assistantPreviewKind: "text" as const,
        isRunning: false,
      },
      {
        key: "turn-2:query:22",
        turnId: "turn-2",
        unitIndex: 1,
        rowId: 22,
        userPreview: "第二条用户问题",
        assistantPreview: "第二条回答摘要",
        assistantPreviewKind: "text" as const,
        isRunning: false,
      },
    ];

    render(
      createElement(ConversationShareSelectionPanel, {
        visible: true,
        items,
        selectedRowIds: new Set([11]),
        selectedCount: 1,
        preflight: READY_PREFLIGHT,
        onToggle,
        onInspect,
        onConfirm,
        onCancel,
        onSelectAllChange,
      }),
    );

    const panel = screen.getByTestId("conversation-share-selection-panel");
    expect(panel.getAttribute("data-conversation-share-left-navigation")).toBe("true");
    expect(panel.className).toContain("w-[20rem]");

    const header = screen.getByTestId("conversation-share-selection-header");
    expect(header.textContent).toContain("conversationShare.partial.selectAll");
    fireEvent.click(screen.getByTestId("conversation-share-selection-all"));
    expect(onSelectAllChange).toHaveBeenCalledWith(true);

    const toggles = screen.getAllByTestId("conversation-share-selection-toggle");
    fireEvent.click(toggles[1]!);
    expect(onToggle).toHaveBeenCalledWith(22);

    fireEvent.click(screen.getAllByTestId("conversation-share-selection-locate")[0]!);
    expect(onInspect).toHaveBeenCalledWith({ unitIndex: 0, rowId: 11 });

    expect(screen.getByTestId("conversation-share-selection-summary").textContent).toBe(
      'conversationShare.range.selected:{"count":1}',
    );
    fireEvent.click(screen.getByTestId("conversation-share-selection-apply"));
    fireEvent.click(screen.getByTestId("conversation-share-selection-cancel"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("预检未就绪或行数超限时禁用确认", async () => {
    const { ConversationShareSelectionPanel } =
      await import("@/v4/ConversationShareSelectionPanel.js");
    const items = [
      {
        key: "turn-1:query:11",
        turnId: "turn-1",
        unitIndex: 0,
        rowId: 11,
        userPreview: "第一条用户问题",
        assistantPreview: "第一条回答摘要",
        assistantPreviewKind: "text" as const,
        isRunning: false,
      },
    ];
    const { rerender } = render(
      createElement(ConversationShareSelectionPanel, {
        visible: true,
        items,
        selectedRowIds: new Set([11]),
        selectedCount: 1,
        preflight: { status: "checking" },
        onToggle: vi.fn(),
        onInspect: vi.fn(),
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      }),
    );
    const apply = screen.getByTestId("conversation-share-selection-apply") as HTMLButtonElement;
    expect(apply.disabled).toBe(true);
    expect(screen.getByTestId("conversation-share-selection-summary").textContent).toBe(
      "conversationShare.partial.preflightChecking",
    );

    rerender(
      createElement(ConversationShareSelectionPanel, {
        visible: true,
        items,
        selectedRowIds: new Set([11]),
        selectedCount: 1,
        preflight: {
          status: "ready",
          revision: 1,
          logEpoch: "epoch",
          capabilitiesFingerprint: "caps",
          supportedArtifactTypes: [],
          turnResults: [],
          blockingIssues: [{ code: "rows_limit", scope: "conversation", actual: 12, limit: 10 }],
          skippableWarnings: [],
          deferredIssues: [],
        },
        onToggle: vi.fn(),
        onInspect: vi.fn(),
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      }),
    );
    expect(
      (screen.getByTestId("conversation-share-selection-apply") as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByTestId("conversation-share-selection-summary").textContent).toBe(
      'conversationShare.range.exceeded:{"count":2}',
    );
  });
});

describe("ConversationShareConfirmationDock", () => {
  it("确认阶段呈现标题、范围、权限与确认操作，并要求披露确认", async () => {
    const { ConversationShareConfirmationDock } =
      await import("@/v4/ConversationShareConfirmationDock.js");
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const onEditSelection = vi.fn();

    const { rerender } = render(
      createElement(ConversationShareConfirmationDock, {
        selectedCount: 3,
        totalCount: 5,
        onCancel,
        onConfirm,
        onEditSelection,
      }),
    );

    const dock = screen.getByTestId("conversation-share-confirmation-dock");
    expect(dock.className).toContain("bg-popover");
    expect(dock.className).not.toContain("rounded-2xl");

    const header = screen.getByTestId("conversation-share-confirmation-header");
    expect(header.textContent).toContain("conversationShare.popover.title");
    expect(screen.getByTestId("conversation-share-range-summary").textContent).toBe(
      'conversationShare.range.selected:{"count":3}',
    );
    expect(screen.getByTestId("conversation-share-permission-picker")).toBeTruthy();
    // 未确认披露时点击确认只提示，不触发发布。
    fireEvent.click(screen.getByTestId("conversation-share-confirm"));
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("conversation-share-adjust"));
    expect(onEditSelection).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "conversationShare.result.dismiss" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    rerender(
      createElement(ConversationShareConfirmationDock, {
        selectedCount: 5,
        totalCount: 5,
        onCancel,
        onConfirm,
        onEditSelection,
        disclosureAccepted: true,
      }),
    );
    expect(screen.getByTestId("conversation-share-range-summary").textContent).toBe(
      'conversationShare.range.all:{"count":5}',
    );
    fireEvent.click(screen.getByTestId("conversation-share-confirm"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe("conversation share selection panel motion", () => {
  it("面板复用 200ms 缓入缓出节奏，并为减弱动效立即切换", async () => {
    const {
      CONVERSATION_SHARE_MODE_EASING,
      CONVERSATION_SHARE_MODE_PANEL_OFFSET_PX,
      CONVERSATION_SHARE_MODE_TRANSITION_DURATION_SECONDS,
      resolveConversationShareSelectionPanelMotion,
    } = await import("@/v4/conversationShareModeMotion.js");

    expect(CONVERSATION_SHARE_MODE_PANEL_OFFSET_PX).toBe(8);
    expect(CONVERSATION_SHARE_MODE_TRANSITION_DURATION_SECONDS).toBe(0.2);
    expect(CONVERSATION_SHARE_MODE_EASING).toEqual([0.4, 0, 0.2, 1]);
    expect(resolveConversationShareSelectionPanelMotion(false)).toEqual({
      initial: { opacity: 0, transform: "translate3d(-8px, -50%, 0)" },
      animate: { opacity: 1, transform: "translate3d(0, -50%, 0)" },
      exit: { opacity: 0, transform: "translate3d(-8px, -50%, 0)" },
      transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] },
    });
    expect(resolveConversationShareSelectionPanelMotion(true)).toEqual({
      initial: false,
      animate: { opacity: 1, transform: "translate3d(0, -50%, 0)" },
      exit: { opacity: 1, transform: "translate3d(0, -50%, 0)" },
      transition: { duration: 0 },
    });
  });
});

describe("conversation share selection interaction policy", () => {
  it("分享浮窗打开期间禁用全局 message 框选，退出后恢复", async () => {
    const { resolveConversationSelectionTooltipEnabled } =
      await import("@/v4/conversationShareModePolicy.js");

    expect(
      resolveConversationSelectionTooltipEnabled({
        selectionActionsEnabled: true,
        partialShareActive: true,
      }),
    ).toBe(false);
    expect(
      resolveConversationSelectionTooltipEnabled({
        selectionActionsEnabled: true,
        partialShareActive: false,
      }),
    ).toBe(true);
    expect(
      resolveConversationSelectionTooltipEnabled({
        selectionActionsEnabled: false,
        partialShareActive: false,
      }),
    ).toBe(false);
  });
});

describe("ConversationBottomDockTransition", () => {
  it("chat 下移退出，确认面板从下方上移进入，并为减弱动效立即切换", async () => {
    const {
      CONVERSATION_BOTTOM_DOCK_ENTER_DURATION_SECONDS,
      CONVERSATION_BOTTOM_DOCK_ENTER_SCALE,
      CONVERSATION_BOTTOM_DOCK_EXIT_DURATION_SECONDS,
      CONVERSATION_BOTTOM_DOCK_EXIT_SCALE,
      CONVERSATION_BOTTOM_DOCK_TRANSITION_OFFSET_PX,
      CONVERSATION_BOTTOM_DOCK_TRANSITION_EASING,
      ConversationBottomDockTransition,
      resolveConversationBottomDockMotion,
    } = await import("@/v4/ConversationBottomDockTransition.js");

    expect(CONVERSATION_BOTTOM_DOCK_TRANSITION_OFFSET_PX).toBe(32);
    expect(CONVERSATION_BOTTOM_DOCK_ENTER_SCALE).toBe(0.96);
    expect(CONVERSATION_BOTTOM_DOCK_EXIT_SCALE).toBe(0.97);
    expect(CONVERSATION_BOTTOM_DOCK_ENTER_DURATION_SECONDS).toBe(0.26);
    expect(CONVERSATION_BOTTOM_DOCK_EXIT_DURATION_SECONDS).toBe(0.18);
    expect(CONVERSATION_BOTTOM_DOCK_TRANSITION_EASING).toEqual([0.23, 1, 0.32, 1]);
    expect(resolveConversationBottomDockMotion(false)).toEqual({
      initial: { opacity: 0, transform: "translate3d(0, 32px, 0) scale(0.96)" },
      animate: {
        opacity: 1,
        transform: "translate3d(0, 0, 0) scale(1)",
        transition: { duration: 0.26, ease: [0.23, 1, 0.32, 1] },
      },
      exit: {
        opacity: 0,
        transform: "translate3d(0, 32px, 0) scale(0.97)",
        transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] },
      },
    });
    expect(resolveConversationBottomDockMotion(true)).toEqual({
      initial: false,
      animate: {
        opacity: 1,
        transform: "translate3d(0, 0, 0) scale(1)",
        transition: { duration: 0 },
      },
      exit: {
        opacity: 1,
        transform: "translate3d(0, 0, 0) scale(1)",
        transition: { duration: 0 },
      },
    });

    render(
      createElement(
        ConversationBottomDockTransition,
        { mode: "chat" },
        createElement("div", null, "Chat dock"),
      ),
    );
    expect(screen.getByTestId("conversation-bottom-dock-transition").className).toContain("grid");
    const layer = screen.getByTestId("conversation-bottom-dock-transition-layer");
    expect(layer.className).toContain("col-start-1");
    expect(layer.className).toContain("row-start-1");
    expect(layer.className).toContain("self-end");
    expect(layer.className).toContain("origin-bottom");
    expect(layer.className).toContain("will-change-transform");
    // 回归护栏：grid 子项默认 min-width:auto 会把隐式列轨道顶在 composer 的
    // min-content 宽度上，面板收窄时右侧被裁掉。min-w-0 是可收缩的前提。
    expect(layer.className).toContain("min-w-0");
  });
});
