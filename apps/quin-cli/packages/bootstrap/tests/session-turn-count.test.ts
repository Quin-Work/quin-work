// 会话级轮次（snapshot.usage.cumulative.turnCount）投影测试。
// 形态与同目录 v4TurnHeaderUsageProjection.test.ts 一致：事件序列进、投影断言出。
import { describe, expect, it } from "vitest";
import type {
  EventId,
  SessionEvent,
  SessionEventType as SessionEventTypeUnion,
  SessionId,
  TraceId,
  TurnId,
} from "@quin/contracts";
import { SessionEventType } from "@quin/contracts";
import { ProductProjection } from "../src/quin-protocol-v4/index.js";
import { HYDRATION_TRACE_ID } from "../src/quin-protocol-v4/replay.js";
import { resolveSessionAutoCompactThreshold } from "../src/quin-protocol/session-auto-compact-threshold.js";

class EventLog {
  private seq = 0;
  readonly events: SessionEvent[] = [];

  constructor(private readonly sessionId = "session-1") {}

  push(
    type: SessionEventTypeUnion,
    payload: unknown,
    opts: { timestampMs?: number; turnId?: string; traceId?: string } = {},
  ): SessionEvent {
    this.seq += 1;
    const event: SessionEvent = {
      id: `event-${this.seq}` as EventId,
      sessionId: this.sessionId as SessionId,
      turnId: opts.turnId as TurnId | undefined,
      type,
      timestamp: new Date(opts.timestampMs ?? 1_700_000_000_000 + this.seq * 1000),
      traceId: (opts.traceId ?? "trace-1") as TraceId,
      sequenceNumber: this.seq,
      payload,
    };
    this.events.push(event);
    return event;
  }
}

function replay(events: readonly SessionEvent[]): ProductProjection {
  const projection = new ProductProjection("session-1", "epoch-1");
  for (const event of events) projection.applyEvent(event);
  return projection;
}

function turnCountOf(projection: ProductProjection): number | undefined {
  return projection.getSnapshot().usage.cumulative.turnCount;
}

describe("ProductProjection 会话轮次", () => {
  it("连续两个 live turn 后累计为 2", () => {
    const log = new EventLog();
    log.push(SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 });
    log.push(SessionEventType.TurnStarted, { turnNumber: 1, input: "hi" }, { turnId: "turn-1" });
    log.push(SessionEventType.TurnStarted, { turnNumber: 2, input: "again" }, { turnId: "turn-2" });

    expect(turnCountOf(replay(log.events))).toBe(2);
  });

  it("冷恢复合成重放不计入，种子回填后重放也不翻倍", () => {
    const log = new EventLog();
    // transcript 冷恢复的合成 TurnStarted 带 HYDRATION_TRACE_ID：只是重新物化历史。
    log.push(
      SessionEventType.TurnStarted,
      { turnNumber: 1, input: "h1" },
      { turnId: "hydrate-turn-1", traceId: HYDRATION_TRACE_ID },
    );
    log.push(
      SessionEventType.TurnStarted,
      { turnNumber: 2, input: "h2" },
      { turnId: "hydrate-turn-2", traceId: HYDRATION_TRACE_ID },
    );

    const projection = replay(log.events);
    // 合成重放不加轮次；新快照的初始轮次是真实的 0（不是未知，也不会翻倍）。
    expect(turnCountOf(projection)).toBe(0);

    // gateway 顺序：rehydrate 之后应用持久种子；种子若带轮次则直接回填。
    projection.seedUsage({
      contextWindow: { usedTokens: 1_000, maxTokens: 200_000, autoCompactThresholdTokens: null },
      cumulative: { turnCount: 2 },
    });
    expect(turnCountOf(projection)).toBe(2);

    // 同一批合成事件再重放一次（例如订阅触发重物化）也不得累加。
    for (const event of log.events) projection.applyEvent(event);
    expect(turnCountOf(projection)).toBe(2);

    // 只有真正新开始的一轮才 +1。
    projection.applyEvent(
      log.push(SessionEventType.TurnStarted, { turnNumber: 3, input: "live" }, { turnId: "turn-3" }),
    );
    expect(turnCountOf(projection)).toBe(3);
  });

  it("一次 queue drain 切出多个 product turn 时按批累加", () => {
    const log = new EventLog();
    log.push(SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 });
    log.push(SessionEventType.TurnStarted, { turnNumber: 1, input: "hi" }, { turnId: "turn-1" });
    log.push(
      SessionEventType.TurnSteerDrained,
      {
        pendingInputIds: ["pi-1", "pi-2"],
        targetTurnId: "turn-1",
        drainedInputs: [
          {
            pendingInputId: "pi-1",
            messageId: "message-1",
            text: "one",
            delivery: "queue",
            intent: { queueItemId: "pi-1", kind: "sendText" },
          },
          {
            pendingInputId: "pi-2",
            messageId: "message-2",
            text: "two",
            delivery: "queue",
            intent: { queueItemId: "pi-2", kind: "sendText" },
          },
        ],
      },
      { turnId: "turn-1" },
    );

    // 1 个 TurnStarted + 2 个 drain 切段 = 3 轮。
    expect(turnCountOf(replay(log.events))).toBe(3);
  });
});

describe("自动压缩阈值种子", () => {
  it("冷恢复 seedUsage 把阈值写入上下文快照", () => {
    const projection = new ProductProjection("session-1", "epoch-1");
    projection.seedUsage({
      contextWindow: {
        usedTokens: 30_000,
        maxTokens: 200_000,
        autoCompactThresholdTokens: 152_150,
      },
    });

    expect(projection.getSnapshot().usage.contextWindow).toMatchObject({
      usedTokens: 30_000,
      maxTokens: 200_000,
      autoCompactThresholdTokens: 152_150,
    });
  });

  it("冷恢复已重放 ModelSelected 时，种子仍补齐日志不携带的压缩阈值", () => {
    const log = new EventLog();
    log.push(SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 });
    log.push(
      SessionEventType.ModelSelected,
      {
        modelSelection: { providerId: "anthropic", modelId: "claude-4" },
        contextWindow: 200_000,
      },
      { traceId: HYDRATION_TRACE_ID },
    );
    const projection = replay(log.events);
    projection.seedUsage({
      contextWindow: {
        usedTokens: 10_000,
        maxTokens: 200_000,
        autoCompactThresholdTokens: 152_150,
      },
    });

    // maxTokens 仍以事件为权威；只补日志没有的派生阈值。
    expect(projection.getSnapshot().usage.contextWindow).toMatchObject({
      usedTokens: 10_000,
      maxTokens: 200_000,
      autoCompactThresholdTokens: 152_150,
    });
  });

  it("按当前模型容量与 compact 配置计算真值（复用 core/policy 公式）", () => {
    // floor((200000 - min(32000, 21000)) * 0.85) = 152150。
    expect(
      resolveSessionAutoCompactThreshold({
        contextWindow: 200_000,
        maxOutputTokens: 32_000,
        compact: undefined,
      }),
    ).toBe(152_150);
    // 模型输出上限低于 21K 时只用模型值做预留。
    expect(
      resolveSessionAutoCompactThreshold({
        contextWindow: 100_000,
        maxOutputTokens: 8_000,
        compact: { enabled: true },
      }),
    ).toBe(78_200);
  });

  it("拿不到模型容量或 compact 关闭时保持 null（UI 显示 —）", () => {
    // 模型已删：拿不到 contextWindow。
    expect(
      resolveSessionAutoCompactThreshold({
        contextWindow: undefined,
        maxOutputTokens: 32_000,
        compact: undefined,
      }),
    ).toBeNull();
    expect(
      resolveSessionAutoCompactThreshold({
        contextWindow: 200_000,
        maxOutputTokens: 32_000,
        compact: { enabled: false },
      }),
    ).toBeNull();
  });
});
