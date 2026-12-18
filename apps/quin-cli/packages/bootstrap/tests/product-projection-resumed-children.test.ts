// B5（2.8.0）：SendMessage 恢复回执参与活动头像边界。
// 「恢复运行中」只靠持久化的工具固定回执还原，SubagentSpawned 本身不落库（仅在内存）。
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

// 生产约定：child session id 由 agentId 派生（core/subagent/runner.ts 的 createSessionId(`subagent_${agentId}`)，
// contracts 的 createSessionId 会加 `sess_` 前缀）。
const AGENT = "agent-resumed";
const CHILD = `sess_subagent_${AGENT}`;
const AGENT_OTHER = "agent-other";
const OTHER = `sess_subagent_${AGENT_OTHER}`;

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

function pushTurnStart(log: EventLog, turnNumber: number): void {
  log.push(
    SessionEventType.TurnStarted,
    {
      turnNumber,
      input: `go ${turnNumber}`,
      inputId: `command-${turnNumber}`,
      messageId: `user-${turnNumber}`,
    },
    { turnId: `turn-${turnNumber}` },
  );
}

function pushSpawn(log: EventLog, childSessionId: string, turnId: string): void {
  log.push(
    SessionEventType.SubagentSpawned,
    {
      agentId: childSessionId === CHILD ? AGENT : AGENT_OTHER,
      agentType: "Explore",
      childSessionId,
      description: "explore",
      parentToolCallId: `call-${childSessionId}`,
      prompt: "explore",
      status: "running",
    },
    { turnId },
  );
}

function pushStop(log: EventLog, childSessionId: string, turnId: string): void {
  log.push(
    SessionEventType.SubagentStopped,
    {
      agentId: childSessionId === CHILD ? AGENT : AGENT_OTHER,
      agentType: "Explore",
      childSessionId,
      parentToolCallId: `call-${childSessionId}`,
      status: "completed",
    },
    { turnId },
  );
}

function pushSendMessageResult(log: EventLog, text: string, success = true): void {
  log.push(
    SessionEventType.ToolCallScheduled,
    {
      toolCallId: "tc-send-message",
      toolName: "SendMessage",
      input: { to: AGENT, message: "check again" },
      schedule: { parallelGroups: [["tc-send-message"]], executionOrder: ["tc-send-message"] },
    },
    { turnId: "turn-3" },
  );
  log.push(
    SessionEventType.ToolCallResult,
    {
      toolCallId: "tc-send-message",
      duration: 5,
      result: { success, content: text },
    },
    { turnId: "turn-3" },
  );
}

/**
 * 头像边界里先收起了 CHILD（已结束），再让另一个 child 处于运行中并触发一次边界推进。
 * 这样后续恢复回执能否撤销收起才有可观察的差异。
 */
function boundaryDismissesChild(log: EventLog): void {
  log.push(SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 });
  pushTurnStart(log, 1);
  pushSpawn(log, CHILD, "turn-1");
  pushStop(log, CHILD, "turn-1");
  // 真实输入建立摘要边界：已结束的 CHILD 归入历史。
  pushTurnStart(log, 2);
  // 并行 child 启动推进头像边界，收起的 CHILD 沿用摘要边界。
  pushSpawn(log, OTHER, "turn-2");
  pushTurnStart(log, 3);
  const boundary = project(log.events).getSnapshot().activityAvatarDismissed;
  expect(boundary?.subagentIds ?? []).toContain(CHILD);
  expect(boundary?.subagentIds ?? []).not.toContain(OTHER);
}

describe("SendMessage 恢复回执与活动头像边界", () => {
  it("恢复回执撤销头像边界的收起", () => {
    const log = new EventLog();
    boundaryDismissesChild(log);
    pushSendMessageResult(
      log,
      `Agent "${AGENT}" was stopped (completed); resumed it in the background with your message. You'll be notified when it finishes. Output: /tmp/agent/output.txt`,
    );

    const boundary = project(log.events).getSnapshot().activityAvatarDismissed;
    expect(boundary?.subagentIds ?? []).not.toContain(CHILD);
  });

  it("只在成功后认固定回执：失败结果与 steer 文案不算恢复", () => {
    for (const scenario of [
      {
        success: false,
        text: `Agent "${AGENT}" was stopped (completed); resumed it in the background with your message.`,
      },
      {
        success: true,
        text: `Message msg_1 was sent to its active turn for local agent ${AGENT}.`,
      },
    ] as const) {
      const log = new EventLog();
      boundaryDismissesChild(log);
      pushSendMessageResult(log, scenario.text, scenario.success);

      expect(
        project(log.events).getSnapshot().activityAvatarDismissed?.subagentIds ?? [],
      ).toContain(CHILD);
    }
  });
});
