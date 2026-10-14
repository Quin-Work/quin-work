import assert from "node:assert/strict";
import test from "node:test";
import {
  type HttpClientPort,
  type HttpClientRequest,
  type HttpClientResponse,
} from "@luan/contracts";
import {
  createImageSafetyClassifierClient,
  parseClassifierResponse,
} from "../src/image/safety-classifier-client.js";

/**
 * 本地审核服务分类器（PRD-Luan-Work.md FR-15.10）。
 *
 * 用例的重心是"**判不了就不要假装判过**"：回包形状不对、服务报错、两样判定都没有时，
 * 都必须返回不可用（上层会因此拒绝出图），而不是默认放行。
 */

function httpOf(spec: { body: string; status?: number }): { http: HttpClientPort; requests: HttpClientRequest[] } {
  const requests: HttpClientRequest[] = [];
  const body = new TextEncoder().encode(spec.body);
  return {
    http: {
      async request(request): Promise<HttpClientResponse> {
        requests.push(request);
        return {
          body,
          bytes: body.byteLength,
          durationMs: 1,
          headers: {},
          status: spec.status ?? 200,
          statusText: "OK",
          url: request.url,
        };
      },
    },
    requests,
  };
}

test("协议：把图片以 base64 发出去，服务自己给布尔判定时以它为准", async () => {
  const { http, requests } = httpOf({ body: JSON.stringify({ blocked: true, reason: "策略命中" }) });
  const client = createImageSafetyClassifierClient({
    httpClient: http,
    threshold: 0.5,
    url: "http://127.0.0.1:9000/check",
  });
  const result = await client.classify({ bytes: new Uint8Array([1, 2, 3]), mimeType: "image/png" });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.verdict.blocked, true);
    assert.equal(result.verdict.reason, "策略命中");
  }
  // 请求体形状（公开契约）：imageBase64 + mimeType。
  const body = JSON.parse(new TextDecoder().decode(requests[0]?.body as Uint8Array)) as Record<string, string>;
  assert.equal(body["imageBase64"], Buffer.from([1, 2, 3]).toString("base64"));
  assert.equal(body["mimeType"], "image/png");
  assert.equal(new URL(requests[0]?.url as string).pathname, "/check");
});

test("阈值：只给分数的服务由我们比较（>= 阈值算拦截）", async () => {
  const over = parseClassifierResponse({ score: 0.8 }, 0.5);
  assert.equal(over.ok, true);
  if (over.ok) assert.equal(over.verdict.blocked, true);

  const under = parseClassifierResponse({ score: 0.2 }, 0.5);
  assert.equal(under.ok, true);
  if (under.ok) assert.equal(under.verdict.blocked, false);

  // 边界：恰好等于阈值算拦截（宁可多拦一张，也不要漏掉一张——这条要在注释里说得出来）。
  const boundary = parseClassifierResponse({ score: 0.5 }, 0.5);
  assert.equal(boundary.ok, true);
  if (boundary.ok) assert.equal(boundary.verdict.blocked, true);

  // 服务显式给了 blocked 时，即使分数低于阈值也听它的（它知道得更多）。
  const explicit = parseClassifierResponse({ blocked: true, score: 0.1 }, 0.9);
  assert.equal(explicit.ok, true);
  if (explicit.ok) assert.equal(explicit.verdict.blocked, true);
});

test("判不了就是判不了：形状不对、缺判定、非对象一律返回不可用", async () => {
  assert.equal(parseClassifierResponse({ score: "high" }, 0.5).ok, false);
  assert.equal(parseClassifierResponse({}, 0.5).ok, false);
  assert.equal(parseClassifierResponse([1, 2], 0.5).ok, false);
  const broken = parseClassifierResponse({ score: "0.9" }, 0.5);
  assert.equal(broken.ok, false);
  if (!broken.ok) assert.match(broken.message, /无法判断/u);
});

test("服务报错：返回不可用（上层据此拒绝出图，而不是放行）", async () => {
  const { http } = httpOf({ body: JSON.stringify({ error: "boom" }), status: 500 });
  const client = createImageSafetyClassifierClient({ httpClient: http, threshold: 0.5, url: "http://127.0.0.1:9000" });
  const result = await client.classify({ bytes: new Uint8Array([1]), mimeType: "image/png" });
  assert.equal(result.ok, false);
});

test("地址必须是 http(s) 绝对地址（拒绝相对路径：那会在进程当前目录里发请求）", () => {
  assert.throws(
    () => createImageSafetyClassifierClient({ httpClient: httpOf({ body: "{}" }).http, threshold: 0.5, url: "check" }),
    /http/u,
  );
});
