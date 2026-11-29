// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  V4ConversationInputPredictionParams,
  V4ConversationInputPredictionResult,
} from "@quin/shared/quin-protocol-v4";
import {
  COMPOSER_INPUT_PREDICTION_DEBOUNCE_MS,
  COMPOSER_INPUT_PREDICTION_UNAVAILABLE_COOLDOWN_MS,
} from "@/v4/composer/composerInputPrediction.js";
import {
  useComposerInputPrediction,
  type UseComposerInputPredictionOptions,
} from "@/v4/composer/useComposerInputPrediction.js";

function showResult(
  params: V4ConversationInputPredictionParams,
  text = " 再跑一次",
): V4ConversationInputPredictionResult {
  return {
    decision: "show",
    candidates: [{ text, confidence: 0.9 }],
    topConfidence: 0.9,
    ...(params.requestId !== undefined ? { requestId: params.requestId } : {}),
  };
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function baseOptions(
  fetcher: UseComposerInputPredictionOptions["fetcher"],
  overrides: Partial<UseComposerInputPredictionOptions> = {},
): UseComposerInputPredictionOptions {
  return {
    enabled: true,
    sessionId: "s-1",
    revision: 1,
    draft: "跑",
    sessionIdle: true,
    editorFocused: true,
    fetcher,
    ...overrides,
  };
}

/**
 * 推过防抖并冲掉回包的微任务。
 * 多推 1ms：fake timers 对「恰好到点」的定时器判定是严格的，推等量不会触发。
 */
async function advanceDebounce(): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(COMPOSER_INPUT_PREDICTION_DEBOUNCE_MS + 1);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useComposerInputPrediction", () => {

  it("未启用（非手机远控）时不发起预测", async () => {
    const fetcher = vi.fn(async (params: V4ConversationInputPredictionParams) => showResult(params));
    renderHook(() => useComposerInputPrediction(baseOptions(fetcher, { enabled: false })));
    await advanceDebounce();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("草稿停顿防抖后只发一次，带自增 requestId 与 revision", async () => {
    const fetcher = vi.fn(async (params: V4ConversationInputPredictionParams) => showResult(params));
    renderHook(() => useComposerInputPrediction(baseOptions(fetcher)));
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toMatchObject({ sessionId: "s-1", revision: 1, draft: "跑" });
    expect(fetcher.mock.calls[0][0].requestId).toBe("prediction-1");
  });

  it("show 回包展示续写，采纳得到「草稿 + 续写」", async () => {
    const fetcher = vi.fn(async (params: V4ConversationInputPredictionParams) => showResult(params));
    const { result } = renderHook(() => useComposerInputPrediction(baseOptions(fetcher)));
    await advanceDebounce();
    expect(result.current.ghostText).toBe(" 再跑一次");

    let adopted: string | null = null;
    act(() => {
      adopted = result.current.adoptGhostText();
    });
    expect(adopted).toBe("跑 再跑一次");
    expect(result.current.ghostText).toBeNull();
  });

  it("cancelled / suppress 回包不产生 hint", async () => {
    for (const decision of ["cancelled", "suppress_no_context", "suppress_below_threshold"] as const) {
      const fetcher = vi.fn(
        async (params: V4ConversationInputPredictionParams) =>
          ({
            decision,
            candidates: [],
            topConfidence: 0,
            ...(params.requestId !== undefined ? { requestId: params.requestId } : {}),
          }) satisfies V4ConversationInputPredictionResult,
      );
      const { result, unmount } = renderHook(() => useComposerInputPrediction(baseOptions(fetcher)));
      await advanceDebounce();
      expect(result.current.ghostText).toBeNull();
      unmount();
    }
  });

  it("防抖窗口内继续输入时只按最新草稿请求", async () => {
    const fetcher = vi.fn(async (params: V4ConversationInputPredictionParams) => showResult(params));
    const { rerender } = renderHook(
      (props: UseComposerInputPredictionOptions) => useComposerInputPrediction(props),
      { initialProps: baseOptions(fetcher) },
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(COMPOSER_INPUT_PREDICTION_DEBOUNCE_MS - 100);
    });
    rerender(baseOptions(fetcher, { draft: "跑一遍测试" }));
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0].draft).toBe("跑一遍测试");
  });

  it("切换会话后，旧会话的迟到回包被丢弃", async () => {
    const deferred = createDeferred<V4ConversationInputPredictionResult>();
    const fetcher = vi.fn(() => deferred.promise);
    const { result, rerender } = renderHook(
      (props: UseComposerInputPredictionOptions) => useComposerInputPrediction(props),
      { initialProps: baseOptions(fetcher) },
    );
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);
    const firstParams = fetcher.mock.calls[0]![0] as V4ConversationInputPredictionParams;

    rerender(baseOptions(fetcher, { sessionId: "s-2", draft: "新会话" }));
    await act(async () => {
      deferred.resolve(showResult(firstParams));
    });
    expect(result.current.ghostText).toBeNull();
  });

  it("revision 前进只让在途回包失效，不重发请求（否则助理每帧输出都会跑一次模型）", async () => {
    const deferred = createDeferred<V4ConversationInputPredictionResult>();
    const fetcher = vi.fn(() => deferred.promise);
    const { result, rerender } = renderHook(
      (props: UseComposerInputPredictionOptions) => useComposerInputPrediction(props),
      { initialProps: baseOptions(fetcher) },
    );
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);
    const firstParams = fetcher.mock.calls[0]![0] as V4ConversationInputPredictionParams;

    // 草稿没变，只有 revision 前进：触发条件不该重算成新请求。
    rerender(baseOptions(fetcher, { revision: 2 }));
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);

    await act(async () => {
      deferred.resolve(showResult(firstParams));
    });
    expect(result.current.ghostText).toBeNull();
  });

  it("空白草稿只在「会话空闲且失焦」时预测下一条输入", async () => {
    const fetcher = vi.fn(async (params: V4ConversationInputPredictionParams) => showResult(params));
    const { rerender } = renderHook(
      (props: UseComposerInputPredictionOptions) => useComposerInputPrediction(props),
      { initialProps: baseOptions(fetcher, { draft: "", editorFocused: true }) },
    );
    await advanceDebounce();
    expect(fetcher).not.toHaveBeenCalled();

    rerender(baseOptions(fetcher, { draft: "", editorFocused: false, sessionIdle: true }));
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);
    // 草稿为空时省略 draft：服务端按「预测下一条完整输入」处理。
    expect(fetcher.mock.calls[0]![0]).not.toHaveProperty("draft");
  });

  it("会话运行中时空白草稿不预测", async () => {
    const fetcher = vi.fn(async (params: V4ConversationInputPredictionParams) => showResult(params));
    renderHook(() =>
      useComposerInputPrediction(
        baseOptions(fetcher, { draft: "", editorFocused: false, sessionIdle: false }),
      ),
    );
    await advanceDebounce();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("unavailable 后进入本会话冷却，冷却期内不再请求", async () => {
    const fetcher = vi.fn(
      async (params: V4ConversationInputPredictionParams) =>
        ({
          decision: "unavailable",
          candidates: [],
          topConfidence: 0,
          ...(params.requestId !== undefined ? { requestId: params.requestId } : {}),
        }) satisfies V4ConversationInputPredictionResult,
    );
    const { rerender } = renderHook(
      (props: UseComposerInputPredictionOptions) => useComposerInputPrediction(props),
      { initialProps: baseOptions(fetcher) },
    );
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);

    rerender(baseOptions(fetcher, { draft: "跑一遍" }));
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);

    // 冷却结束后才允许重新请求。
    await act(async () => {
      await vi.advanceTimersByTimeAsync(COMPOSER_INPUT_PREDICTION_UNAVAILABLE_COOLDOWN_MS + 1);
    });
    rerender(baseOptions(fetcher, { draft: "跑两遍" }));
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("请求异常视为无 hint，且不重试", async () => {
    const fetcher = vi.fn(async () => {
      throw new Error("channel closed");
    });
    const { result } = renderHook(() => useComposerInputPrediction(baseOptions(fetcher)));
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.current.ghostText).toBeNull();
  });

  it("同一份草稿不重复请求（失焦/回前台不刷新同一条建议）", async () => {
    const fetcher = vi.fn(async (params: V4ConversationInputPredictionParams) => showResult(params));
    const { rerender } = renderHook(
      (props: UseComposerInputPredictionOptions) => useComposerInputPrediction(props),
      { initialProps: baseOptions(fetcher) },
    );
    await advanceDebounce();
    rerender(baseOptions(fetcher, { editorFocused: false }));
    await advanceDebounce();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
