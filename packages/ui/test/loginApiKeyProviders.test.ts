import assert from "node:assert/strict";
import test from "node:test";
import { appSettingsSchema } from "@quin/shared";
import type { ProviderSettingsView } from "@quin/services";
import {
  LOGIN_API_KEY_DEFAULT_TEMPLATE_ID,
  buildLoginApiKeySkipSettings,
  listLoginApiKeyProviderOptions,
  resolveLoginApiKeyProviderLabel,
} from "../src/login/LoginApiKeyForm.helpers.js";

/**
 * 欢迎页 API Key 下拉的供应商清单、顺序与文案。
 *
 * 产品口径：默认 DeepSeek；Kimi 第二、Zhipu 第三；同一家供应商只留一个入口
 * （智谱走中国站标准 API，Coding Plan 与国际站留在设置页自行添加）；
 * 本地端点不是 API Key 直连，不进这个列表。
 * 这里的断言针对**清单来源与顺序契约**：清单必须来自内置 Provider Template（加供应商只改配置），
 * 失败时不能让用户看到空下拉或选不中的项。
 * 第二个坑是「跳过登录」的写回——它过去会把当前选择当 provider family 写进设置，
 * 换成非智谱供应商后若不收敛，设置页会误判用户选过某个 family。
 */

type Template = ProviderSettingsView["providerTemplates"][number];

function template(input: {
  templateId: string;
  zh: string;
  en?: string;
  accessType?: "api-key" | "zhipu-coding-plan-api-key" | "local";
}): Template {
  return {
    templateId: input.templateId,
    templateNameMap: { "zh-CN": input.zh, "en-US": input.en ?? input.zh },
    config: {
      access:
        input.accessType === "local"
          ? { type: "local" }
          : {
              type: input.accessType ?? "api-key",
              apiKeyManagementUrl: "https://example.com/keys",
            },
      api: { type: "anthropic-messages", baseUrl: "https://example.com" },
      logo: { type: "builtin", key: input.templateId },
    },
  } as unknown as Template;
}

const BUILTIN_TEMPLATES: Template[] = [
  template({ templateId: "local-ollama", zh: "Ollama（本地）", accessType: "local" }),
  template({
    templateId: "zai-api",
    zh: "Z.ai Coding Plan",
    accessType: "zhipu-coding-plan-api-key",
  }),
  template({ templateId: "moonshot-kimi", zh: "Kimi" }),
  template({ templateId: "deepseek", zh: "DeepSeek" }),
  template({ templateId: "bigmodel-standard-api", zh: "BigModel API" }),
  template({ templateId: "zai-standard-api", zh: "Z.ai API" }),
  template({ templateId: "openai", zh: "OpenAI" }),
];

test("欢迎页默认供应商是 DeepSeek，且排在选项首位", () => {
  const options = listLoginApiKeyProviderOptions(BUILTIN_TEMPLATES);

  assert.equal(LOGIN_API_KEY_DEFAULT_TEMPLATE_ID, "deepseek");
  assert.equal(options[0]?.templateId, "deepseek");
});

test("顺序固定为 DeepSeek → Kimi → Zhipu，其余按内置配置顺序接在后面", () => {
  const ids = listLoginApiKeyProviderOptions(BUILTIN_TEMPLATES).map((option) => option.templateId);

  assert.deepEqual(ids, ["deepseek", "moonshot-kimi", "bigmodel-standard-api", "openai"]);
});

test("同一家供应商只留一个入口：Coding Plan、Zhipu 国际站与本地端点都不出现", () => {
  const ids = listLoginApiKeyProviderOptions(BUILTIN_TEMPLATES).map((option) => option.templateId);

  assert.equal(ids.includes("zai-api"), false);
  assert.equal(ids.includes("bigmodel-api"), false);
  assert.equal(ids.includes("zai-standard-api"), false);
  assert.equal(ids.includes("local-ollama"), false);
});

test("Zhipu 在欢迎页只显示统一品牌名，其余仍用模板原名", () => {
  const options = listLoginApiKeyProviderOptions(BUILTIN_TEMPLATES);
  const zhipu = options.find((option) => option.templateId === "bigmodel-standard-api") ?? null;
  const kimi = options.find((option) => option.templateId === "moonshot-kimi") ?? null;

  assert.equal(resolveLoginApiKeyProviderLabel(zhipu, "zh-CN"), "Zhipu");
  assert.equal(resolveLoginApiKeyProviderLabel(zhipu, "en-US"), "Zhipu");
  assert.equal(resolveLoginApiKeyProviderLabel(kimi, "zh-CN"), "Kimi");
  assert.equal(resolveLoginApiKeyProviderLabel(null, "zh-CN"), "");
});

test("内置配置缺少 DeepSeek 时回落到首选清单的下一项，不产生空下拉", () => {
  const options = listLoginApiKeyProviderOptions([
    template({ templateId: "openai", zh: "OpenAI" }),
    template({ templateId: "moonshot-kimi", zh: "Kimi" }),
  ]);

  assert.deepEqual(
    options.map((option) => option.templateId),
    ["moonshot-kimi", "openai"],
  );
  assert.equal(listLoginApiKeyProviderOptions([]).length, 0);
});

test("下拉文案跟随内置模板的 templateNameMap", () => {
  const options = listLoginApiKeyProviderOptions([
    ...BUILTIN_TEMPLATES,
    template({ templateId: "qwen", zh: "阿里云百炼（中国）", en: "Alibaba Cloud (China)" }),
  ]);

  const qwen = options.find((option) => option.templateId === "qwen") ?? null;
  assert.equal(resolveLoginApiKeyProviderLabel(qwen, "zh-CN"), "阿里云百炼（中国）");
  assert.equal(resolveLoginApiKeyProviderLabel(qwen, "en-US"), "Alibaba Cloud (China)");
});

test("跳过登录不再把非智谱供应商写成 provider family 运行域", () => {
  const deepseekSkip = buildLoginApiKeySkipSettings("deepseek", 1234);

  assert.deepEqual(deepseekSkip, {
    providerFamilyDomainUpdatedAt: 1234,
    providerFamilyDomainMigrated: true,
  });
  assert.equal("providerFamilyDomain" in deepseekSkip, false);
  // 写回值必须仍能通过设置 schema，否则跳过会静默失败。
  assert.equal(appSettingsSchema.parse(deepseekSkip).providerFamilyDomain, undefined);
});

test("智谱两个运行域仍按模板写回 family，语言无关", () => {
  assert.equal(buildLoginApiKeySkipSettings("zai-api", 1).providerFamilyDomain, "zai");
  assert.equal(
    buildLoginApiKeySkipSettings("bigmodel-standard-api", 1).providerFamilyDomain,
    "bigmodel",
  );
  assert.equal(buildLoginApiKeySkipSettings(null, 1).providerFamilyDomain, undefined);
});
