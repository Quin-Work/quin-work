// 状态机 hook 测试：mock promptPolishSse 模块为可控异步流，验证回显/作废/回滚/撤销/重置。
// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  type StreamController = {
    resolve: (value: { polishedPrompt: string; roleId: string }) => void;
    reject: (error: unknown) => void;
    deltas: string[];
    promise: Promise<{ polishedPrompt: string; roleId: string }>;
  };
  const streams: StreamController[] = [];
  const streamPromptPolish = vi.fn((input: { onDelta: (t: string) => void }) => {
    const deltas: string[] = [];
    let resolve!: StreamController["resolve"];
    let reject!: StreamController["reject"];
    const promise = new Promise<{ polishedPrompt: string; roleId: string }>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    const controller: StreamController = {
      resolve,
      reject,
      deltas,
      promise,
    };
    void input;
    streams.push(controller);
    return promise;
  });
  return { streams, streamPromptPolish };
});

vi.mock("@/v4/composer/promptPolishSse.js", () => ({
  PromptPolishRequestError: class extends Error {
    constructor(message: string, readonly detail?: unknown) {
      super(message);
    }
  },
  resolvePromptPolishEndpoint: vi.fn(async () => null),
  streamPromptPolish: mocks.streamPromptPolish,
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: ({ id }: { id: string }, values?: Record<string, string>) =>
        values?.detail !== undefined ? `${id}:${values.detail}` : id,
    },
  }),
}));

import { usePromptPolish } from "../src/v4/composer/usePromptPolish.js";

function latest() {
  return mocks.streams.at(-1)!;
}

function setup(overrides?: Partial<Parameters<typeof usePromptPolish>[0]>) {
  const applied: string[] = [];
  const toasts: string[] = [];
  const controls = renderHook((props?: Parameters<typeof usePromptPolish>[0]) =>
    usePromptPolish({
      getText: () => props?.getText?.() ?? overrides?.getText?.() ?? "",
      roleId: "general",
      resetKey: "thread-1",
      addToast: (m) => toasts.push(m),
      ...overrides,
      // applyInput 收口放在 spread 之后：先统一记录每次写回（供断言），再转发 overrides
      // 的自定义实现（模拟编辑器落字）。偏离 brief 原稿的原因：brief 让 overrides 直接
      // 覆盖默认 push，会使用例 4/7 依赖 applied 的断言落空（at(-1) 恒为 undefined）。
      applyInput: (t) => {
        applied.push(t);
        overrides?.applyInput?.(t);
      },
    }),
  );
  return { controls, applied, toasts };
}

beforeEach(() => {
  mocks.streams.length = 0;
  mocks.streamPromptPolish.mockClear();
});

afterEach(() => {
  cleanup();
});

describe("usePromptPolish", () => {
  it("polish：loading 态 delta 逐字回显（prefix + streamBuf），complete 写回终稿并转 success", async () => {
    const { controls, applied } = setup({ getText: () => "[[skill:a]] 帮我写周报" });
    await act(async () => {
      controls.result.current.polish();
    });
    expect(controls.result.current.status).toBe("loading");
    const stream = latest();
    await act(async () => {
      stream.resolve({ polishedPrompt: "优化后的周报指令", roleId: "general" });
      await stream.promise;
      // 模拟流式回调已经发生（streamPromptPolish 的 mock 同步把 delta 推给 onDelta 的行为
      // 由实现内联：本测试用 resolve 前手动触发）。
    });
    // mock 版流不推 delta——回显逻辑用第二个专门用例覆盖（见下方「delta 回显」）。
    expect(controls.result.current.status).toBe("success");
    expect(applied.at(-1)).toBe("[[skill:a]] 优化后的周报指令");
    expect(mocks.streamPromptPolish).toHaveBeenCalledWith(
      expect.objectContaining({ request: { prompt: "帮我写周报", roleId: "general" } }),
    );
  });

  it("delta 回显：isValid 时 applyInput(prefix + 已累积文本)", async () => {
    let currentText = "[[skill:a]] 草稿";
    const { controls, applied } = setup({
      getText: () => currentText,
      applyInput: (t) => {
        currentText = t; // 模拟编辑器被 hook 写回（applied 记录由 setup 统一完成）。
      },
    });
    await act(async () => {
      controls.result.current.polish();
    });
    const stream = latest();
    // 手动触发 delta（实现把 onDelta 传给 streamPromptPolish；mock 捕获后由测试驱动）。
    const onDelta = mocks.streamPromptPolish.mock.calls.at(-1)![0].onDelta as (t: string) => void;
    await act(async () => {
      onDelta("优化");
      onDelta("中");
    });
    expect(applied).toEqual(["[[skill:a]] 优化", "[[skill:a]] 优化中"]);
    await act(async () => {
      stream.resolve({ polishedPrompt: "优化中稿", roleId: "general" });
      await stream.promise;
    });
    expect(applied.at(-1)).toBe("[[skill:a]] 优化中稿");
  });

  it("优化中用户改输入 → 下一个 delta 丢弃且 abort（防脏写）", async () => {
    let currentText = "草稿";
    const { controls, applied } = setup({
      getText: () => currentText,
      applyInput: (t) => {
        currentText = t;
      },
    });
    await act(async () => {
      controls.result.current.polish();
    });
    const onDelta = mocks.streamPromptPolish.mock.calls.at(-1)![0].onDelta as (t: string) => void;
    await act(async () => {
      onDelta("第一段");
    });
    expect(currentText).toBe("第一段");
    // 用户手动改输入：notifyDraftEdited 感知到与 hook 最近写入不同 → abort + reset。
    await act(async () => {
      controls.result.current.notifyDraftEdited("用户手改的新内容");
    });
    expect(controls.result.current.status).toBe("idle");
    // 后续 delta 不再写输入框。
    const appliedCount = applied.length;
    await act(async () => {
      onDelta("迟到");
    });
    expect(applied.length).toBe(appliedCount);
  });

  it("失败（非取消）→ 回滚 backupInput + error 态 + 通用失败 toast", async () => {
    let currentText = "草稿";
    const { controls, applied, toasts } = setup({
      getText: () => currentText,
      applyInput: (t) => {
        currentText = t;
      },
    });
    await act(async () => {
      controls.result.current.polish();
    });
    const onDelta = mocks.streamPromptPolish.mock.calls.at(-1)![0].onDelta as (t: string) => void;
    await act(async () => {
      onDelta("写了一半");
    });
    await act(async () => {
      latest().reject(new Error("boom"));
    });
    expect(controls.result.current.status).toBe("error");
    expect(applied.at(-1)).toBe("草稿"); // 回滚。
    expect(toasts.at(-1)).toBe("chat.promptPolish.failed.generic");
  });

  it("结构化错误 → toast 带 detail 文案", async () => {
    const { controls, toasts } = setup({ getText: () => "草稿" });
    await act(async () => {
      controls.result.current.polish();
    });
    const { PromptPolishRequestError } = await import("@/v4/composer/promptPolishSse.js");
    await act(async () => {
      latest().reject(
        new PromptPolishRequestError("超时", {
          code: "PROMPT_POLISH_TIMEOUT",
          message: "润色服务调用超时（默认 65 秒）",
          requestId: "r",
          error_code: "OA.04000030",
          error_msg: "润色服务调用超时（默认 65 秒）",
          error_reason: "x",
          error_suggestion: "y",
        }),
      );
    });
    expect(toasts.at(-1)).toContain("OA.04000030");
  });

  it("cancel：generation 自增 + abort + reset；迟到 resolve 不覆盖状态", async () => {
    let currentText = "草稿";
    const { controls } = setup({
      getText: () => currentText,
      applyInput: (t) => {
        currentText = t;
      },
    });
    await act(async () => {
      controls.result.current.polish();
    });
    await act(async () => {
      controls.result.current.cancel();
    });
    expect(controls.result.current.status).toBe("idle");
    await act(async () => {
      latest().resolve({ polishedPrompt: "迟到结果", roleId: "general" });
    });
    expect(controls.result.current.status).toBe("idle");
  });

  it("undo：仅 success 可用，恢复 backupInput 后 reset", async () => {
    let currentText = "原文";
    const { controls, applied } = setup({
      getText: () => currentText,
      applyInput: (t) => {
        currentText = t;
      },
    });
    await act(async () => {
      controls.result.current.polish();
    });
    // 修正 brief 原稿：mock 流不会自动完成，需手动 resolve 才能进入 success 态
    // （undo 的前置条件正是「仅 success 可用」，缺这步断言对象根本不会写回）。
    await act(async () => {
      latest().resolve({ polishedPrompt: "优化后的周报指令", roleId: "general" });
      await latest().promise;
    });
    expect(applied.at(-1)).toBe("优化后的周报指令");
    await act(async () => {
      controls.result.current.undo();
    });
    expect(applied.at(-1)).toBe("原文");
    expect(controls.result.current.status).toBe("idle");
  });

  it("disabledReason：success 态对外返回 null（可点撤销），其余返回解析结果", async () => {
    const { controls } = setup({ getText: () => "" });
    expect(controls.result.current.disabledReason).toBe("empty");
    const successControls = setup({ getText: () => "正文" });
    await act(async () => {
      successControls.controls.result.current.polish();
    });
    expect(successControls.controls.result.current.disabledReason).toBeNull();
  });

  it("resetKey 变化（切线程）→ abort + 清空状态（不回滚文本）", async () => {
    // 修正 brief 原稿：这里直接用 renderHook（未走 setup），解构字段应为 result 而非 controls。
    const { result, rerender } = renderHook(
      ({ resetKey }: { resetKey: string }) =>
        usePromptPolish({
          getText: () => "草稿",
          roleId: "general",
          applyInput: () => {},
          resetKey,
          addToast: () => {},
        }),
      { initialProps: { resetKey: "thread-1" } },
    );
    await act(async () => {
      result.current.polish();
    });
    expect(result.current.status).toBe("loading");
    await act(async () => {
      rerender({ resetKey: "thread-2" });
    });
    expect(result.current.status).toBe("idle");
  });

  it("切线程：只 abort+reset，不把旧线程原文回写进输入框", async () => {
    let currentText = "旧线程草稿";
    const applied: string[] = [];
    const { result, rerender } = renderHook(
      ({ resetKey }: { resetKey: string }) =>
        usePromptPolish({
          getText: () => currentText,
          roleId: "general",
          applyInput: (t) => {
            applied.push(t);
            currentText = t;
          },
          resetKey,
          addToast: () => {},
        }),
      { initialProps: { resetKey: "thread-1" } },
    );
    await act(async () => {
      result.current.polish();
    });
    const onDelta = mocks.streamPromptPolish.mock.calls.at(-1)![0].onDelta as (t: string) => void;
    await act(async () => {
      onDelta("部分结果");
    });
    const appliedBefore = applied.length;
    await act(async () => {
      rerender({ resetKey: "thread-2" });
    });
    expect(result.current.status).toBe("idle");
    expect(applied.length).toBe(appliedBefore); // 切线程没有新增任何写文本
  });
});
