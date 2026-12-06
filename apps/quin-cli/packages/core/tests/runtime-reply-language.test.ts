import { describe, expect, it, onTestFinished } from "vitest";
import { createSessionId } from "@quin/contracts";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { createTestModelFactory } from "./test-runtime-model.js";
import {
  buildLanguageReminderBody,
  languageOfReminderBody,
  LANGUAGE_CLEARED_REMINDER,
} from "../src/runtime/helpers/runtime-reminders.js";

// 回复语言（docs/i18n/agent-reply-language.md）：不进 system prompt，按选择变化追加一条 language 公告；
// 清空时追加一次清除公告；读取失败不当作清除；只对主线程读取。

const LANGUAGE_BODY_HEAD = "# Language\nAlways respond in ";

function createStubModelFactory(requests: Array<{ messages?: unknown }>) {
  return createTestModelFactory({
    async generateText(request: any) {
      requests.push(request);
      return {
        finishReason: "stop",
        providerMetadata: undefined,
        text: "ok",
        usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
      };
    },
  });
}

function requestText(request: { messages?: unknown }): string {
  return JSON.stringify(request.messages);
}

function createRuntimeWithLanguage(
  read: () => Promise<string | null>,
  requests: Array<{ messages?: unknown }>,
  taskType?: string,
) {
  const runtime = createTestAgentRuntime(
    createSessionId(`reply-language-${Math.random().toString(36).slice(2)}`),
    { mode: "build", workingDirectory: "/workspace/project", ...(taskType ? { taskType } : {}) },
    {
      eventStore: createTestSessionEventStore(),
      modelFactory: createStubModelFactory(requests),
      readReplyLanguage: async () => read(),
    } as never,
  );
  onTestFinished(async () => {
    await runtime.close();
  });
  return runtime;
}

describe("runtime reply language announcements", () => {
  it("announces the configured language once and does not repeat it", async () => {
    const requests: Array<{ messages?: unknown }> = [];
    const runtime = createRuntimeWithLanguage(async () => "简体中文", requests);

    await runtime.executeTurn("first");
    expect(requestText(requests[0]!)).toContain("# Language\\nAlways respond in 简体中文.");

    await runtime.executeTurn("second");
    const second = requestText(requests[1]!);
    expect(second).toContain("# Language\\nAlways respond in 简体中文.");
    // 历史里只保留一条公告：第二次请求的 messages 仍只有一处语言正文。
    expect(second.split("# Language\\nAlways respond in 简体中文.").length - 1).toBe(1);
  });

  it("announces again when the language changes", async () => {
    const requests: Array<{ messages?: unknown }> = [];
    let language = "简体中文";
    const runtime = createRuntimeWithLanguage(async () => language, requests);

    await runtime.executeTurn("first");
    language = "English";
    await runtime.executeTurn("second");

    expect(requestText(requests[1]!)).toContain("Always respond in English.");
  });

  it("announces a clear when the setting becomes empty", async () => {
    const requests: Array<{ messages?: unknown }> = [];
    let language: string | null = "简体中文";
    const runtime = createRuntimeWithLanguage(async () => language, requests);

    await runtime.executeTurn("first");
    language = null;
    await runtime.executeTurn("second");

    expect(requestText(requests[1]!)).toContain(LANGUAGE_CLEARED_REMINDER);
  });

  it("skips the announcement when the read fails, without treating it as a clear", async () => {
    const requests: Array<{ messages?: unknown }> = [];
    let fail = false;
    const runtime = createRuntimeWithLanguage(async () => {
      if (fail) throw new Error("host gone");
      return "简体中文";
    }, requests);

    await runtime.executeTurn("first");
    fail = true;
    await runtime.executeTurn("second");

    const second = requestText(requests[1]!);
    expect(second).toContain("Always respond in 简体中文.");
    expect(second).not.toContain(LANGUAGE_CLEARED_REMINDER);
  });

  it("does not read or announce for non-main sessions", async () => {
    const requests: Array<{ messages?: unknown }> = [];
    let reads = 0;
    const runtime = createRuntimeWithLanguage(
      async () => {
        reads += 1;
        return "简体中文";
      },
      requests,
      "subagent_child",
    );

    await runtime.executeTurn("first");
    expect(reads).toBe(0);
    expect(requestText(requests[0]!)).not.toContain(LANGUAGE_BODY_HEAD);
  });

  it("escapes user text and round-trips it back from the body", () => {
    const body = buildLanguageReminderBody("<b>中文</b> & ünïcode");
    expect(body).toContain("&lt;b&gt;中文&lt;/b&gt; &amp; ünïcode");
    expect(body).not.toContain("<b>");
    expect(languageOfReminderBody(body)).toBe("&lt;b&gt;中文&lt;/b&gt; &amp; ünïcode");
  });

  it("returns undefined for bodies that are not language announcements", () => {
    expect(languageOfReminderBody("unrelated reminder")).toBeUndefined();
    expect(languageOfReminderBody("")).toBeUndefined();
  });
});
