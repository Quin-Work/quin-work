import assert from "node:assert/strict";
import test from "node:test";
import {
  createHttpClientError,
  type HttpClientPort,
  type HttpClientRequest,
  type HttpClientResponse,
} from "@quin/contracts";
import { createImageGenerationClient } from "../src/image/generation-client.js";

/**
 * 图像生成端点客户端（PRD-Quin-Work.md FR-15.1 / FR-15.5）。
 *
 * 四条性质：**端点拼对**、**请客体是 OpenAI 兼容形状**、**上游错误带原文回来**、
 * **出网失败带 code 回来**。最后两条是重点：把 401 说成"生成失败"会让用户去查自己的 prompt，
 * 而真正要修的是钥匙。
 */

const IMAGES_URL = "https://api.example.com/v1/images/generations";

function encode(value: unknown): Uint8Array {
  return new TextEncoder().encode(typeof value === "string" ? value : JSON.stringify(value));
}

function responseOf(spec: { body: unknown; status?: number }): HttpClientResponse {
  const body = encode(spec.body);
  return {
    body,
    bytes: body.byteLength,
    durationMs: 3,
    headers: {},
    status: spec.status ?? 200,
    statusText: spec.status === undefined || spec.status === 200 ? "OK" : "Error",
    url: IMAGES_URL,
  };
}

function fakeHttp(handler: (request: HttpClientRequest) => Promise<HttpClientResponse>): {
  http: HttpClientPort;
  requests: HttpClientRequest[];
} {
  const requests: HttpClientRequest[] = [];
  return {
    http: {
      async request(request) {
        requests.push(request);
        return handler(request);
      },
    },
    requests,
  };
}

test("成功回包：请求打到 /images/generations，回包解成 JSON", async () => {
  const { http, requests } = fakeHttp(async () =>
    responseOf({ body: { data: [{ b64_json: "QUJD" }] } }),
  );
  const client = createImageGenerationClient({ httpClient: http });

  const result = await client.call({
    baseUrl: "https://api.example.com/v1/",
    body: { model: "img-1", n: 1, prompt: "一只猫", response_format: "b64_json" },
  });

  assert.equal(result.ok, true, "2xx 应当成功");
  assert.deepEqual(
    requests[0]?.url,
    IMAGES_URL,
    "baseUrl 尾斜杠必须被去掉，否则端点会变成 //images/generations",
  );
  assert.equal(requests[0]?.method, "POST");
  assert.equal(requests[0]?.headers?.["content-type"], "application/json");
  assert.deepEqual(result, { ok: true, payload: { data: [{ b64_json: "QUJD" }] } });
});

test("上游错误体是 OpenAI 形状：取 error.message 原文，而不是笼统一句失败", async () => {
  const { http } = fakeHttp(async () =>
    responseOf({ body: { error: { message: "model does not support images" } }, status: 400 }),
  );
  const client = createImageGenerationClient({ httpClient: http });

  const result = await client.call({ baseUrl: "https://api.example.com/v1", body: {} });

  assert.equal(result.ok, false);
  assert.equal(result.ok === false ? result.message : "", "model does not support images");
});

test("非 JSON 错误体原样回传：网关的纯文本往往就是唯一线索", async () => {
  const { http } = fakeHttp(async () => responseOf({ body: "upstream unavailable", status: 503 }));
  const client = createImageGenerationClient({ httpClient: http });

  const result = await client.call({ baseUrl: "https://api.example.com/v1", body: {} });

  assert.equal(result.ok, false);
  assert.equal(result.ok === false ? result.message : "", "upstream unavailable");
});

test("出网失败带 code 回来：代理没配 与 provider 域名写错 不该是同一句话", async () => {
  const { http } = fakeHttp(async () => {
    throw createHttpClientError({
      code: "proxy_error",
      message: "proxy refused connection",
      url: IMAGES_URL,
    });
  });
  const client = createImageGenerationClient({ httpClient: http });

  const result = await client.call({ baseUrl: "https://api.example.com/v1", body: {} });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.message : "", /proxy_error/u);
});

test("200 但不是 JSON：明确说是回包格式问题，而不是当成空图", async () => {
  const { http } = fakeHttp(async () => responseOf({ body: "<html>ok</html>" }));
  const client = createImageGenerationClient({ httpClient: http });

  const result = await client.call({ baseUrl: "https://api.example.com/v1", body: {} });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.message : "", /JSON/u);
});
