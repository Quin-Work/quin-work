import assert from "node:assert/strict";
import test from "node:test";
import { resolvePendingProviderDraftSave } from "../src/settings/model-provider-section/ProviderDraftSave.js";
import type { ProviderSettingsFormProvider } from "../src/lib/providerSettingsFormTypes.js";
import type { ProviderDraftValues } from "../src/settings/model-provider-section/ProviderDraftSave.js";

/**
 * 能力声明的保存路径（PRD-Luan-Work.md FR-3.13 / FR-3.14）。
 *
 * 这一类功能的失败形态是**静默的**：勾选看起来生效了，保存后重新打开设置页却回到旧值
 * （上一轮就真的出现过一次——`capabilities` 被 `toJSON` 丢掉）。所以这里断言的是
 * 「保存结果里带着能力」，而不是"处理函数被调用了"。
 */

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

test("勾上图像：保存结果里带上能力，且**个人层**也写入（否则重开就丢）", () => {
  const saved = save({
    draft: draft({ capabilities: ["text", "image"] }),
    provider: provider(),
  });

  assert.ok(saved, "能力变了就必须产出一次保存");
  assert.deepEqual((saved.config as { capabilities?: string[] }).capabilities, ["text", "image"]);
  assert.deepEqual((saved.personalConfig as { capabilities?: string[] }).capabilities, [
    "text",
    "image",
  ]);
});

test("没有改动时不产出保存（能力比较与勾选顺序无关）", () => {
  assert.equal(
    save({
      draft: draft({ capabilities: ["image", "text"] }),
      provider: provider({
        config: {
          api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" },
          capabilities: ["text", "image"],
        },
      }),
    }),
    null,
    "同一组能力换个顺序不算改动",
  );
  assert.equal(save({ draft: draft(), provider: provider() }), null);
});

test("未声明的 provider 视为文本：取消文本、改成只做图像时按「变了」处理", () => {
  const saved = save({
    draft: draft({ capabilities: ["image"] }),
    provider: provider({
      config: { api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" } },
    }),
  });
  assert.ok(saved);
  assert.deepEqual((saved.config as { capabilities?: string[] }).capabilities, ["image"]);
});
