import assert from "node:assert/strict";
import test from "node:test";
import {
  createHttpClientError,
  type HttpClientPort,
  type HttpClientRequest,
  type HttpClientResponse,
  type SessionId,
  type ToolBinaryArtifactWriteRequest,
} from "@quin/contracts";
import type { Provider, ProviderCapability } from "@quin/provider";
import { createVideoGenerationPort } from "../src/app/video-generation-port.js";
import type { ProviderRegistryModelSource } from "../src/app/provider-registry-model-runtime.js";

/**
 * 视频生成端口的宿主装配（PRD-Quin-Work.md FR-15.3 / FR-15.6）。
 *
 * 与图像端口同构，重点仍是三件容易错的事：**没配 provider 时给可执行引导**、
 * **字节进 artifact**、**按秒计费（没给时长就只能是未知）**。
 * 另外多一条视频独有的：**提交 → 轮询 → 落盘**这条时序在装配后才能跑通。
 */

const SESSION_ID = "session-video-test" as SessionId;
const SUBMIT_URL = "https://vid.example.com/v1/video/generations";
const STATUS_URL = `${SUBMIT_URL}/job-1`;

const MP4_BASE64 = Buffer.from("quin-video-bytes").toString("base64");

interface ProviderSpec {
  capabilities?: readonly ProviderCapability[];
  models?: readonly { enabled?: boolean; modelId: string; perSecond?: number }[];
  providerId: string;
}

function providerOf(spec: ProviderSpec): Provider {
  return {
    config: {
      api: {
        baseUrl: `https://${spec.providerId}.example.com/v1`,
        headers: null,
        type: "openai-chat-completions",
      },
      capabilities: spec.capabilities ?? null,
    },
    models: (spec.models ?? []).map((model) => ({
      config: {
        enabled: model.enabled ?? true,
        pricing: model.perSecond === undefined ? null : { video: { perSecond: model.perSecond } },
      },
      modelId: model.modelId,
    })),
    providerId: spec.providerId,
  } as unknown as Provider;
}

function registryOf(providers: readonly Provider[]): ProviderRegistryModelSource {
  return {
    getModel: (providerId, modelId) =>
      providers
        .find((entry) => entry.providerId === providerId)
        ?.models.find((model) => model.modelId === modelId),
    getProvider: (providerId) => providers.find((entry) => entry.providerId === providerId),
    getView: () => ({ providers, revision: 1 }),
    onDidChange: () => () => {},
    validateSelection: (() => ({ ok: true })) as ProviderRegistryModelSource["validateSelection"],
  };
}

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

function jsonResponse(body: unknown, status = 200): HttpClientResponse {
  const bytes = new TextEncoder().encode(JSON.stringify(body));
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

function artifactStoreOf(): {
  requests: ToolBinaryArtifactWriteRequest[];
  writeToolResultBinaryArtifact(request: ToolBinaryArtifactWriteRequest): Promise<{
    bytes: number;
    contentType: string;
    createdAt: Date;
    id: string;
    uri: string;
  }>;
} {
  const requests: ToolBinaryArtifactWriteRequest[] = [];
  return {
    requests,
    async writeToolResultBinaryArtifact(request: ToolBinaryArtifactWriteRequest) {
      requests.push(request);
      const index = requests.length;
      return {
        bytes: request.content.byteLength,
        contentType: request.contentType,
        createdAt: new Date(0),
        id: `artifact-v${index}`,
        uri: `quin-artifact://${encodeURIComponent(request.sessionId)}/artifact-v${index}`,
      };
    },
  };
}

function portOf(spec: {
  artifactStore?: object;
  http: HttpClientPort;
  maxBytes?: number;
  now?: () => number;
  providers: readonly Provider[];
}) {
  return createVideoGenerationPort({
    artifactStore: (spec.artifactStore ?? artifactStoreOf()) as never,
    currentSelection: () => undefined,
    httpClient: spec.http,
    ...(spec.maxBytes === undefined ? {} : { maxBytes: spec.maxBytes }),
    ...(spec.now === undefined ? {} : { now: spec.now }),
    pollIntervalMs: 1,
    maxWaitMs: 5_000,
    registry: registryOf(spec.providers),
    sessionId: SESSION_ID,
  });
}

const videoProvider = (perSecond?: number) =>
  providerOf({
    capabilities: ["video"],
    models: [{ modelId: "vid-1", ...(perSecond === undefined ? {} : { perSecond }) }],
    providerId: "vid",
  });

test("没有可用的视频 provider：给的是可执行引导，不是崩溃", async () => {
  const outcome = await portOf({
    http: scriptedHttp([jsonResponse({})]).http,
    providers: [providerOf({ capabilities: ["text"], providerId: "text-only" })],
  }).generate({ prompt: "一只猫在跑" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /视频生成/u);
});

test("点名了没有视频能力的 provider：说清是能力没勾，也不出网", async () => {
  const { http, requests } = scriptedHttp([jsonResponse({})]);
  const outcome = await portOf({
    http,
    providers: [providerOf({ capabilities: ["image"], providerId: "img-only" })],
  }).generate({ prompt: "一只猫在跑", providerId: "img-only" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /没有声明视频能力/u);
  assert.equal(requests.length, 0);
});

test("提交 → 轮询 → 落盘：请求体带时长与模型，字节进 artifact，按秒计费", async () => {
  const artifacts = artifactStoreOf();
  const { http, requests } = scriptedHttp([
    jsonResponse({ id: "job-1", status: "queued" }),
    jsonResponse({ data: [{ b64_json: MP4_BASE64 }], id: "job-1", status: "succeeded" }),
  ]);
  const outcome = await portOf({
    artifactStore: artifacts,
    http,
    providers: [videoProvider(0.1)],
  }).generate({ prompt: "一只猫在跑", seconds: 5, size: "1280x720", toolCallId: "call-v1" });

  assert.equal(outcome.ok, true);
  assert.equal(requests[0]?.url, SUBMIT_URL);
  assert.equal(requests[1]?.url, STATUS_URL, "轮询要打在同一端点下的任务子路径");
  assert.deepEqual(JSON.parse(new TextDecoder().decode(requests[0]?.body ?? new Uint8Array())), {
    model: "vid-1",
    prompt: "一只猫在跑",
    response_format: "b64_json",
    seconds: 5,
    size: "1280x720",
  });
  assert.equal(artifacts.requests.length, 1);
  assert.equal(artifacts.requests[0]?.contentType, "video/mp4");
  assert.equal(artifacts.requests[0]?.toolCallId, "call-v1");
  assert.ok((artifacts.requests[0]?.content.byteLength ?? 0) > 0);

  assert.equal(outcome.ok ? outcome.videos[0]?.artifactId : "", "artifact-v1");
  assert.equal(outcome.ok ? outcome.videos[0]?.seconds : undefined, 5);
  assert.deepEqual(outcome.ok ? outcome.cost : undefined, { amount: 0.5 });
});

test("没给时长也算不出钱：成本是 unknown，不是 0", async () => {
  const { http } = scriptedHttp([
    jsonResponse({ id: "job-1" }),
    jsonResponse({ data: [{ b64_json: MP4_BASE64 }] }),
  ]);
  const outcome = await portOf({ http, providers: [videoProvider(0.1)] }).generate({
    prompt: "一只猫在跑",
  });

  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.ok ? outcome.cost : undefined, { unknown: true });
});

test("超过体积上限：拒绝并说清第几段，也不落盘半个文件", async () => {
  const artifacts = artifactStoreOf();
  const { http } = scriptedHttp([
    jsonResponse({ id: "job-1" }),
    jsonResponse({ data: [{ b64_json: MP4_BASE64 }] }),
  ]);
  const outcome = await portOf({
    artifactStore: artifacts,
    http,
    maxBytes: 4,
    providers: [videoProvider()],
  }).generate({ prompt: "一只猫在跑" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /超过上限/u);
  assert.equal(artifacts.requests.length, 0);
});

test("任务失败：把 provider 的原因带回来", async () => {
  const { http } = scriptedHttp([
    jsonResponse({ id: "job-1" }),
    jsonResponse({ error: { message: "prompt rejected by safety filter" }, status: "failed" }),
  ]);
  const outcome = await portOf({ http, providers: [videoProvider()] }).generate({
    prompt: "一只猫在跑",
  });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /safety filter/u);
});

test("出网失败：把 code 带回来", async () => {
  const failing: HttpClientPort = {
    async request(request) {
      throw createHttpClientError({ code: "timeout", message: "请求超时", url: request.url });
    },
  };
  const outcome = await portOf({ http: failing, providers: [videoProvider()] }).generate({
    prompt: "一只猫在跑",
  });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /timeout/u);
});

// ============================================================
// 后台形态（PRD-Quin-Work.md FR-15.6）
// ============================================================
// 四条必须成立的事：**句柄立刻回来（不等出片）**、**进度可读**、**取消真的停掉轮询**、
// **预检失败与同步路径同形**。前三条正是"接到既有 background task 基础设施"这件事能成立的前提。

/** 一个永远不返回的请求：模拟"provider 还在跑"。它只认取消——这正是被测的那条语义。 */
function pendingHttp(): { http: HttpClientPort; signals: AbortSignal[]; aborted: () => boolean } {
  const signals: AbortSignal[] = [];
  return {
    http: {
      async request(_request, options) {
        const signal = options?.signal;
        if (signal) signals.push(signal);
        return await new Promise<HttpClientResponse>((_resolve, reject) => {
          const abort = () => reject(new Error("请求已取消"));
          if (signal?.aborted) {
            abort();
            return;
          }
          signal?.addEventListener("abort", abort, { once: true });
        });
      },
    },
    signals,
    aborted: () => signals.some((signal) => signal.aborted),
  };
}

test("后台形态：句柄立刻回来，不等出片完成（提交还在飞就已经拿到 taskId）", async () => {
  const pending = pendingHttp();
  const port = portOf({ http: pending.http, providers: [videoProvider(0.1)] });

  const started = await port.startBackground?.({ prompt: "一只猫在跑", seconds: 5 });

  assert.equal(started?.ok, true);
  const taskId = started?.ok ? started.taskId : "";
  assert.ok(taskId.length > 0, "句柄必须有 taskId");
  assert.equal(pending.signals.length, 1, "提交已经发出（不是等它回来才回句柄）");
  assert.equal(pending.aborted(), false, "拿到了句柄，任务仍在跑");
  const snapshot = await port.getTask?.(taskId);
  assert.equal(snapshot?.status, "running");
});

test("进度可读：运行期回「已提交，轮询中（已等待 N 秒）」，秒数随真实时间走", async () => {
  const pending = pendingHttp();
  let clock = 1_700_000_000_000;
  const port = portOf({
    http: pending.http,
    now: () => clock,
    providers: [videoProvider(0.1)],
  });

  const started = await port.startBackground?.({ prompt: "一只猫在跑" });
  const taskId = started?.ok ? started.taskId : "";

  assert.match((await port.getTask?.(taskId))?.progress ?? "", /已提交/u);
  clock += 12_000;
  const later = await port.getTask?.(taskId);
  assert.match(later?.progress ?? "", /轮询中/u);
  assert.match(later?.progress ?? "", /已等待 12 秒/u);

  // 收尾：把在飞的请求取消掉，别让测试留下悬挂的 promise。
  await port.cancelTask?.(taskId);
});

test("取消：abort 传给 provider 的信号（轮询立刻停），任务结算成 cancelled", async () => {
  const pending = pendingHttp();
  const port = portOf({ http: pending.http, providers: [videoProvider(0.1)] });
  const started = await port.startBackground?.({ prompt: "一只猫在跑" });
  const taskId = started?.ok ? started.taskId : "";

  const cancelled = await port.cancelTask?.(taskId);

  assert.equal(cancelled?.status, "cancelled");
  assert.equal(pending.aborted(), true, "端口里的那个信号必须真的被 abort——否则后台还在烧额度");
  assert.match(cancelled?.progress ?? "", /已取消/u);
  // 取消后迟到的那次失败不该把"用户停的"改写成"provider 失败的"。
  const settled = await port.waitForTask?.(taskId);
  assert.equal(settled?.status, "cancelled");
  assert.equal(await port.cancelTask?.("video-不存在"), undefined);
});

test("出片完成：终态快照带回结果，进度是完成那句话", async () => {
  const { http } = scriptedHttp([
    jsonResponse({ id: "job-1", status: "queued" }),
    jsonResponse({ data: [{ b64_json: MP4_BASE64 }], id: "job-1", status: "succeeded" }),
  ]);
  const port = portOf({ http, providers: [videoProvider(0.1)] });
  const started = await port.startBackground?.({ prompt: "一只猫在跑", seconds: 5 });
  const taskId = started?.ok ? started.taskId : "";

  const settled = await port.waitForTask?.(taskId);

  assert.equal(settled?.status, "completed");
  assert.match(settled?.progress ?? "", /完成/u);
  assert.equal(settled?.outcome?.ok, true);
  assert.equal(settled?.outcome?.ok ? settled.outcome.videos[0]?.artifactId : "", "artifact-v1");
});

test("上游失败：终态是 failed 且带 provider 的原因（不是抛异常，也不是假装还在跑）", async () => {
  const { http } = scriptedHttp([
    jsonResponse({ id: "job-1" }),
    jsonResponse({ error: { message: "prompt rejected by safety filter" }, status: "failed" }),
  ]);
  const port = portOf({ http, providers: [videoProvider()] });
  const started = await port.startBackground?.({ prompt: "一只猫在跑" });
  const taskId = started?.ok ? started.taskId : "";

  const settled = await port.waitForTask?.(taskId);

  assert.equal(settled?.status, "failed");
  assert.match(settled?.error ?? "", /safety filter/u);
  assert.match(settled?.progress ?? "", /失败/u);
});

test("预检失败与同步路径同形：没配视频 provider 时同步回业务失败，绝不落一个注定失败的任务", async () => {
  const pending = pendingHttp();
  const port = portOf({
    http: pending.http,
    providers: [providerOf({ capabilities: ["text"], providerId: "text-only" })],
  });

  const started = await port.startBackground?.({ prompt: "一只猫在跑" });

  assert.equal(started?.ok, false);
  assert.match(started?.ok === false ? started.message : "", /视频生成/u);
  assert.equal(pending.signals.length, 0, "预检不过就不出网");
});

test("预检失败与同步路径同形：点名了一个没有视频能力的 provider", async () => {
  const pending = pendingHttp();
  const port = portOf({
    http: pending.http,
    providers: [providerOf({ capabilities: ["image"], providerId: "img-only" })],
  });

  const started = await port.startBackground?.({ prompt: "一只猫在跑", providerId: "img-only" });

  assert.equal(started?.ok, false);
  assert.match(started?.ok === false ? started.message : "", /没有声明视频能力/u);
  assert.equal(pending.signals.length, 0);
});
