import { Emitter } from "@quin/rpc";
import type {
  IQuinAgentService,
  QuinAgentRuntimeLifecycleEvent,
  QuinAgentWorkspaceTarget,
} from "@quin/services";
import type { ConversationActivityFact } from "@quin/shared/quin-protocol-v4";
import { describe, expect, it } from "vitest";
import { createTaskActivityTracker } from "../src/server-core/taskActivityTracker.js";

function fact(kind: "turn.started" | "turn.terminal", sessionId: string): ConversationActivityFact {
  const base = {
    version: 1 as const,
    eventId: `${kind}-${sessionId}`,
    eventSeq: 1,
    occurredAt: Date.now(),
    sessionId,
  };
  return kind === "turn.started"
    ? { ...base, kind }
    : { ...base, kind, status: "success" as const };
}

describe("Core-local TaskActivityTracker", () => {
  it("counts authoritative turn facts for all workspace clients and deduplicates by workspaceKey + sessionId", () => {
    const lifecycle = new Emitter<QuinAgentRuntimeLifecycleEvent>();
    const activityByWorkspace = new Map<string, Emitter<ConversationActivityFact>>();
    const workspaceKey = (target: QuinAgentWorkspaceTarget): string =>
      target.workspaceIdentity?.trim() || target.workspacePath;
    const agentService = {
      onAgentRuntimeLifecycle: lifecycle.event,
      onDynamicConversationActivityFact(target: QuinAgentWorkspaceTarget) {
        const key = workspaceKey(target);
        let emitter = activityByWorkspace.get(key);
        if (!emitter) {
          emitter = new Emitter<ConversationActivityFact>();
          activityByWorkspace.set(key, emitter);
        }
        return emitter.event;
      },
    } as Pick<IQuinAgentService, "onAgentRuntimeLifecycle" | "onDynamicConversationActivityFact">;
    const tracker = createTaskActivityTracker(agentService);
    const targetA = { workspacePath: "/same/path", workspaceIdentity: "ssh://host-a/repo" };
    const targetB = { workspacePath: "/same/path", workspaceIdentity: "ssh://host-b/repo" };
    lifecycle.fire({
      ...targetA,
      workspaceKey: targetA.workspaceIdentity,
      runtimeIdentity: { generation: 1, identity: "runtime-a", workspaceKey: targetA.workspaceIdentity },
      state: "available",
    });
    lifecycle.fire({
      ...targetB,
      workspaceKey: targetB.workspaceIdentity,
      runtimeIdentity: { generation: 1, identity: "runtime-b", workspaceKey: targetB.workspaceIdentity },
      state: "available",
    });

    activityByWorkspace.get(targetA.workspaceIdentity)?.fire(fact("turn.started", "session-1"));
    activityByWorkspace.get(targetA.workspaceIdentity)?.fire(fact("turn.started", "session-1"));
    activityByWorkspace.get(targetB.workspaceIdentity)?.fire(fact("turn.started", "session-1"));
    expect(tracker.readRunningTaskCount()).toBe(2);

    activityByWorkspace.get(targetA.workspaceIdentity)?.fire(fact("turn.terminal", "session-1"));
    expect(tracker.readRunningTaskCount()).toBe(1);

    lifecycle.fire({
      ...targetB,
      workspaceKey: targetB.workspaceIdentity,
      runtimeIdentity: { generation: 1, identity: "runtime-b", workspaceKey: targetB.workspaceIdentity },
      state: "unavailable",
    });
    expect(tracker.readRunningTaskCount()).toBe(0);
    tracker.dispose();
  });

  it("publishes count changes immediately for Supervisor task-activity snapshots", () => {
    const lifecycle = new Emitter<QuinAgentRuntimeLifecycleEvent>();
    const activity = new Emitter<ConversationActivityFact>();
    const agentService = {
      onAgentRuntimeLifecycle: lifecycle.event,
      onDynamicConversationActivityFact: () => activity.event,
    } as Pick<IQuinAgentService, "onAgentRuntimeLifecycle" | "onDynamicConversationActivityFact">;
    const tracker = createTaskActivityTracker(agentService);
    const counts: number[] = [];
    const subscription = tracker.onDidChangeRunningTaskCount((count) => counts.push(count));
    lifecycle.fire({
      workspacePath: "/repo",
      workspaceKey: "/repo",
      runtimeIdentity: { generation: 1, identity: "runtime", workspaceKey: "/repo" },
      state: "available",
    });
    activity.fire(fact("turn.started", "session"));
    activity.fire(fact("turn.terminal", "session"));
    expect(counts).toEqual([1, 0]);
    subscription.dispose();
    tracker.dispose();
  });
});
