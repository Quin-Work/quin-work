import { describe, expect, it, vi } from "vitest";
import {
  SessionEventType,
  createSessionId,
  createTurnId,
  type SessionEvent,
  type SessionId,
} from "@quin/contracts";
import type { RuntimeTaskSnapshot } from "../src/runtime-task/registry.js";
import { waitForChildRunEnd } from "../src/subagent/child-run-end.js";
import { createExploreSubagentPort } from "../src/subagent/runner.js";
import type { ParentTaskNotificationCommand } from "../src/subagent/runner.js";

describe("waitForChildRunEnd", () => {
  it("停车在有后台工作时通知 parked，后台工作结束才 resolve", async () => {
    const runtime = createFakeChildRuntime();
    const parked: number[] = [];
    const run = waitForChildRunEnd({
      runtime,
      turnError: () => undefined,
      onParked: (tasks) => parked.push(tasks.length),
      onUnparked: () => parked.push(-1),
      onCallbackError: () => {},
    });
    runtime.setTasks([runningTask("bash_1")]);
    await flushMicrotasks();

    expect(parked).toEqual([1]);
    let settled = false;
    void run.done.then(() => {
      settled = true;
    });
    await flushMicrotasks();
    expect(settled).toBe(false);

    runtime.setTasks([]);
    await run.done;
    expect(parked).toEqual([1]);
  });

  it("开始新的一轮时去掉 parked，SendMessage 只经 startTurnIfParked 判断", async () => {
    const runtime = createFakeChildRuntime();
    const calls: string[] = [];
    const run = waitForChildRunEnd({
      runtime,
      turnError: () => undefined,
      onParked: () => calls.push("parked"),
      onUnparked: () => calls.push("unparked"),
      onCallbackError: () => {},
    });
    runtime.setTasks([runningTask("bash_2")]);
    await flushMicrotasks();
    expect(calls).toEqual(["parked"]);

    // parked 期间 SendMessage 开新的一轮：入队后立即去掉 parked，之后的 SendMessage 不再看到它。
    expect(
      run.startTurnIfParked(() => {
        calls.push("enqueue");
        runtime.setActive(true);
      }),
    ).toBe(true);
    expect(calls).toEqual(["parked", "enqueue", "unparked"]);
    expect(run.startTurnIfParked(() => calls.push("enqueue-again"))).toBe(false);

    // 新一轮跑完、后台工作也没有了才结束。
    runtime.setTasks([]);
    runtime.setActive(false);
    await run.done;
  });

  it("首轮之后的 TurnError 让等待以它结束，即使队列里还有下一轮", async () => {
    const runtime = createFakeChildRuntime();
    let error: Error | undefined;
    const run = waitForChildRunEnd({
      runtime,
      turnError: () => error,
      onParked: () => {},
      onUnparked: () => {},
      onCallbackError: () => {},
    });
    runtime.setActive(true);
    await flushMicrotasks();
    error = new Error("parked turn failed");
    runtime.setActive(true);
    await expect(run.done).rejects.toThrow("parked turn failed");
  });

  it("回调抛错只交给 onCallbackError，等待照常继续", async () => {
    const runtime = createFakeChildRuntime();
    const callbackErrors: string[] = [];
    const run = waitForChildRunEnd({
      runtime,
      turnError: () => undefined,
      onParked: () => {
        throw new Error("registry exploded");
      },
      onUnparked: () => {},
      onCallbackError: (step, error) =>
        callbackErrors.push(`${step}:${error instanceof Error ? error.message : String(error)}`),
    });
    runtime.setTasks([runningTask("bash_4")]);
    await flushMicrotasks();
    expect(callbackErrors).toEqual(["parked:registry exploded"]);

    runtime.setTasks([]);
    await run.done;
  });

  it("取消时以取消原因结束", async () => {
    const runtime = createFakeChildRuntime();
    const controller = new AbortController();
    const run = waitForChildRunEnd({
      runtime,
      signal: controller.signal,
      turnError: () => undefined,
      onParked: () => {},
      onUnparked: () => {},
      onCallbackError: () => {},
    });
    controller.abort(new Error("stopped by user"));
    await expect(run.done).rejects.toThrow("stopped by user");
  });
});

describe("subagent parked 状态", () => {
  it("parked 写 registry 与 BackgroundTaskUpdated，unparked 去掉标记", async () => {
    const sessionId = createSessionId("subagent-parked-state");
    const events: SessionEvent[] = [];
    const childFinished = createDeferred<void>();
    const port = createExploreSubagentPort({
      createAgentId: () => "agent_parked_state",
      emitParentEvent: async (event) => {
        events.push(event);
      },
      enqueueParentTaskNotification: () => {},
      runExploreAgent: async (request) => {
        await request.onSessionReady?.();
        request.onParked?.({
          result: { events: [], response: "interim result" },
          runningBackgroundTasks: [runningTask("child_bash")],
        });
        await childFinished.promise;
        request.onUnparked?.();
        return {
          events: [],
          response: "final result",
          traceId: "trace_subagent_parked_state",
        };
      },
    });

    await port.start?.(createSubagentRunRequest(sessionId));
    await waitForCondition(async () => (await port.getTask?.("agent_parked_state"))?.parked === true);

    const parkedEvents = events.filter(
      (event) => event.type === SessionEventType.BackgroundTaskUpdated,
    );
    expect(parkedEvents.at(-1)?.payload).toMatchObject({ status: "running", parked: true });

    childFinished.resolve();
    await waitForCondition(
      async () => (await port.getTask?.("agent_parked_state"))?.status === "completed",
    );
    const task = await port.getTask?.("agent_parked_state");
    expect(task?.parked).toBeUndefined();
    expect(
      events.filter((event) => event.type === SessionEventType.BackgroundTaskUpdated).at(-1)?.payload,
    ).toMatchObject({ status: "running", parked: false });
  });

  it("进入终态的完成事件显式带 parked: false，快照不留 parked", async () => {
    const sessionId = createSessionId("subagent-parked-terminal");
    const events: SessionEvent[] = [];
    const childFinished = createDeferred<void>();
    const port = createExploreSubagentPort({
      createAgentId: () => "agent_parked_terminal",
      emitParentEvent: async (event) => {
        events.push(event);
      },
      enqueueParentTaskNotification: () => {},
      runExploreAgent: async (request) => {
        await request.onSessionReady?.();
        request.onParked?.({
          result: { events: [], response: "interim" },
          runningBackgroundTasks: [runningTask("child_bash")],
        });
        await childFinished.promise;
        return { events: [], response: "done", traceId: "trace_subagent_parked_terminal" };
      },
    });

    await port.start?.(createSubagentRunRequest(sessionId));
    await waitForCondition(
      async () => (await port.getTask?.("agent_parked_terminal"))?.parked === true,
    );
    childFinished.resolve();
    await waitForCondition(
      async () => (await port.getTask?.("agent_parked_terminal"))?.status === "completed",
    );

    expect((await port.getTask?.("agent_parked_terminal"))?.parked).toBeUndefined();
    const completed = events.find(
      (event) => event.type === SessionEventType.BackgroundTaskCompleted,
    );
    expect(completed?.payload).toMatchObject({ parked: false, status: "completed" });
  });
  it("parked 发中间通知，且不占用终态通知", async () => {
    const sessionId = createSessionId("subagent-parked-interim");
    const notifications: ParentTaskNotificationCommand[] = [];
    const childFinished = createDeferred<void>();
    const port = createExploreSubagentPort({
      createAgentId: () => "agent_parked_interim",
      emitParentEvent: async () => {},
      enqueueParentTaskNotification: (notification) => {
        notifications.push(notification);
      },
      runExploreAgent: async (request) => {
        await request.onSessionReady?.();
        request.onParked?.({
          result: { events: [], response: "interim result" },
          // 只有后台 Bash：没有在等的后台 Agent，parked 时要发中间通知。
          runningBackgroundTasks: [runningTask("child_bash")],
        });
        await childFinished.promise;
        return { events: [], response: "final result", traceId: "trace_parked_interim" };
      },
    });

    await port.start?.(createSubagentRunRequest(sessionId));
    await waitForCondition(() => notifications.length === 1);
    expect(notifications[0]?.originMeta).toMatchObject({
      backgroundSource: "subagent",
      subagentInterim: true,
      workId: "agent_parked_interim",
    });
    expect(notifications[0]?.text).toContain("<status>parked</status>");
    expect(notifications[0]?.text).toContain("is waiting on its own background work");
    expect(notifications[0]?.text).toContain("<result>interim result</result>");
    // 中间通知不占用终态通知：任务还没有被标成已通知。
    expect((await port.getTask?.("agent_parked_interim"))?.notified).not.toBe(true);

    childFinished.resolve();
    await waitForCondition(() => notifications.length === 2);
    expect(notifications[1]?.originMeta.subagentInterim).toBeUndefined();
    expect(notifications[1]?.text).toContain("<status>completed</status>");
    expect((await port.getTask?.("agent_parked_interim"))?.notified).toBe(true);
  });

  it("还有后台 Agent 在跑时不发中间通知（它的终态通知会开新一轮）", async () => {
    const sessionId = createSessionId("subagent-parked-waits-agent");
    const notifications: ParentTaskNotificationCommand[] = [];
    const childFinished = createDeferred<void>();
    const port = createExploreSubagentPort({
      createAgentId: () => "agent_parked_waits_agent",
      emitParentEvent: async () => {},
      enqueueParentTaskNotification: (notification) => {
        notifications.push(notification);
      },
      runExploreAgent: async (request) => {
        await request.onSessionReady?.();
        request.onParked?.({
          result: { events: [], response: "interim" },
          runningBackgroundTasks: [runningTask("child_agent", "local_agent")],
        });
        await childFinished.promise;
        return { events: [], response: "done", traceId: "trace_parked_waits_agent" };
      },
    });

    await port.start?.(createSubagentRunRequest(sessionId));
    await waitForCondition(
      async () => (await port.getTask?.("agent_parked_waits_agent"))?.parked === true,
    );
    expect(notifications).toEqual([]);

    childFinished.resolve();
    await waitForCondition(() => notifications.length === 1);
    expect(notifications[0]?.text).toContain("<status>completed</status>");
  });

});

interface FakeChildRuntime {
  hasActiveOrQueuedTurnWork(): boolean;
  onResidencyWorkChanged(notify: () => void): () => void;
  runningBackgroundTasks(): readonly RuntimeTaskSnapshot[];
  setActive(active: boolean): void;
  setTasks(tasks: readonly RuntimeTaskSnapshot[]): void;
}

function createFakeChildRuntime(): FakeChildRuntime {
  let tasks: readonly RuntimeTaskSnapshot[] = [];
  let active = false;
  const listeners = new Set<() => void>();
  const notify = (): void => {
    for (const listener of listeners) listener();
  };
  return {
    hasActiveOrQueuedTurnWork: () => active,
    onResidencyWorkChanged(notify): () => void {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    runningBackgroundTasks: () => tasks,
    setActive(next) {
      active = next;
      notify();
    },
    setTasks(next) {
      tasks = next;
      notify();
    },
  };
}

function runningTask(
  taskId: string,
  type: RuntimeTaskSnapshot["type"] = "local_bash",
): RuntimeTaskSnapshot {
  return {
    taskId,
    agentId: taskId,
    agentType: "general-purpose",
    description: "background work",
    isBackgrounded: true,
    startedAt: new Date(),
    status: "running",
    type,
  } as RuntimeTaskSnapshot;
}

function createSubagentRunRequest(sessionId: SessionId) {
  const turnId = createTurnId(`subagent-parked-${sessionId}`);
  return {
    agentType: "general-purpose",
    description: "Parked test",
    parentToolCallId: "call_parked",
    prompt: "Wait on background work",
    sessionId,
    trace: {
      traceId: `trace_subagent_parked_${sessionId}`,
      spanId: "span_subagent_parked",
      sessionId,
      turnId,
    },
    turnId,
    workingDirectory: "/tmp/quin-subagent-parked",
    workspaceRoot: "/tmp/quin-subagent-parked",
  };
}

function createDeferred<T>(): { promise: Promise<T>; resolve: (value?: T) => void } {
  let resolve!: (value?: T) => void;
  const promise = new Promise<T>((innerResolve) => {
    resolve = innerResolve as (value?: T) => void;
  });
  return { promise, resolve };
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

async function waitForCondition(predicate: () => boolean | Promise<boolean>): Promise<void> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < 2000) {
    if (await predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error("Timed out waiting for condition");
}

vi.setConfig({ testTimeout: 10_000 });
