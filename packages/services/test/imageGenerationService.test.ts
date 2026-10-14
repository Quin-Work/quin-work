import assert from "node:assert/strict";
import test from "node:test";
import type { ApiClient, ApiRequestInit } from "@luan/shared";
import {
  createCapabilityRouting,
  ProviderApiConfig,
  ProviderConfig,
  ProviderConfigMap,
} from "@luan/provider";
import { createImageGenerationService } from "../src/generation/imageGenerationService.js";

/**
 * 图像生成（PRD-Luan-Work.md FR-15.1 / FR-15.9 / FR-15.12）。
 *
 * 三条契约：
 * 1. **选谁由能力路由决定**，调用方只说"我要一张图"（它不该知道端点长什么样）；
 * 2. **没声明图像能力的 provider 不会被用上**——这正是 FR-3.14 那组复选框的意义；
 * 3. **成本按实际返回的张数算**，且没配价格时是"未知"而不是 0（FR-3.16 的口径）。
 */

interface Recorded {
  body: unknown;
  url: string;
}

function fakeClient(
  response: { body?: unknown; ok?: boolean; status?: number },
  recorded: Recorded[],
): ApiClient {
  return {
    async request(input, init?: ApiRequestInit) {
      const url = typeof input === "string" ? input : input.toString();
      recorded.push({ body: init?.body ? JSON.parse(String(init.body)) : undefined, url });
      return new Response(JSON.stringify(response.body ?? {}), { status: response.status ?? 200 });
    },
  };
}

function providersOf(
  entries: Array<[string, { capabilities?: readonly ("text" | "image" | "video")[] }]>,
): ProviderConfigMap {
  return new ProviderConfigMap(
    entries.map(([id, spec]) => [
      id,
      new ProviderConfig({
        api: new ProviderApiConfig({
          baseUrl: `https://${id}.example.com/v1`,
          type: "openai-chat-completions",
        }),
        ...(spec.capabilities ? { capabilities: spec.capabilities } : {}),
      }),
    ]) as never,
  );
}

const imageOk = { body: { data: [{ b64_json: "AAAA" }, { b64_json: "BBBB" }] } };

function service(options: {
  clients: Record<string, { baseUrl: string; declaresImage: boolean; modelId?: string }>;
  providers: ProviderConfigMap;
  recorded: Recorded[];
  response?: { body?: unknown; ok?: boolean; status?: number };
  pricing?: { perImage: number };
}) {
  return createImageGenerationService({
    apiClient: fakeClient(options.response ?? imageOk, options.recorded),
    pricingFor: () => (options.pricing ? { image: options.pricing } : undefined),
    resolveProvider: (providerId) => options.clients[providerId],
    routing: createCapabilityRouting({ providers: options.providers }),
  });
}

test("默认走能力路由选中的图像 provider，并按张数算成本", async () => {
  const recorded: Recorded[] = [];
  const result = await service({
    clients: {
      "img-1": { baseUrl: "https://img-1.example.com/v1", declaresImage: true, modelId: "flux-1" },
    },
    pricing: { perImage: 0.04 },
    providers: providersOf([
      ["text-1", {}],
      ["img-1", { capabilities: ["image"] }],
    ]),
    recorded,
  }).generateImage({ prompt: "一只在写代码的猫", size: "1024x1024" });

  assert.equal(result.ok, true);
  assert.equal(result.ok === true ? result.providerId : "", "img-1");
  assert.equal(result.ok === true ? result.images.length : 0, 2, "provider 实际给了两张");
  assert.deepEqual(
    result.ok === true ? result.cost : undefined,
    { capability: "image", cost: 0.08, ok: true, unit: "image" },
    "成本按实际返回张数（2）× 每张 0.04",
  );
  assert.equal(recorded[0]?.url, "https://img-1.example.com/v1/images/generations");
  assert.deepEqual(recorded[0]?.body, {
    n: 1,
    prompt: "一只在写代码的猫",
    response_format: "b64_json",
    model: "flux-1",
    size: "1024x1024",
  });
});

test("显式指定 provider：能用；但它必须声明图像能力", async () => {
  const recorded: Recorded[] = [];
  const ok = await service({
    clients: { "img-1": { baseUrl: "https://img-1.example.com/v1", declaresImage: true } },
    providers: providersOf([["img-1", { capabilities: ["image"] }]]),
    recorded,
  }).generateImage({ prompt: "x", providerId: "img-1" as never });
  assert.equal(ok.ok, true);

  const unsupported = await service({
    clients: { "text-1": { baseUrl: "https://text-1.example.com/v1", declaresImage: false } },
    providers: providersOf([["text-1", {}]]),
    recorded: [],
  }).generateImage({ prompt: "x", providerId: "text-1" as never });
  assert.equal(unsupported.ok, false);
  assert.equal(unsupported.ok === false ? unsupported.reason : "", "unsupported");
  assert.match(unsupported.ok === false ? unsupported.message : "", /勾选/, "要告诉用户去哪里改");
});

test("没有任何 provider 声明图像能力：给出可执行引导，而不是空结果", async () => {
  const result = await service({
    clients: {},
    providers: providersOf([["text-1", {}]]),
    recorded: [],
  }).generateImage({ prompt: "x" });

  assert.equal(result.ok, false);
  assert.equal(result.ok === false ? result.reason : "", "no-provider");
  assert.match(result.ok === false ? result.message : "", /image|图像/);
});

test("provider 返回里没有图像数据：按 provider-error 报，不返回空数组当成功", async () => {
  const result = await service({
    clients: { "img-1": { baseUrl: "https://img-1.example.com/v1", declaresImage: true } },
    providers: providersOf([["img-1", { capabilities: ["image"] }]]),
    recorded: [],
    response: { body: { data: [] } },
  }).generateImage({ prompt: "x" });

  assert.equal(result.ok, false);
  assert.equal(result.ok === false ? result.reason : "", "provider-error");
  assert.match(result.ok === false ? result.message : "", /b64_json/);
});

test("没配价格：成功返回但成本是「未知」，不是 0 元", async () => {
  const result = await service({
    clients: { "img-1": { baseUrl: "https://img-1.example.com/v1", declaresImage: true } },
    providers: providersOf([["img-1", { capabilities: ["image"] }]]),
    recorded: [],
  }).generateImage({ prompt: "x" });

  assert.equal(result.ok, true);
  assert.deepEqual(result.ok === true ? result.cost : undefined, {
    ok: false,
    reason: "missing-price",
  });
});
