// turnHeader 本轮用量投影测试（P0 Task 2）。
// 形态与同目录 product-projection.test.ts 一致：事件序列进、投影断言出。
import { describe, expect, it } from "vitest";
import type { EventId, SessionEvent, SessionEventType as SessionEventTypeUnion, SessionId, TraceId, TurnId } from "@quin/contracts";
import { SessionEventType } from "@quin/contracts";
import type { TurnHeaderRow } from "@quin/shared/quin-protocol-v4";
import { ProductProjection } from "../src/quin-protocol-v4/index.js";

class EventLog {
  private seq = 0;
  readonly events: SessionEvent[] = [];

  constructor(private readonly sessionId = "session-1") {}

  push(
    type: SessionEventTypeUnion,
    payload: unknown,
    opts: { timestampMs?: number; turnId?: string } = {},
  ): SessionEvent {
    this.seq += 1;
    const event: SessionEvent = {
      id: `event-${this.seq}` as EventId,
      sessionId: this.sessionId as SessionId,
      turnId: opts.turnId as TurnId | undefined,
      type,
      timestamp: new Date(opts.timestampMs ?? 1_700_000_000_000 + this.seq * 1000),
      traceId: "trace-1" as TraceId,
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

function readTurnHeader(projection: ProductProjection, turnId: string): TurnHeaderRow | undefined {
  const rows = projection.getSnapshot().rows.window;
  return rows.find((row) => row.kind === "turnHeader" && row.turnId === turnId) as
    | TurnHeaderRow
    | undefined;
}

describe("ProductProjection turnHeader 本轮用量", () => {
  it("主轮两次 ModelComplete 后 turnHeader 累计本轮用量", () => {
    const log = new EventLog();
    const turnId = "turn-1";
    log.push(SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 });
    log.push(SessionEventType.TurnStarted, { turnNumber: 1, input: "hi" }, { turnId });
    // 第一个模型请求：TTFT 1400ms，2 个工具调用。
    log.push(
      SessionEventType.ModelComplete,
      {
        content: "step-1",
        stopReason: "tool_use",
        querySource: "main_turn",
        toolCallCount: 2,
        timeToFirstTokenMs: 1_400,
        usage: {
          inputTokens: 1_200,
          outputTokens: 200,
          cacheReadTokens: 500,
          cacheWriteTokens: 100,
          reasoningTokens: 30,
        },
      },
      { turnId },
    );
    // 第二个模型请求：payload 级 usage/toolCallCount 是单请求值，TTFT 不得覆盖首请求。
    log.push(
      SessionEventType.ModelComplete,
      {
        content: "step-2",
        stopReason: "end_turn",
        querySource: "main_turn",
        toolCallCount: 1,
        timeToFirstTokenMs: 900,
        usage: {
          inputTokens: 800,
          outputTokens: 100,
          cacheReadTokens: 300,
          cacheWriteTokens: 0,
          reasoningTokens: 10,
        },
      },
      { turnId },
    );

    const header = readTurnHeader(replay(log.events), turnId);
    expect(header?.inputTokens).toBe(2_000);
    expect(header?.outputTokens).toBe(300);
    expect(header?.cacheReadTokens).toBe(800);
    expect(header?.cacheWriteTokens).toBe(100);
    expect(header?.reasoningTokens).toBe(40);
    expect(header?.modelRequestCount).toBe(2);
    // toolCallCount 是单请求值，turnHeader 必须累计本轮。
    expect(header?.toolCallCount).toBe(3);
    // TTFT 语义：本轮首个模型请求的首字延迟，后续请求不覆盖。
    expect(header?.timeToFirstTokenMs).toBe(1_400);
  });

  it("hydrationOnly 合成事件不累加本轮明细，但保留既有 outputTokens 累计", () => {
    const log = new EventLog();
    const turnId = "turn-1";
    log.push(SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 });
    log.push(SessionEventType.TurnStarted, { turnNumber: 1, input: "hi" }, { turnId });
    // 冷恢复合成事件：即使载荷带了非零用量，也不得据此伪造本轮明细（查不到不补零）。
    log.push(
      SessionEventType.ModelComplete,
      {
        content: "",
        stopReason: "end_turn",
        querySource: "main_turn",
        hydrationOnly: true,
        toolCallCount: 0,
        timeToFirstTokenMs: 500,
        usage: {
          inputTokens: 1_200,
          outputTokens: 200,
          cacheReadTokens: 500,
          cacheWriteTokens: 100,
          reasoningTokens: 30,
        },
      },
      { turnId },
    );

    const header = readTurnHeader(replay(log.events), turnId);
    expect(header).toBeDefined();
    // 既有行为：outputTokens 仍按原口径累加。
    expect(header?.outputTokens).toBe(200);
    // 新增明细字段保持未知，不降级成 0。
    expect(header?.inputTokens).toBeUndefined();
    expect(header?.cacheReadTokens).toBeUndefined();
    expect(header?.cacheWriteTokens).toBeUndefined();
    expect(header?.reasoningTokens).toBeUndefined();
    expect(header?.modelRequestCount).toBeUndefined();
    expect(header?.toolCallCount).toBeUndefined();
    expect(header?.timeToFirstTokenMs).toBeUndefined();
  });

  it("子代理轮不累加到主 turnHeader", () => {
    const log = new EventLog();
    const turnId = "turn-1";
    log.push(SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 });
    log.push(SessionEventType.TurnStarted, { turnNumber: 1, input: "hi" }, { turnId });
    log.push(
      SessionEventType.ModelComplete,
      {
        content: "child",
        stopReason: "end_turn",
        querySource: "subagent",
        usage: { inputTokens: 999, outputTokens: 111, reasoningTokens: 7 },
      },
      { turnId },
    );

    const header = readTurnHeader(replay(log.events), turnId);
    expect(header).toBeDefined();
    expect(header?.inputTokens).toBeUndefined();
    expect(header?.outputTokens).toBeUndefined();
    expect(header?.modelRequestCount).toBeUndefined();
  });
});
