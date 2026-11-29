import { afterEach, describe, expect, it, vi } from "vitest";
import {
  TOOL_SEARCH_BETA,
  type Model,
  type ModelInputMessage,
  type ModelToolContract,
} from "@quin/contracts";
import type { ZhipuAccountMode } from "@quin/provider";
import { TestAiSdkModelAdapter, TestProviderConfigFixture } from "./test-provider-config.js";
import { executeAdapterGenerateText, executeAdapterStreamText } from "./test-adapter-model.js";

const CAPTURE_ERROR = "tool search beta captured";
afterEach(() => vi.unstubAllGlobals());

describe("native 工具搜索 beta 头真正上线", () => {
  it.each([false, true])("启用时 anthropic-beta 带头发出，streaming=%s", async (streaming) => {
    const { adapter, requests } = createCapture();
    await captureCall(adapter, streaming, { toolSearchEnabled: true });

    expect(requests).toHaveLength(1);
    expect(requests[0]!.headers.get("anthropic-beta")).toBe(TOOL_SEARCH_BETA);
  });

  it.each([false, true])("未启用时请求头与 local 行为保持原样，streaming=%s", async (streaming) => {
    const { adapter, requests } = createCapture();
    await captureCall(adapter, streaming, {});
    await captureCall(adapter, streaming, { toolSearchEnabled: false });

    expect(requests).toHaveLength(2);
    for (const request of requests) {
      expect(request.headers.get("anthropic-beta") ?? "").not.toContain(TOOL_SEARCH_BETA);
      expect(request.headers.get("x-static-marker")).toBe("preserved");
      // local 不因为能力声明改动请求体：没有 provider 侧 tool_search 声明。
      const body = await request.json();
      expect(JSON.stringify(body)).not.toContain("tool_search");
    }
  });

  it("已有 anthropic-beta 列表时只追加，不覆盖", async () => {
    const { adapter, requests } = createCapture({ "Anthropic-Beta": "oauth-2025-04-20" });
    await captureCall(adapter, false, { toolSearchEnabled: true });

    expect(requests[0]!.headers.get("anthropic-beta")).toBe(
      `oauth-2025-04-20,${TOOL_SEARCH_BETA}`,
    );
  });

  it.each([false, true])("deferLoading 只随启用的 native 请求下发，streaming=%s", async (streaming) => {
    const tools: ModelToolContract[] = [
      {
        name: "DeferredThing",
        description: "deferred",
        inputSchema: { type: "object", properties: {} },
        deferLoading: true,
      },
      { name: "ResidentThing", description: "resident", inputSchema: { type: "object", properties: {} } },
    ];
    const enabled = createCapture();
    await captureCall(enabled.adapter, streaming, { toolSearchEnabled: true, tools });
    const enabledBody = await enabled.requests[0]!.json();
    const deferred = toolBody(enabledBody, "DeferredThing");
    // AI SDK 把 anthropic 的 providerOptions 摊到工具对象上，wire 字段名是 defer_loading。
    expect(deferred?.defer_loading).toBe(true);
    // 未标记延迟加载的工具不带该字段，provider 侧按常驻处理。
    expect(toolBody(enabledBody, "ResidentThing")?.defer_loading).toBeUndefined();

    // local/off 路径即使 contract 上带 deferLoading 也不下发，请求形态与迁移前一致。
    const disabled = createCapture();
    await captureCall(disabled.adapter, streaming, { toolSearchEnabled: false, tools });
    const body = await disabled.requests[0]!.json();
    expect(JSON.stringify(body)).not.toContain("defer_loading");
  });

  it.each([false, true])("native 下 tool_reference 原样交给 provider，streaming=%s", async (streaming) => {
    const messages: ModelInputMessage[] = [
      { role: "user", content: "search tools" },
      {
        role: "tool",
        toolName: "ToolSearch",
        toolCallId: "call_search",
        content: [{ type: "tool_reference", toolName: "DeferredThing" }],
      },
    ];
    const native = createCapture();
    await captureCall(native.adapter, streaming, { toolSearchEnabled: true, messages });
    expect(JSON.stringify(await native.requests[0]!.json())).toContain(
      '"tool_reference"',
    );

    // 非 native 请求把引用交给 provider 会得到 400，必须在适配层早退：一个请求都不发。
    const local = createCapture();
    await expect(
      captureCall(local.adapter, streaming, { toolSearchEnabled: false, messages }),
    ).rejects.toThrow(/Tool references require active Anthropic ToolSearch|Provider rejected/);
    expect(local.requests).toHaveLength(0);
  });
});

const capabilityCases: ReadonlyArray<{
  readonly kind: "anthropic" | "openai-compatible";
  readonly protocolSupported: boolean;
}> = [
  { kind: "anthropic", protocolSupported: true },
  { kind: "openai-compatible", protocolSupported: false },
];

describe("adapter 派生的 requestCapabilities", () => {
  it.each(capabilityCases)("$kind 的能力声明与协议一致", ({ kind, protocolSupported }) => {
    const { adapter } = createCapture({}, kind);
    const model = createAdapterModel(adapter);
    const expected = { protocolSupported, defaultEnabled: false };
    expect(model.requestCapabilities?.toolSearch).toEqual(expected);
    // bind 之后能力不许丢，否则同一会话会出现两种请求形态。
    expect(model.bind({ maxOutputTokens: 4_000 }).requestCapabilities?.toolSearch).toEqual(
      expected,
    );
  });

  it("包月账号默认开启 native，普通 api key 不默认开启", () => {
    const { adapter } = createCapture();
    const accountMode: ZhipuAccountMode = "individual-coding-plan";
    expect(createAdapterModel(adapter, accountMode).requestCapabilities?.toolSearch).toEqual({
      protocolSupported: true,
      defaultEnabled: true,
    });
    expect(createAdapterModel(adapter).requestCapabilities?.toolSearch).toEqual({
      protocolSupported: true,
      defaultEnabled: false,
    });
  });
});

/** 从抓到的请求体里取出单个工具的序列化形态（Anthropic 把 providerOptions.anthropic 摊到工具对象上）。 */
function toolBody(body: unknown, name: string): Record<string, unknown> | undefined {
  const tools = (body as { tools?: unknown }).tools;
  if (!Array.isArray(tools)) return undefined;
  return tools.find((tool) => (tool as { name?: string }).name === name) as
    | Record<string, unknown>
    | undefined;
}

function createCapture(
  headers: Record<string, string> = {},
  providerKind: "anthropic" | "openai-compatible" = "anthropic",
) {
  const requests: Request[] = [];
  const transport: typeof fetch = async (input, init) => {
    requests.push(new Request(input, init));
    return Response.json(
      { type: "error", error: { type: "invalid_request_error", message: CAPTURE_ERROR } },
      { status: 400 },
    );
  };
  vi.stubGlobal("fetch", transport);
  const registry = new TestProviderConfigFixture({
    env: {},
    providers: {
      fixture: {
        kind: providerKind,
        apiKey: "fake-key",
        baseURL: "https://provider.example.test/v1",
        headers: { "x-static-marker": "preserved", ...headers },
      },
    },
  });
  const adapter = new TestAiSdkModelAdapter({
    registry,
    retry: { baseDelayMs: 0, maxDelayMs: 0, jitter: false, maxAttempts: 1 },
  });
  return { adapter, requests };
}

function createAdapterModel(adapter: TestAiSdkModelAdapter, accountMode?: ZhipuAccountMode): Model {
  return adapter.createModel({
    providerId: "fixture" as never,
    modelId: "model-a" as never,
    ...(accountMode ? { accountMode } : {}),
    optionSpecs: { maxOutputTokens: { max: 32_000 } },
    options: { maxOutputTokens: 8_000 },
  });
}

async function captureCall(
  adapter: TestAiSdkModelAdapter,
  streaming: boolean,
  extra: {
    toolSearchEnabled?: boolean;
    tools?: ModelToolContract[];
    messages?: ModelInputMessage[];
  },
) {
  const request = {
    providerId: "fixture" as never,
    modelId: "model-a" as never,
    messages: [{ role: "user" as const, content: "tool search beta capture" }],
    metadata: { querySource: "main_turn", sessionId: "sess_beta", skipTranscript: true },
    ...extra,
  };
  const send = async () => {
    if (streaming) {
      for await (const _event of executeAdapterStreamText(adapter, request)) {
        // 消费到 transport 返回的预期捕获错误。
      }
    } else {
      await executeAdapterGenerateText(adapter, request);
    }
  };
  await expect(send()).rejects.toThrow("Provider rejected the model request.");
}
