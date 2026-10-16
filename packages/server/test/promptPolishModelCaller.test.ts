// 模型调用器测试：用本地 mock 上游验证请求形状、SSE 聚合与错误映射。
// 走真实 fetch + 真实本地端口，不 mock fetch 本体（端点拼接与流解析是本模块的核心价值）。
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as nodeHttp from "node:http";
import type { AddressInfo } from "node:net";
import {
  callPromptPolishModel,
  type PromptPolishModelCredential,
} from "../src/promptPolishModelCaller.js";

const CREDENTIAL: PromptPolishModelCredential = {
  providerId: "p1",
  modelId: "test-model",
  baseUrl: "placeholder", // 每个用例里按 mock server 端口重写
  apiKey: "sk-test",
  protocol: "openai-chat-completions",
};

let server: nodeHttp.Server;
/** beforeAll 里按 mock server 端口生成一次的原始 baseUrl。 */
let liveBaseUrl = "";
/** 用例内可改写的 baseUrl（baseUrl 去重用例会改），beforeEach 统一回滚。 */
let baseUrl = "";
/** 最近一次收到的上游请求（断言请求形状用）。 */
let lastRequest: { url: string; headers: nodeHttp.IncomingHttpHeaders; body: unknown } | undefined;
/** 每个「上游 SSE 事件行」数组；`__status__` 开头模拟非 2xx，`__hang__` 模拟挂起。 */
let upstreamEvents: string[] = [];

beforeAll(async () => {
  server = nodeHttp.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      lastRequest = {
        url: req.url ?? "",
        headers: req.headers,
        body: JSON.parse(Buffer.concat(chunks).toString("utf8")),
      };
      // 挂起模式：不写不结束，等客户端超时/中止主动断开（验证 abort 语义）。
      if (upstreamEvents.includes(HANG_MARKER)) {
        return;
      }
      const statusEvent = upstreamEvents.find((e) => e.startsWith("__status__"));
      if (statusEvent) {
        res.writeHead(Number(statusEvent.split(" ")[1]), { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { message: "upstream boom" } }));
        return;
      }
      res.writeHead(200, { "content-type": "text/event-stream" });
      for (const event of upstreamEvents) {
        res.write(event);
      }
      res.end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  liveBaseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1/`;
});

afterAll(async () => {
  // 先强杀残留连接（挂起用例的 socket 可能仍开着），否则 close 回调不会触发。
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  baseUrl = liveBaseUrl;
  lastRequest = undefined;
});

/** 挂起标记：mock 收到后保持请求打开，用于超时/外部中止用例。 */
const HANG_MARKER = "__hang__";

function credential(): PromptPolishModelCredential {
  return { ...CREDENTIAL, baseUrl };
}

function sseData(payload: unknown): string {
  return `data: ${JSON.stringify(payload)}\n\n`;
}

let baseInput: {
  credential: PromptPolishModelCredential;
  prompt: string;
  roleId: "general";
  signal: AbortSignal;
};

beforeEach(() => {
  baseInput = {
    credential: credential(),
    prompt: "帮我写周报",
    roleId: "general",
    signal: new AbortController().signal,
  };
});

describe("callPromptPolishModel", () => {
  it("发送 OpenAI 标准请求体（无任何供应商私有字段）并聚合 delta", async () => {
    upstreamEvents = [
      sseData({ choices: [{ delta: { content: "请" } }] }),
      sseData({ choices: [{ delta: { content: "整理周报" } }] }),
      "data: [DONE]\n\n",
    ];
    const deltas: string[] = [];
    const result = await callPromptPolishModel(baseInput, (t) => deltas.push(t));
    expect(lastRequest?.url).toBe("/v1/chat/completions");
    expect(lastRequest?.headers.authorization).toBe("Bearer sk-test");
    expect(lastRequest?.body).toEqual({
      model: "test-model",
      messages: [
        { role: "system", content: expect.stringContaining("role_id=general") },
        { role: "user", content: JSON.stringify({ original_prompt: "帮我写周报" }) },
      ],
      temperature: 0.2,
      stream: true,
    });
    expect(result.polishedPrompt).toBe("请整理周报");
    expect(deltas).toEqual(["请", "整理周报"]);
    expect(result.model).toEqual({ protocol: "openai", model: "test-model" });
    expect(result.usage).toEqual({ inputTokens: 0, outputTokens: 0 });
    expect(result.timing.deltaCount).toBe(2);
    expect(result.timing.totalMs).toBeGreaterThanOrEqual(0);
  });

  it("baseUrl 已含 /chat/completions 后缀时去重拼接", async () => {
    // 模拟用户把完整端点粘贴进 baseUrl：去重后应等价于「API 根 + 拼一次端点」，
    // 保留 /v1 前缀（剥成根路径会把真实服务打错端点）。
    baseUrl = `${baseUrl.replace(/\/+$/u, "")}/chat/completions`;
    baseInput = { ...baseInput, credential: credential() };
    upstreamEvents = [sseData({ choices: [{ delta: { content: "ok" } }] }), "data: [DONE]\n\n"];
    await callPromptPolishModel(baseInput);
    expect(lastRequest?.url).toBe("/v1/chat/completions");
  });

  it("上游 usage chunk 尽力解析（缺省补 0）", async () => {
    upstreamEvents = [
      sseData({ choices: [{ delta: { content: "ok" } }] }),
      sseData({ usage: { prompt_tokens: 11, completion_tokens: 7 } }),
      "data: [DONE]\n\n",
    ];
    const result = await callPromptPolishModel(baseInput);
    expect(result.usage).toEqual({ inputTokens: 11, outputTokens: 7 });
  });

  it("输出 trim 后按码点截断", async () => {
    upstreamEvents = [sseData({ choices: [{ delta: { content: "  空格包裹  " } }] }), "data: [DONE]\n\n"];
    const result = await callPromptPolishModel(baseInput);
    expect(result.polishedPrompt).toBe("空格包裹");
  });

  it("空结果抛 EMPTY_POLISH_RESULT", async () => {
    upstreamEvents = [sseData({ choices: [{ delta: { content: "   " } }] }), "data: [DONE]\n\n"];
    await expect(callPromptPolishModel(baseInput)).rejects.toMatchObject({
      code: "EMPTY_POLISH_RESULT",
    });
  });

  it.each([
    [401, "POLISH_AUTH_FAILED"],
    [403, "POLISH_AUTH_FAILED"],
    [429, "PROMPT_POLISH_RATE_LIMITED"],
    [500, "PROMPT_POLISH_FAILED"],
  ])("上游 %i 映射为 %s", async (status, code) => {
    upstreamEvents = [`__status__ ${status}`];
    await expect(callPromptPolishModel(baseInput)).rejects.toMatchObject({ code });
  });

  it("非 openai-chat-completions 协议抛 POLISH_MODEL_UNSUPPORTED", async () => {
    await expect(
      callPromptPolishModel({
        ...baseInput,
        credential: { ...credential(), protocol: "anthropic-messages" },
      }),
    ).rejects.toMatchObject({ code: "POLISH_MODEL_UNSUPPORTED" });
  });

  it("缺 apiKey 抛 POLISH_CREDENTIAL_UNAVAILABLE", async () => {
    await expect(
      callPromptPolishModel({ ...baseInput, credential: { ...credential(), apiKey: null } }),
    ).rejects.toMatchObject({ code: "POLISH_CREDENTIAL_UNAVAILABLE" });
  });

  it("模型超时抛 PROMPT_POLISH_TIMEOUT", async () => {
    // 挂起的上游：不写任何事件也不结束，等 50ms 超时 abort 打断挂起的读取。
    upstreamEvents = [HANG_MARKER];
    const controller = new AbortController();
    await expect(
      callPromptPolishModel({ ...baseInput, signal: controller.signal, modelTimeoutMs: 50 }),
    ).rejects.toMatchObject({ code: "PROMPT_POLISH_TIMEOUT" });
  });

  it("外部 signal 中止抛 PROMPT_POLISH_TIMEOUT 且清理监听", async () => {
    upstreamEvents = [HANG_MARKER];
    const controller = new AbortController();
    const promise = callPromptPolishModel({
      ...baseInput,
      signal: controller.signal,
      modelTimeoutMs: 10_000,
    });
    controller.abort(new Error("client gone"));
    await expect(promise).rejects.toMatchObject({ code: "PROMPT_POLISH_TIMEOUT" });
  });
});
