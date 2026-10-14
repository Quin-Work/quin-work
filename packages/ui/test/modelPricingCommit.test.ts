import assert from "node:assert/strict";
import test from "node:test";
import type { ProviderSettingsFormModel } from "../src/lib/providerSettingsFormTypes.js";
import {
  createProviderModelDraftValues,
  resolveProviderModelDraftCommit,
} from "../src/settings/model-provider-section/ProviderModelMetadata.js";

/**
 * 模型价格进个人配置的**提交路径**（PRD-Luan-Work.md FR-3.16）。
 *
 * 这一类功能的失败形态是静默的：界面填了价、点保存、重开设置又空了——因为价格没进
 * 手动配置白名单（`manualModelConfigSchema`）或被稀疏化逻辑丢掉。所以这里断言的是
 * **提交结果里带着价格**，而不是"处理函数被调用了"。
 */

function model(overrides: Partial<ProviderSettingsFormModel> = {}): ProviderSettingsFormModel {
  return {
    builtin: false,
    config: {
      enabled: true,
      optionSpecs: {
        maxOutputTokens: { max: 8192 },
        reasoningLevel: { map: "reasoning_effort", values: ["low", "high"] },
      },
      properties: {
        contextWindow: 128000,
        inputFormat: {
          supportsImage: false,
          supportsPdf: false,
          supportsText: true,
          supportsVideo: false,
        },
      },
    },
    executable: true,
    hasPersonalConfig: false,
    kind: "candidate",
    modelId: "m-1",
    // 手动模式（useRecommendedConfig: false）要求这两项有值，否则提交会先卡在更强的校验上，
    // 测不到价格那一条。价格用例不该被无关字段挡住。
    personalConfig: {
      optionSpecs: {
        maxOutputTokens: { max: 8192 },
        // Option Map 是受限 CEL 表达式（返回 JSON 对象）；写成纯字符串会在提交前被 schema 拒掉。
        reasoningLevel: { map: '{"reasoning_effort": reasoningLevel}' },
      },
      properties: { contextWindow: 128000 },
    },
    selectable: true,
    useRecommendedConfig: false,
    ...overrides,
  } as unknown as ProviderSettingsFormModel;
}

/** 在草稿上改某一格价格后提交。 */
const commitPricing = (patch: Record<string, string>, current?: ProviderSettingsFormModel) => {
  const base = current ?? model();
  const draft = createProviderModelDraftValues(base);
  return resolveProviderModelDraftCommit({
    currentModel: base,
    draft: { ...draft, pricingValues: { ...draft.pricingValues, ...patch } },
  });
};

test("填了图像价：提交结果里个人配置带上 pricing（否则重开就丢）", () => {
  const result = commitPricing({ "image.perImage": "0.04" });

  assert.equal(result.status, "commit");
  const personal = (result as { model: ProviderSettingsFormModel }).model.personalConfig;
  assert.deepEqual((personal as { pricing?: unknown }).pricing, { image: { perImage: 0.04 } });
});

test("价格留空：不写空对象，而是把 pricing 整个移除（空对象会让人以为配过价）", () => {
  const base = model();
  const withPricing = {
    ...base,
    personalConfig: { ...base.personalConfig, pricing: { image: { perImage: 0.04 } } },
  } as ProviderSettingsFormModel;
  const result = commitPricing({ "image.perImage": "" }, withPricing);

  assert.equal(result.status, "commit");
  const personal = (result as { model: ProviderSettingsFormModel }).model.personalConfig as {
    pricing?: unknown;
  };
  assert.equal(Object.hasOwn(personal, "pricing"), false);
});

test("价格非法：不允许提交，且错误指向 pricing（不是静默存成 NaN 或 0）", () => {
  const result = commitPricing({ "image.perImage": "abc" });

  assert.equal(result.status, "invalid");
  assert.equal((result as { field: string }).field, "pricing");
});
