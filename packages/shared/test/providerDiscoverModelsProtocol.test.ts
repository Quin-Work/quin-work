import assert from "node:assert/strict";
import test from "node:test";
import {
  quinProviderDiscoverModelsParamsSchema,
  quinProviderDiscoverModelsResultSchema,
} from "../src/quin-protocol/index.js";

/**
 * 端点模型探测的协议契约（PRD-Quin-Work.md FR-3.3）。
 *
 * 两条口径：**协议可选**（缺省由 baseUrl 推断，界面不强迫用户懂两套形状）、
 * **结果里的 endpoint 必填**（"探测了哪个地址"是用户排查本地端点时唯一有用的线索）。
 */

const WORKSPACE = { workspace: { workspaceKey: "ws-1", workspacePath: "/workspace" } };

test("入参：workspace + providerId 必填，protocol 可选且限定两种", () => {
  assert.equal(
    quinProviderDiscoverModelsParamsSchema.safeParse({ ...WORKSPACE, providerId: "local-ollama" })
      .success,
    true,
  );
  assert.equal(
    quinProviderDiscoverModelsParamsSchema.safeParse({
      ...WORKSPACE,
      providerId: "p",
      protocol: "ollama-tags",
    }).success,
    true,
  );
  assert.equal(
    quinProviderDiscoverModelsParamsSchema.safeParse({
      ...WORKSPACE,
      providerId: "p",
      protocol: "grpc",
    }).success,
    false,
  );
  // 严格对象：拼错的键要报错，而不是静默忽略（否则"我传了 protocol 却没生效"）。
  assert.equal(
    quinProviderDiscoverModelsParamsSchema.safeParse({
      ...WORKSPACE,
      providerId: "p",
      protocal: "ollama-tags",
    }).success,
    false,
  );
});

test("结果：endpoint 与 protocol 必填，models 可为空数组（端点还没装模型）", () => {
  assert.equal(
    quinProviderDiscoverModelsResultSchema.safeParse({
      endpoint: "http://127.0.0.1:11434/api/tags",
      models: [],
      protocol: "ollama-tags",
    }).success,
    true,
  );
  assert.equal(
    quinProviderDiscoverModelsResultSchema.safeParse({
      models: ["qwen2.5:7b"],
      protocol: "ollama-tags",
    }).success,
    false,
    "缺 endpoint 无法说清探测的是哪个地址",
  );
  assert.equal(
    quinProviderDiscoverModelsResultSchema.safeParse({
      endpoint: "http://x/models",
      models: [""],
      protocol: "openai-models",
    }).success,
    false,
    "空模型名不该出现在结果里",
  );
});
