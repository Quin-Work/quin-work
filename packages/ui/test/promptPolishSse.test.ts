// SSE 客户端测试：mock fetch 返回 ReadableStream，验证切块/事件校验/错误结构/端点选择。
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PromptPolishRequestError,
  resolvePromptPolishEndpoint,
  streamPromptPolish,
} from "../src/v4/composer/promptPolishSse.js";

function sseResponse(chunks: string[], init?: ResponseInit): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { "content-type": "text/event-stream" }, ...init });
}

const baseRequest = { prompt: "帮我写周报", roleId: "general" as const };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("streamPromptPolish", () => {
  it("正常流：start/delta 逐个回调，complete 返回结果", async () => {
    const fetchMock = vi.fn(async () =>
      sseResponse([
        'data: {"type":"start","roleId":"general"}\n\n',
        'data: {"type":"delta","text":"请"}\r\n\r\n',
        'data: {"type":"delta","text":"整理周报"}\n\n',
        'data: {"type":"complete","polishedPrompt":"请整理周报","roleId":"general","model":{"protocol":"openai","model":"m"},"usage":{"inputTokens":1,"outputTokens":2},"timing":{"promptBuildMs":0,"modelResolveMs":0,"responseHeadersMs":0,"firstDeltaMs":0,"deltaCount":2,"providerMs":0,"totalMs":0}}\n\n',
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);
    const deltas: string[] = [];
    const result = await streamPromptPolish({
      request: baseRequest,
      signal: new AbortController().signal,
      fetchImpl: fetchMock as unknown as typeof fetch,
      endpoint: { url: "/api/prompt-polish", credentialsMode: "same-origin" },
      onDelta: (t) => deltas.push(t),
    });
    expect(result.polishedPrompt).toBe("请整理周报");
    expect(deltas).toEqual(["请", "整理周报"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("心跳注释行与空块被忽略；未知中间事件不终止读取", async () => {
    const fetchMock = vi.fn(async () =>
      sseResponse([
        ": heartbeat\n\n",
        'data: {"type":"delta","text":"a"}\n\n',
        'data: {"type":"future-event","x":1}\n\n',
        'data: {"type":"complete","polishedPrompt":"a","roleId":"general","model":{"protocol":"openai","model":"m"},"usage":{"inputTokens":0,"outputTokens":0},"timing":{"promptBuildMs":0,"modelResolveMs":0,"responseHeadersMs":0,"firstDeltaMs":0,"deltaCount":1,"providerMs":0,"totalMs":0}}\n\n',
      ]),
    );
    const deltas: string[] = [];
    const result = await streamPromptPolish({
      request: baseRequest,
      signal: new AbortController().signal,
      fetchImpl: fetchMock as unknown as typeof fetch,
      endpoint: { url: "/x", credentialsMode: "same-origin" },
      onDelta: (t) => deltas.push(t),
    });
    expect(result.polishedPrompt).toBe("a");
    expect(deltas).toEqual(["a"]);
  });

  it("error 事件 → 抛 PromptPolishRequestError（带结构化 detail）", async () => {
    const fetchMock = vi.fn(async () =>
      sseResponse([
        'data: {"type":"error","error":{"code":"PROMPT_POLISH_TIMEOUT","message":"超时","requestId":"r1","error_code":"OA.04000030","error_msg":"润色服务调用超时","error_reason":"x","error_suggestion":"y"}}\n\n',
      ]),
    );
    await expect(
      streamPromptPolish({
        request: baseRequest,
        signal: new AbortController().signal,
        fetchImpl: fetchMock as unknown as typeof fetch,
        endpoint: { url: "/x", credentialsMode: "same-origin" },
        onDelta: () => {},
      }),
    ).rejects.toMatchObject({ detail: { code: "PROMPT_POLISH_TIMEOUT" } });
  });

  it("malformed JSON → 抛「stream contains malformed JSON」", async () => {
    const fetchMock = vi.fn(async () => sseResponse(["data: {broken\n\n"]));
    await expect(
      streamPromptPolish({
        request: baseRequest,
        signal: new AbortController().signal,
        fetchImpl: fetchMock as unknown as typeof fetch,
        endpoint: { url: "/x", credentialsMode: "same-origin" },
        onDelta: () => {},
      }),
    ).rejects.toThrow("stream contains malformed JSON");
  });

  it("流结束未见 complete → 抛「ended before completion」", async () => {
    const fetchMock = vi.fn(async () => sseResponse(['data: {"type":"delta","text":"a"}\n\n']));
    await expect(
      streamPromptPolish({
        request: baseRequest,
        signal: new AbortController().signal,
        fetchImpl: fetchMock as unknown as typeof fetch,
        endpoint: { url: "/x", credentialsMode: "same-origin" },
        onDelta: () => {},
      }),
    ).rejects.toThrow("ended before completion");
  });

  it("非 2xx → 抛 PromptPolishRequestError（无 detail）", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 400 }));
    await expect(
      streamPromptPolish({
        request: baseRequest,
        signal: new AbortController().signal,
        fetchImpl: fetchMock as unknown as typeof fetch,
        endpoint: { url: "/x", credentialsMode: "same-origin" },
        onDelta: () => {},
      }),
    ).rejects.toBeInstanceOf(PromptPolishRequestError);
  });
});

describe("resolvePromptPolishEndpoint", () => {
  const originalLocation = globalThis.window;
  afterEach(() => {
    // jsdom 下 window.location 是 http://localhost —— 用可变桩还原。
    vi.unstubAllGlobals();
    void originalLocation;
  });

  it("http(s) 同源 → 相对路径 + same-origin", async () => {
    const endpoint = await resolvePromptPolishEndpoint(undefined, {
      protocol: "https:",
      pairingGetStatus: undefined,
    });
    expect(endpoint).toEqual({ url: "/api/prompt-polish", credentialsMode: "same-origin" });
  });

  it("file:// + 配对 ready → origin + ?token=", async () => {
    const endpoint = await resolvePromptPolishEndpoint(undefined, {
      protocol: "file:",
      pairingGetStatus: async () => ({
        state: "ready",
        url: "http://192.168.1.5:41234/?token=abc123",
        altUrls: [],
        loopbackOnly: false,
        remoteConnected: false,
        remoteDevice: "test",
      }),
    });
    expect(endpoint).toEqual({
      url: "http://192.168.1.5:41234/api/prompt-polish?token=abc123",
      credentialsMode: "omit",
    });
  });

  it("file:// + 配对不可用 → null", async () => {
    const endpoint = await resolvePromptPolishEndpoint(undefined, {
      protocol: "file:",
      pairingGetStatus: async () => ({ state: "idle" }),
    });
    expect(endpoint).toBeNull();
  });
});
