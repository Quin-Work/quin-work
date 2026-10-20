// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMarkdownAutosave } from "@/library/preview/useMarkdownAutosave.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useMarkdownAutosave", () => {
  it("saves after the debounce window", async () => {
    const onSave = vi.fn(async () => undefined);
    const { result, rerender } = renderHook(
      ({ value }) => useMarkdownAutosave({ value, delayMs: 800, onSave }),
      { initialProps: { value: "a" } },
    );
    rerender({ value: "ab" });
    await act(async () => {
      vi.advanceTimersByTime(799);
    });
    expect(onSave).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(onSave).toHaveBeenCalledWith("ab");
    expect(result.current.lastSavedValue).toBe("ab");
    expect(result.current.saveError).toBeNull();
  });

  it("把初始值视为已保存，不触发回写", async () => {
    const onSave = vi.fn(async () => undefined);
    renderHook(() => useMarkdownAutosave({ value: "初始内容", delayMs: 800, onSave }));

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect(onSave).not.toHaveBeenCalled();
  });

  it("保存失败时设置 saveError 且不推进 lastSavedValue", async () => {
    const onSave = vi.fn(async () => {
      throw new Error("磁盘已满");
    });
    const { result, rerender } = renderHook(
      ({ value }) => useMarkdownAutosave({ value, delayMs: 800, onSave }),
      { initialProps: { value: "a" } },
    );

    rerender({ value: "ab" });
    await act(async () => {
      vi.advanceTimersByTime(800);
    });

    expect(onSave).toHaveBeenCalledWith("ab");
    expect(result.current.saveError).toBe("磁盘已满");
    // 失败的保存不能被视为已落盘；lastSavedValue 只反映成功保存。
    expect(result.current.lastSavedValue).toBeNull();
  });

  it("下一次保存成功后清空 saveError", async () => {
    const onSave = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("网络错误"))
      .mockResolvedValueOnce(undefined);
    const { result, rerender } = renderHook(
      ({ value }) => useMarkdownAutosave({ value, delayMs: 800, onSave }),
      { initialProps: { value: "a" } },
    );

    rerender({ value: "ab" });
    await act(async () => {
      vi.advanceTimersByTime(800);
    });
    expect(result.current.saveError).toBe("网络错误");

    rerender({ value: "abc" });
    await act(async () => {
      vi.advanceTimersByTime(800);
    });

    expect(onSave).toHaveBeenLastCalledWith("abc");
    expect(result.current.saveError).toBeNull();
    expect(result.current.lastSavedValue).toBe("abc");
  });

  it("串行化保存：先发的慢请求不会覆盖后发的新内容", async () => {
    let releaseFirst: (() => void) | undefined;
    const written: string[] = [];
    const onSave = vi.fn((value: string) => {
      written.push(value);
      if (value === "ab") {
        return new Promise<void>((resolve) => {
          releaseFirst = resolve;
        });
      }
      return Promise.resolve();
    });
    const { result } = renderHook(() =>
      useMarkdownAutosave({ value: "a", delayMs: 800, onSave }),
    );

    const first = result.current.saveNow("ab");
    const second = result.current.saveNow("abc");

    await act(async () => {
      await Promise.resolve();
    });
    // 第二个保存在第一个完成前不得启动，避免乱序写盘。
    expect(onSave.mock.calls.map(([value]) => value)).toEqual(["ab"]);

    await act(async () => {
      releaseFirst?.();
      await first;
      await second;
    });

    expect(onSave.mock.calls.map(([value]) => value)).toEqual(["ab", "abc"]);
    // 最终落盘内容必须是最新值。
    expect(written.at(-1)).toBe("abc");
    expect(result.current.lastSavedValue).toBe("abc");
  });

  it("卸载时立即保存未落盘内容，并吞掉保存异常", async () => {
    const onSave = vi.fn(async () => {
      throw new Error("offline");
    });
    const { rerender, unmount } = renderHook(
      ({ value }) => useMarkdownAutosave({ value, delayMs: 800, onSave }),
      { initialProps: { value: "a" } },
    );

    rerender({ value: "ab" });
    unmount();

    // 卸载 flush 进入串行队列，下一个微任务执行；rejection 必须被 hook 捕获。
    await act(async () => {
      await Promise.resolve();
    });
    expect(onSave).toHaveBeenCalledWith("ab");
  });
});
