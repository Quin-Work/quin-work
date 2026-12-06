import { describe, expect, it, onTestFinished } from "vitest";
import {
  CoreErrorType,
  createInputPreemptionAbortReason,
  createSessionId,
  createTurnId,
  isInputPreemptionAbortReason,
  type InputPreemptionControl,
  type InputPreemptionHandling,
  type SessionId,
  type TurnId,
} from "@quin/contracts";
import { createExploreSubagentPort } from "../src/subagent/runner.js";
import {
  ToolDeadline,
  createInputPreemptionSlot,
  executeWithTimeout,
} from "../src/tool/executor/timeout.js";
import type { ToolEntry, ToolExecutionContext } from "../src/tool/types.js";

// 立即发送抢占前台 Agent：只有前台等待中（child 运行中）才转后台，结果经 task-notification 送回；
// 启动阶段、收尾阶段（child 已出结果）、禁止后台、任务已结束和其他停止照旧取消。
// 规格见 07-subagent.md「ZCode 当前实现」与 loop/turn-steering.md。

const SEND_NOW_REASON = "v4 sendQueuedNow preempts active turn";

describe("input preemption of foreground subagents", () => {
  describe("subagent runner", () => {
    it("moves a ready foreground agent to background and keeps the child running", async () => {
      const sessionId = createSessionId("preempt-background-runner");
      const turnId = createTurnId("preempt-background-runner-turn");
      const parent = new AbortController();
      const preemption = createExecutorPreemption(parent.signal);
      const childReady = createDeferred<void>();
      const childGate = createDeferred<void>();
      const notifications: Array<{ text: string }> = [];
      let childSignal: AbortSignal | undefined;
      const port = createExploreSubagentPort({
        createAgentId: () => "agent_preempt_background",
        emitParentEvent: async () => {},
        enqueueParentTaskNotification: (notification) => {
          notifications.push(notification);
        },
        runExploreAgent: async (request, options) => {
          childSignal = options?.signal;
          await request.onSessionReady?.();
          childReady.resolve();
          await childGate.promise;
          return { events: [], response: "child finished after send-now", traceId: "trace_child" };
        },
      });
      onTestFinished(async () => {
        childGate.resolve();
        await port.close?.();
      });

      const run = port.run(createRunRequest(sessionId, turnId), {
        signal: parent.signal,
        inputPreemption: preemption.control,
      });
      await childReady.promise;
      parent.abort(createInputPreemptionAbortReason(SEND_NOW_REASON));
      // executor 先调用判断函数（转后台），runner 在同一次 abort 里读到同一个结果。
      expect(preemption.decision()).toBe("wait");

      await expect(run).resolves.toMatchObject({
        status: "async_launched",
        agentId: "agent_preempt_background",
      });
      expect(childSignal?.aborted).toBe(false);
      expect(await port.getTask?.("agent_preempt_background")).toMatchObject({
        isBackgrounded: true,
        status: "running",
      });

      childGate.resolve();
      await waitForCondition(() => notifications.length === 1);
      expect(notifications[0]?.text).toContain("<status>completed</status>");
      expect(notifications[0]?.text).toContain("<result>child finished after send-now</result>");
    });

    it("cancels as before when the caller passes no preemption control", async () => {
      const parent = new AbortController();
      const { port, childReady, childSignal } = createGatedPort("agent_without_control");

      const run = port.run(
        createRunRequest(createSessionId("no-control"), createTurnId("no-control-turn")),
        { signal: parent.signal },
      );
      await childReady.promise;
      parent.abort(createInputPreemptionAbortReason(SEND_NOW_REASON));

      await expect(run).rejects.toMatchObject({ type: CoreErrorType.ToolCancelled });
      expect(childSignal()?.aborted).toBe(true);
      expect(await port.getTask?.("agent_without_control")).toMatchObject({
        isBackgrounded: false,
      });
    });

    it("cancels a ready foreground agent when the parent stops for another reason", async () => {
      const parent = new AbortController();
      const preemption = createExecutorPreemption(parent.signal);
      const { port, childReady, childSignal } = createGatedPort("agent_plain_stop");

      const run = port.run(
        createRunRequest(createSessionId("plain-stop"), createTurnId("plain-stop-turn")),
        { signal: parent.signal, inputPreemption: preemption.control },
      );
      await childReady.promise;
      parent.abort(new Error("v4 manual stop"));

      await expect(run).rejects.toMatchObject({ type: CoreErrorType.ToolCancelled });
      expect(childSignal()?.aborted).toBe(true);
    });

    it("cancels a foreground agent preempted before its child session is ready", async () => {
      const parent = new AbortController();
      const preemption = createExecutorPreemption(parent.signal);
      const childStarted = createDeferred<void>();
      let childSignal: AbortSignal | undefined;
      const port = createExploreSubagentPort({
        createAgentId: () => "agent_preempted_during_startup",
        emitParentEvent: async () => {},
        runExploreAgent: async (_request, options) => {
          childSignal = options?.signal;
          childStarted.resolve();
          // 启动阶段永不就绪：只有取消才能结束这次 Agent 调用。
          await new Promise<void>((resolve) => {
            options?.signal?.addEventListener("abort", () => resolve(), { once: true });
          });
          throw options?.signal?.reason ?? new Error("child aborted");
        },
      });
      onTestFinished(async () => {
        await port.close?.();
      });

      const run = port.run(
        createRunRequest(createSessionId("startup-preempt"), createTurnId("startup-preempt-turn")),
        { signal: parent.signal, inputPreemption: preemption.control },
      );
      await childStarted.promise;
      parent.abort(createInputPreemptionAbortReason(SEND_NOW_REASON));
      // 启动阶段的判断是 cancel：executor 立即判取消，不等 runner。
      expect(preemption.decision()).toBe("cancel");

      await expect(run).rejects.toMatchObject({ type: CoreErrorType.ToolCancelled });
      expect(childSignal?.aborted).toBe(true);
    });

    it("cancels a foreground agent whose run does not allow background", async () => {
      const parent = new AbortController();
      const preemption = createExecutorPreemption(parent.signal);
      const { port, childReady, childSignal } = createGatedPort("agent_background_denied");

      const run = port.run(
        createRunRequest(createSessionId("deny-preempt"), createTurnId("deny-preempt-turn")),
        {
          signal: parent.signal,
          modelOverride: { background: "deny" } as never,
          inputPreemption: preemption.control,
        },
      );
      await childReady.promise;
      parent.abort(createInputPreemptionAbortReason(SEND_NOW_REASON));

      await expect(run).rejects.toMatchObject({ type: CoreErrorType.ToolCancelled });
      expect(preemption.decision()).toBe("cancel");
      expect(childSignal()?.aborted).toBe(true);
    });
  });

  describe("tool executor", () => {
    const entry = {
      metadata: { name: "Agent" },
      cancellation: {
        supported: true,
        cleanup: "bestEffort",
        userVisibleMessage: "Agent was cancelled",
      },
    } as unknown as ToolEntry;

    // 与 call-runner 一致：context 上只放接管点的 register，带 decide 的接管点单独交给 executeWithTimeout。
    const createCall = (controller: AbortController, decide?: () => InputPreemptionHandling) => {
      const inputPreemption = createInputPreemptionSlot();
      if (decide) inputPreemption.register(decide);
      const context = {
        abortSignal: controller.signal,
        inputPreemption,
      } as unknown as ToolExecutionContext;
      return { context, inputPreemption };
    };

    const execute = (
      call: ReturnType<typeof createCall>,
      controller: AbortController,
      output: unknown,
    ) =>
      executeWithTimeout(
        async () => output,
        {},
        call.context,
        new ToolDeadline(undefined),
        controller,
        entry,
        call.inputPreemption,
      );

    it("waits for the handler when the registered decision is wait", async () => {
      const controller = new AbortController();
      const handlerOutput = createDeferred<unknown>();
      const result = execute(
        createCall(controller, () => "wait"),
        controller,
        handlerOutput.promise,
      );

      controller.abort(createInputPreemptionAbortReason(SEND_NOW_REASON));
      handlerOutput.resolve({ status: "async_launched" });

      await expect(result).resolves.toEqual({ status: "async_launched" });
    });

    it("cancels at once when the decision is cancel, when none is registered, or for other stops", async () => {
      const declined = new AbortController();
      const declinedResult = execute(
        createCall(declined, () => "cancel"),
        declined,
        new Promise(() => {}),
      );
      declined.abort(createInputPreemptionAbortReason(SEND_NOW_REASON));
      await expect(declinedResult).rejects.toMatchObject({ type: CoreErrorType.ToolCancelled });

      const unregistered = new AbortController();
      const unregisteredResult = execute(
        createCall(unregistered),
        unregistered,
        new Promise(() => {}),
      );
      unregistered.abort(createInputPreemptionAbortReason(SEND_NOW_REASON));
      await expect(unregisteredResult).rejects.toMatchObject({
        type: CoreErrorType.ToolCancelled,
      });

      let decideCalls = 0;
      const plainStop = new AbortController();
      const plainResult = execute(
        createCall(plainStop, () => {
          decideCalls += 1;
          return "wait";
        }),
        plainStop,
        new Promise(() => {}),
      );
      plainStop.abort(new Error("v4 session stopped"));
      await expect(plainResult).rejects.toMatchObject({ type: CoreErrorType.ToolCancelled });
      expect(decideCalls).toBe(0);
    });
  });

  it("marks only send-now stops with the input preemption reason", () => {
    const reason = createInputPreemptionAbortReason(SEND_NOW_REASON);
    expect(reason).toBeInstanceOf(Error);
    expect(reason.message).toBe(SEND_NOW_REASON);
    expect(isInputPreemptionAbortReason(reason)).toBe(true);
    expect(isInputPreemptionAbortReason(new Error(SEND_NOW_REASON))).toBe(false);
    expect(isInputPreemptionAbortReason({ kind: "input_preemption" })).toBe(false);
    expect(isInputPreemptionAbortReason(undefined)).toBe(false);
  });
});

function createGatedPort(agentId: string) {
  const childReady = createDeferred<void>();
  let signal: AbortSignal | undefined;
  const port = createExploreSubagentPort({
    createAgentId: () => agentId,
    emitParentEvent: async () => {},
    runExploreAgent: async (request, options) => {
      signal = options?.signal;
      await request.onSessionReady?.();
      childReady.resolve();
      await new Promise<void>((resolve) => {
        signal?.addEventListener("abort", () => resolve(), { once: true });
      });
      throw signal?.reason ?? new Error("child aborted");
    },
  });
  onTestFinished(async () => {
    await port.close?.();
  });
  return { port, childReady, childSignal: () => signal };
}

function createRunRequest(sessionId: SessionId, turnId: TurnId) {
  return {
    agentType: "general-purpose",
    description: "Send-now background test",
    parentToolCallId: "call_send_now_background",
    prompt: "Run slowly",
    sessionId,
    trace: {
      traceId: "trace_send_now_background_parent",
      spanId: "span_send_now_background_parent",
      sessionId,
      turnId,
    },
    turnId,
    workingDirectory: "/tmp/quin-subagent-send-now-background",
    workspaceRoot: "/tmp/quin-subagent-send-now-background",
  };
}

function createDeferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((innerResolve) => {
    resolve = innerResolve;
  });
  return { promise, resolve };
}

async function waitForCondition(
  predicate: () => boolean | Promise<boolean>,
  timeoutMs = 1000,
): Promise<void> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error("Timed out waiting for condition");
}

/**
 * 按生产顺序模拟 executor：用生产的接管点，并在 runner 之前挂上父 signal 的 abort 监听
 * （executeWithTimeout 先于 handler 注册监听），立即发送到达时先由它调用判断函数，记录结果。
 */
function createExecutorPreemption(parent: AbortSignal): {
  control: InputPreemptionControl;
  decision: () => InputPreemptionHandling | undefined;
} {
  const slot = createInputPreemptionSlot();
  let decision: InputPreemptionHandling | undefined;
  parent.addEventListener(
    "abort",
    () => {
      if (isInputPreemptionAbortReason(parent.reason)) decision = slot.decide();
    },
    { once: true },
  );
  return { control: slot, decision: () => decision };
}
