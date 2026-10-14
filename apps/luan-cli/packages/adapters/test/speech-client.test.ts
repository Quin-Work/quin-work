import assert from "node:assert/strict";
import test from "node:test";
import {
  createHttpClientError,
  type HttpClientPort,
  type HttpClientRequest,
  type HttpClientResponse,
} from "@luan/contracts";
import { createSpeechSynthesisClient } from "../src/audio/speech-client.js";

/**
 * 语音合成端点客户端（PRD-Luan-Work.md FR-14.7）。
 *
 * 与图像/视频客户端的关键差别是**回包不是 JSON 而是字节**，所以这里断言四件事：
 * 端点打对、**字节原样带回**、媒体类型从 `content-type` 或请求格式推出来、
 * 失败时说清是钥匙不对还是 provider 回了空音频。
 */

const BASE = "https://tts.example.com/v1";
const SPEECH_URL = `${BASE}/audio/speech`;

function audioResponse(spec: {
  bytes?: Uint8Array;
  contentType?: string;
  headers?: Record<string, string>;
  status?: number;
}): HttpClientResponse {
  const body = spec.bytes ?? new TextEncoder().encode("MP3-BYTES");
  return {
    body,
    bytes: body.byteLength,
    durationMs: 1,
    headers: { ...(spec.contentType ? { "content-type": spec.contentType } : {}), ...spec.headers },
    status: spec.status ?? 200,
    statusText: spec.status === undefined || spec.status === 200 ? "OK" : "Error",
    url: SPEECH_URL,
  };
}

function fakeHttp(response: HttpClientResponse | (() => never)): {
  http: HttpClientPort;
  requests: HttpClientRequest[];
} {
  const requests: HttpClientRequest[] = [];
  return {
    http: {
      async request(request) {
        requests.push(request);
        if (typeof response === "function") return response();
        return response;
      },
    },
    requests,
  };
}

test("成功：POST 到 /audio/speech，字节原样带回（不被当成 JSON 解析）", async () => {
  const { http, requests } = fakeHttp(audioResponse({ contentType: "audio/mpeg" }));
  const client = createSpeechSynthesisClient({ httpClient: http });

  const result = await client.synthesize({
    baseUrl: `${BASE}/`,
    body: { input: "你好", response_format: "mp3", voice: "alloy" },
    format: "mp3",
  });

  assert.equal(result.ok, true);
  assert.equal(requests[0]?.url, SPEECH_URL, "baseUrl 尾斜杠必须被去掉");
  assert.equal(requests[0]?.method, "POST");
  assert.equal(requests[0]?.headers?.["content-type"], "application/json");
  assert.equal(
    new TextDecoder().decode(requests[0]?.body ?? new Uint8Array()),
    JSON.stringify({ input: "你好", response_format: "mp3", voice: "alloy" }),
  );
  assert.equal(result.ok ? new TextDecoder().decode(result.bytes) : "", "MP3-BYTES");
  assert.equal(result.ok ? result.mimeType : "", "audio/mpeg");
});

test("provider 不回 content-type：按请求的格式推媒体类型（而不是塞个 octet-stream）", async () => {
  const { http } = fakeHttp(audioResponse({}));
  const client = createSpeechSynthesisClient({ httpClient: http });

  const result = await client.synthesize({
    baseUrl: BASE,
    body: { input: "你好" },
    format: "opus",
  });

  assert.equal(result.ok ? result.mimeType : "", "audio/ogg");
});

test("content-type 大小写不固定（网关常见）：按大小写不敏感查", async () => {
  const { http } = fakeHttp(audioResponse({ headers: { "Content-Type": "audio/wav" } }));
  const client = createSpeechSynthesisClient({ httpClient: http });

  const result = await client.synthesize({ baseUrl: BASE, body: {}, format: "mp3" });

  assert.equal(result.ok ? result.mimeType : "", "audio/wav");
});

test("401：把上游原文带回来（钥匙不对 ≠ 文本有问题）", async () => {
  const { http } = fakeHttp(
    audioResponse({
      bytes: new TextEncoder().encode(JSON.stringify({ error: { message: "invalid api key" } })),
      status: 401,
    }),
  );
  const client = createSpeechSynthesisClient({ httpClient: http });

  const result = await client.synthesize({ baseUrl: BASE, body: {}, format: "mp3" });

  assert.equal(result.ok, false);
  assert.equal(result.ok === false ? result.message : "", "invalid api key");
});

test("200 但 0 字节：当成失败，不当成一段空音频", async () => {
  const { http } = fakeHttp(audioResponse({ bytes: new Uint8Array() }));
  const client = createSpeechSynthesisClient({ httpClient: http });

  const result = await client.synthesize({ baseUrl: BASE, body: {}, format: "mp3" });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.message : "", /0 字节/u);
});

test("出网失败：带上 code", async () => {
  const { http } = fakeHttp(() => {
    throw createHttpClientError({ code: "timeout", message: "请求超时", url: SPEECH_URL });
  });
  const client = createSpeechSynthesisClient({ httpClient: http });

  const result = await client.synthesize({ baseUrl: BASE, body: {}, format: "mp3" });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.message : "", /timeout/u);
});
