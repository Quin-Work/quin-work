// Context 组成的 runtime 行为（spec §4 第 3、4、5 类）：
// apps/quin-cli/docs/design/v2/model/context-composition.md。
//
// 「预演与真实首个请求一致」是这套设施存在的唯一理由，所以一致性断言分两档：
// - 模型不支持 mid-conversation system 投递时，除 messages（草稿里还没有用户消息）外逐类别全等，
//   提醒类别也在内——预演与真实请求调的是同一份 buildRequestAnnouncements；
// - 支持时，提醒会被并进 system 投影，草稿阶段没有那条真实用户消息，并合不会发生，
//   所以 tokens 会差一层 wrapper 开销（条目集合仍然一致），该档改为断言条目集合与其余类别。
import { describe, expect, it, vi } from "vitest";
import { createSessionId, type ModelRequest } from "@quin/contracts";
import { contextCompositionSchema } from "@quin/shared/quin-protocol-v4";
import { countContextPrefixMessages } from "../src/agent/message-history.js";
import type { AgentRuntimeInternal } from "../src/runtime/internal.js";
import type { ContextCompositionChangeReason } from "../src/runtime/context-composition/index.js";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { createTestModelFactory } from "./test-runtime-model.js";
import { createRecordingMessageStore } from "./runtime-output-token-continuation-test-helpers.js";

const PROVIDER_INPUT_TOKENS = 1_234;
const PROVIDER_OUTPUT_TOKENS = 5;
const SUMMARY_MARKER = "create a detailed summary";

function fixture(
  options: {
    /** 模型是否支持 mid-conversation system 投递；默认支持（Quin 的主力模型路径）。 */
    midConversationSystem?: boolean;
    /** 只为本文件的一致性用例加的场景配置（计划模式 / output style）。 */
    plan?: boolean;
    outputStyle?: boolean;
  } = {},
) {
  const sessionId = createSessionId("context-composition");
  const store = createRecordingMessageStore();
  const createSession = vi.spyOn(store, "createSession");
  const requests: ModelRequest[] = [];
  const runtime = createTestAgentRuntime(
    sessionId,
    {
      mode: options.plan ? "plan" : "yolo",
      compact: { enabled: false },
      titleGeneration: { enabled: false },
      ...(options.outputStyle
        ? { outputStyle: { name: "Teacher", prompt: "Be patient and explain." } }
        : {}),
    },
    {
      eventStore: createTestSessionEventStore(),
      sessionStore: store as never,
      modelFactory: createTestModelFactory({
        properties: { supportsMidConversationSystem: options.midConversationSystem ?? true },
        async generateText(request) {
          requests.push(request);
          const isCompact = JSON.stringify(request.messages.at(-1)?.content).includes(
            SUMMARY_MARKER,
          );
          return {
            finishReason: "stop",
            text: isCompact ? "<summary>older work</summary>" : "done",
            usage: {
              inputTokens: PROVIDER_INPUT_TOKENS,
              outputTokens: PROVIDER_OUTPUT_TOKENS,
              totalTokens: PROVIDER_INPUT_TOKENS + PROVIDER_OUTPUT_TOKENS,
            },
          };
        },
      }),
    },
  );
  const internal = runtime as unknown as AgentRuntimeInternal;
  const conversationEntries = () => {
    const entries = internal.messageHistory.borrowReadOnlyRuntimeEntries();
    return entries.slice(countContextPrefixMessages(entries));
  };
  const reasons: ContextCompositionChangeReason[] = [];
  runtime.subscribeContextCompositionChanged(({ reason }) => reasons.push(reason));
  return { runtime, store, createSession, requests, conversationEntries, reasons };
}

type Composition = {
  categories: Array<{ id: string; tokens: number; items?: Array<{ name: string }> }>;
} | null;

const tokensOf = (composition: Composition, id: string) =>
  composition?.categories.find((category) => category.id === id)?.tokens ?? 0;

const itemNamesOf = (composition: Composition, id: string) =>
  (composition?.categories.find((category) => category.id === id)?.items ?? []).map(
    (item) => item.name,
  );

/** 逐类别差异；skipped 里的类别不比较（只用于记录必然不同的部分）。 */
const categoryDivergence = (preview: Composition, request: Composition, skipped: string[]) =>
  (preview?.categories ?? [])
    .filter((category) => !skipped.includes(category.id))
    .filter((category) => category.tokens !== tokensOf(request, category.id))
    .map((category) => ({
      id: category.id,
      preview: category.tokens,
      request: tokensOf(request, category.id),
    }));

describe("context composition runtime", () => {
  it("previews a draft composition before the first request without persisting anything", async () => {
    const f = fixture();

    // 没有请求过的会话：按所查模型预演「下一个请求」，phase 标成 draft-preview。
    const preview = await f.runtime.getContextComposition();
    expect(preview?.phase).toBe("draft-preview");
    expect(preview?.model).toEqual({
      providerId: "test",
      modelId: "default-runtime-model",
      contextWindow: 200_000,
    });
    // 草稿没有服务商 usage：providerInputTokens/providerContextTokens 缺席，绝不用估算值顶替。
    expect(preview?.providerInputTokens).toBeUndefined();
    expect(preview?.providerContextTokens).toBeUndefined();
    expect(tokensOf(preview, "system_prompt")).toBeGreaterThan(0);
    expect(tokensOf(preview, "messages")).toBe(0);
    expect(preview?.estimatedTokens).toBe(
      preview!.categories.reduce((sum, category) => sum + category.tokens, 0),
    );
    expect(preview?.freeTokens).toBe(200_000 - preview!.estimatedTokens);
    expect(() =>
      contextCompositionSchema.parse({ ...preview, sessionId: "s", revision: 0 }),
    ).not.toThrow();

    // 预演只在内存里装好前缀，不建会话、不落库、不发请求，也不污染对话历史。
    expect(f.runtime.isSessionPersisted()).toBe(false);
    expect(f.createSession).not.toHaveBeenCalled();
    expect(f.store.savedMessages).toEqual([]);
    expect(f.conversationEntries()).toEqual([]);
    expect(f.requests).toEqual([]);
  });

  it("preview matches the first real request category for category", async () => {
    const f = fixture({
      midConversationSystem: false,
      plan: true,
      outputStyle: true,
    });
    const preview = await f.runtime.getContextComposition();
    await f.runtime.executeTurn("hello");
    const request = await f.runtime.getContextComposition();
    expect(preview?.phase).toBe("draft-preview");
    expect(request?.phase).toBe("request");

    // 除了 messages（草稿里还没有用户消息与回复），每个类别都必须与真实首个请求相同：
    // 前缀、工具 schema、指令、技能与全部请求前提醒走的是同一份代码。
    expect(categoryDivergence(preview, request, ["messages"])).toEqual([]);
    // 提醒类别确实参与了比较，不是靠空集蒙过。
    expect(tokensOf(preview, "reminders")).toBe(tokensOf(request, "reminders"));
    expect(tokensOf(preview, "reminders")).toBeGreaterThan(0);
    expect(itemNamesOf(preview, "reminders")).toEqual(itemNamesOf(request, "reminders"));
    expect(itemNamesOf(preview, "reminders")).toEqual(
      expect.arrayContaining(["runtime_mode", "agent_listing_delta", "output_style"]),
    );
  });

  it("preview announces a pending plan-exit reminder without consuming it", async () => {
    // 先进入计划模式再退出：退出动作把 needsPlanModeExitReminder 标成待发（一次性标记）。
    const f = fixture({ midConversationSystem: false, plan: true });
    f.runtime.updateConfig({ planEnabled: false });

    // 预演读取待发的一次性标记，但不消费：连续两次预演都带同一条提醒。
    const first = await f.runtime.getContextComposition();
    const second = await f.runtime.getContextComposition();
    expect(itemNamesOf(first, "reminders")).toContain("plan_mode_exit");
    expect(itemNamesOf(second, "reminders")).toEqual(itemNamesOf(first, "reminders"));

    // 真实请求消费标记后仍然发这条提醒，因此预演值与真实首个请求一致。
    await f.runtime.executeTurn("hello");
    const request = await f.runtime.getContextComposition();
    expect(itemNamesOf(request, "reminders")).toContain("plan_mode_exit");
    expect(tokensOf(first, "reminders")).toBe(tokensOf(request, "reminders"));
  });

  it("preview diverges from the first request only by the reminder wrapper under MCS", async () => {
    const f = fixture({ midConversationSystem: true });
    const preview = await f.runtime.getContextComposition();
    await f.runtime.executeTurn("hello");
    const request = await f.runtime.getContextComposition();

    // 支持 mid-conversation system 的模型只有在历史里有真实用户消息时才把提醒并进 system 段；
    // 草稿阶段那条消息不存在，提醒仍按带 wrapper 的 user 消息投影，tokens 略大于真实请求。
    // 提醒的来源集合不变，其余类别逐值相同。
    expect(categoryDivergence(preview, request, ["messages", "reminders"])).toEqual([]);
    expect(itemNamesOf(preview, "reminders")).toEqual(itemNamesOf(request, "reminders"));
    expect(tokensOf(preview, "reminders")).toBeGreaterThanOrEqual(tokensOf(request, "reminders"));
    expect(tokensOf(preview, "system_prompt")).toBeGreaterThan(0);
  });

  it("returns the request composition for the same model and a draft preview for another model", async () => {
    const f = fixture();
    await f.runtime.executeTurn("hello");

    const sameModel = await f.runtime.getContextComposition();
    expect(sameModel?.phase).toBe("request");
    expect(sameModel?.providerInputTokens).toBe(PROVIDER_INPUT_TOKENS);
    // 与输入框用量圆环同一个值：input + 这次回复的 output（getModelUsageContextTokens）。
    expect(sameModel?.providerContextTokens).toBe(PROVIDER_INPUT_TOKENS + PROVIDER_OUTPUT_TOKENS);
    expect(tokensOf(sameModel, "messages")).toBeGreaterThan(0);
    expect(tokensOf(sameModel, "system_prompt")).toBeGreaterThan(0);
    expect(sameModel!.estimatedTokens).toBe(
      sameModel!.categories.reduce((sum, category) => sum + category.tokens, 0),
    );
    expect(() =>
      contextCompositionSchema.parse({ ...sameModel, sessionId: "s", revision: 0 }),
    ).not.toThrow();

    // 换一个模型查：没有那份请求的分解，按所查模型预演，且不带服务商 usage。
    const otherModel = await f.runtime.getContextComposition({
      modelSelection: { providerId: "test", modelId: "other-model" },
    });
    expect(otherModel?.phase).toBe("draft-preview");
    expect(otherModel?.model.modelId).toBe("other-model");
    expect(otherModel?.providerInputTokens).toBeUndefined();

    // 换模型让请求组成作废：同一模型也改回预演，直到下一次请求重新出数。
    f.runtime.markContextCompositionChanged();
    expect((await f.runtime.getContextComposition())?.phase).toBe("draft-preview");
    await f.runtime.executeTurn("again");
    const afterTurn = await f.runtime.getContextComposition();
    expect(afterTurn?.phase).toBe("request");
    expect(afterTurn?.providerInputTokens).toBe(PROVIDER_INPUT_TOKENS);
  });

  it("returns null when no model selection is available", async () => {
    const f = fixture();
    f.runtime.setSessionModelSelection(undefined);
    expect(await f.runtime.getContextComposition()).toBeNull();
  });

  it("notifies listeners on every change trigger", async () => {
    const f = fixture();

    await f.runtime.executeTurn("hello");
    expect(f.reasons).toEqual(["request", "request_usage"]);

    f.reasons.length = 0;
    f.runtime.invalidateToolCache();
    expect(f.reasons).toEqual(["tools"]);

    f.reasons.length = 0;
    // 回复语言已改为运行时公告（不进 context prefix），这里用同样会重建前缀的 output style 验证。
    f.runtime.updateConfig({ outputStyle: { name: "Explanatory", prompt: "Be explanatory." } });
    expect(f.reasons).toEqual(["context_prefix"]);

    f.reasons.length = 0;
    f.runtime.markContextCompositionChanged();
    expect(f.reasons).toEqual(["model"]);
  });

  it("supersedes the recorded composition after compact", async () => {
    const f = fixture();
    await f.runtime.executeTurn("hello");
    expect((await f.runtime.getContextComposition())?.phase).toBe("request");

    f.reasons.length = 0;
    await f.runtime.executeTurn("/compact");
    expect(f.reasons).toContain("compact");
    // compact 之后请求组成作废，改回草稿预演，直到下一个请求重新出数。
    const afterCompact = await f.runtime.getContextComposition();
    expect(afterCompact?.phase).toBe("draft-preview");
    expect(afterCompact?.providerInputTokens).toBeUndefined();
  });

  it("stops notifying after unsubscribe", () => {
    const f = fixture();
    const listener = vi.fn();
    const unsubscribe = f.runtime.subscribeContextCompositionChanged(listener);
    f.runtime.invalidateToolCache();
    unsubscribe();
    f.runtime.invalidateToolCache();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
