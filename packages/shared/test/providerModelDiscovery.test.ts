import assert from "node:assert/strict";
import test from "node:test";
import {
  buildModelDiscoveryCandidates,
  parseDiscoveredModels,
  parseOllamaModelDetails,
  resolveModelDiscoveryTarget,
  resolveOllamaShowTarget,
} from "../src/provider-model-discovery.js";

/**
 * 端点模型探测（PRD-Quin-Work.md FR-3.3）。
 *
 * 这一层只决定两件事：**请求打到哪个 URL**、**响应里哪些字段是模型名**。
 * 它们错了的症状是"探测不到"或"导入了一堆垃圾"，所以用例要覆盖两种协议、
 * 尾部斜杠、以及"形状不认识"时的行为。
 */

test("带 /v1 的端点按 OpenAI 形状取 /models（llama.cpp / vLLM / LM Studio 都是这个形状）", () => {
  assert.deepEqual(resolveModelDiscoveryTarget({ baseUrl: "http://127.0.0.1:8080/v1" }), {
    protocol: "openai-models",
    url: "http://127.0.0.1:8080/v1/models",
  });
});

test("不带 /v1 的端点按 Ollama 原生取 /api/tags", () => {
  assert.deepEqual(resolveModelDiscoveryTarget({ baseUrl: "http://127.0.0.1:11434" }), {
    protocol: "ollama-tags",
    url: "http://127.0.0.1:11434/api/tags",
  });
});

test("尾部斜杠不产生双斜杠（多一个 / 会让不少端点直接 404）", () => {
  assert.equal(
    resolveModelDiscoveryTarget({ baseUrl: "http://127.0.0.1:11434/v1/" }).url,
    "http://127.0.0.1:11434/v1/models",
  );
  assert.equal(
    resolveModelDiscoveryTarget({ baseUrl: "http://127.0.0.1:11434///" }).url,
    "http://127.0.0.1:11434/api/tags",
  );
});

test("候选端点：DeepSeek 的 /anthropic 地址剥离后缀，试源站 /v1/models 与 /models，不试 /api/tags", () => {
  const candidates = buildModelDiscoveryCandidates({
    baseUrl: "https://api.deepseek.com/anthropic",
  }).map((candidate) => candidate.url);
  assert.ok(candidates.includes("https://api.deepseek.com/v1/models"));
  assert.ok(candidates.includes("https://api.deepseek.com/models"));
  assert.ok(candidates.every((url) => !url.includes("/api/tags")));
  assert.equal(candidates[0], "https://api.deepseek.com/anthropic/v1/models");
});

test("候选端点：版本段用 {base}/models，非 /v1 版本再兜底 /v1/models", () => {
  assert.deepEqual(
    buildModelDiscoveryCandidates({ baseUrl: "https://open.bigmodel.cn/api/coding/paas/v4" }).map(
      (candidate) => candidate.url,
    ),
    [
      "https://open.bigmodel.cn/api/coding/paas/v4/models",
      "https://open.bigmodel.cn/api/coding/paas/v4/v1/models",
    ],
  );
  assert.deepEqual(
    buildModelDiscoveryCandidates({ baseUrl: "https://api.siliconflow.cn/v1" }).map(
      (candidate) => candidate.url,
    ),
    ["https://api.siliconflow.cn/v1/models"],
  );
});

test("候选端点：本地源站先试 Ollama /api/tags 再试 /v1/models；远程源站只试 OpenAI 路径", () => {
  assert.deepEqual(buildModelDiscoveryCandidates({ baseUrl: "http://127.0.0.1:11434" }), [
    { protocol: "ollama-tags", url: "http://127.0.0.1:11434/api/tags" },
    { protocol: "openai-models", url: "http://127.0.0.1:11434/v1/models" },
  ]);
  assert.deepEqual(buildModelDiscoveryCandidates({ baseUrl: "https://api.openai.com" }), [
    { protocol: "openai-models", url: "https://api.openai.com/v1/models" },
  ]);
});

test("OpenAI 形状：也认 models[].slug / id / name（智谱等模型目录）", () => {
  assert.deepEqual(
    parseDiscoveredModels({
      payload: { models: [{ slug: "glm-5" }, { id: "glm-4" }, { name: "models/gemini-x" }] },
      protocol: "openai-models",
    }),
    ["gemini-x", "glm-4", "glm-5"],
  );
});

test("显式协议优先（界面上允许用户切换）", () => {
  assert.deepEqual(
    resolveModelDiscoveryTarget({ baseUrl: "http://127.0.0.1:11434", protocol: "openai-models" }),
    { protocol: "openai-models", url: "http://127.0.0.1:11434/models" },
  );
});

test("OpenAI 形状：取 data[].id，去重并排序；非字符串与空串一律丢", () => {
  assert.deepEqual(
    parseDiscoveredModels({
      payload: {
        data: [
          { id: "gpt-4o-mini" },
          { id: "gpt-4o" },
          { id: "gpt-4o" },
          { id: "  " },
          { id: 42 },
          { name: "not-an-id" },
        ],
      },
      protocol: "openai-models",
    }),
    ["gpt-4o", "gpt-4o-mini"],
  );
});

test("Ollama 形状：取 models[].name（也认 model 字段）", () => {
  assert.deepEqual(
    parseDiscoveredModels({
      payload: { models: [{ name: "qwen2.5:7b" }, { model: "llama3.2:3b" }, { name: "" }] },
      protocol: "ollama-tags",
    }),
    ["llama3.2:3b", "qwen2.5:7b"],
  );
});

test("形状不认识时返回空数组而不是抛错（端点还没装模型是常见情况）", () => {
  assert.deepEqual(
    parseDiscoveredModels({ payload: { data: "nope" }, protocol: "openai-models" }),
    [],
  );
  assert.deepEqual(parseDiscoveredModels({ payload: null, protocol: "ollama-tags" }), []);
  assert.deepEqual(
    parseDiscoveredModels({ payload: { models: [1, 2] }, protocol: "ollama-tags" }),
    [],
  );
  assert.deepEqual(parseDiscoveredModels({ payload: [], protocol: "openai-models" }), []);
});

test("两种协议不互相串：OpenAI 也认 models 目录，但 Ollama 响应里没有 models 仍是空", () => {
  assert.deepEqual(
    parseDiscoveredModels({ payload: { models: [{ name: "x" }] }, protocol: "openai-models" }),
    ["x"],
  );
  assert.deepEqual(
    parseDiscoveredModels({ payload: { data: [{ id: "x" }] }, protocol: "ollama-tags" }),
    [],
  );
});

test("Ollama 详情：capabilities 与 context_length 都取到（FR-3.4）", () => {
  assert.deepEqual(
    parseOllamaModelDetails({
      capabilities: ["completion", "tools", "vision"],
      model_info: { "general.architecture": "qwen2", "qwen2.context_length": 32768 },
    }),
    { contextWindow: 32768, supportsImage: true, supportsToolCall: true },
  );
});

test("Ollama 详情：字段拿不到就不写（绝不填默认值——猜一个上下文会让长文档被无谓截断）", () => {
  assert.deepEqual(parseOllamaModelDetails({}), {});
  assert.deepEqual(parseOllamaModelDetails(null), {});
  // 老版本没有 capabilities：能力字段整个缺席，而不是"两者都 false"。
  assert.deepEqual(parseOllamaModelDetails({ model_info: { "llama.context_length": 8192 } }), {
    contextWindow: 8192,
  });
  // 没有 tools/vision 时**要**写出 false：这是"查过了，不支持"，与"没查"不同。
  assert.deepEqual(parseOllamaModelDetails({ capabilities: ["completion"] }), {
    supportsImage: false,
    supportsToolCall: false,
  });
});

test("Ollama 详情：非法上下文长度被忽略（0 / 负数 / 浮点都不算事实）", () => {
  assert.deepEqual(parseOllamaModelDetails({ model_info: { "x.context_length": 0 } }), {});
  assert.deepEqual(parseOllamaModelDetails({ model_info: { "x.context_length": -1 } }), {});
  assert.deepEqual(parseOllamaModelDetails({ model_info: { "x.context_length": 1.5 } }), {});
});

test("Ollama 详情地址：POST 到 /api/show，尾部斜杠不产生双斜杠", () => {
  assert.deepEqual(resolveOllamaShowTarget({ baseUrl: "http://127.0.0.1:11434" }), {
    url: "http://127.0.0.1:11434/api/show",
  });
  assert.deepEqual(resolveOllamaShowTarget({ baseUrl: "http://127.0.0.1:11434/" }), {
    url: "http://127.0.0.1:11434/api/show",
  });
});
