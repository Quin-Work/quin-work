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
import { createImageGenerationPort } from "../src/app/image-generation-port.js";
import type { ProviderRegistryModelSource } from "../src/app/provider-registry-model-runtime.js";

/**
 * 图像生成端口的宿主装配（PRD-Quin-Work.md FR-15.5）。
 *
 * 这一层是"选 provider → 出网 → 落盘 artifact → 算成本"的缝合处，也是三件最容易出错的事的
 * 所在地：**没配 provider 时给的是可执行引导而不是崩溃**、**字节进 artifact 而不是进上下文**、
 * **没配价格时成本记 unknown 而不是 0**。
 */

const SESSION_ID = "session-image-test" as SessionId;
const IMAGES_URL = "https://img.example.com/v1/images/generations";

/** 1x1 PNG；断言只关心字节数与媒体类型，不关心像素内容。 */
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AARAAI/wH+r0QAAAAASUVORK5CYII=";

interface ProviderSpec {
  baseUrl?: string | null;
  capabilities?: readonly ProviderCapability[];
  models?: readonly { enabled?: boolean; modelId: string; perImage?: number }[];
  providerId: string;
}

function providerOf(spec: ProviderSpec): Provider {
  return {
    config: {
      api:
        spec.baseUrl === null
          ? null
          : {
              baseUrl: spec.baseUrl ?? `https://${spec.providerId}.example.com/v1`,
              headers: null,
              type: "openai-chat-completions",
            },
      capabilities: spec.capabilities ?? null,
    },
    models: (spec.models ?? []).map((model) => ({
      config: {
        enabled: model.enabled ?? true,
        pricing: model.perImage === undefined ? null : { image: { perImage: model.perImage } },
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

/** 一个只回固定回包的 HTTP stub；`requests` 留给出网断言。 */
function httpOf(spec: { body: unknown; status?: number }): {
  http: HttpClientPort;
  requests: HttpClientRequest[];
} {
  const requests: HttpClientRequest[] = [];
  const body = new TextEncoder().encode(
    typeof spec.body === "string" ? spec.body : JSON.stringify(spec.body),
  );
  return {
    http: {
      async request(request): Promise<HttpClientResponse> {
        requests.push(request);
        return {
          body,
          bytes: body.byteLength,
          durationMs: 2,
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

function failingHttp(): HttpClientPort {
  return {
    async request(request) {
      throw createHttpClientError({ code: "timeout", message: "请求超时", url: request.url });
    },
  };
}

/** artifact store 的记账版：既当端口依赖，也留一份写入请求给断言。 */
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
        id: `artifact-${index}`,
        uri: `quin-artifact://${encodeURIComponent(request.sessionId)}/artifact-${index}`,
      };
    },
  };
}

function portOf(spec: {
  artifactStore?: object;
  http: HttpClientPort;
  limits?: { maxPerImageBytes?: number; maxTotalBytes?: number };
  providers: readonly Provider[];
}) {
  return createImageGenerationPort({
    artifactStore: (spec.artifactStore ?? artifactStoreOf()) as never,
    currentSelection: () => undefined,
    httpClient: spec.http,
    ...(spec.limits ? { limits: spec.limits } : {}),
    registry: registryOf(spec.providers),
    sessionId: SESSION_ID,
  });
}

const imageProvider = (perImage?: number) =>
  providerOf({
    capabilities: ["image"],
    models: [{ modelId: "img-1", ...(perImage === undefined ? {} : { perImage }) }],
    providerId: "img",
  });

test("没有可用的图像 provider：给的是可执行引导，不是崩溃", async () => {
  const outcome = await portOf({
    http: httpOf({ body: {} }).http,
    providers: [providerOf({ capabilities: ["text"], providerId: "text-only" })],
  }).generate({ prompt: "一只猫" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /图像/u);
});

test("点名了一个没声明图像能力的 provider：说清是能力没勾，而不是端点错", async () => {
  const { http, requests } = httpOf({ body: {} });
  const outcome = await portOf({
    http,
    providers: [providerOf({ capabilities: ["text"], providerId: "text-only" })],
  }).generate({ prompt: "一只猫", providerId: "text-only" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /没有声明图像能力/u);
  assert.equal(requests.length, 0, "没能力就不该出网");
});

test("成功：请求带上模型与张数，字节落成 artifact，成本按实际张数算", async () => {
  const artifacts = artifactStoreOf();
  const { http, requests } = httpOf({ body: { data: [{ b64_json: PNG_BASE64 }] } });
  const outcome = await portOf({
    artifactStore: artifacts,
    http,
    providers: [imageProvider(0.04)],
  }).generate({ prompt: "一只猫", toolCallId: "call-1" });

  assert.equal(outcome.ok, true);
  assert.deepEqual(requests[0]?.url, IMAGES_URL);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(requests[0]?.body ?? new Uint8Array())), {
    model: "img-1",
    n: 1,
    prompt: "一只猫",
    response_format: "b64_json",
  });
  assert.equal(artifacts.requests.length, 1, "一张图一个 artifact");
  assert.equal(artifacts.requests[0]?.toolCallId, "call-1");
  assert.equal(artifacts.requests[0]?.sessionId, SESSION_ID);
  assert.equal(artifacts.requests[0]?.contentType, "image/png");
  assert.ok(
    (artifacts.requests[0]?.content.byteLength ?? 0) > 0,
    "落盘的必须是解出来的字节，不是 base64 字符串",
  );

  assert.equal(outcome.ok ? outcome.images.length : 0, 1);
  assert.equal(outcome.ok ? outcome.images[0]?.artifactId : "", "artifact-1");
  assert.equal(outcome.ok ? outcome.images[0]?.providerId : "", "img");
  assert.equal(outcome.ok ? outcome.images[0]?.modelId : "", "img-1");
  assert.deepEqual(outcome.ok ? outcome.cost : undefined, { amount: 0.04 });
});

test("没配价格：成本是 unknown，不是 0", async () => {
  const outcome = await portOf({
    http: httpOf({ body: { data: [{ b64_json: PNG_BASE64 }] } }).http,
    providers: [imageProvider()],
  }).generate({ prompt: "一只猫" });

  assert.deepEqual(outcome.ok ? outcome.cost : undefined, { unknown: true });
});

test("超过单张字节上限：拒绝并说清是第几张，也不落盘半个文件", async () => {
  const artifacts = artifactStoreOf();
  const outcome = await portOf({
    artifactStore: artifacts,
    http: httpOf({ body: { data: [{ b64_json: PNG_BASE64 }] } }).http,
    limits: { maxPerImageBytes: 8 },
    providers: [imageProvider()],
  }).generate({ prompt: "一只猫" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /超过单张上限/u);
  assert.equal(artifacts.requests.length, 0);
});

test("上游没返回可用图像：把契约里那句话带回来，而不是当成成功", async () => {
  const outcome = await portOf({
    http: httpOf({ body: { data: [] } }).http,
    providers: [imageProvider()],
  }).generate({ prompt: "一只猫" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /没有可用的图像数据/u);
});

test("出网失败：把 code 带回来，用户才知道该查代理还是查域名", async () => {
  const outcome = await portOf({
    http: failingHttp(),
    providers: [imageProvider()],
  }).generate({ prompt: "一只猫" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /timeout/u);
});

test("链首失败：自动降级到备用 provider，并在结果里标注降级（FR-10.8）", async () => {
  const artifacts = artifactStoreOf();
  const urls: string[] = [];
  const payload = new TextEncoder().encode(JSON.stringify({ data: [{ b64_json: PNG_BASE64 }] }));
  const http: HttpClientPort = {
    async request(request): Promise<HttpClientResponse> {
      urls.push(request.url);
      // 链首（primary）超时，备用正常回包：这正是"按配置顺序换下一个"的场景。
      if (request.url.includes("primary.example.com")) {
        throw createHttpClientError({ code: "timeout", message: "请求超时", url: request.url });
      }
      return {
        body: payload,
        bytes: payload.byteLength,
        durationMs: 1,
        headers: {},
        status: 200,
        statusText: "OK",
        url: request.url,
      };
    },
  };
  const outcome = await portOf({
    artifactStore: artifacts,
    http,
    providers: [
      providerOf({
        capabilities: ["image"],
        models: [{ modelId: "img-1" }],
        providerId: "primary",
      }),
      providerOf({ capabilities: ["image"], models: [{ modelId: "img-2" }], providerId: "backup" }),
    ],
  }).generate({ prompt: "一只猫" });

  assert.equal(outcome.ok, true);
  assert.equal(urls.length, 2, "两个 provider 各被调用一次");
  assert.deepEqual(outcome.ok ? outcome.routing : undefined, {
    attempted: ["primary", "backup"],
    downgraded: true,
    providerId: "backup",
  });
  assert.equal(artifacts.requests.length, 1, "只落盘成功那一次的产物");
  assert.equal(outcome.ok ? outcome.images[0]?.providerId : "", "backup");
});

test("点名 provider 失败：不降级，如实报错（点名就是点名）", async () => {
  const urls: string[] = [];
  const http: HttpClientPort = {
    async request(request): Promise<HttpClientResponse> {
      urls.push(request.url);
      throw createHttpClientError({ code: "timeout", message: "请求超时", url: request.url });
    },
  };
  const outcome = await portOf({
    http,
    providers: [
      providerOf({
        capabilities: ["image"],
        models: [{ modelId: "img-1" }],
        providerId: "primary",
      }),
      providerOf({ capabilities: ["image"], models: [{ modelId: "img-2" }], providerId: "backup" }),
    ],
  }).generate({ prompt: "一只猫", providerId: "backup" as never });

  assert.equal(outcome.ok, false);
  assert.deepEqual(urls.length, 1, "只调用点名的那个，失败就失败");
});

test("cheapest 策略：便宜的那家当默认（FR-10.7），与声明顺序无关", async () => {
  const artifacts = artifactStoreOf();
  const { http, requests } = httpOf({ body: { data: [{ b64_json: PNG_BASE64 }] } });
  const outcome = await createImageGenerationPort({
    artifactStore: artifacts,
    currentSelection: () => undefined,
    httpClient: http,
    registry: registryOf([
      providerOf({
        capabilities: ["image"],
        models: [{ modelId: "img-1", perImage: 0.5 }],
        providerId: "pricey",
      }),
      providerOf({
        capabilities: ["image"],
        models: [{ modelId: "img-1", perImage: 0.05 }],
        providerId: "cheap",
      }),
    ]),
    routingStrategy: () => "cheapest",
    sessionId: SESSION_ID,
  }).generate({ prompt: "一只猫" });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.ok ? outcome.images[0]?.providerId : "", "cheap");
  assert.equal(
    requests[0]?.url,
    "https://cheap.example.com/v1/images/generations",
    "实际出网的是便宜那家",
  );
});

test("fixed 策略：按用户配置顺序，不替用户挑便宜的", async () => {
  const artifacts = artifactStoreOf();
  const { http, requests } = httpOf({ body: { data: [{ b64_json: PNG_BASE64 }] } });
  const outcome = await createImageGenerationPort({
    artifactStore: artifacts,
    currentSelection: () => undefined,
    httpClient: http,
    registry: registryOf([
      providerOf({
        capabilities: ["image"],
        models: [{ modelId: "img-1", perImage: 5 }],
        providerId: "pricey",
      }),
      providerOf({
        capabilities: ["image"],
        models: [{ modelId: "img-1", perImage: 0.05 }],
        providerId: "cheap",
      }),
    ]),
    routingStrategy: () => "fixed",
    sessionId: SESSION_ID,
  }).generate({ prompt: "一只猫" });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.ok ? outcome.images[0]?.providerId : "", "pricey");
  assert.equal(requests[0]?.url, "https://pricey.example.com/v1/images/generations");
});
