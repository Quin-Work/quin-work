import { describe, expect, it } from "vitest";
import { createStreamRateTracker } from "../src/v4/composer/usageStatusBar/streamRateTracker.js";

function rows(turnId: string, text: string, complete = false) {
  return [
    { kind: "turnHeader", turnId, state: complete ? "completedSuccess" : "running" },
    { kind: "assistantText", turnId, text },
  ] as never;
}

// 构造单个 turnHeader 行，state 缺省为 running。
function header(turnId: string, state: "running" | "completedSuccess" = "running") {
  return { kind: "turnHeader", turnId, state };
}

// 构造文本行；kind 可为正文或思考。
function text(turnId: string, value: string, kind: "assistantText" | "reasoning" = "assistantText") {
  return { kind, turnId, text: value };
}

describe("createStreamRateTracker", () => {
  it("按字符增量估算速率", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest(rows("t1", "a".repeat(100)));
    t = 3_000;
    tracker.ingest(rows("t1", "a".repeat(500)));
    expect(tracker.read()).toBe(200);
  });

  it("完成后清空并返回 null", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest(rows("t1", "a".repeat(100)));
    t = 3_000;
    tracker.ingest(rows("t1", "a".repeat(500), true));
    expect(tracker.read()).toBeNull();
  });

  it("切换轮次后重新计时", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest(rows("t1", "a".repeat(100)));
    t = 2_000;
    tracker.ingest(rows("t2", "b".repeat(50)));
    expect(tracker.read()).toBeNull();
  });

  // C1 回归：窗口里同时有历史已完成轮与当前 running 轮时，应取最后一个 turnHeader。
  it("窗口含历史已完成轮时按当前轮计时", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest([
      header("t0", "completedSuccess"),
      text("t0", "旧".repeat(300)),
      header("t1"),
      text("t1", "a".repeat(100)),
    ] as never);
    t = 3_000;
    tracker.ingest([
      header("t0", "completedSuccess"),
      text("t0", "旧".repeat(300)),
      header("t1"),
      text("t1", "a".repeat(500)),
    ] as never);
    expect(tracker.read()).toBe(200);
  });

  it("空闲超过 2s 后 read 返回 null", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest(rows("t1", "a".repeat(100)));
    t = 2_000;
    tracker.ingest(rows("t1", "a".repeat(300)));
    t = 5_000; // 距最后样本 3s，超过 2s 阈值
    expect(tracker.read()).toBeNull();
  });

  it("跨窗口滑动后速率只反映最近增量", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    // 前 3s 快增（200 cps），后 3s 慢增（50 cps）。
    const lengths = [100, 300, 500, 550, 600, 650];
    lengths.forEach((length, index) => {
      t = 1_000 + index * 1_000;
      tracker.ingest(rows("t1", "a".repeat(length)));
    });
    // 早期快增段被裁掉：只剩 t=3000（500）到 t=6000（650）的 150 字符 / 3s = 50 cps。
    expect(tracker.read()).toBe(50);
  });

  it("reasoning 行计入且同轮多条文本行累加", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest([
      header("t1"),
      text("t1", "a".repeat(40)),
      text("t1", "b".repeat(60), "reasoning"),
    ] as never);
    t = 2_000;
    tracker.ingest([
      header("t1"),
      text("t1", "a".repeat(140)),
      text("t1", "b".repeat(160), "reasoning"),
    ] as never);
    // 字符总数 100 → 300，1s 内 +200。
    expect(tracker.read()).toBe(200);
  });

  it("断流恢复后不把断流前样本当分母", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest(rows("t1", "a".repeat(100)));
    t = 2_000;
    tracker.ingest(rows("t1", "a".repeat(200)));
    // 断流 5s 后恢复：首个新字符只作为新窗口起点，不立刻给出跨空档的速率。
    t = 7_000;
    tracker.ingest(rows("t1", "a".repeat(210)));
    expect(tracker.read()).toBeNull();
    // 恢复后继续增长 1s：速率只覆盖恢复后的增量（100 字符 / 1s）。
    t = 8_000;
    tracker.ingest(rows("t1", "a".repeat(310)));
    expect(tracker.read()).toBe(100);
  });
});
