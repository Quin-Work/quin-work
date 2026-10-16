// 路由测试：走真实 HTTP 服务器（@hono/node-server 的 serve 装配），
// fetch 读 SSE 流断言事件序列。resolveCredential / callModel 均为注入点——
// 本文件不依赖真实模型配置。
import { afterAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import {
  PROMPT_POLISH_PATH,
  promptPolishErrorDetail,
} from "@quin/shared";
import {
  registerPromptPolishRoutes,
  type PromptPolishRoutesOptions,
} from "../src/promptPolish.js";

/** 把 Hono app 挂到真实端口（便于读流与断连模拟），返回 origin。 */
async function serveApp(app: Hono): Promise<string> {
  const server = serve({ fetch: app.fetch, hostname: "127.0.0.1", port: 0 });
  await new Promise<void>((resolve) => {
    if (server.listening) {
      resolve();
      return;
    }
    server.once("listening", () => resolve());
  });
  const addr = server.address() as AddressInfo;
  servers.push(server);
  return `http://127.0.0.1:${addr.port}`;
}

const servers: Server[] = [];
afterAll(async () => {
  await Promise.all(
    servers.map((s) => new Promise<void>((resolve) => s.close(() => resolve()))),
  );
});

function optionsWith(overrides: Partial<PromptPolishRoutesOptions>): PromptPolishRoutesOptions {
  return {
    resolveCredential: async () => ({
      providerId: "p1",
      modelId: "test-model",
      baseUrl: "http://127.0.0.1:9/",
      apiKey: "sk-test",
      protocol: "openai-chat-completions",
    }),
    ...overrides,
  };
}

/** 逐事件读取 SSE 响应（忽略心跳注释行；onRaw 供心跳原文断言）。 */
async function readEvents(
  response: Response,
  onRaw?: (chunk: string) => void,
): Promise<Array<Record<string, unknown>>> {
  const text = await response.text();
  onRaw?.(text);
  return text
    .split(/\r?\n\r?\n/u)
    .map((block) =>
      block
        .split(/\r?\n/u)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join(""),
    )
    .filter((data) => data.length > 0)
    .map((data) => JSON.parse(data) as Record<string, unknown>);
}

const post = (origin: string, body: unknown, accept = "text/event-stream", signal?: AbortSignal) =>
  fetch(`${origin}${PROMPT_POLISH_PATH}`, {
    method: "POST",
    headers: { "content-type": "application/json", accept },
    body: JSON.stringify(body),
    ...(signal ? { signal } : {}),
  });

describe("POST /api/prompt-polish", () => {
  it("流式：事件序列 start → delta* → complete，且 SSE 头齐全", async () => {
    const app = new Hono();
    registerPromptPolishRoutes(
      app,
      optionsWith({
        callModel: async (_input, onDelta) => {
          onDelta?.("请");
          onDelta?.("整理周报");
          return {
            polishedPrompt: "请整理周报",
            usage: { inputTokens: 3, outputTokens: 5 },
            model: { protocol: "openai", model: "test-model" },
            timing: {
              promptBuildMs: 1,
              modelResolveMs: 1,
              responseHeadersMs: 1,
              firstDeltaMs: 1,
              deltaCount: 2,
              providerMs: 5,
              totalMs: 8,
            },
          };
        },
      }),
    );
    const origin = await serveApp(app);
    const response = await post(origin, { prompt: "帮我写周报", roleId: "general" });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/event-stream; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("no-cache, no-transform");
    expect(response.headers.get("x-accel-buffering")).toBe("no");
    const events = await readEvents(response);
    expect(events[0]).toEqual({ type: "start", roleId: "general" });
    expect(events.filter((e) => e.type === "delta").map((e) => e.text)).toEqual(["请", "整理周报"]);
    const complete = events.at(-1);
    expect(complete?.type).toBe("complete");
    expect(complete?.polishedPrompt).toBe("请整理周报");
    expect(complete?.usage).toEqual({ inputTokens: 3, outputTokens: 5 });
    expect(complete?.model).toEqual({ protocol: "openai", model: "test-model" });
    expect(complete?.timing as Record<string, number> | undefined).toMatchObject({ totalMs: 8 });
  });

  it("流式：心跳注释行周期出现", async () => {
    const app = new Hono();
    registerPromptPolishRoutes(
      app,
      optionsWith({
        callModel: async (_input, onDelta) => {
          // 拖过至少一个心跳周期（心跳间隔 1000ms）再产出 delta。
          await new Promise((resolve) => setTimeout(resolve, 1300));
          onDelta?.("晚到的 delta");
          return {
            polishedPrompt: "晚到的 delta",
            usage: { inputTokens: 0, outputTokens: 0 },
            model: { protocol: "openai", model: "m" },
            timing: {
              promptBuildMs: 0,
              modelResolveMs: 0,
              responseHeadersMs: 0,
              firstDeltaMs: 0,
              deltaCount: 1,
              providerMs: 0,
              totalMs: 0,
            },
          };
        },
      }),
    );
    const origin = await serveApp(app);
    const response = await post(origin, { prompt: "慢一点", roleId: "general" });
    const raw = await response.text();
    expect(raw).toContain(": heartbeat");
    expect(raw).toContain("晚到的 delta");
  });

  it("请求体非法 → 400 + 结构化错误 JSON（非流式形状）", async () => {
    const app = new Hono();
    registerPromptPolishRoutes(app, optionsWith({}));
    const origin = await serveApp(app);
    const response = await post(origin, { prompt: "", roleId: "general" });
    expect(response.status).toBe(400);
    const payload = (await response.json()) as { error: Record<string, unknown> };
    expect(payload.error.code).toBe("INVALID_PROMPT");
    expect(payload.error.error_code).toBe(promptPolishErrorDetail("INVALID_PROMPT").errorCode);
  });

  it("凭证解析失败 → error 事件（POLISH_MODEL_NOT_CONFIGURED）", async () => {
    const app = new Hono();
    registerPromptPolishRoutes(app, optionsWith({ resolveCredential: async () => undefined }));
    const origin = await serveApp(app);
    const response = await post(origin, { prompt: "x", roleId: "general" });
    const events = await readEvents(response);
    const errorEvent = events.at(-1);
    expect(errorEvent?.type).toBe("error");
    const errorBody = errorEvent?.error as Record<string, unknown> | undefined;
    expect(errorBody?.code).toBe("POLISH_MODEL_NOT_CONFIGURED");
    expect(errorBody?.requestId).toBeTruthy();
  });

  it("客户端断连 → 调用器收到 abort（经外部 signal）", async () => {
    let observedAbort = false;
    const app = new Hono();
    registerPromptPolishRoutes(
      app,
      optionsWith({
        callModel: (input, onDelta) =>
          new Promise((_resolve, reject) => {
            input.signal.addEventListener(
              "abort",
              () => {
                observedAbort = true;
                reject(new Error("aborted"));
              },
              { once: true },
            );
            onDelta?.("开头");
          }),
      }),
    );
    const origin = await serveApp(app);
    const controller = new AbortController();
    const response = await post(origin, { prompt: "x", roleId: "general" }, "text/event-stream", controller.signal);
    const reader = response.body!.getReader();
    await reader.read(); // 收到响应头/首块
    controller.abort();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(observedAbort).toBe(true);
  });

  it("非流式兜底（Accept: application/json）→ { polishedPrompt }", async () => {
    const app = new Hono();
    registerPromptPolishRoutes(
      app,
      optionsWith({
        callModel: async () => ({
          polishedPrompt: "结果",
          usage: { inputTokens: 0, outputTokens: 0 },
          model: { protocol: "openai", model: "m" },
          timing: {
            promptBuildMs: 0,
            modelResolveMs: 0,
            responseHeadersMs: 0,
            firstDeltaMs: 0,
            deltaCount: 1,
            providerMs: 0,
            totalMs: 0,
          },
        }),
      }),
    );
    const origin = await serveApp(app);
    const response = await post(origin, { prompt: "x", roleId: "general" }, "application/json");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ polishedPrompt: "结果" });
  });

  it("非流式兜底失败 → HTTP 状态码 + 结构化错误 JSON", async () => {
    const app = new Hono();
    registerPromptPolishRoutes(
      app,
      optionsWith({
        callModel: async () => {
          throw Object.assign(new Error("boom"), { code: "POLISH_AUTH_FAILED" });
        },
      }),
    );
    const origin = await serveApp(app);
    const response = await post(origin, { prompt: "x", roleId: "general" }, "application/json");
    expect(response.status).toBe(promptPolishErrorDetail("POLISH_AUTH_FAILED").httpStatus);
    const payload = (await response.json()) as { error: Record<string, unknown> };
    expect(payload.error.code).toBe("POLISH_AUTH_FAILED");
  });
});
