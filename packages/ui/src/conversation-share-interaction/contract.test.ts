import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ConversationShareAllowedArtifact } from "@quin/services";
import type { ConversationShareTurnPreflightResult } from "./contract.js";
import { beginSharePreflight } from "./contract.example.js";
import { createConversationSharePreflightResponseHandlers } from "./conversationSharePreflightResponse.js";
import { useConversationShareSelectionStore } from "@/store/conversationShareSelectionStore.js";

/**
 * conversation-share-interaction 契约。
 *
 * 断言必须落在真实 store 与真实 scheduler 上：范围事务的代际语义、请求取消后
 * 不再回写缓存，都是「接线错了单测仍然绿」的高发点。
 */

const cacheKeyPrefix = "preflight:";

describe("conversation-share-interaction contract", () => {
  beforeEach(() => {
    useConversationShareSelectionStore.getState().resetForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("打开分享 → 编辑 → 勾选 → 确认，只把 pending 提交成 confirmed", () => {
    const store = useConversationShareSelectionStore.getState();
    store.openShare("task-a");
    store.syncAvailableTurns("task-a", [
      { rowId: 11, productTurnId: "turn-1" },
      { rowId: 12, productTurnId: "turn-1" },
      { rowId: 21, productTurnId: "turn-2" },
    ]);
    store.beginSelectionEdit("task-a");

    // 勾选只落在 pending：同一 product turn 的多条 query 一起排除。
    store.togglePendingRow("task-a", 11);
    let state = useConversationShareSelectionStore.getState();
    expect(state.drafts["task-a"]?.pendingExcludedRowIds).toEqual([11, 12]);
    expect(state.drafts["task-a"]?.excludedRowIds).toEqual([]);

    // 取消回滚到已确认范围，不泄漏 pending。
    store.cancelSelectionEdit("task-a");
    state = useConversationShareSelectionStore.getState();
    expect(state.drafts["task-a"]?.pendingExcludedRowIds).toBeNull();
    expect(state.drafts["task-a"]?.excludedRowIds).toEqual([]);

    // 重新编辑后确认才改变最终范围，并让披露确认失效。
    store.updateDockState("task-a", { disclosureAccepted: true });
    store.beginSelectionEdit("task-a");
    store.togglePendingRow("task-a", 21);
    store.confirmSelectionEdit("task-a");
    state = useConversationShareSelectionStore.getState();
    expect(state.drafts["task-a"]?.excludedRowIds).toEqual([21]);
    expect(state.drafts["task-a"]?.pendingExcludedRowIds).toBeNull();
    expect(state.dockStates["task-a"]?.disclosureAccepted).toBe(false);
  });

  it("发布期间关闭与编辑都被拒绝，成功的旧链接在下一次打开时重置", () => {
    const store = useConversationShareSelectionStore.getState();
    store.openShare("task-b");
    store.updateDockState("task-b", { publishing: true });
    useConversationShareSelectionStore.getState().closeShare("task-b");
    useConversationShareSelectionStore.getState().beginSelectionEdit("task-b");
    expect(useConversationShareSelectionStore.getState().drafts["task-b"]?.open).toBe(true);

    useConversationShareSelectionStore
      .getState()
      .updateDockState("task-b", { publishing: false, publishedShareUrl: "https://example.com/s" });
    useConversationShareSelectionStore.getState().closeShare("task-b");
    useConversationShareSelectionStore.getState().openShare("task-b");
    const reopened = useConversationShareSelectionStore.getState();
    expect(reopened.drafts["task-b"]?.open).toBe(true);
    expect(reopened.dockStates["task-b"]).toMatchObject({ publishedShareUrl: null });
  });

  it("预检请求按代际失效：返回取消函数后不再回调任何状态", async () => {
    vi.useFakeTimers();
    const onResolved = vi.fn();
    let resolveRequest: (value: string) => void = () => {};
    const cancel = beginSharePreflight({
      request: () =>
        new Promise<string>((resolve) => {
          resolveRequest = resolve;
        }),
      onResolved,
      onRejected: vi.fn(),
      onError: vi.fn(),
    });

    await vi.advanceTimersByTimeAsync(150);
    cancel();
    resolveRequest("late");
    await Promise.resolve();
    await Promise.resolve();
    expect(onResolved).not.toHaveBeenCalled();
  });

  it("预检响应只写入 SessionPane 持有的缓存，过期代际与处理异常都不覆盖结果", () => {
    const cache = new Map<string, ConversationShareTurnPreflightResult>();
    const meta = {
      current: {
        revision: 0,
        logEpoch: "",
        capabilitiesFingerprint: "",
        supportedArtifactTypes: [] as ConversationShareAllowedArtifact[],
      },
    };
    let current = true;
    const handlers = createConversationSharePreflightResponseHandlers({
      sessionId: "session-1",
      workspacePath: "/workspace",
      missingProductTurnIds: ["turn-1"],
      requestRows: [],
      selectedShareTurnFingerprints: new Map([["turn-1", "fingerprint-1"]]),
      sharePreflightCacheRef: { current: cache },
      sharePreflightMetaRef: meta,
      sharePreflightCacheKey: (productTurnId) => `${cacheKeyPrefix}${productTurnId}`,
      isCurrent: () => current,
      onUpdated: () => {},
    });

    current = false;
    handlers.onResolved({
      revision: 7,
      logEpoch: "epoch",
      capabilitiesFingerprint: "caps",
      blockingIssues: [],
      skippableWarnings: [],
      deferredIssues: [],
      supportedArtifactTypes: [],
      turnResults: [],
    });
    expect(cache.size).toBe(0);
    expect(meta.current.revision).toBe(0);

    current = true;
    handlers.onResolved({
      revision: 7,
      logEpoch: "epoch",
      capabilitiesFingerprint: "caps",
      blockingIssues: [],
      skippableWarnings: [],
      deferredIssues: [],
      supportedArtifactTypes: [],
      turnResults: [],
    });
    expect(cache.get(`${cacheKeyPrefix}turn-1`)?.productTurnId).toBe("turn-1");
    expect(typeof cache.get(`${cacheKeyPrefix}turn-1`)?.turnFingerprint).toBe("string");
    expect(meta.current.revision).toBe(7);

    // 处理异常也要结束 checking，并留下可重试的传输类阻断。
    handlers.onError(new Error("render failed"));
    expect(cache.get(`${cacheKeyPrefix}turn-1`)?.blockingIssues[0]?.scope).toBe("transport");
  });
});
