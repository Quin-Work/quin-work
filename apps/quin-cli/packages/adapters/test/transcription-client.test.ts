import assert from "node:assert/strict";
import test from "node:test";
import type { HttpClientPort, HttpClientRequest, HttpClientResponse } from "@quin/contracts";
import { createTranscriptionClient } from "../src/audio/transcription-client.js";

/**
 * 语音转写端点客户端（PRD-Quin-Work.md FR-14.1 / FR-14.3）。
 *
 * 与另外三个生成客户端的关键差别：**请求体是 multipart/form-data**。
 * boundary 拼错、部件名写错、文件内容没进去——这三种错误在真实 provider 那里
 * 都只表现为"400，看不出原因"，所以这里直接断言**发出去的字节**。
 */

const BASE = "https://stt.example.com/v1";
const STT_URL = `${BASE}/audio/transcriptions`;
const BOUNDARY = "----quinfixed";

function jsonResponse(body: unknown, status = 200): HttpClientResponse {
  const bytes = new TextEncoder().encode(typeof body === "string" ? body : JSON.stringify(body));
  return {
    body: bytes,
    bytes: bytes.byteLength,
    durationMs: 1,
    headers: {},
    status,
    statusText: status === 200 ? "OK" : "Error",
    url: STT_URL,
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

const client = (http: HttpClientPort) =>
  createTranscriptionClient({ createBoundary: () => BOUNDARY, httpClient: http });

test("成功：multipart 正文里同时有普通字段与文件部件，回包取 text", async () => {
  const { http, requests } = fakeHttp(jsonResponse({ text: "你好，世界" }));
  const result = await client(http).transcribe({
    baseUrl: `${BASE}/`,
    fields: { language: "zh", model: "whisper-1", response_format: "json" },
    file: {
      bytes: new TextEncoder().encode("AUDIO-BYTES"),
      fileName: "meeting.mp3",
      mimeType: "audio/mpeg",
    },
  });

  assert.equal(result.ok, true);
  assert.equal(requests[0]?.url, STT_URL, "baseUrl 尾斜杠必须被去掉");
  assert.equal(requests[0]?.method, "POST");
  assert.equal(
    requests[0]?.headers?.["content-type"],
    `multipart/form-data; boundary=${BOUNDARY}`,
    "boundary 必须同时出现在 header 与正文里",
  );

  const body = new TextDecoder().decode(requests[0]?.body ?? new Uint8Array());
  assert.match(body, new RegExp(`--${BOUNDARY}`), "正文必须按 boundary 分段");
  assert.match(body, /name="language"/);
  assert.match(body, /\r\nzh\r\n/);
  assert.match(body, /name="model"/);
  assert.match(body, /name="file"; filename="meeting\.mp3"/);
  assert.match(body, /Content-Type: audio\/mpeg/);
  assert.match(body, /AUDIO-BYTES/, "文件字节必须在正文里");
  assert.match(body, new RegExp(`--${BOUNDARY}--`), "结尾要有终止 boundary");
  assert.equal(result.ok ? result.text : "", "你好，世界");
});

test("纯文本回包也算成功：自托管 whisper-server 常直接回文字", async () => {
  const { http } = fakeHttp(jsonResponse("这是一段转写"));
  const result = await client(http).transcribe({
    baseUrl: BASE,
    file: { bytes: new Uint8Array([1, 2, 3]), fileName: "a.wav", mimeType: "audio/wav" },
  });

  assert.equal(result.ok, true);
  assert.equal(result.ok ? result.text : "", "这是一段转写");
});

test("400：把上游原文带回来（格式问题 ≠ 钥匙问题）", async () => {
  const { http } = fakeHttp(jsonResponse({ error: { message: "unsupported audio format" } }, 400));
  const result = await client(http).transcribe({
    baseUrl: BASE,
    file: { bytes: new Uint8Array([1]), fileName: "a.mp3", mimeType: "audio/mpeg" },
  });

  assert.equal(result.ok, false);
  assert.equal(result.ok === false ? result.message : "", "unsupported audio format");
});

test("回包里没有文字：说清期望的形状，不当成空转写", async () => {
  const { http } = fakeHttp(jsonResponse({}));
  const result = await client(http).transcribe({
    baseUrl: BASE,
    file: { bytes: new Uint8Array([1]), fileName: "a.mp3", mimeType: "audio/mpeg" },
  });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.message : "", /text/u);
});

test("出网失败：带上 code", async () => {
  const { http } = fakeHttp(() => {
    throw Object.assign(new Error("请求超时"), { name: "HttpClientPortError", code: "timeout" });
  });
  const result = await client(http).transcribe({
    baseUrl: BASE,
    file: { bytes: new Uint8Array([1]), fileName: "a.mp3", mimeType: "audio/mpeg" },
  });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.message : "", /请求超时/u);
});
