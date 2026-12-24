import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultMeetingSettings, type MeetingSettings } from "@quin/shared";
import {
  startMeetingAutoEndLoop,
  type MeetingAutoEndLoopHandle,
} from "../src/main/meetingAutoEndLoop.js";
import type { MeetingDetectionHit } from "../src/main/meeting/meetingDetection.js";

const HIT: MeetingDetectionHit = { appName: "Zoom.exe", signal: "mic" };

const handles: MeetingAutoEndLoopHandle[] = [];

afterEach(() => {
  for (const handle of handles.splice(0)) handle.stop();
});

/** 构造可手动驱动 tick 的 loop 夹具（now 可控、真实定时器间隔设很大避免干扰）。 */
function createHarness(
  overrides: { settings?: Partial<MeetingSettings>; recording?: boolean; now?: number } = {},
) {
  const state = {
    settings: { ...defaultMeetingSettings(), ...overrides.settings } as MeetingSettings,
    recording: overrides.recording ?? true,
    detect: async (): Promise<MeetingDetectionHit | null> => null,
    nowMs: overrides.now ?? 0,
  };
  const onGraceStart = vi.fn<(deadlineMs: number) => void>();
  const onGraceCancel = vi.fn<() => void>();
  const onExpire = vi.fn<() => void>();
  const handle = startMeetingAutoEndLoop({
    readSettings: async () => state.settings,
    isRecording: () => state.recording,
    detectApp: () => state.detect(),
    onGraceStart,
    onGraceCancel,
    onExpire,
    graceMs: 30_000,
    // 手动 tick 驱动；间隔设很大，保证测试期间真实定时器不会触发
    intervalMs: 60 * 60_000,
    now: () => state.nowMs,
  });
  handles.push(handle);
  return { state, handle, onGraceStart, onGraceCancel, onExpire };
}

describe("会议挂断自动结束循环", () => {
  it("首次命中不宽限；命中后未命中才启动宽限（deadline = now + graceMs）", async () => {
    const h = createHarness({ now: 1_000 });
    h.state.detect = async () => HIT;
    await h.handle.tick();
    expect(h.onGraceStart).not.toHaveBeenCalled();
    expect(h.onGraceCancel).not.toHaveBeenCalled();

    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);
    expect(h.onGraceStart).toHaveBeenCalledWith(31_000);
  });

  it("从未命中过（everSeen=false）永不触发宽限", async () => {
    const h = createHarness();
    h.state.detect = async () => null;
    for (let i = 0; i < 4; i += 1) {
      h.state.nowMs += 20_000;
      await h.handle.tick();
    }
    expect(h.onGraceStart).not.toHaveBeenCalled();
    expect(h.onExpire).not.toHaveBeenCalled();
  });

  it("宽限中再次命中 → onGraceCancel 并清除宽限", async () => {
    const h = createHarness({ now: 0 });
    h.state.detect = async () => HIT;
    await h.handle.tick();
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledWith(30_000);

    h.state.nowMs = 10_000;
    h.state.detect = async () => HIT;
    await h.handle.tick();
    expect(h.onGraceCancel).toHaveBeenCalledTimes(1);

    // 已清除：再次未命中会以新的 now 重新启动宽限
    h.state.nowMs = 12_000;
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenLastCalledWith(42_000);
  });

  it("宽限中 detectApp 抛错 → onGraceCancel 并清除（且抛错不算命中过）", async () => {
    const h = createHarness({ now: 0 });
    h.state.detect = async () => HIT;
    await h.handle.tick();
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);

    h.state.detect = async () => {
      throw new Error("reg failed");
    };
    await h.handle.tick();
    expect(h.onGraceCancel).toHaveBeenCalledTimes(1);

    // 清除后未命中重新启动宽限（以当前时钟为准）
    h.state.nowMs = 5_000;
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenLastCalledWith(35_000);

    // 从未命中过时抛错只是忽略，不会把 everSeen 置 true
    const onlyErrors = createHarness({ now: 0 });
    onlyErrors.state.detect = async () => {
      throw new Error("reg failed");
    };
    await onlyErrors.handle.tick();
    onlyErrors.state.detect = async () => null;
    onlyErrors.state.nowMs = 100_000;
    await onlyErrors.handle.tick();
    expect(onlyErrors.onGraceStart).not.toHaveBeenCalled();
    expect(onlyErrors.onGraceCancel).not.toHaveBeenCalled();
  });

  it("宽限到期（now >= deadline）→ onExpire 一次，不重复触发", async () => {
    const h = createHarness({ now: 0 });
    // 模拟主进程：到期后结束录制
    h.onExpire.mockImplementation(() => {
      h.state.recording = false;
    });
    h.state.detect = async () => HIT;
    await h.handle.tick();
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledWith(30_000);

    h.state.nowMs = 29_999;
    await h.handle.tick();
    expect(h.onExpire).not.toHaveBeenCalled();

    h.state.nowMs = 30_000;
    await h.handle.tick();
    expect(h.onExpire).toHaveBeenCalledTimes(1);

    // 后续 tick 不再重复
    h.state.nowMs = 60_000;
    await h.handle.tick();
    expect(h.onExpire).toHaveBeenCalledTimes(1);
  });

  it("autoEndEnabled=false → 不触发宽限；宽限中关闭开关会清除状态且不广播取消", async () => {
    const disabled = createHarness({ settings: { autoEndEnabled: false } });
    disabled.state.detect = async () => HIT;
    await disabled.handle.tick();
    disabled.state.detect = async () => null;
    await disabled.handle.tick();
    expect(disabled.onGraceStart).not.toHaveBeenCalled();

    const h = createHarness({ now: 0 });
    h.state.detect = async () => HIT;
    await h.handle.tick();
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);

    h.state.settings = { ...h.state.settings, autoEndEnabled: false };
    await h.handle.tick();
    expect(h.onGraceCancel).not.toHaveBeenCalled();
    expect(h.onExpire).not.toHaveBeenCalled();

    // 时钟越过原 deadline 也不再到期（状态已清除）
    h.state.nowMs = 40_000;
    await h.handle.tick();
    expect(h.onExpire).not.toHaveBeenCalled();
  });

  it("未录制 → 不调用检测、不触发宽限；宽限中停止录制会静默清除状态", async () => {
    const notRecording = createHarness({ recording: false });
    const detect = vi.fn(async () => null);
    notRecording.state.detect = detect;
    await notRecording.handle.tick();
    notRecording.state.nowMs = 100_000;
    await notRecording.handle.tick();
    expect(detect).not.toHaveBeenCalled();
    expect(notRecording.onGraceStart).not.toHaveBeenCalled();
    expect(notRecording.onExpire).not.toHaveBeenCalled();

    const h = createHarness({ now: 0 });
    h.state.detect = async () => HIT;
    await h.handle.tick();
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);

    h.state.recording = false;
    h.state.nowMs = 40_000;
    await h.handle.tick();
    expect(h.onGraceCancel).not.toHaveBeenCalled();
    expect(h.onExpire).not.toHaveBeenCalled();
  });

  it("未录制时复位 everSeen：上一场命中过，新开手动会议（无会议应用）不会被自动结束", async () => {
    const h = createHarness({ now: 0 });
    h.state.detect = async () => HIT;
    await h.handle.tick(); // 命中 → everSeen = true

    // 录制结束（未录制 tick）→ 复位 everSeen
    h.state.recording = false;
    h.state.nowMs = 10_000;
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).not.toHaveBeenCalled();

    // 新开一场手动录制（detectApp 始终 null）：不再被自动结束
    h.state.recording = true;
    for (let i = 0; i < 4; i += 1) {
      h.state.nowMs += 20_000;
      await h.handle.tick();
    }
    expect(h.onGraceStart).not.toHaveBeenCalled();
    expect(h.onExpire).not.toHaveBeenCalled();
  });

  it("cancel() → 宽限中调用 onGraceCancel 并清除；取消后不再重开宽限，直到检测器再次命中", async () => {
    const h = createHarness({ now: 0 });
    h.state.detect = async () => HIT;
    await h.handle.tick();
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);

    h.handle.cancel();
    expect(h.onGraceCancel).toHaveBeenCalledTimes(1);

    // 不在宽限时再次 cancel 不再广播
    h.handle.cancel();
    expect(h.onGraceCancel).toHaveBeenCalledTimes(1);

    // cancel 后即使时钟已到原 deadline，下一次 tick 也不会立即 onExpire，也不会重新进入宽限
    h.state.nowMs = 30_000;
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onExpire).not.toHaveBeenCalled();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);

    // 后续多个 tick 仍不重新进入宽限
    h.state.nowMs = 60_000;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);

    // 检测器再次命中 → 重新武装；随后未命中 → 再次进入宽限
    h.state.detect = async () => HIT;
    h.state.nowMs = 70_000;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);
    h.state.detect = async () => null;
    h.state.nowMs = 80_000;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledTimes(2);
    expect(h.onGraceStart).toHaveBeenLastCalledWith(110_000);
  });

  it("stop() 后 tick/cancel 不再产生任何回调", async () => {
    const h = createHarness({ now: 0 });
    h.state.detect = async () => HIT;
    await h.handle.tick();
    h.state.detect = async () => null;
    await h.handle.tick();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);

    h.handle.stop();
    h.handle.cancel();
    expect(h.onGraceCancel).not.toHaveBeenCalled();

    h.state.nowMs = 100_000;
    await h.handle.tick();
    expect(h.onExpire).not.toHaveBeenCalled();
    expect(h.onGraceStart).toHaveBeenCalledTimes(1);
  });

  it("上一 tick 未完成时重入会被忽略", async () => {
    const h = createHarness({ now: 0 });
    let resolveDetect: ((hit: MeetingDetectionHit | null) => void) | null = null;
    const detect = vi.fn(
      () =>
        new Promise<MeetingDetectionHit | null>((resolve) => {
          resolveDetect = resolve;
        }),
    );
    h.state.detect = detect;
    const first = h.handle.tick();
    // 等 readSettings 的微任务完成，detectApp 已被调用且处于等待中
    await Promise.resolve();
    await Promise.resolve();
    const second = h.handle.tick();
    expect(detect).toHaveBeenCalledTimes(1);
    resolveDetect?.(HIT);
    await first;
    await second;
    expect(detect).toHaveBeenCalledTimes(1);
  });

  it("tick 等待 detectApp 期间 cancel() → 恢复后不重新进入宽限、不触发回调", async () => {
    const h = createHarness({ now: 0 });
    h.state.detect = async () => HIT;
    await h.handle.tick(); // everSeen = true

    let resolveDetect: ((hit: MeetingDetectionHit | null) => void) | null = null;
    h.state.detect = () =>
      new Promise<MeetingDetectionHit | null>((resolve) => {
        resolveDetect = resolve;
      });
    const pending = h.handle.tick();
    // 等 readSettings 的微任务完成，detectApp 已被调用且处于等待中
    await Promise.resolve();
    await Promise.resolve();
    expect(resolveDetect).not.toBeNull();

    // 用户点「继续记录」后，在飞 tick 的旧检测结果才返回
    h.handle.cancel();
    resolveDetect?.(null);
    await pending;

    expect(h.onGraceStart).not.toHaveBeenCalled();
    expect(h.onExpire).not.toHaveBeenCalled();
    expect(h.onGraceCancel).not.toHaveBeenCalled();
  });

  it("tick 等待 detectApp 期间 stop() → 恢复后不产生任何回调", async () => {
    const h = createHarness({ now: 0 });
    h.state.detect = async () => HIT;
    await h.handle.tick();

    let resolveDetect: ((hit: MeetingDetectionHit | null) => void) | null = null;
    h.state.detect = () =>
      new Promise<MeetingDetectionHit | null>((resolve) => {
        resolveDetect = resolve;
      });
    const pending = h.handle.tick();
    await Promise.resolve();
    await Promise.resolve();
    expect(resolveDetect).not.toBeNull();

    h.handle.stop();
    resolveDetect?.(null);
    await pending;

    expect(h.onGraceStart).not.toHaveBeenCalled();
    expect(h.onExpire).not.toHaveBeenCalled();
    expect(h.onGraceCancel).not.toHaveBeenCalled();
  });
});
