import assert from "node:assert/strict";
import test from "node:test";
import { resolvePendingProviderDraftSave } from "../src/settings/model-provider-section/ProviderDraftSave.js";
import type { ProviderDraftValues } from "../src/settings/model-provider-section/ProviderDraftSave.js";
import type { ProviderSettingsFormProvider } from "../src/lib/providerSettingsFormTypes.js";

/**
 * 额度查询配置的保存路径（用量状态栏，Task 12a）。
 *
 * 失败形态同样是静默的：设置页改完看起来生效，重开却回到旧值（`provider_config.json`
 * 是 strict schema，字段没进补丁就会被丢弃）。这里断言「保存结果带着 usageQuery」，
 * 以及「没渲染过这个字段时不要把原值当成被清空」。
 */
const usageQuery = {
  adapterId: "deepseek",
  enabled: true,
  credentialMode: "reuse-api-key",
} as const;

function provider(
  overrides: Partial<ProviderSettingsFormProvider> = {},
): ProviderSettingsFormProvider {
  return {
    config: {
      api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" },
      capabilities: ["text"],
    },
    enabled: true,
    executable: true,
    hasPersonalConfig: true,
    models: [],
    personalConfig: {},
    providerId: "p-1",
    providerName: "Example",
    ...overrides,
  } as unknown as ProviderSettingsFormProvider;
}

function draft(overrides: Partial<ProviderDraftValues> = {}): ProviderDraftValues {
  return {
    apiFormat: "openai-chat-completions",
    apiKeyValue: "",
    baseUrlValue: "https://api.example.com/v1",
    capabilities: ["text"],
    nameValue: "Example",
    ...overrides,
  };
}

const save = (input: { draft: ProviderDraftValues; provider: ProviderSettingsFormProvider }) =>
  resolvePendingProviderDraftSave({
    draft: input.draft,
    now: () => 1_700_000_000_000,
    provider: input.provider,
  });

test("配置额度查询：config 与 personalConfig 都写入", () => {
  const saved = save({ draft: draft({ usageQuery }), provider: provider() });

  assert.ok(saved, "usageQuery 变了就必须产出一次保存");
  assert.deepEqual((saved.config as { usageQuery?: unknown }).usageQuery, usageQuery);
  assert.deepEqual((saved.personalConfig as { usageQuery?: unknown }).usageQuery, usageQuery);
});

test("未改动时不产出保存", () => {
  const saved = save({
    draft: draft({ usageQuery }),
    provider: provider({
      config: {
        api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" },
        capabilities: ["text"],
        usageQuery,
      },
    }),
  });
  assert.equal(saved, null);
});

test("表单不管理 usageQuery（undefined）时保住原值，不视为清空", () => {
  const saved = resolvePendingProviderDraftSave({
    draft: draft({ nameValue: "Renamed" }),
    nameConfirmed: true,
    now: () => 1_700_000_000_000,
    provider: provider({
      config: {
        api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" },
        capabilities: ["text"],
        usageQuery,
      },
    }),
  });
  assert.ok(saved);
  assert.deepEqual((saved.config as { usageQuery?: unknown }).usageQuery, usageQuery);
});

test("usageQuery 仅键序不同不产出保存", () => {
  const saved = save({
    // 字段完全相同、键序不同：逐字段比较应视为无变化，避免一次无意义写盘。
    draft: draft({
      usageQuery: { credentialMode: "reuse-api-key", enabled: true, adapterId: "deepseek" },
    }),
    provider: provider({
      config: {
        api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" },
        capabilities: ["text"],
        usageQuery,
      },
    }),
  });
  assert.equal(saved, null);
});

test("显式 null 清除：落盘后不再带 usageQuery 字段", () => {
  const saved = save({
    draft: draft({ usageQuery: null }),
    provider: provider({
      config: {
        api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" },
        capabilities: ["text"],
        usageQuery,
      },
    }),
  });
  assert.ok(saved);
  const persisted = JSON.parse(JSON.stringify(saved.config)) as { usageQuery?: unknown };
  assert.equal("usageQuery" in persisted, false);
});
