import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createGenerateTextOptions,
  createStreamTextOptions,
  shouldIncludeStreamResponseBody,
} from "../src/model/runner-options.js";
import { isOpenCodeGoBaseUrl } from "../src/model/opencode-session.js";
import type { ResolvedAiSdkModel } from "../src/model/runner-runtime.js";
import { createTestModelProperties } from "./test-model-format.js";

// `ResolvedAiSdkModel.properties` 是必填的完整能力集（见 contracts 的
// completeModelPropertiesDataSchema），runner-options 构造 wire 参数时会直接读它。
// 这里给一个完整默认值，用例只覆盖自己关心的字段。
function resolved(partial: Partial<ResolvedAiSdkModel>): ResolvedAiSdkModel {
  return { properties: createTestModelProperties(), ...partial };
}

describe("shouldIncludeStreamResponseBody", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  // 现行契约按**账号访问类别**判断，不再嗅探 baseURL：只有 Start Plan 的
  // openai-compatible 请求需要把 responseBody 抓回来。
  it("enables responseBody capture for Start Plan openai-compatible providers", () => {
    expect(
      shouldIncludeStreamResponseBody(
        resolved({
          accountAccess: {
            type: "zhipu-account",
            accountType: "zai",
            mode: "start-plan",
            entitled: true,
          },
          providerKind: "openai-compatible",
        }),
      ),
    ).toBe(true);
  });

  it("skips responseBody capture for unrelated providers", () => {
    expect(
      shouldIncludeStreamResponseBody(
        resolved({
          providerKind: "openai-compatible",
          baseURL: "https://api.openai.com/v1",
        }),
      ),
    ).toBe(false);
  });
});

describe("isOpenCodeGoBaseUrl", () => {
  it.each(["https://opencode.ai/zen/go/v1", "https://api.opencode.ai/zen/go/v1/"])(
    "matches OpenCode Go host and path boundaries: %s",
    (baseURL) => {
      expect(isOpenCodeGoBaseUrl(baseURL)).toBe(true);
    },
  );

  it.each([
    "https://opencode.ai/zen/v1",
    "https://opencode.ai/zen/go/v2",
    "https://opencode.ai.example/zen/go/v1",
    "not a url",
    undefined,
  ])("rejects unrelated OpenCode endpoints: %s", (baseURL) => {
    expect(isOpenCodeGoBaseUrl(baseURL)).toBe(false);
  });
});

describe("createStreamTextOptions", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("maps a JSON response schema only into generateText structured output", async () => {
    const responseJsonSchema = {
      additionalProperties: false,
      properties: {
        selected_memories: {
          items: { type: "string" },
          type: "array",
        },
      },
      required: ["selected_memories"],
      type: "object",
    };
    const input = {
      includeModelIO: false,
      request: {
        messages: [{ role: "user" as const, content: "select" }],
        responseJsonSchema,
      },
      resolved: resolved({
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "test-provider", modelId: "test-model" },
        providerKind: "custom",
      }),
      statusContext: {
        model: { providerId: "test-provider", modelId: "test-model" },
        providerKind: "custom",
        requestId: "req_structured_output",
        sessionId: "sess_structured_output",
        traceId: "trace_structured_output",
      } as never,
    };

    const generateOptions = createGenerateTextOptions(input);
    const streamOptions = createStreamTextOptions(input);

    expect(generateOptions.output).toBeDefined();
    await expect(generateOptions.output?.responseFormat).resolves.toEqual({
      schema: responseJsonSchema,
      type: "json",
    });
    expect(streamOptions).not.toHaveProperty("output");
  });

  it("keeps explicit generateText schemas on the native Anthropic output format", () => {
    const responseJsonSchema = {
      additionalProperties: false,
      properties: {
        selected_memories: { items: { type: "string" }, type: "array" },
      },
      required: ["selected_memories"],
      type: "object",
    };
    const input = {
      includeModelIO: false,
      request: {
        messages: [{ role: "user" as const, content: "select" }],
        responseJsonSchema,
      },
      resolved: resolved({
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "test-provider", modelId: "lite-model" },
        providerKind: "anthropic",
      }),
      statusContext: {
        model: { providerId: "test-provider", modelId: "lite-model" },
        providerKind: "anthropic",
        requestId: "req_native_structured_output",
        sessionId: "sess_native_structured_output",
        traceId: "trace_native_structured_output",
      } as never,
    };
    const generateInput = {
      ...input,
      request: {
        ...input.request,
        providerOptions: { anthropic: {} },
      },
      resolved: {
        ...input.resolved,
        providerOptions: {
          anthropic: {
            effort: "medium",
            thinking: { budgetTokens: 8_000, type: "enabled" },
          },
        },
      },
    };

    const generateOptions = createGenerateTextOptions(generateInput);
    expect(generateOptions.providerOptions).toEqual({
      anthropic: { structuredOutputMode: "outputFormat" },
    });
    expect(createStreamTextOptions(input).providerOptions).toBeUndefined();
  });

  it("applies the same empty-user wire fallback to generate and stream requests", () => {
    for (const createOptions of [createGenerateTextOptions, createStreamTextOptions]) {
      const options = createOptions({
        includeModelIO: false,
        request: {
          messages: [{ role: "user", content: "" }],
        },
        resolved: resolved({
          model: {} as ResolvedAiSdkModel["model"],
          ref: { providerId: "custom-compatible", modelId: "empty-user-model" },
          providerKind: "openai-compatible",
          baseURL: "https://api.example.test/v1",
        }),
        statusContext: {
          model: { providerId: "custom-compatible", modelId: "empty-user-model" },
          providerKind: "openai-compatible",
          requestId: "req_empty_user",
          sessionId: "sess_empty_user",
          traceId: "trace_empty_user",
        } as never,
      });

      expect(options.messages).toEqual([{ role: "user", content: "(no content)" }]);
    }
  });

  it("passes resolved image support into generateText message transforms", () => {
    const options = createGenerateTextOptions({
      includeModelIO: false,
      request: {
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                mediaType: "image/png",
                dataUrl: "data:image/png;base64,aW1hZ2U=",
              },
            ],
          },
        ],
      },
      // 媒体能力现行契约只由 properties.inputFormat 提供，旧 inputMediaCapabilities 已移除。
      resolved: resolved({
        properties: createTestModelProperties({ supportsImage: false }),
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "zai", modelId: "glm-text" },
        providerKind: "openai-compatible",
      }),
      statusContext: {
        model: { providerId: "zai", modelId: "glm-text" },
        providerKind: "openai-compatible",
        requestId: "req_text_only",
        sessionId: "sess_text_only",
        traceId: "trace_text_only",
      } as never,
    });

    expect((options.messages[0] as any).content).toEqual([
      {
        type: "text",
        text: "[Attached image/png]\n[Media omitted from provider request because the selected model does not support image input.]",
      },
    ]);
  });

  it("strips video before the OpenAI Responses adapter sees an unsupported file part", () => {
    for (const createOptions of [createGenerateTextOptions, createStreamTextOptions]) {
      const options = createOptions({
        includeModelIO: false,
        request: {
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "video",
                  mediaType: "video/mp4",
                  dataUrl: "data:video/mp4;base64,dmlkZW8=",
                },
              ],
            },
          ],
        },
        resolved: resolved({
          properties: createTestModelProperties({ supportsVideo: false }),
          model: {} as ResolvedAiSdkModel["model"],
          ref: { providerId: "openai", modelId: "gpt-test" },
          providerKind: "openai",
        }),
        statusContext: {
          model: { providerId: "openai", modelId: "gpt-test" },
          providerKind: "openai",
          requestId: "req_openai_video",
          sessionId: "sess_openai_video",
          traceId: "trace_openai_video",
        } as never,
      });

      expect((options.messages[0] as any).content).toEqual([
        {
          type: "text",
          text: "[Attached video/mp4]\n[Media omitted from provider request because the selected model does not support video input.]",
        },
      ]);
    }
  });

  it("keeps OpenAI-compatible extra_body nested instead of unwrapping it", () => {
    const options = createStreamTextOptions({
      includeModelIO: false,
      request: {
        messages: [{ role: "user", content: "hi" }],
        providerOptions: {
          openaiCompatible: {
            extra_body: {
              chat_template_kwargs: {
                reasoning_effort: "max",
              },
            },
          },
        },
      },
      resolved: resolved({
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "custom-glm", modelId: "GLM-5.2" },
        providerKind: "openai-compatible",
        baseURL: "https://api.example.test/v1",
      }),
      statusContext: {
        model: { providerId: "custom-glm", modelId: "GLM-5.2" },
        providerKind: "openai-compatible",
        requestId: "req_glm52",
        sessionId: "sess_glm52",
        traceId: "trace_glm52",
      } as never,
    });

    // providerOptions 现行契约是浅合并后原样交给 AI SDK：不再解包 extra_body，
    // 也不再按 providerOptionsName 投影到额外的命名空间。
    expect(options.providerOptions).toEqual({
      openaiCompatible: {
        extra_body: {
          chat_template_kwargs: {
            reasoning_effort: "max",
          },
        },
      },
    });
  });

  it("preserves raw and sibling namespaces without projecting canonical options", () => {
    const options = createStreamTextOptions({
      includeModelIO: false,
      request: {
        messages: [{ role: "user", content: "hi" }],
        providerOptions: {
          openaiCompatible: {
            extra_body: {
              mode: "legacy",
              thinking: { type: "enabled" },
            },
            mode: "direct",
            reasoningEffort: "max",
          },
          "foo-bar": {
            rawOnly: true,
          },
          fooBar: {
            camelOnly: true,
          },
          "openai-compatible": {
            legacyOnly: true,
          },
          anthropic: {
            siblingOnly: true,
          },
        },
      },
      resolved: resolved({
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "foo-bar", modelId: "reasoning-model" },
        providerKind: "openai-compatible",
        baseURL: "https://api.example.test/v1",
      }),
      statusContext: {
        model: { providerId: "foo-bar", modelId: "reasoning-model" },
        providerKind: "openai-compatible",
        requestId: "req_namespace_pass_through",
        sessionId: "sess_namespace_pass_through",
        traceId: "trace_namespace_pass_through",
      } as never,
    });

    expect(options.providerOptions).toEqual({
      openaiCompatible: {
        extra_body: {
          mode: "legacy",
          thinking: { type: "enabled" },
        },
        mode: "direct",
        reasoningEffort: "max",
      },
      "foo-bar": {
        rawOnly: true,
      },
      fooBar: {
        camelOnly: true,
      },
      "openai-compatible": {
        legacyOnly: true,
      },
      anthropic: {
        siblingOnly: true,
      },
    });
  });

  it("passes experimental_include.responseBody for Start Plan account streams", () => {
    const options = createStreamTextOptions({
      includeModelIO: false,
      request: {
        messages: [{ role: "user", content: "hi" }],
      },
      resolved: resolved({
        // 现行契约按账号访问类别判定，baseURL 不再参与。
        accountAccess: {
          type: "zhipu-account",
          accountType: "zai",
          mode: "start-plan",
          entitled: true,
        },
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "builtin:zai-coding-plan", modelId: "glm-5.1" },
        providerKind: "openai-compatible",
        baseURL: "https://www.quinwork.com/api/v1/quin-plan",
      }),
      statusContext: {
        model: { providerId: "builtin:zai-coding-plan", modelId: "glm-5.1" },
        providerKind: "openai-compatible",
        requestId: "req_test",
        sessionId: "sess_test",
        traceId: "trace_test",
      } as never,
    });

    expect(options.experimental_include).toEqual({ responseBody: true });
  });

  it("uses merged Responses provider options while transforming history", () => {
    const toolCallId = "call_read";
    const options = createGenerateTextOptions({
      includeModelIO: false,
      request: {
        messages: [
          {
            role: "assistant",
            content: [
              {
                type: "reasoning",
                text: "stored reasoning",
                providerOptions: { openai: { itemId: "rs_1" } },
              },
              { type: "text", text: "checking" },
            ],
            toolCalls: [{ id: toolCallId, name: "Read", input: { file_path: "README.md" } }],
          },
        ],
      },
      resolved: resolved({
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "openai", modelId: "gpt-5" },
        providerKind: "openai",
        providerOptions: { apiFormat: "openai-responses" },
      }),
      statusContext: {
        model: { providerId: "openai", modelId: "gpt-5" },
        providerKind: "openai",
        requestId: "req_responses",
        sessionId: "sess_responses",
        traceId: "trace_responses",
      } as never,
    });

    const [message] = options.messages ?? [];
    expect((message as any).content).toEqual([
      { type: "text", text: "checking" },
      {
        type: "tool-call",
        toolCallId,
        toolName: "Read",
        input: { file_path: "README.md" },
      },
    ]);
    expect(options.providerOptions).toEqual({ apiFormat: "openai-responses" });
  });

  it("merges request provider options over resolved ones without dropping static OpenAI options", () => {
    for (const createOptions of [createGenerateTextOptions, createStreamTextOptions]) {
      const options = createOptions({
        includeModelIO: false,
        request: {
          messages: [{ role: "user", content: "Generate a title" }],
          providerOptions: { reasoningEffort: "none" },
        },
        resolved: resolved({
          model: {} as ResolvedAiSdkModel["model"],
          providerKind: "openai",
          providerOptions: { openai: { reasoningEffort: "high", store: false } },
          ref: { providerId: "openai", modelId: "gpt-5.2" },
        }),
        statusContext: {
          model: { providerId: "openai", modelId: "gpt-5.2" },
          providerKind: "openai",
          requestId: "req_openai_reasoning",
          sessionId: "sess_openai_reasoning",
          traceId: "trace_openai_reasoning",
        } as never,
      });

      // 顶层键做浅合并：请求级键覆盖同名键，未冲突的静态 openai 选项原样保留。
      expect(options.providerOptions).toEqual({
        openai: {
          reasoningEffort: "high",
          store: false,
        },
        reasoningEffort: "none",
      });
    }
  });

  it("adds request attribution headers for generateText requests", () => {
    const options = createGenerateTextOptions({
      includeModelIO: false,
      request: {
        messages: [{ role: "user", content: "hi" }],
      },
      resolved: resolved({
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "test", modelId: "model-a" },
        providerKind: "openai-compatible",
        baseURL: "https://api.example.test/v1",
      }),
      statusContext: {
        model: { providerId: "test", modelId: "model-a" },
        modelRequestSessionType: "main",
        providerKind: "openai-compatible",
        requestId: "req_generate",
        queryId: "query_generate",
        sessionId: "sess_generate",
        traceId: "trace_generate",
      } as never,
    });

    expect(options.headers).toEqual({
      "x-query-id": "generate",
      "x-request-id": "req_generate",
      "x-session-id": "generate",
      "x-quin-session-type": "main",
      "x-quin-trace-id": "trace_generate",
    });
  });

  it("keeps provider runtime platform headers with request attribution headers", () => {
    const options = createGenerateTextOptions({
      includeModelIO: false,
      request: {
        messages: [{ role: "user", content: "hi" }],
      },
      resolved: resolved({
        headers: {
          "X-Os-Category": "macos",
          "X-Os-Version": "25.0.0",
          "X-Platform": "darwin-arm64",
          "x-quin-session-type": "spoofed",
        },
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "test", modelId: "model-a" },
        providerKind: "openai-compatible",
        baseURL: "https://api.example.test/v1",
      }),
      statusContext: {
        model: { providerId: "test", modelId: "model-a" },
        modelRequestSessionType: "subagent",
        providerKind: "openai-compatible",
        requestId: "req_platform",
        sessionId: "sess_platform",
        traceId: "trace_platform",
      } as never,
    });

    expect(options.headers).toEqual({
      "X-Os-Category": "macos",
      "X-Os-Version": "25.0.0",
      "X-Platform": "darwin-arm64",
      "x-request-id": "req_platform",
      "x-session-id": "platform",
      "x-quin-session-type": "subagent",
      "x-quin-trace-id": "trace_platform",
    });
  });

  it("strips internal subagent and query prefixes from request attribution headers", () => {
    const queryId = "query_ad8740cd-f843-4235-ba0d-395063e56fda";
    const sessionId = "sess_subagent_agent_b3d813c3-c568-42e9-8f67-eeb814bc8ef2";
    const options = createGenerateTextOptions({
      includeModelIO: false,
      request: {
        messages: [{ role: "user", content: "hi" }],
      },
      resolved: resolved({
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "test", modelId: "model-a" },
        providerKind: "openai-compatible",
        baseURL: "https://api.example.test/v1",
      }),
      statusContext: {
        model: { providerId: "test", modelId: "model-a" },
        modelRequestSessionType: "subagent",
        providerKind: "openai-compatible",
        requestId: "req_subagent",
        queryId,
        sessionId,
        traceId: "trace_subagent",
      } as never,
    });

    expect(options.headers).toMatchObject({
      "x-query-id": "ad8740cd-f843-4235-ba0d-395063e56fda",
      "x-session-id": "b3d813c3-c568-42e9-8f67-eeb814bc8ef2",
    });
  });

  it("adds request attribution headers for streamText requests", () => {
    const options = createStreamTextOptions({
      includeModelIO: false,
      request: {
        messages: [{ role: "user", content: "hi" }],
      },
      resolved: resolved({
        model: {} as ResolvedAiSdkModel["model"],
        ref: { providerId: "test", modelId: "model-a" },
        providerKind: "openai-compatible",
        baseURL: "https://api.example.test/v1",
      }),
      statusContext: {
        model: { providerId: "test", modelId: "model-a" },
        modelRequestSessionType: "other",
        providerKind: "openai-compatible",
        requestId: "req_stream",
        queryId: "query_stream",
        sessionId: "sess_stream",
        traceId: "trace_stream",
      } as never,
    });

    expect(options.headers).toEqual({
      "x-query-id": "stream",
      "x-request-id": "req_stream",
      "x-session-id": "stream",
      "x-quin-session-type": "other",
      "x-quin-trace-id": "trace_stream",
    });
  });

  it.each([createGenerateTextOptions, createStreamTextOptions])(
    "adds a stable OpenCode Go session header to %s requests",
    (createOptions) => {
      const options = createOptions({
        includeModelIO: false,
        request: {
          messages: [{ role: "user", content: "hi" }],
        },
        resolved: resolved({
          baseURL: "https://opencode.ai/zen/go/v1",
          headers: { "x-opencode-session": "spoofed" },
          model: {} as ResolvedAiSdkModel["model"],
          providerKind: "openai-compatible",
          ref: { providerId: "custom-provider", modelId: "kimi-k2.5" },
        }),
        statusContext: {
          model: { providerId: "custom-provider", modelId: "kimi-k2.5" },
          modelRequestSessionType: "main",
          providerKind: "openai-compatible",
          requestId: "req_opencode_go",
          sessionId: "sess_conversation_stable",
          traceId: "trace_opencode_go",
          baseURL: "https://opencode.ai/zen/go/v1",
        } as never,
      });

      expect(options.headers).toMatchObject({
        "x-opencode-session": "conversation_stable",
      });
    },
  );

  it("does not add OpenCode Go session header for other providers on the same host", () => {
    const options = createGenerateTextOptions({
      includeModelIO: false,
      request: { messages: [{ role: "user", content: "hi" }] },
      resolved: resolved({
        baseURL: "https://opencode.ai/zen/v1",
        model: {} as ResolvedAiSdkModel["model"],
        providerKind: "openai-compatible",
        ref: { providerId: "custom-provider", modelId: "kimi-k2.5" },
      }),
      statusContext: {
        model: { providerId: "custom-provider", modelId: "kimi-k2.5" },
        modelRequestSessionType: "main",
        providerKind: "openai-compatible",
        requestId: "req_opencode_zen",
        sessionId: "sess_conversation_stable",
        traceId: "trace_opencode_zen",
      } as never,
    });

    expect(options.headers).not.toHaveProperty("x-opencode-session");
  });
});
