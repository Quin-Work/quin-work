import assert from "node:assert/strict";
import test from "node:test";
import type { HttpClientPort, HttpClientRequest, HttpClientResponse } from "@quin/contracts";
import { createVideoGenerationClient } from "../src/video/video-generation-client.js";

/**
 * 视频生成端点客户端（PRD-Quin-Work.md FR-15.3 / FR-15.6）。
 *
 * 时序是这一层的全部难点：**同步出片**、**先提交后轮询**、**轮询途中失败**、
 * **等太久**、**用户取消**。五条路径各一条断言，因为它们的用户可见结果完全不同
 * （前两个是成功，后三个分别是"素材被拒"、"还在跑"、"你按了停止"）。
 */

const BASE = "https://video.example.com/v1";
const SUBMIT_URL = `${BASE}/video/generations`;

function encode(value: unknown): Uint8Array {
  return new TextEncoder().encode(typeof value === "string" ? value : JSON.stringify(value));
}

function responseOf(body: unknown, status = 200): HttpClientResponse {
  const bytes = encode(body);
  return {
    body: bytes,
    bytes: bytes.byteLength,
    durationMs: 1,
    headers: {},
    status,
    statusText: status === 200 ? "OK" : "Error",
    url: SUBMIT_URL,
  };
}

/** 按调用顺序回固定序列；`requests` 留给出网断言。 */
function scriptedHttp(responses: Array<HttpClientResponse | (() => never)>): {
  http: HttpClientPort;
  requests: HttpClientRequest[];
} {
  const requests: HttpClientRequest[] = [];
  let index = 0;
  return {
    http: {
      async request(request) {
        requests.push(request);
        const next = responses[Math.min(index, responses.length - 1)];
        index += 1;
        if (typeof next === "function") return next();
        if (!next) throw new Error("测试没有为该次调用准备回包");
        return next;
      },
    },
    requests,
  };
}

const noWait = async () => {};

test("同步出片：提交回包里就有产物，只发一次请求", async () => {
  const { http, requests } = scriptedHttp([
    responseOf({ data: [{ b64_json: "QUJD" }], status: "succeeded" }),
  ]);
  const client = createVideoGenerationClient({ httpClient: http, wait: noWait });

  const result = await client.submit({ baseUrl: BASE, body: { prompt: "猫" } });

  assert.equal(result.ok, true);
  assert.equal(requests.length, 1);
  assert.equal(requests[0]?.url, SUBMIT_URL);
  assert.equal(requests[0]?.method, "POST");
});

test("先提交后轮询：任务 id 进轮询地址（转义过），终态产物带回", async () => {
  const { http, requests } = scriptedHttp([
    responseOf({ id: "job-1", status: "queued" }),
    responseOf({ id: "job-1", status: "processing" }),
    responseOf({ data: [{ b64_json: "QUJD" }], id: "job-1", status: "finished" }),
  ]);
  const client = createVideoGenerationClient({
    httpClient: http,
    pollIntervalMs: 1,
    wait: noWait,
  });

  const result = await client.submit({ baseUrl: BASE, body: { prompt: "猫" } });

  assert.equal(result.ok, true);
  assert.equal(requests.length, 3);
  assert.equal(requests[1]?.url, `${SUBMIT_URL}/job-1`);
  assert.equal(requests[1]?.method, "GET");
  assert.deepEqual(result, {
    ok: true,
    payload: { data: [{ b64_json: "QUJD" }], id: "job-1", status: "finished" },
  });
});

test("任务 id 里的特殊字符必须被转义：它来自 provider，不该改写路径结构", async () => {
  const { http, requests } = scriptedHttp([
    responseOf({ task_id: "a/../b?x=1" }),
    responseOf({ data: [{ b64_json: "QUJD" }] }),
  ]);
  const client = createVideoGenerationClient({ httpClient: http, wait: noWait });

  await client.submit({ baseUrl: BASE, body: { prompt: "猫" } });

  assert.equal(requests[1]?.url, `${SUBMIT_URL}/a%2F..%2Fb%3Fx%3D1`);
});

test("轮询到失败：把 provider 的原因带回来（素材被拒 ≠ 网络错）", async () => {
  const { http } = scriptedHttp([
    responseOf({ id: "job-2" }),
    responseOf({ error: { message: "content policy violation" }, status: "failed" }),
  ]);
  const client = createVideoGenerationClient({ httpClient: http, wait: noWait });

  const result = await client.submit({ baseUrl: BASE, body: { prompt: "猫" } });

  assert.equal(result.ok, false);
  assert.equal(result.ok === false ? result.message : "", "content policy violation");
});

test("自称成功却没有产物：不能当成功——否则会返回一个空结果给用户", async () => {
  const { http } = scriptedHttp([
    responseOf({ id: "job-3" }),
    responseOf({ status: "succeeded" }),
    responseOf({ status: "completed" }),
  ]);
  const client = createVideoGenerationClient({ httpClient: http, wait: noWait });

  const result = await client.submit({ baseUrl: BASE, body: { prompt: "猫" } });

  assert.equal(result.ok, false);
});

test("等太久：说清任务 id 与秒数，而不是一句 timeout", async () => {
  const { http } = scriptedHttp([
    responseOf({ id: "job-4" }),
    responseOf({ status: "processing" }),
  ]);
  const client = createVideoGenerationClient({
    httpClient: http,
    maxWaitMs: 0,
    wait: noWait,
  });

  const result = await client.submit({ baseUrl: BASE, body: { prompt: "猫" } });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.message : "", /job-4/u);
  assert.match(result.ok === false ? result.message : "", /秒/u);
});

test("用户取消：立刻停轮询，不继续占 provider 的额度", async () => {
  const { http, requests } = scriptedHttp([
    responseOf({ id: "job-5" }),
    responseOf({ status: "processing" }),
  ]);
  const client = createVideoGenerationClient({ httpClient: http, wait: noWait });
  const controller = new AbortController();
  controller.abort();

  const result = await client.submit({
    baseUrl: BASE,
    body: { prompt: "猫" },
    signal: controller.signal,
  });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.message : "", /取消/u);
  assert.equal(requests.length, 1, "取消后不该再发轮询请求");
});

test("提交回包既无产物也无任务 id：明说形状不认识，不假装还在跑", async () => {
  const { http } = scriptedHttp([responseOf({ status: "processing" })]);
  const client = createVideoGenerationClient({ httpClient: http, wait: noWait });

  const result = await client.submit({ baseUrl: BASE, body: { prompt: "猫" } });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.message : "", /任务 id/u);
});
