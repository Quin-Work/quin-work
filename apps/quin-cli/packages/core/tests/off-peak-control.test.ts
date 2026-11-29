import { describe, expect, it } from "vitest";
import { createSessionId } from "@quin/contracts";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { createTestModelFactory } from "./test-runtime-model.js";
import { createTestModelSelection } from "./test-model-selection.js";
import {
  controlOffPeakRuntime,
  getOffPeakExecution,
} from "../src/runtime/off-peak/runtime.js";
import type { AgentRuntimeInternal } from "../src/runtime/internal.js";

/**
 * 宿主侧 `offPeak/control` 的回执能力。
 *
 * 控制器只在派发轮的 `prepareOffPeakTurn` 里创建；这条用例直接钉住
 * 「轮次循环接上 prepareOffPeakTurn 之后，control 不再恒为 accepted:false」。
 */

function createRuntime(label: string, gate: Promise<void>) {
  return createTestAgentRuntime(
    createSessionId(label),
    {
      modelSelection: createTestModelSelection("user/normal"),
      titleGeneration: { enabled: false },
      workingDirectory: "/workspace",
    },
    {
      eventStore: createTestSessionEventStore(),
      modelFactory: createTestModelFactory({
        async generateText() {
          await gate;
          return {
            text: "done",
            finishReason: "stop",
            usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
          };
        },
      }),
    },
  );
}

function startOffPeakTurn(runtime: ReturnType<typeof createRuntime>) {
  return runtime.executeTurn("idle", undefined, {
    offPeakTaskId: "idle-task",
    intent: {
      sourceCommandId: "idle-input",
      kind: "sendText",
      modelSelection: createTestModelSelection("idle/model"),
    } as never,
    modelExecution: {
      selectionScope: "execution",
      offPeak: { executionId: "execution", ticketId: "one", providerErrorCode: "3102" },
      requestDependencies: {
        requestAuth: { source: { resolve: async () => ({ headers: { ticket: "one" } }) } },
      },
    },
  });
}

describe("闲时控制回执", () => {
  it("派发轮创建控制器后，cancel 回执被接纳且执行进入终态", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const runtime = createRuntime("offpeak-control-cancel", gate);
    const internal = runtime as unknown as AgentRuntimeInternal;
    const pending = startOffPeakTurn(runtime);
    await expect.poll(() => getOffPeakExecution(internal) !== undefined).toBe(true);

    await expect(
      controlOffPeakRuntime(internal, {
        sessionId: runtime.sessionId,
        executionId: "execution",
        action: "cancel",
      }),
    ).resolves.toEqual({ accepted: true });
    expect(getOffPeakExecution(internal)?.lifecycle.terminal).toBe(true);
    release();
    await pending.catch(() => undefined);
  });

  it("会话或执行不匹配时保持 fail-closed", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const runtime = createRuntime("offpeak-control-mismatch", gate);
    const internal = runtime as unknown as AgentRuntimeInternal;
    const pending = startOffPeakTurn(runtime);
    await expect.poll(() => getOffPeakExecution(internal) !== undefined).toBe(true);

    try {
      await expect(
        controlOffPeakRuntime(internal, {
          sessionId: createSessionId("another-session"),
          executionId: "execution",
          action: "cancel",
        }),
      ).resolves.toEqual({ accepted: false });
      await expect(
        controlOffPeakRuntime(internal, {
          sessionId: runtime.sessionId,
          executionId: "stale-execution",
          action: "cancel",
        }),
      ).resolves.toEqual({ accepted: false });
      expect(getOffPeakExecution(internal)?.lifecycle.terminal).toBe(false);
    } finally {
      release();
      await pending.catch(() => undefined);
    }
  });
});
