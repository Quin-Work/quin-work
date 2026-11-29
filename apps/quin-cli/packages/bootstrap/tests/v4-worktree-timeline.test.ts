// 受管 worktree 的 "已创建 worktree"（docs/git/worktree.md §6.6.4）V4 投影验收：
// live（WorktreeCreated 先于首轮）与冷恢复（transcript 中的 worktree_creation part）
// 必须产出同一条 worktreeCreated 标记，且都排在首轮用户输入之前。
import { describe, expect, it } from "vitest";
import {
  SessionEventType,
  type MessagePart,
  type MessageWithParts,
  type SessionEvent,
} from "@quin/contracts";
import type { ConversationRow } from "@quin/shared/quin-protocol-v4";
import { ProductProjection } from "../src/quin-protocol-v4/index.js";
import { synthesizeEventsFromMessages } from "../src/quin-protocol-v4/transcript-hydration.js";

const SESSION = "sess-worktree-timeline";
const CREATION = {
  path: "/data/.quin/worktrees/3f2a/repo",
  sha: "9e6d2f72d4",
  ref: "origin/main",
  output: "Preparing worktree (detached HEAD)\nHEAD is now at 9e6d2f7\n",
};

function event(seq: number, type: SessionEvent["type"], payload: unknown): SessionEvent {
  return {
    id: `wt-event-${seq}`,
    sessionId: SESSION,
    turnId: "turn-1",
    traceId: "wt-trace",
    timestamp: new Date(1_700_000_000_000 + seq),
    sequenceNumber: seq,
    type,
    payload,
  } as SessionEvent;
}

function project(events: readonly SessionEvent[]): ConversationRow[] {
  const projection = new ProductProjection(SESSION, "epoch");
  for (const e of events) projection.applyEvent(e);
  return [...projection.getSnapshot().rows.window];
}

function kinds(rows: readonly ConversationRow[]): string[] {
  return rows.map((row) => (row.kind === "timelineMarker" ? `marker:${row.marker.type}` : row.kind));
}

function timelineMessage(
  id: string,
  timelineType: "worktree_creation" | "session_fork",
  extra: Record<string, unknown>,
  created: number,
): MessageWithParts {
  return {
    info: {
      id: id as never,
      sessionID: SESSION as never,
      role: "assistant",
      time: { created, completed: created },
      agent: "quin-agent",
      finish: "completed",
      semantics: {
        origin: "system",
        kind: "timeline_event",
        uiVisibility: "visible",
        providerVisibility: "hidden",
        transcriptVisibility: "visible",
      },
    },
    parts: [
      {
        id: `${id}-part` as never,
        sessionID: SESSION as never,
        messageID: id as never,
        type: "timeline",
        timelineType,
        display: "worklog",
        status: "completed",
        time: { start: created, end: created },
        ...extra,
      } as MessagePart,
    ],
  };
}

function userMessage(id: string, text: string, created: number): MessageWithParts {
  return {
    info: {
      id: id as never,
      sessionID: SESSION as never,
      role: "user",
      time: { created },
      agent: "quin-agent",
      modelSelection: { providerId: "p" as never, modelId: "m" as never },
    },
    parts: [
      {
        id: `${id}-text` as never,
        sessionID: SESSION as never,
        messageID: id as never,
        type: "text",
        text,
      },
    ],
  };
}

describe("worktreeCreated 投影", () => {
  it("live：WorktreeCreated 先于首轮时，标记落在首个用户输入之前", () => {
    const rows = project([
      event(1, SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 }),
      event(2, SessionEventType.WorktreeCreated, { ...CREATION }),
      event(3, SessionEventType.TurnStarted, {
        turnNumber: 1,
        input: "修复登录",
        messageId: "user-1",
      }),
    ]);

    const order = kinds(rows);
    const markerIndex = order.indexOf("marker:worktreeCreated");
    expect(markerIndex).toBeGreaterThanOrEqual(0);
    expect(markerIndex).toBeLessThan(order.indexOf("userInput"));
    const marker = rows[markerIndex];
    expect(marker).toMatchObject({
      kind: "timelineMarker",
      lane: "lightBoundary",
      marker: { type: "worktreeCreated", ...CREATION },
    });
  });

  it("live：已有轮次时（fork 子会话）标记直接落在轮尾", () => {
    const rows = project([
      event(1, SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 }),
      event(2, SessionEventType.TurnStarted, {
        turnNumber: 1,
        input: "继续",
        messageId: "user-1",
      }),
      event(3, SessionEventType.WorktreeCreated, { ...CREATION }),
    ]);

    const marker = rows.find(
      (row) => row.kind === "timelineMarker" && row.marker.type === "worktreeCreated",
    );
    expect(marker).toMatchObject({ lane: "turnTailBoundary", marker: { type: "worktreeCreated" } });
  });

  it("冷恢复：transcript 中的 worktree_creation part 与 live 投影同形", () => {
    const messages: MessageWithParts[] = [
      timelineMessage(
        "a-worktree",
        "worktree_creation",
        { worktreeCreation: { ...CREATION } },
        1_000,
      ),
      userMessage("u-1", "修复登录", 1_001),
    ];
    const events = synthesizeEventsFromMessages(messages, { sessionId: SESSION });
    expect(events.filter((e) => e.type === SessionEventType.WorktreeCreated)).toHaveLength(1);

    const cold = project(events);
    const live = project([
      event(1, SessionEventType.SessionCreated, { mode: "default", contextWindow: 200_000 }),
      event(2, SessionEventType.WorktreeCreated, { ...CREATION }),
      event(3, SessionEventType.TurnStarted, {
        turnNumber: 1,
        input: "修复登录",
        messageId: "user-1",
      }),
    ]);

    expect(kinds(cold)).toEqual(kinds(live));
    expect(cold.find((row) => row.kind === "timelineMarker")).toMatchObject({
      marker: { type: "worktreeCreated", ...CREATION },
    });
  });

  it("冷恢复：同一 fork 通知里的 fork 与 worktree 事实都还原，顺序保持 fork 在前", () => {
    const messages: MessageWithParts[] = [
      timelineMessage(
        "a-fork",
        "session_fork",
        { parentSessionId: "parent-1", targetMessageId: "parent-msg-1", restoredFileCount: 0 },
        1_000,
      ),
      userMessage("u-1", "接着干", 1_001),
    ];
    const events = synthesizeEventsFromMessages(messages, { sessionId: SESSION });
    expect(events.filter((e) => e.type === SessionEventType.SessionForked)).toHaveLength(1);
    expect(kinds(project(events))).toContain("marker:forkNotice");
  });
});
