// 上游 a4b44451 packages/shared/src/web-remote-relay/domain/{retry,heartbeatTiming}.ts 的回归测试（Quin 侧补充）。
import { describe, expect, it } from "vitest";
import {
  getWebRemoteControlHeartbeatDelayMs,
  getWebRemoteControlHeartbeatJitterMs,
} from "./heartbeatTiming.js";
import { WebRemoteControlV2RetryPolicy, webRemoteControlV2PairState } from "./retry.js";

describe("relay V2 退避与心跳口径", () => {
  it("waiting 与 matched 是两种配对态", () => {
    expect(webRemoteControlV2PairState("matched")).toBe("paired");
    expect(webRemoteControlV2PairState("waiting")).toBe("waiting_terminal");
  });

  it("连接建立后的第一次重连落在打散窗口内，之后回到指数曲线", () => {
    const retry = new WebRemoteControlV2RetryPolicy(() => 0.5, {
      initialMs: 500,
      maxMs: 10_000,
      jitter: 0.2,
      spreadMs: 1_500,
    });
    retry.acknowledged();
    // spreadNext：0.5 * 1500 = 750，与指数曲线无关。
    expect(retry.nextDelay()).toBe(750);
    // 打散只用一次，失败后按 initialMs 起算。
    expect(retry.nextDelay()).toBe(500);
  });

  it("KICKED 一分钟内只给一次退避，其余返回 null 由上层判定终态", () => {
    let now = 1_000_000;
    const retry = new WebRemoteControlV2RetryPolicy(
      () => 0,
      { initialMs: 1_000, maxMs: 30_000, jitter: 0.2, spreadMs: 1_500 },
    );
    expect(retry.kickedDelay(now)).toBe(2_000);
    now += 59_999;
    expect(retry.kickedDelay(now)).toBeNull();
    now += 1;
    expect(retry.kickedDelay(now)).toBe(2_000);
  });

  it("心跳抖动必须小于基准间隔，避免退化成 0ms 风暴", () => {
    expect(getWebRemoteControlHeartbeatJitterMs(5_000, 9_999)).toBe(4_999);
    expect(getWebRemoteControlHeartbeatJitterMs(5_000, 0)).toBe(0);
    expect(getWebRemoteControlHeartbeatDelayMs(5_000, 1_000, () => 0)).toBe(4_000);
    expect(getWebRemoteControlHeartbeatDelayMs(5_000, 1_000, () => 0.9999999)).toBe(6_000);
  });
});
