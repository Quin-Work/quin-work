import assert from "node:assert/strict";
import test from "node:test";
import {
  apiKeyAccessDataSchema,
  completeApiKeyAccessDataSchema,
  completeProviderApiDataSchema,
  completeProviderConfigDataSchema,
  localAccessDataSchema,
  personalProviderApiDataSchema,
  providerAccessDataSchema,
  providerApiDataSchema,
  providerCapabilitiesDataSchema,
  providerConfigDataSchema,
  providerLogoDataSchema,
  providerTemplateDataSchema,
  zhipuAccountAccessDataSchema,
} from "../src/config/provider-data-schema.js";

/**
 * provider 配置的数据层契约。
 *
 * 这个模块的价值全在「哪些形状进得来、哪些进不来」上：同一份配置有两个严格度——
 * 稀疏版（`providerConfigDataSchema` / `providerApiDataSchema`，允许编辑中的半成品）
 * 与完整版（`complete*`，准入前的最终形状）。下面按这个分层钉住可观察行为。
 */

/** 本机在跑的推理服务：无钥匙、URL 指向 localhost。 */
const localCompleteConfig = () => ({
  group: "local" as const,
  access: { type: "local" as const },
  api: { type: "openai-chat-completions" as const, baseUrl: "http://127.0.0.1:11434/v1" },
});

test("完整 schema：本地 provider 的最小可运行配置能通过", () => {
  const parsed = completeProviderConfigDataSchema.safeParse(localCompleteConfig());
  assert.equal(parsed.success, true);
  if (!parsed.success) return;

  assert.equal(parsed.data.group, "local");
  assert.equal(parsed.data.access.type, "local");
  assert.equal(parsed.data.api.baseUrl, "http://127.0.0.1:11434/v1");
  assert.equal(parsed.data.visibility, undefined, "未声明的可选字段不应被凭空补上");
  assert.equal(parsed.data.capabilities, undefined, "缺省能力由上层解释，schema 不填默认值");

  // 三种 API 协议都认得；第四种不存在。
  for (const type of ["anthropic-messages", "openai-chat-completions", "openai-responses"]) {
    assert.equal(
      completeProviderApiDataSchema.safeParse({ type, baseUrl: "https://a.example.com/v1" })
        .success,
      true,
      type,
    );
  }
  assert.equal(
    completeProviderApiDataSchema.safeParse({
      type: "openai-completions",
      baseUrl: "https://a.example.com/v1",
    }).success,
    false,
  );
});

test("稀疏 schema：允许半成品，但已填字段仍然按真值校验", () => {
  // 基准：空对象与整片 null 都是合法的「还没填」形态。
  assert.equal(providerConfigDataSchema.safeParse({}).success, true);
  assert.equal(
    providerConfigDataSchema.safeParse({
      group: null,
      logo: null,
      access: null,
      api: null,
      capabilities: null,
    }).success,
    true,
  );

  // 但「可选」不等于「不校验」：填了的字段必须当场成立。
  assert.equal(
    providerApiDataSchema.safeParse({
      type: "anthropic-messages",
      baseUrl: "https://api.example.com/v1",
    }).success,
    true,
    "基准：合法 URL 通过",
  );
  assert.equal(
    providerApiDataSchema.safeParse({ type: "anthropic-messages", baseUrl: "not a url" }).success,
    false,
  );
  assert.equal(
    providerApiDataSchema.safeParse({ type: "anthropic-messages", baseUrl: "api.example.com" })
      .success,
    false,
  );
  assert.equal(
    providerApiDataSchema.safeParse({ type: "anthropic-messages", baseUrl: null }).success,
    true,
    "未填 = null 合法",
  );
  assert.equal(providerConfigDataSchema.safeParse({ group: "local-ollama" }).success, false);
  assert.equal(providerConfigDataSchema.safeParse({ visibility: "invisible" }).success, false);
  assert.equal(providerConfigDataSchema.safeParse({ visibility: "hidden" }).success, true);
});

test("完整 schema：group / access / api 三者缺一不可，且 group 不接受 null", () => {
  const complete = localCompleteConfig();
  assert.equal(
    completeProviderConfigDataSchema.safeParse(complete).success,
    true,
    "基准：齐全则通过",
  );

  const { group, access, api, ...rest } = complete;
  assert.equal(Object.keys(rest).length, 0, "基准样本只由这三个字段组成");
  assert.equal(
    completeProviderConfigDataSchema.safeParse({ access, api }).success,
    false,
    "缺 group",
  );
  assert.equal(
    completeProviderConfigDataSchema.safeParse({ group, api }).success,
    false,
    "缺 access",
  );
  assert.equal(
    completeProviderConfigDataSchema.safeParse({ group, access }).success,
    false,
    "缺 api",
  );
  assert.equal(
    completeProviderConfigDataSchema.safeParse({ ...complete, group: null }).success,
    false,
  );
  assert.equal(
    providerConfigDataSchema.safeParse({ group: null }).success,
    true,
    "同一字段在稀疏层是 null 合法的",
  );
});

test("strict：两层都拒绝未知字段", () => {
  assert.equal(
    providerConfigDataSchema.safeParse({ group: "local" }).success,
    true,
    "基准：认识的字段通过",
  );
  assert.equal(
    providerConfigDataSchema.safeParse({ group: "local", vendor: "ollama" }).success,
    false,
  );
  assert.equal(
    providerApiDataSchema.safeParse({ baseUrl: "https://a.example.com" }).success,
    true,
    "基准：认识的字段通过",
  );
  assert.equal(
    providerApiDataSchema.safeParse({ baseUrl: "https://a.example.com", timeout: 30 }).success,
    false,
  );
  assert.equal(
    completeProviderConfigDataSchema.safeParse({ ...localCompleteConfig(), extra: 1 }).success,
    false,
    "完整层同样 strict",
  );
});

test("local access 结构上没有钥匙字段，多写一个就被拒", () => {
  assert.equal(localAccessDataSchema.safeParse({ type: "local" }).success, true);
  assert.equal(localAccessDataSchema.safeParse({ type: "local", apiKey: "sk-x" }).success, false);
  assert.equal(
    localAccessDataSchema.safeParse({ type: "local", accountType: "zai" }).success,
    false,
  );

  // 本地 provider 的完整配置不需要、也不允许钥匙；钥匙校验的收紧只发生在 api-key 分支上。
  assert.equal(completeProviderConfigDataSchema.safeParse(localCompleteConfig()).success, true);
  assert.equal(
    apiKeyAccessDataSchema.safeParse({ type: "api-key" }).success,
    true,
    "稀疏层允许钥匙还没填",
  );
  assert.equal(
    completeApiKeyAccessDataSchema.safeParse({ type: "api-key" }).success,
    false,
    "完整层必须填钥匙",
  );
  assert.equal(
    completeApiKeyAccessDataSchema.safeParse({ type: "zhipu-coding-plan-api-key" }).success,
    false,
  );
  assert.equal(
    apiKeyAccessDataSchema.safeParse({ type: "api-key", apiKey: null, apiKeyManagementUrl: null })
      .success,
    true,
  );
  assert.equal(
    apiKeyAccessDataSchema.safeParse({ type: "api-key", apiKeyManagementUrl: "open.bigmodel.cn" })
      .success,
    false,
    "管理页地址即使是可选字段也必须是真的 URL",
  );
});

test("必填钥匙：空白字符串被拒，并带 required-field-missing 问题码", () => {
  assert.equal(
    completeApiKeyAccessDataSchema.safeParse({ type: "api-key", apiKey: "sk-x" }).success,
    true,
    "基准：正常钥匙通过",
  );

  const rejected = completeApiKeyAccessDataSchema.safeParse({ type: "api-key", apiKey: "   " });
  assert.equal(rejected.success, false);
  if (rejected.success) return;

  const issue = rejected.error.issues[0];
  assert.equal(issue?.path.join("."), "apiKey");
  assert.equal(issue?.message, "必填配置不能为空");
  const issueParams = (issue as { params?: Record<string, unknown> } | undefined)?.params;
  assert.equal(
    issueParams?.configIssueCode,
    "required-field-missing",
    "问题码是给上层做 UI 映射的契约",
  );

  assert.equal(
    completeApiKeyAccessDataSchema.safeParse({ type: "api-key", apiKey: "" }).success,
    false,
  );
  assert.equal(
    completeApiKeyAccessDataSchema.safeParse({ type: "api-key", apiKey: "\t\n " }).success,
    false,
  );
  assert.equal(
    completeApiKeyAccessDataSchema.safeParse({ type: "api-key", apiKey: null }).success,
    false,
  );
  assert.equal(
    completeProviderApiDataSchema.safeParse({ type: "openai-responses", baseUrl: "   " }).success,
    false,
    "同一个必填规则也用在 baseUrl 上",
  );

  // 校验只做判断，不改写值：前后带空格的钥匙原样返回，由调用方自行决定是否 trim。
  const padded = completeApiKeyAccessDataSchema.safeParse({ type: "api-key", apiKey: " sk " });
  assert.equal(padded.success, true);
  if (padded.success) assert.equal(padded.data.apiKey, " sk ");
});

test("personalProviderApiDataSchema 只放宽 baseUrl 的格式，其余仍然严格", () => {
  assert.equal(
    personalProviderApiDataSchema.safeParse({
      type: "openai-chat-completions",
      baseUrl: "https://api.example.com/v1",
    }).success,
    true,
    "基准：合法 URL 在两个 schema 里都通过",
  );
  assert.equal(
    providerApiDataSchema.safeParse({ baseUrl: "staging.local" }).success,
    false,
    "基准：共享 schema 拒绝非 URL",
  );

  assert.equal(
    personalProviderApiDataSchema.safeParse({ baseUrl: "staging.local" }).success,
    true,
    "编辑中的 endpoint 允许暂存",
  );
  assert.equal(personalProviderApiDataSchema.safeParse({ baseUrl: "" }).success, true);
  assert.equal(personalProviderApiDataSchema.safeParse({ baseUrl: null }).success, true);

  assert.equal(
    personalProviderApiDataSchema.safeParse({ baseUrl: 123 }).success,
    false,
    "放宽的是格式，不是类型",
  );
  assert.equal(
    personalProviderApiDataSchema.safeParse({ type: "openai" }).success,
    false,
    "type 枚举没有放宽",
  );
  assert.equal(
    personalProviderApiDataSchema.safeParse({ baseUrl: "staging.local", headers: { a: 1 } })
      .success,
    false,
  );
  assert.equal(
    personalProviderApiDataSchema.safeParse({ baseUrl: "staging.local", foo: 1 }).success,
    false,
    "仍然是 strict",
  );

  // 完整层不接受暂存形态：准入时必须要一个真的 URL。
  assert.equal(
    completeProviderConfigDataSchema.safeParse({
      ...localCompleteConfig(),
      api: { type: "openai-responses", baseUrl: "staging.local" },
    }).success,
    false,
  );
});

test("zhipu-account：稀疏层只要有 type，完整层要求三个字段齐全", () => {
  assert.equal(zhipuAccountAccessDataSchema.safeParse({ type: "zhipu-account" }).success, true);
  assert.equal(
    zhipuAccountAccessDataSchema.safeParse({
      type: "zhipu-account",
      accountType: null,
      mode: null,
      entitled: null,
    }).success,
    true,
  );
  assert.equal(
    zhipuAccountAccessDataSchema.safeParse({ type: "zhipu-account", mode: "off-peak" }).success,
    true,
    "只填了一部分也算合法半成品",
  );

  assert.equal(
    zhipuAccountAccessDataSchema.safeParse({ accountType: "zai" }).success,
    false,
    "type 被补回成必填",
  );
  assert.equal(
    zhipuAccountAccessDataSchema.safeParse({ type: "zhipu-account", accountType: "minimax" })
      .success,
    false,
  );
  assert.equal(
    zhipuAccountAccessDataSchema.safeParse({ type: "zhipu-account", mode: "trial" }).success,
    false,
  );
  assert.equal(
    zhipuAccountAccessDataSchema.safeParse({ type: "zhipu-account", plan: "x" }).success,
    false,
    "strict",
  );

  const completeZhipu = {
    group: "zai-family" as const,
    access: {
      type: "zhipu-account" as const,
      accountType: "zai" as const,
      mode: "start-plan" as const,
      entitled: true,
    },
    api: { type: "anthropic-messages" as const, baseUrl: "https://api.z.ai/api/anthropic" },
  };
  assert.equal(
    completeProviderConfigDataSchema.safeParse(completeZhipu).success,
    true,
    "基准：四件套齐全则通过",
  );
  assert.equal(
    completeProviderConfigDataSchema.safeParse({
      ...completeZhipu,
      access: { ...completeZhipu.access, entitled: undefined },
    }).success,
    false,
    "完整层要求 entitled 是显式 boolean",
  );
});

test("access 联合体按 type 分派，不做字段并集", () => {
  assert.equal(providerAccessDataSchema.safeParse({ type: "api-key" }).success, true);
  assert.equal(
    providerAccessDataSchema.safeParse({ type: "zhipu-coding-plan-api-key" }).success,
    true,
  );
  assert.equal(providerAccessDataSchema.safeParse({ type: "local" }).success, true);
  assert.equal(providerAccessDataSchema.safeParse({ type: "zhipu-account" }).success, true);
  assert.equal(
    providerAccessDataSchema.safeParse({ type: "oauth" }).success,
    false,
    "未知 type 直接被判别器拦下",
  );

  assert.equal(
    providerAccessDataSchema.safeParse({ type: "api-key", accountType: "zai" }).success,
    false,
    "api-key 分支不该吞下 zhipu 分支的字段",
  );
  assert.equal(
    providerAccessDataSchema.safeParse({ type: "local", apiKey: "sk-x" }).success,
    false,
  );
});

test("modelIds 边界：空列表合法，空字符串非法，全 null 也合法", () => {
  assert.equal(
    providerConfigDataSchema.safeParse({ builtinModelIds: ["gpt-4o"] }).success,
    true,
    "基准：正常列表通过",
  );
  assert.equal(
    providerConfigDataSchema.safeParse({ builtinModelIds: [] }).success,
    true,
    "一个模型都没有是合法的",
  );
  assert.equal(
    providerConfigDataSchema.safeParse({
      builtinModelIds: null,
      personalModelIds: null,
      modelOrder: null,
    }).success,
    true,
  );
  assert.equal(providerConfigDataSchema.safeParse({ builtinModelIds: [""] }).success, false);
  assert.equal(
    providerConfigDataSchema.safeParse({ personalModelIds: ["gpt-4o", 7] }).success,
    false,
  );
  assert.equal(
    providerConfigDataSchema.safeParse({ modelOrder: "gpt-4o" }).success,
    false,
    "单个 id 不等于 id 列表",
  );
});

test("logo 形状固定：只认 builtin 与 key，未知字段被拒", () => {
  assert.equal(providerLogoDataSchema.safeParse({ type: "builtin", key: "openai" }).success, true);
  assert.equal(providerLogoDataSchema.safeParse({ type: "builtin", key: "" }).success, false);
  assert.equal(providerLogoDataSchema.safeParse({ type: "custom", key: "openai" }).success, false);
  assert.equal(
    providerLogoDataSchema.safeParse({
      type: "builtin",
      key: "openai",
      url: "https://a.example.com",
    }).success,
    false,
  );
});

test("readonly 输出是冻结的副本，空能力数组仍然非法", () => {
  const source = ["text", "image"];
  const parsed = providerCapabilitiesDataSchema.safeParse(source);
  assert.equal(parsed.success, true);
  if (!parsed.success) return;

  assert.deepEqual(parsed.data, ["text", "image"]);
  assert.equal(Object.isFrozen(parsed.data), true, "调用方拿到的能力列表不可被就地改写");
  source.push("video");
  assert.deepEqual(parsed.data, ["text", "image"], "解析结果是副本，回头改源数组不该影响它");

  assert.equal(providerCapabilitiesDataSchema.safeParse([]).success, false, "显式空数组是配置错误");
  assert.equal(providerCapabilitiesDataSchema.safeParse(["hologram"]).success, false);

  const withHeaders = providerApiDataSchema.safeParse({
    type: "openai-responses",
    baseUrl: "https://a.example.com/v1",
    headers: { "X-Trace": "1" },
  });
  assert.equal(withHeaders.success, true);
  if (!withHeaders.success) return;
  assert.deepEqual(withHeaders.data.headers, { "X-Trace": "1" });
  assert.equal(Object.isFrozen(withHeaders.data.headers), true);
  assert.equal(
    providerApiDataSchema.safeParse({ headers: { "X-Trace": 1 } }).success,
    false,
    "header 值必须是字符串",
  );
});

test("模板：名称映射只认 zh-CN 与 en-US，config 复用稀疏 schema", () => {
  const template = {
    templateId: "local-ollama",
    templateNameMap: { "zh-CN": "Ollama（本地）", "en-US": "Ollama (Local)" },
    config: localCompleteConfig(),
  };
  assert.equal(providerTemplateDataSchema.safeParse(template).success, true, "基准：完整模板通过");
  assert.equal(
    providerTemplateDataSchema.safeParse({ ...template, templateNameMap: {} }).success,
    true,
    "一个译名都没填也是合法的",
  );
  assert.equal(
    providerTemplateDataSchema.safeParse({ ...template, config: {} }).success,
    true,
    "模板里的 config 走稀疏 schema，可以是半成品",
  );

  assert.equal(
    providerTemplateDataSchema.safeParse({ ...template, templateNameMap: { "fr-FR": "Local" } })
      .success,
    false,
    "未列出的语言不是「没填」，而是不认识",
  );
  assert.equal(
    providerTemplateDataSchema.safeParse({ ...template, templateNameMap: { "zh-CN": "" } }).success,
    false,
  );
  assert.equal(
    providerTemplateDataSchema.safeParse({ ...template, templateId: "" }).success,
    false,
  );
  assert.deepEqual(
    Object.keys(template).sort(),
    ["config", "templateId", "templateNameMap"],
    "基准样本恰好由 config 与两个平级字段组成",
  );
  assert.equal(
    providerTemplateDataSchema.safeParse({
      templateId: template.templateId,
      templateNameMap: template.templateNameMap,
    }).success,
    false,
    "config 是必填的",
  );
});

test("非对象输入：null / 数组 / 字符串都进不来", () => {
  assert.equal(providerConfigDataSchema.safeParse({}).success, true, "基准：对象通过");
  assert.equal(providerConfigDataSchema.safeParse(null).success, false);
  assert.equal(providerConfigDataSchema.safeParse([]).success, false);
  assert.equal(providerConfigDataSchema.safeParse("{}").success, false);
  assert.equal(completeProviderConfigDataSchema.safeParse(null).success, false);
  assert.equal(completeApiKeyAccessDataSchema.safeParse(null).success, false);
  assert.equal(zhipuAccountAccessDataSchema.safeParse(undefined).success, false);
});
