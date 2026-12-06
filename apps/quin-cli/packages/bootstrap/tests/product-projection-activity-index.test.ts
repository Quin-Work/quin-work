// 1.9.0 · 3.9/3.10：投影活动索引（三张完整表 + 派生计数 + 结束摘要 + 收起标记）。
// 事件序列进、快照断言出，与 product-projection.test.ts 同一形态。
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

function project(events: readonly SessionEvent[]): ProductProjection {
  const projection = new ProductProjection("session-1", "epoch-1");
  for (const event of events) projection.applyEvent(event);
  return projection;
}

function spawn(log: EventLog, childSessionId: string, agentId = `agent-${childSessionId}`): void {
  log.push(
    SessionEventType.SubagentSpawned,
    {
      agentId,
      agentType: "Explore",
      childSessionId,
      description: "explore",
      parentToolCallId: `call-${agentId}`,
      prompt: "explore",
      status: "running",
    },
    { turnId: "turn-1" },
  );
}

function stop(log: EventLog, childSessionId: string, status: "completed" | "failed"): void {
  log.push(
    SessionEventType.SubagentStopped,
    {
      agentId: `agent-${childSessionId}`,
      agentType: "Explore",
      childSessionId,
      parentToolCallId: `call-agent-${childSessionId}`,
      status,
    },
    { turnId: "turn-1" },
  );
}

describe("投影活动索引", () => {
  it("结束摘要按 endedAt 倒序截断到 100 条，并截断正文长度", () => {
    const projection = new ProductProjection("session-1", "epoch-1");
    const ended = Array.from({ length: 150 }, (_, index) => ({
      childSessionId: `sess_child_${index}`,
      agentId: `agent-${index}`,
      subagentType: "Explore",
      title: "t".repeat(300),
      summary: "s".repeat(5000),
      status: "success" as const,
      endedAt: 1_700_000_000_000 + index,
    }));

    projection.seedSubagents({
      revision: 1,
      childSessionIds: ended.map((item) => item.childSessionId),
      running: [],
      ended,
    });

    const state = projection.getSnapshot().subagents;
    expect(state?.ended).toHaveLength(100);
    // 最新的在前。
    expect(state?.ended?.[0]?.childSessionId).toBe("sess_child_149");
    expect(state?.ended?.[0]?.title).toHaveLength(256);
    expect(state?.ended?.[0]?.summary).toHaveLength(4096);
  });

  it("完成数只计成功的独立 child 与已完成的 run，Workflow child 不重复计", () => {
    const log = new EventLog();
    log.push(SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 });
    log.push(
      SessionEventType.TurnStarted,
      { turnNumber: 1, input: "go", inputId: "command-1", messageId: "user-1" },
      { turnId: "turn-1" },
    );
    spawn(log, "sess_child_1");
    stop(log, "sess_child_1", "completed");
    spawn(log, "sess_child_2");
    stop(log, "sess_child_2", "failed");

    const projection = project(log.events);
    expect(projection.getSnapshot().completedActivityCount).toBe(1);

    // workflow 完整历史：child_1 归入 workflow，run 已完成 → 仍为 1（不重复计）。
    projection.seedWorkflowActivityHistory({
      runs: [{ runId: "run-1", status: "completed", sequence: 3 }],
      childSessionIds: ["sess_child_1"],
    });
    expect(projection.getSnapshot().completedActivityCount).toBe(1);
  });

  it("完整历史读取失败时计数为未知（null），不伪装成 0", () => {
    const projection = new ProductProjection("session-1", "epoch-1");
    expect(projection.getSnapshot().completedActivityCount).toBe(0);

    projection.seedWorkflowActivityHistory(null);
    expect(projection.getSnapshot().completedActivityCount).toBeNull();

    // 下一次成功读取解除未知状态。
    projection.seedWorkflowActivityHistory({ runs: [], childSessionIds: [] });
    expect(projection.getSnapshot().completedActivityCount).toBe(0);
  });

  it("模型重新拉起已收起明细里的 child 时撤销该条收起", () => {
    const log = new EventLog();
    log.push(SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 });
    log.push(
      SessionEventType.TurnStarted,
      { turnNumber: 1, input: "go", inputId: "command-1", messageId: "user-1" },
      { turnId: "turn-1" },
    );
    spawn(log, "sess_child_1");
    stop(log, "sess_child_1", "completed");
    // 下一条真实用户输入收起上一轮结束明细。
    log.push(
      SessionEventType.TurnStarted,
      { turnNumber: 2, input: "again", inputId: "command-2", messageId: "user-2" },
      { turnId: "turn-2" },
    );

    const projection = project(log.events);
    expect(projection.getSnapshot().activitySummaryDismissed?.subagentIds).toContain(
      "sess_child_1",
    );

    // 同一 child 再次启动：撤销收起，新一轮结果必须可见。
    log.push(
      SessionEventType.SubagentSpawned,
      {
        agentId: "agent-sess_child_1",
        agentType: "Explore",
        childSessionId: "sess_child_1",
        description: "again",
        parentToolCallId: "call-agent-sess_child_1",
        prompt: "again",
        status: "running",
      },
      { turnId: "turn-2" },
    );
    for (const event of log.events.slice(-1)) projection.applyEvent(event);
    expect(projection.getSnapshot().activitySummaryDismissed?.subagentIds ?? []).not.toContain(
      "sess_child_1",
    );
  });
});
