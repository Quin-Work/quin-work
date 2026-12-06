// token 预算：固定行 + 每次收集点的倒数提醒。
// 规格：上游同名测试 total-tokens-reminder.test.ts（Quin 版重写）。
//
// 两条硬约束：
// - 提醒由 methods/context-refresh.ts 的共享 buildRequestAnnouncements 产出，草稿预演与真实请求同源，
//   因此预演出的读数必须与真实首个请求逐字一致；
// - 预算计数器只由真实请求在提醒落库成功后推进，预演只读（预演拿到的只是新值副本）。
import { describe, expect, it } from "vitest";
import { createSessionId, type ModelInputMessage, type ModelRequest } from "@quin/contracts";
import {
  formatTotalTokensReminder,
  TOTAL_TOKENS_SYSTEM_LINE,
} from "../src/context/total-tokens.js";
import {
  consumeTotalTokensBudget,
  createTotalTokensBudgetState,
  decideTotalTokensReminder,
  reanchorTotalTokensBudget,
  rollOverTotalTokensBudget,
} from "../src/runtime/helpers/total-tokens-budget.js";
import { createToolRegistry } from "../src/tool/registry.js";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { createTestModelFactory } from "./test-runtime-model.js";
import { createRecordingMessageStore } from "./runtime-output-token-continuation-test-helpers.js";

const REMINDER_PATTERN = /<total_tokens>(\d+) tokens left<\/total_tokens>/g;
const PROVIDER_INPUT_TOKENS = 1_000;
const PROVIDER_OUTPUT_TOKENS = 5;

/** 一次主循环响应：工具调用或文本收口；usage 决定下一次提醒的数值。 */
interface ScriptStep {
  input: number;
  output: number;
  tool?: boolean;
}

function contentText(content: ModelInputMessage["content"]): string {
  return typeof content === "string" ? content : JSON.stringify(content);
}

/** 请求里非前导 system 部分出现的全部提醒数值，按出现顺序。 */
function reminderValues(request: ModelRequest): number[] {
  const firstNonSystem = request.messages.findIndex((message) => message.role !== "system");
  const body = request.messages
    .slice(firstNonSystem)
    .map((message) => contentText(message.content))
    .join("\n");
  return [...body.matchAll(REMINDER_PATTERN)].map((match) => Number(match[1]));
}

function leadingSystemText(request: ModelRequest): string {
  const firstNonSystem = request.messages.findIndex((message) => message.role !== "system");
  return request.messages
    .slice(0, firstNonSystem)
    .map((message) => contentText(message.content))
    .join("");
}

function reminderItemNames(composition: { categories: Array<{ id: string; items?: Array<{ name: string }> }> } | null): string[] {
  return (
    composition?.categories.find((category) => category.id === "reminders")?.items ?? []
  ).map((item) => item.name);
}

function fixture() {
  const sessionId = createSessionId("total-tokens");
  const requests: ModelRequest[] = [];
  const script: ScriptStep[] = [];
  let toolCallIndex = 0;
  const registry = createToolRegistry();
  registry.register({
    inputSchema: {},
    metadata: {
      name: "Inspect",
      concurrentSafe: true,
      destructive: false,
      needsApproval: false,
      readOnly: true,
      riskLevel: "low",
      sideEffectScope: "none",
    },
    handler: async () => "ok",
  });
  const runtime = createTestAgentRuntime(
    sessionId,
    {
      mode: "yolo",
      maxTurns: 10,
      // token 预算提醒默认关闭（meta-user-context.md）：本文件测的就是开启后的行为。
      totalTokensReminder: { enabled: true },
      // MCS 关掉：提醒保持带 wrapper 的 user 消息形态，断言不掺并合差异。
      compact: { enabled: false },
      titleGeneration: { enabled: false },
    },
    {
      eventStore: createTestSessionEventStore(),
      sessionStore: createRecordingMessageStore() as never,
      toolRegistry: registry,
      modelFactory: createTestModelFactory({
        properties: { supportsMidConversationSystem: false },
        async generateText(request) {
          requests.push(request);
          const step = script.shift();
          if (!step) throw new Error("script exhausted");
          const usage = {
            inputTokens: step.input,
            outputTokens: step.output,
            totalTokens: step.input + step.output,
          };
          if (!step.tool) return { text: "done", finishReason: "stop", usage };
          toolCallIndex += 1;
          return {
            text: "",
            finishReason: "tool-calls",
            toolCalls: [{ id: `inspect-${toolCallIndex}`, name: "Inspect", input: {} }],
            usage,
          };
        },
      }),
    },
  );
  return {
    runtime,
    requests,
    script(...steps: ScriptStep[]) {
      script.push(...steps);
    },
  };
}

describe("total-tokens budget math", () => {
  it("formats the fixed budget line", () => {
    expect(TOTAL_TOKENS_SYSTEM_LINE).toBe("<total_tokens>15000000 tokens left</total_tokens>");
    expect(formatTotalTokensReminder(14998995)).toBe(
      "<total_tokens>14998995 tokens left</total_tokens>",
    );
  });

  it("counts growth since the anchor, adds rollovers, never goes up and stops at zero", () => {
    let state = reanchorTotalTokensBudget(createTotalTokensBudgetState(), 40_000);
    let step = consumeTotalTokensBudget(state, 40_000);
    expect(step.remaining).toBe(15_000_000);
    step = consumeTotalTokensBudget(step.state, 52_000);
    expect(step.remaining).toBe(14_988_000);
    // 上下文变小（例如 microcompact）时数值不回升。
    step = consumeTotalTokensBudget(step.state, 30_000);
    expect(step.remaining).toBe(14_988_000);
    state = rollOverTotalTokensBudget(step.state, 180_000);
    step = consumeTotalTokensBudget(state, 30_000);
    expect(step.remaining).toBe(15_000_000 - (180_000 + 30_000 - 40_000));
    step = consumeTotalTokensBudget(reanchorTotalTokensBudget(step.state, 30_000), 30_000);
    expect(step.remaining).toBe(15_000_000);
    expect(consumeTotalTokensBudget(createTotalTokensBudgetState(), 16_000_000).remaining).toBe(0);
  });

  it.each([
    ["turn_input", true, true, { emit: true, reanchor: true }],
    ["turn_input", true, false, { emit: false, reanchor: false }],
    ["turn_input", false, true, { emit: false, reanchor: false }],
    ["tool_batch", true, false, { emit: true, reanchor: false }],
    ["tool_batch", false, false, { emit: true, reanchor: false }],
    ["text_guide", true, true, { emit: true, reanchor: true }],
    ["text_guide", true, false, { emit: true, reanchor: false }],
    ["text_guide", false, true, { emit: true, reanchor: false }],
  ] as const)(
    "decides reason=%s main=%s fromUser=%s",
    (reason, mainSession, fromUser, expected) => {
      expect(decideTotalTokensReminder({ reason, mainSession, fromUser })).toEqual(expected);
    },
  );
});

describe("total-tokens reminder in the turn loop", () => {
  it("announces the full budget on a user prompt and counts down after a tool batch", async () => {
    const f = fixture();
    f.script(
      { input: PROVIDER_INPUT_TOKENS, output: PROVIDER_OUTPUT_TOKENS, tool: true },
      { input: 2_400, output: 7 },
    );
    await f.runtime.executeTurn("first prompt");

    expect(f.requests.map(reminderValues)).toEqual([
      [15_000_000],
      // 工具批次之后不重新起算：上下文 = 1000 + 5。
      [15_000_000, 14_998_995],
    ]);
    // 固定预算行是 system 的最后一段。
    expect(leadingSystemText(f.requests[0]!)).toContain(TOTAL_TOKENS_SYSTEM_LINE);
  });

  it("announces on the next user prompt only when it comes from the user", async () => {
    const f = fixture();
    f.script({ input: PROVIDER_INPUT_TOKENS, output: PROVIDER_OUTPUT_TOKENS });
    await f.runtime.executeTurn("first prompt");
    f.script(
      { input: 3_000, output: 10, tool: true },
      { input: 3_100, output: 3 },
    );
    await f.runtime.executeTurn("second prompt");

    // 提醒只活在本轮请求历史里：第二轮的首个请求只带自己这条，不累积上一轮的读数。
    // 真实用户消息重新起算（满额），工具批次以轮首的 1005 为起点计增量。
    expect(f.requests.slice(1).map(reminderValues)).toEqual([
      [15_000_000],
      [15_000_000, 14_997_995],
    ]);
  });

  it("does not announce on a turn that was not started by the user", async () => {
    const f = fixture();
    f.script(
      { input: PROVIDER_INPUT_TOKENS, output: PROVIDER_OUTPUT_TOKENS, tool: true },
      { input: 2_400, output: 7 },
    );
    // 后台通知开启的轮首不是用户输入：不提醒，也不重新起算。
    await f.runtime.executeTurn("<task-notification>background done</task-notification>", undefined, {
      inputSource: "background_task",
      inputPresentation: "task_notification",
      inputVisibility: "model-only",
    });

    expect(f.requests.map(reminderValues)).toEqual([[], [14_998_995]]);
  });

  it("previews the same reminder without advancing the counter", async () => {
    const f = fixture();
    // 连续三次预演：读数都按「用户开的新轮首」算，等于满额，且不推进计数器。
    for (let index = 0; index < 3; index++) {
      const preview = await f.runtime.getContextComposition();
      expect(preview?.phase).toBe("draft-preview");
      expect(reminderItemNames(preview)).toContain("total_tokens_reminder");
    }
    f.script(
      { input: PROVIDER_INPUT_TOKENS, output: PROVIDER_OUTPUT_TOKENS, tool: true },
      { input: 2_400, output: 7 },
    );
    await f.runtime.executeTurn("hello");

    // 预演没有推进计数器：真实请求的读数与没有预演时完全一致。
    expect(f.requests.map(reminderValues)).toEqual([
      [15_000_000],
      [15_000_000, 14_998_995],
    ]);
  });
});
