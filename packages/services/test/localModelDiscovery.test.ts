import assert from "node:assert/strict";
import test from "node:test";
import type { ApiClient, ApiRequestInit } from "@quin/shared";
import {
  discoverLocalModels,
  importDiscoveredModels,
} from "../src/model-provider/localModelDiscovery.js";

/**
 * 本地模型自动探测（PRD-Quin-Work.md FR-3.3）。
 *
 * 两条契约：
 * 1. **优先 OpenAI 兼容**（`{baseUrl}/models`），失败才试 Ollama 原生（`{origin}/api/tags`）；
 * 2. **失败不抛错**——它服务于"添加 provider"的表单，失败只该变成"请手动填"。
 */

interface Recorded {
  init: ApiRequestInit | undefined;
  url: string;
}

/** 用一张「URL → 响应」表代替网络：探测逻辑本身才是被测对象。 */
function fakeClient(
  routes: Record<string, { body?: unknown; ok?: boolean; status?: number }>,
  recorded: Recorded[] = [],
): ApiClient {
  return {
    async request(input, init) {
      const url = typeof input === "string" ? input : input.toString();
      recorded.push({ init, url });
      const route = routes[url];
      if (!route) {
        return new Response("not found", { status: 404 });
      }
      if (route.ok === false) {
        return new Response(JSON.stringify(route.body ?? { error: "nope" }), {
          status: route.status ?? 500,
        });
      }
      return new Response(JSON.stringify(route.body ?? {}), { status: 200 });
    },
  };
}

test("OpenAI 兼容端点：列出 /models 的 id，且不再打第二次请求", async () => {
  const recorded: Recorded[] = [];
  const result = await discoverLocalModels({
    apiClient: fakeClient(
      {
        "http://127.0.0.1:11434/v1/models": {
          body: { data: [{ id: "qwen3:8b" }, { id: "llama3.2:3b" }] },
        },
      },
      recorded,
    ),
    baseUrl: "http://127.0.0.1:11434/v1/",
  });

  assert.deepEqual(result, {
    models: ["qwen3:8b", "llama3.2:3b"],
    ok: true,
    source: "openai-compatible",
  });
  assert.deepEqual(
    recorded.map((entry) => entry.url),
    ["http://127.0.0.1:11434/v1/models"],
  );
});

test("baseUrl 不带 /v1 时回落到 Ollama 原生 /api/tags", async () => {
  const recorded: Recorded[] = [];
  const result = await discoverLocalModels({
    apiClient: fakeClient(
      {
        "http://127.0.0.1:11434/api/tags": {
          body: { models: [{ model: "qwen3:8b" }, { name: "gemma3:4b" }] },
        },
      },
      recorded,
    ),
    baseUrl: "http://127.0.0.1:11434",
  });

  assert.deepEqual(result, {
    models: ["qwen3:8b", "gemma3:4b"],
    ok: true,
    source: "ollama-native",
  });
  // `/api/tags` 挂在 origin 上而不是 baseUrl 下：这是 Ollama 的路径约定。
  assert.deepEqual(
    recorded.map((entry) => entry.url),
    ["http://127.0.0.1:11434/models", "http://127.0.0.1:11434/api/tags"],
  );
});

test("两种协议都失败：返回 ok:false 与原因，不抛错", async () => {
  const result = await discoverLocalModels({
    apiClient: fakeClient({
      "http://127.0.0.1:8080/v1/models": { ok: false, status: 401 },
      "http://127.0.0.1:8080/api/tags": { ok: false, status: 401 },
    }),
    baseUrl: "http://127.0.0.1:8080/v1",
  });

  assert.equal(result.ok, false);
  assert.match(result.ok === false ? result.reason : "", /openai-compatible:/);
  assert.match(result.ok === false ? result.reason : "", /ollama-native:/);
});

test("形状对但模型列表为空：视为失败（不能让表单以为探测成功却什么也没导入）", async () => {
  const result = await discoverLocalModels({
    apiClient: fakeClient({
      "http://127.0.0.1:1234/v1/models": { body: { data: [] } },
      "http://127.0.0.1:1234/api/tags": { body: { models: [] } },
    }),
    baseUrl: "http://127.0.0.1:1234/v1",
  });

  assert.equal(result.ok, false);
});

test("空 baseUrl：直接失败，不发任何请求", async () => {
  const recorded: Recorded[] = [];
  const result = await discoverLocalModels({
    apiClient: fakeClient({}, recorded),
    baseUrl: "   ",
  });

  assert.equal(result.ok, false);
  assert.deepEqual(recorded, []);
});

test("一键导入：逐个导入探测到的模型，并记下失败的（已存在的不中断其余）", async () => {
  const existing = new Set<string>(["llama3.2:3b"]);
  const added: string[] = [];
  const result = await importDiscoveredModels({
    addModel: (modelId) => {
      if (existing.has(modelId)) throw new Error(`Model 已存在: p1/${modelId}`);
      added.push(modelId);
    },
    apiClient: fakeClient({
      "http://127.0.0.1:11434/v1/models": {
        body: { data: [{ id: "qwen3:8b" }, { id: "llama3.2:3b" }, { id: "gemma3:4b" }] },
      },
    }),
    baseUrl: "http://127.0.0.1:11434/v1",
  });

  assert.deepEqual(result.imported, ["qwen3:8b", "gemma3:4b"]);
  assert.deepEqual(
    result.failures.map((failure) => failure.modelId),
    ["llama3.2:3b"],
  );
  assert.deepEqual(added, ["qwen3:8b", "gemma3:4b"]);
});

test("一键导入：可以只导入选中的那些（UI 里的多选）", async () => {
  const added: string[] = [];
  const result = await importDiscoveredModels({
    addModel: (modelId) => {
      added.push(modelId);
    },
    apiClient: fakeClient({
      "http://127.0.0.1:11434/v1/models": {
        body: { data: [{ id: "a" }, { id: "b" }, { id: "c" }] },
      },
    }),
    baseUrl: "http://127.0.0.1:11434/v1",
    modelIds: ["c", "a"],
  });

  assert.deepEqual(added, ["a", "c"], "导入顺序跟随探测结果，而不是选择顺序");
  assert.deepEqual(result.imported, ["a", "c"]);
});

test("一键导入：探测失败时一个都不导入，并把原因带回去", async () => {
  const added: string[] = [];
  const result = await importDiscoveredModels({
    addModel: (modelId) => {
      added.push(modelId);
    },
    apiClient: fakeClient({}),
    baseUrl: "http://127.0.0.1:9999/v1",
  });

  assert.equal(result.discovery.ok, false);
  assert.deepEqual(result.imported, []);
  assert.deepEqual(added, []);
});
