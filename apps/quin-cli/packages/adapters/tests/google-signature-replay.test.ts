import { describe, expect, it } from "vitest";
import {
  extractGoogleProviderReplay,
  hasGoogleSignature,
  toModelStreamEvent,
  withoutGoogleSignature,
} from "../src/model/runner-normalization.js";
import { normalizeGoogleReplayHistory } from "../src/model/reasoning-history-normalization.js";
import { toAiSdkMessages } from "../src/model/transform.js";
import { createModelId, createModelProviderId } from "@quin/contracts";
import { createTestInputFormat } from "./test-model-format.js";

/**
 * Gemini 签名回放（google-gemini-protocols.md §4）：只搬运 google 命名空间的签名字段，
 * 只在 Google 协议上回放，跨模型历史只丢签名不丢内容。
 */
const SIG_TEXT = { google: { thoughtSignature: "sig-text" } };
const SIG_CALL = { google: { thoughtSignature: "sig-call" } };

describe("Google 签名抽取", () => {
  it("只取 google 命名空间里的签名字段", () => {
    expect(extractGoogleProviderReplay(SIG_TEXT)).toEqual(SIG_TEXT);
    expect(
      extractGoogleProviderReplay({
        google: { thoughtSignature: "sig", signature: "sig2", other: 1 },
        openai: { itemId: "item_1" },
      }),
    ).toEqual({ google: { thoughtSignature: "sig", signature: "sig2" } });
    // 其他 Provider 的 metadata 不进入回放。
    expect(extractGoogleProviderReplay({ openai: { itemId: "item_1" } })).toBeUndefined();
    expect(extractGoogleProviderReplay({ google: { thoughtSignature: "" } })).toBeUndefined();
    expect(extractGoogleProviderReplay(undefined)).toBeUndefined();
  });

  it("删除签名后保留其余 worker 字段，删除空命名空间", () => {
    expect(hasGoogleSignature(SIG_TEXT)).toBe(true);
    expect(withoutGoogleSignature({ ...SIG_TEXT })).toBeUndefined();
    expect(withoutGoogleSignature({ google: { thoughtSignature: "s", mode: "x" } })).toEqual({
      google: { mode: "x" },
    });
    expect(withoutGoogleSignature({ openai: { itemId: "item_1" } })).toEqual({
      openai: { itemId: "item_1" },
    });
  });
});

describe("流式事件携带签名", () => {
  it("text / tool-call 事件带 providerReplay，没有签名时字段不出现", () => {
    expect(
      toModelStreamEvent({
        type: "text-delta",
        id: "t1",
        text: "hi",
        providerMetadata: SIG_TEXT,
      } as never),
    ).toEqual({ type: "text_delta", id: "t1", text: "hi", providerReplay: SIG_TEXT });
    expect(
      toModelStreamEvent({
        type: "text-end",
        id: "t1",
        providerMetadata: { openai: { itemId: "item_1" } },
      } as never),
    ).toEqual({ type: "text_end", id: "t1" });
    expect(
      toModelStreamEvent({
        type: "tool-call",
        toolCallId: "call_a",
        toolName: "Read",
        input: { file_path: "a.txt" },
        providerMetadata: SIG_CALL,
      } as never),
    ).toMatchObject({
      type: "tool_call",
      toolCall: { id: "call_a", name: "Read", providerReplay: SIG_CALL },
    });
  });
});

describe("请求投影回放签名", () => {
  const messages = [
    {
      role: "assistant" as const,
      content: [
        { type: "text" as const, text: "checking", blockIndex: 0, providerReplay: SIG_TEXT },
        { type: "text" as const, text: "", blockIndex: 1, providerReplay: SIG_TEXT },
      ],
      toolCalls: [{ id: "call_a", name: "Read", input: {}, blockIndex: 2, providerReplay: SIG_CALL }],
    },
  ];

  it("Google 协议把签名写回 providerOptions，空文字 part 因带签名而保留", () => {
    const [assistant] = toAiSdkMessages(messages, {
      providerKind: "google",
      inputFormat: createTestInputFormat(),
    });
    expect(assistant?.content).toEqual([
      { type: "text", text: "checking", providerOptions: SIG_TEXT },
      { type: "text", text: "", providerOptions: SIG_TEXT },
      {
        type: "tool-call",
        toolCallId: "call_a",
        toolName: "Read",
        input: {},
        providerOptions: SIG_CALL,
      },
    ]);
  });

  it("其他协议即使历史带签名也不写入请求体", () => {
    const [assistant] = toAiSdkMessages(messages, {
      providerKind: "anthropic",
      inputFormat: createTestInputFormat(),
    });
    expect(JSON.stringify(assistant)).not.toContain("thoughtSignature");
    // 空文字 part 没有签名可带时仍然省略。
    expect(assistant?.content).toEqual([
      { type: "text", text: "checking" },
      { type: "tool-call", toolCallId: "call_a", toolName: "Read", input: {} },
    ]);
  });
});

describe("跨模型历史清理", () => {
  const target = {
    modelId: createModelId("gemini-4-neon"),
    providerId: createModelProviderId("custom:gemini"),
  };
  const message = {
    role: "assistant" as const,
    providerId: createModelProviderId("custom:other"),
    modelId: createModelId("gemini-4-argon"),
    content: [
      { type: "text" as const, text: "kept", blockIndex: 0, providerReplay: SIG_TEXT },
      {
        type: "reasoning" as const,
        text: "thought",
        blockIndex: 1,
        providerOptions: { google: { thoughtSignature: "sig-thought" }, keep: true },
      },
    ],
    toolCalls: [{ id: "call_a", name: "Read", input: {}, providerReplay: SIG_CALL }],
  };

  it("另一个模型的历史去掉签名，内容与其余 metadata 保留", () => {
    const [cleaned] = normalizeGoogleReplayHistory([message], target);
    expect(cleaned?.content).toEqual([
      { type: "text", text: "kept", blockIndex: 0 },
      { type: "reasoning", text: "thought", blockIndex: 1, providerOptions: { keep: true } },
    ]);
    expect(cleaned?.toolCalls).toEqual([{ id: "call_a", name: "Read", input: {} }]);
  });

  it("同 Provider 同模型的历史原样保留", () => {
    const same = { ...message, providerId: target.providerId, modelId: target.modelId };
    const [kept] = normalizeGoogleReplayHistory([same], target);
    expect(kept).toBe(same);
  });
});
