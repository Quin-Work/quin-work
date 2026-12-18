import { describe, expect, it, vi } from "vitest";
import {
  createWindowTransformTracker,
  isWindowTransforming,
  WINDOW_TRANSFORM_SETTLE_MS,
} from "../src/main/desktopWindowTransform.js";

describe("desktopWindowTransform", () => {
  it("第一次 bump 立即上报，静止 settle 后才结束", () => {
    vi.useFakeTimers();
    try {
      const onChange = vi.fn();
      const tracker = createWindowTransformTracker(onChange);

      tracker.bump();
      expect(onChange).toHaveBeenLastCalledWith(true);
      expect(tracker.active).toBe(true);

      vi.advanceTimersByTime(WINDOW_TRANSFORM_SETTLE_MS - 1);
      expect(onChange).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(1);
      expect(onChange).toHaveBeenLastCalledWith(false);
      expect(tracker.active).toBe(false);
      tracker.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

  it("连续 resize / move 只上报一次开始，并不断顺延结束时间", () => {
    vi.useFakeTimers();
    try {
      const onChange = vi.fn();
      const tracker = createWindowTransformTracker(onChange);

      tracker.bump();
      vi.advanceTimersByTime(300);
      tracker.bump();
      vi.advanceTimersByTime(300);

      // 还没静止到 settleMs：仍处于拖动状态，且没有重复上报 true。
      expect(onChange.mock.calls.filter(([value]) => value === true)).toHaveLength(1);
      expect(tracker.active).toBe(true);

      vi.advanceTimersByTime(WINDOW_TRANSFORM_SETTLE_MS);
      expect(onChange).toHaveBeenLastCalledWith(false);
      tracker.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

  it("dispose 后不再回调，未知窗口不被视为拖动中", () => {
    vi.useFakeTimers();
    try {
      const onChange = vi.fn();
      const tracker = createWindowTransformTracker(onChange);
      tracker.bump();
      tracker.dispose();

      vi.advanceTimersByTime(WINDOW_TRANSFORM_SETTLE_MS * 2);
      expect(onChange).toHaveBeenCalledTimes(1);

      tracker.bump();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(isWindowTransforming(null)).toBe(false);
      expect(isWindowTransforming(undefined)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
