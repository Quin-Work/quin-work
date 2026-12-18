import { describe, expect, it } from "vitest";
import type { RuntimeTaskSnapshot } from "../src/runtime-task/registry.js";
import {
  BackgroundSubagentStallClock,
  isBackgroundSubagentStallReminderCurrent,
} from "../src/subagent/background-stall.js";

describe("parked 子代理不算无进展", () => {
  it("parked 的任务不排提醒定时器，也不在到期时提醒", () => {
    const host = createHost();
    const clock = new BackgroundSubagentStallClock(host, { firstAfterMs: 1_000 });
    host.tasks = [task({ parked: true })];
    clock.reconcile();

    expect(host.timerCount).toBe(0);

    // 即使有人手动触发一次到点检查，也不会发提醒。
    clock.reconcile();
    host.advance(60_000);
    expect(host.reminders).toEqual([]);
  });

  it("运行中的任务照常提醒；转为 parked 后撤销待发提醒", () => {
    const host = createHost();
    const clock = new BackgroundSubagentStallClock(host, { firstAfterMs: 1_000 });
    host.tasks = [task({})];
    clock.reconcile();
    expect(host.timerCount).toBe(1);

    host.advance(1_000);
    host.fireNextTimer();
    expect(host.reminders).toHaveLength(1);

    host.tasks = [task({ parked: true })];
    clock.reconcile();
    expect(host.timerCount).toBe(0);
  });

  it("parked 的提醒出队时判为不再成立", () => {
    const item = {
      agentId: "agent_parked",
      lastProgressAt: 0,
      executionId: "exec-1",
    };
    expect(
      isBackgroundSubagentStallReminderCurrent(
        task({ activity: activity(0), executionId: "exec-1" }),
        item,
      ),
    ).toBe(true);
    expect(
      isBackgroundSubagentStallReminderCurrent(
        task({ activity: activity(0), executionId: "exec-1", parked: true }),
        item,
      ),
    ).toBe(false);
  });
});

function activity(lastProgressAt: number) {
  return { lastProgressAt, runningTools: [], waitingForPermission: false };
}

function task(overrides: Partial<RuntimeTaskSnapshot>): RuntimeTaskSnapshot {
  return {
    agentId: "agent_parked",
    agentType: "Explore",
    description: "explore",
    isBackgrounded: true,
    parentToolCallId: "call-1",
    startedAt: new Date(0),
    status: "running",
    taskId: "agent_parked",
    type: "local_agent",
    ...overrides,
  } as RuntimeTaskSnapshot;
}

function createHost(): {
  advance(ms: number): void;
  fireNextTimer(): void;
  readonly reminders: unknown[];
  readonly timerCount: number;
  tasks: RuntimeTaskSnapshot[];
} {
  let now = 0;
  const timers: Array<() => void> = [];
  const reminders: unknown[] = [];
  const host = {
    advance(ms: number) {
      now += ms;
    },
    fireNextTimer() {
      const next = timers.shift();
      next?.();
    },
    get reminders() {
      return reminders;
    },
    get timerCount() {
      return timers.length;
    },
    liveAgents: () => host.tasks,
    now: () => now,
    remind: (reminder: unknown) => {
      reminders.push(reminder);
    },
    setTimer: (callback: () => void) => {
      timers.push(callback);
      return () => {
        const index = timers.indexOf(callback);
        if (index >= 0) timers.splice(index, 1);
      };
    },
    tasks: [] as RuntimeTaskSnapshot[],
  };
  return host;
}
