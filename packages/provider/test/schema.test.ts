import assert from "node:assert/strict";
import test from "node:test";
import { ZodError } from "zod";
import {
  parseAccountProviderConfigMap,
  parseQuinBuiltinModelConfigRules,
  parseQuinBuiltinProviderConfigMap,
  parseQuinBuiltinProviderConfigRules,
  parseModelConfig,
  parsePersonalModelConfigRules,
  parsePersonalProviderConfigMap,
  parseProviderConfig,
  parseProviderConfigMap,
  parseProviderTemplateMap,
} from "../src/config/schema.js";
import {
  ApiKeyAccessConfig,
  LocalAccessConfig,
  ProviderApiConfig,
  ProviderConfig,
  ZhipuAccountAccessConfig,
} from "../src/config/provider-config.js";
import {
  ModelConfig,
  ModelInputFormatConfig,
  ModelPropertiesConfig,
} from "../src/config/model-config.js";

/**
 * `config/schema.ts` 是配置数据的**准入边界**：外部 JSON 在这里变成领域类，三层配置
 * （Quin Built-in / 个人 / Account 运行时事实）各自有自己的合法性，判别联合在这里分派。
 *
 * 钉住三件事：
 * 1. **判别联合必须显式分派**——`access.type` 漏一支就会静默落进"当普通 Key 处理"；
 * 2. **每一层允许的字段不同**，越界字段靠 strict 拒绝，而不是读取时忽略；
 * 3. **拒绝要发生在解析里**，而不是等下游拿到半成品对象再炸。
 */

const api = { baseUrl: "https://api.example.com/v1", type: "openai-chat-completions" };

/** 合法的个人手动模型配置（手动模式只接受产品开放的完整叶子）。 */
const manualModelConfig = {
  enabled: true,
  optionSpecs: {
    maxOutputTokens: { max: 8192 },
    reasoningLevel: { map: '{"reasoning_effort": reasoningLevel}', values: ["low", "high"] },
  },
  properties: {
    contextWindow: 128000,
    inputFormat: { supportsImage: true, supportsPdf: false, supportsVideo: false },
    supportsJsonSchemaOutput: true,
    supportsMidConversationSystem: false,
    supportsNativeWebSearch: false,
  },
};

const emptyModelRuleGroups = {
  builtinProviderModelRules: [],
  modelApiRules: [],
  modelRules: [],
  providerSiteRules: [],
  templateModelRules: [],
};

test("主路径：access 判别联合按 type 分派到三个领域类，不会静默当成普通 Key", () => {
  const apiKey = parseProviderConfig({ access: { apiKey: "sk-1", type: "api-key" } });
  assert.ok(apiKey.access instanceof ApiKeyAccessConfig);
  assert.equal(apiKey.access.type, "api-key");
  assert.equal(apiKey.access.apiKey, "sk-1");

  const codingPlan = parseProviderConfig({ access: { type: "zhipu-coding-plan-api-key" } });
  assert.ok(codingPlan.access instanceof ApiKeyAccessConfig, "套餐 Key 仍是 Key 型访问");
  assert.equal(codingPlan.access.type, "zhipu-coding-plan-api-key");

  const local = parseProviderConfig({ access: { type: "local" } });
  assert.ok(local.access instanceof LocalAccessConfig);
  assert.deepEqual(local.access.toJSON(), { type: "local" });

  const account = parseProviderConfig({
    access: { accountType: "zai", entitled: true, mode: "start-plan", type: "zhipu-account" },
  });
  assert.ok(account.access instanceof ZhipuAccountAccessConfig);
  assert.deepEqual(account.access.toJSON(), {
    accountType: "zai",
    entitled: true,
    mode: "start-plan",
    type: "zhipu-account",
  });
});

test("边界：access 与 api 为 null 时保留 null，不被 schema 换成缺省或空对象", () => {
  const config = parseProviderConfig({ access: null, api: null });
  assert.equal(config.access, null);
  assert.equal(config.api, null);
  assert.deepEqual(config.toJSON(), { access: null, api: null });
});

test("主路径：api 章节转成 ProviderApiConfig，map 规则保留身份字段", () => {
  const config = parseProviderConfig({ api, capabilities: ["text", "image"] });
  assert.ok(config.api instanceof ProviderApiConfig);
  assert.deepEqual(config.toJSON(), { api, capabilities: ["text", "image"] });

  const map = parseProviderConfigMap([
    { config: { api }, enabled: false, providerId: "p1", providerName: "示例", templateId: "t1" },
  ]);
  assert.deepEqual(map.keys(), ["p1"]);
  assert.ok(map.get("p1") instanceof ProviderConfig);
  assert.equal(map.getRule("p1")?.templateId, "t1", "模板身份属于规则，不能在解析时丢掉");
  assert.equal(map.getRule("p1")?.enabled, false, "enabled: false 不能被当成缺省抹掉");
  assert.deepEqual(map.toJSON(), [
    { config: { api }, enabled: false, providerId: "p1", providerName: "示例", templateId: "t1" },
  ]);
});

test("边界：空对象与空规则集合都是合法的空，而不是错误", () => {
  assert.deepEqual(parseProviderConfig({}).toJSON(), {});
  assert.deepEqual(parseProviderConfigMap([]).keys(), []);
  assert.deepEqual(parseProviderConfigMap([]).toJSON(), []);
  assert.deepEqual(parseAccountProviderConfigMap({}).keys(), []);
  assert.deepEqual(parseAccountProviderConfigMap({ "account:zhipu": {} }).keys(), [
    "account:zhipu",
  ]);
  assert.deepEqual(
    parseQuinBuiltinProviderConfigRules({ providerRules: [], templateRules: [] }).providers.keys(),
    [],
  );
  assert.deepEqual(parseQuinBuiltinModelConfigRules(emptyModelRuleGroups).rules(), []);
  assert.deepEqual(
    parsePersonalModelConfigRules({ manualProviderModelRules: [], providerModelRules: [] }).rules(),
    [],
  );
});

test("负例：未知字段一律被拒（同结构的合法输入先证明能通过）", () => {
  assert.deepEqual(parseProviderConfig({ logo: { key: "zhipu", type: "builtin" } }).toJSON(), {
    logo: { key: "zhipu", type: "builtin" },
  });
  assert.throws(
    () => parseProviderConfig({ logo: { extra: 1, key: "zhipu", type: "builtin" } }),
    ZodError,
  );
  assert.throws(() => parseProviderConfig({ nope: 1 }), ZodError);
  assert.throws(() => parseProviderConfig({ access: { key: "x", type: "local" } }), ZodError);
  assert.throws(() => parseProviderConfig(null), ZodError);
  assert.throws(
    () => parseProviderConfigMap([{ config: {}, extra: 1, providerId: "p1" }]),
    ZodError,
  );
});

test("负例：越界取值被拒——空能力数组、空 modelId、非法 URL、未知分组", () => {
  // 基准：同样的结构填合法值都能通过，负例不是被别的字段带崩的。
  assert.deepEqual(parseProviderConfig({ capabilities: ["image"] }).toJSON().capabilities, [
    "image",
  ]);
  assert.deepEqual(parseProviderConfig({ builtinModelIds: ["m-1"] }).toJSON().builtinModelIds, [
    "m-1",
  ]);
  assert.deepEqual(parseProviderConfig({ api }).toJSON().api, api);
  assert.deepEqual(parseProviderConfig({ group: "local" }).toJSON().group, "local");

  assert.throws(() => parseProviderConfig({ capabilities: [] }), ZodError);
  assert.throws(() => parseProviderConfig({ capabilities: ["hologram"] }), ZodError);
  assert.throws(() => parseProviderConfig({ builtinModelIds: [""] }), ZodError);
  assert.throws(
    () => parseProviderConfig({ api: { baseUrl: "no-url", type: "openai-chat-completions" } }),
    ZodError,
  );
  assert.throws(() => parseProviderConfig({ group: "nope" }), ZodError);
});

test("边界：modelIds 会被 trim；纯空白的 ID 由领域构造器拒绝而不是 schema", () => {
  assert.deepEqual(
    parseProviderConfig({ builtinModelIds: [" m-1 ", "m-2"] }).toJSON().builtinModelIds,
    ["m-1", "m-2"],
  );
  // 空格能过 `z.string().min(1)`，所以这条守卫不是 ZodError，而是构造器抛的普通 Error。
  assert.throws(() => parseProviderConfig({ builtinModelIds: ["   "] }), { name: "Error" });
  assert.throws(() => parseProviderConfig({ builtinModelIds: ["   "] }), /Model ID 不能为空/);
});

test("Account 配置只保存成员与权益：access 只接受 zhipu-account", () => {
  const access = { entitled: true, type: "zhipu-account" };
  const map = parseAccountProviderConfigMap({
    "account:zhipu": { access, builtinModelIds: ["glm-4"] },
  });
  const config = map.get("account:zhipu");
  assert.ok(config instanceof ProviderConfig);
  assert.ok(config.access instanceof ZhipuAccountAccessConfig);
  assert.deepEqual(config.toJSON(), { access, builtinModelIds: ["glm-4"] });

  // 同一位置的 access 换成写入型凭据或错误类型都被拒。
  assert.throws(
    () => parseAccountProviderConfigMap({ "account:zhipu": { access: { type: "api-key" } } }),
    ZodError,
  );
  assert.throws(
    () =>
      parseAccountProviderConfigMap({
        "account:zhipu": { access: { entitled: "yes", type: "zhipu-account" } },
      }),
    ZodError,
  );
  // 规则身份与模型顺序不属于 Account 运行时事实。
  assert.throws(
    () => parseAccountProviderConfigMap({ "account:zhipu": { personalModelIds: ["m"] } }),
    ZodError,
  );
  assert.throws(
    () =>
      parseAccountProviderConfigMap({
        "account:zhipu": { enabled: true, providerName: "n", templateId: "t1" },
      }),
    ZodError,
  );
  assert.throws(() => parseAccountProviderConfigMap({ "": {} }), ZodError);
  assert.throws(() => parseAccountProviderConfigMap([]), ZodError);
});

test("模板 access 不带 Key 值，也不能声明 account 类型", () => {
  const baseline = parseProviderTemplateMap([
    {
      config: { access: { type: "local" }, group: "local" },
      templateId: "t1",
      templateNameMap: { "zh-CN": "本地" },
    },
  ]);
  assert.ok(baseline.get("t1")?.config instanceof ProviderConfig);
  assert.equal(baseline.get("t1")?.config.access?.type, "local");

  // 模板只留 api-key 的空壳，Key 由用户编辑时填。
  assert.deepEqual(
    parseProviderTemplateMap([
      { config: { access: { type: "api-key" } }, templateId: "t2", templateNameMap: {} },
    ])
      .get("t2")
      ?.config.toJSON().access,
    { type: "api-key" },
  );

  assert.throws(
    () =>
      parseProviderTemplateMap([
        {
          config: { access: { apiKey: "sk", type: "api-key" } },
          templateId: "t3",
          templateNameMap: {},
        },
      ]),
    ZodError,
  );
  assert.throws(
    () =>
      parseProviderTemplateMap([
        { config: { access: { type: "zhipu-account" } }, templateId: "t3", templateNameMap: {} },
      ]),
    ZodError,
  );
  // 分组只有本地模板可自报，且模板只投影可叠加的叶子。
  assert.throws(
    () =>
      parseProviderTemplateMap([
        { config: { group: "zai-family" }, templateId: "t3", templateNameMap: {} },
      ]),
    ZodError,
  );
  assert.throws(
    () =>
      parseProviderTemplateMap([
        { config: { personalModelIds: ["m"] }, templateId: "t3", templateNameMap: {} },
      ]),
    ZodError,
  );
  assert.throws(
    () =>
      parseProviderTemplateMap([
        { config: { visibility: "hidden" }, templateId: "t3", templateNameMap: {} },
      ]),
    ZodError,
  );
  assert.throws(
    () =>
      parseProviderTemplateMap([
        { config: {}, templateId: "t1", templateNameMap: { "ja-JP": "テンプレート" } },
      ]),
    ZodError,
  );
  assert.throws(
    () =>
      parseProviderTemplateMap([
        { config: {}, templateId: "t1", templateNameMap: {} },
        { config: {}, templateId: "t1", templateNameMap: {} },
      ]),
    /重复 Provider Template key: t1/,
  );
});

test("Quin Built-in provider 规则：group 必填且不能是标准个人分组", () => {
  assert.deepEqual(
    parseQuinBuiltinProviderConfigMap([
      { config: { api, group: "local" }, providerId: "p1" },
    ]).keys(),
    ["p1"],
  );
  assert.deepEqual(
    parseQuinBuiltinProviderConfigMap([
      { config: { capabilities: ["image"], group: "zai-family" }, providerId: "p2" },
    ])
      .get("p2")
      ?.toJSON(),
    { capabilities: ["image"], group: "zai-family" },
  );

  assert.throws(
    () => parseQuinBuiltinProviderConfigMap([{ config: {}, providerId: "p1" }]),
    ZodError,
  );
  assert.throws(
    () => parseQuinBuiltinProviderConfigMap([{ config: { group: null }, providerId: "p1" }]),
    ZodError,
  );
  assert.throws(
    () =>
      parseQuinBuiltinProviderConfigMap([
        { config: { group: "standard-personal" }, providerId: "p1" },
      ]),
    ZodError,
  );
  // 成员与展示顺序属于个人配置，builtin 规则不能声明它们。
  assert.throws(
    () =>
      parseQuinBuiltinProviderConfigMap([
        { config: { group: "local", personalModelIds: ["m"] }, providerId: "p1" },
      ]),
    ZodError,
  );
  assert.throws(
    () =>
      parseQuinBuiltinProviderConfigMap([
        { config: { group: "local", modelOrder: ["m"] }, providerId: "p1" },
      ]),
    ZodError,
  );
  assert.throws(
    () =>
      parseQuinBuiltinProviderConfigMap([
        { config: { group: "local" }, providerId: "p1" },
        { config: { group: "local" }, providerId: "p1" },
      ]),
    /重复 Provider key: p1/,
  );
});

test("Quin Built-in 规则集合：templateId 与 providerId 各自唯一", () => {
  const rules = parseQuinBuiltinProviderConfigRules({
    providerRules: [{ config: { group: "local" }, providerId: "p1", templateId: "t1" }],
    templateRules: [
      {
        config: { access: { type: "local" }, group: "local" },
        templateId: "t1",
        templateNameMap: { "en-US": "Local" },
      },
    ],
  });
  assert.deepEqual(rules.providers.keys(), ["p1"]);
  assert.equal(rules.providers.getRule("p1")?.templateId, "t1");
  assert.deepEqual(rules.providerTemplates.keys(), ["t1"]);
  assert.equal(rules.providerTemplates.get("t1")?.config.access?.type, "local");

  assert.throws(
    () =>
      parseQuinBuiltinProviderConfigRules({
        providerRules: [
          { config: { group: "local" }, providerId: "p1" },
          { config: { group: "local" }, providerId: "p1" },
        ],
        templateRules: [],
      }),
    /重复 providerId: p1/,
  );
  assert.throws(
    () =>
      parseQuinBuiltinProviderConfigRules({
        providerRules: [],
        templateRules: [
          { config: {}, templateId: "t1", templateNameMap: {} },
          { config: {}, templateId: "t1", templateNameMap: {} },
        ],
      }),
    /重复 templateId: t1/,
  );
  assert.throws(
    () => parseQuinBuiltinProviderConfigRules({ providerRules: [], templateRules: [], extra: 1 }),
    ZodError,
  );
});

test("个人 provider 规则：分组锁定标准个人分组，且可暂存编辑中的端点", () => {
  const baseline = parsePersonalProviderConfigMap({
    providerRules: [{ config: { api }, providerId: "p1" }],
  });
  assert.deepEqual(baseline.keys(), ["p1"]);
  assert.deepEqual(baseline.get("p1")?.toJSON(), { api });
  assert.deepEqual(
    parsePersonalProviderConfigMap({
      providerRules: [{ config: { group: "standard-personal" }, providerId: "p2" }],
    }).toJSON(),
    [{ config: { group: "standard-personal" }, providerId: "p2" }],
  );

  assert.throws(
    () =>
      parsePersonalProviderConfigMap({
        providerRules: [{ config: { group: "local" }, providerId: "p1" }],
      }),
    ZodError,
  );
  assert.throws(
    () =>
      parsePersonalProviderConfigMap({
        providerRules: [{ config: { builtinModelIds: ["m"] }, providerId: "p1" }],
      }),
    ZodError,
  );
  assert.throws(
    () =>
      parsePersonalProviderConfigMap({
        providerRules: [
          { config: { group: "standard-personal" }, providerId: "p1" },
          { config: {}, providerId: "p1" },
        ],
      }),
    /重复 providerId: p1/,
  );
  // 个人规则允许暂存还没填完的 endpoint；完整 schema（builtin）仍会拒绝。
  assert.deepEqual(
    parsePersonalProviderConfigMap({
      providerRules: [
        { config: { api: { baseUrl: "not-a-url", type: "openai-responses" } }, providerId: "p1" },
      ],
    })
      .get("p1")
      ?.toJSON(),
    { api: { baseUrl: "not-a-url", type: "openai-responses" } },
  );
  assert.throws(() => parsePersonalProviderConfigMap([{ providerId: "p1", config: {} }]), ZodError);
});

test("Account 身份的 provider：access 只能由 Built-in 声明，access 为 null 也算声明", () => {
  const baseline = parsePersonalProviderConfigMap({
    providerRules: [{ config: { capabilities: ["text"] }, providerId: "account:zhipu" }],
  });
  assert.deepEqual(baseline.keys(), ["account:zhipu"]);

  assert.throws(
    () =>
      parsePersonalProviderConfigMap({
        providerRules: [
          { config: { access: { apiKey: "sk", type: "api-key" } }, providerId: "account:zhipu" },
        ],
      }),
    /固定 Account Provider 的 Access 只能由 Quin Built-in Config 声明/,
  );
  assert.throws(
    () =>
      parsePersonalProviderConfigMap({
        providerRules: [{ config: { access: null }, providerId: "account:zhipu" }],
      }),
    /固定 Account Provider 的 Access 只能由 Quin Built-in Config 声明/,
  );
});

test("Quin Built-in 模型规则：来源分组决定内存 type 标签，输入里不接受 type", () => {
  const rules = parseQuinBuiltinModelConfigRules({
    builtinProviderModelRules: [{ config: { enabled: true }, modelId: "m1", providerId: "p1" }],
    modelApiRules: [{ apiTypeMatch: "^openai", config: {}, modelMatch: "^gpt" }],
    modelRules: [{ config: { enabled: true }, modelMatch: "^gpt" }],
    providerSiteRules: [{ baseUrlMatch: "^https://a", config: {}, modelMatch: "^gpt" }],
    templateModelRules: [{ config: {}, modelId: "m1", templateId: "t1" }],
  });

  for (const rule of rules.rules()) assert.ok(rule.config instanceof ModelConfig);
  assert.deepEqual(
    rules.rules().map(({ config, ...rule }) => ({ ...rule, config: config.toJSON() })),
    [
      { config: { enabled: true }, modelMatch: "^gpt", type: "model" },
      { apiTypeMatch: "^openai", config: {}, modelMatch: "^gpt", type: "model-api" },
      { baseUrlMatch: "^https://a", config: {}, modelMatch: "^gpt", type: "provider-site" },
      { config: {}, modelId: "m1", templateId: "t1", type: "template-model" },
      { config: { enabled: true }, modelId: "m1", providerId: "p1", type: "provider-model" },
    ],
  );

  // type 只标识内存执行规则的来源层，配置文件里不能出现。
  assert.throws(
    () =>
      parseQuinBuiltinModelConfigRules({
        ...emptyModelRuleGroups,
        modelRules: [{ config: {}, modelMatch: "^gpt", type: "model" }],
      }),
    ZodError,
  );
  assert.throws(
    () =>
      parseQuinBuiltinModelConfigRules({
        ...emptyModelRuleGroups,
        modelRules: [{ config: {}, modelMatch: "([" }],
      }),
    /无效匹配正则/,
  );
  // 匹配维度是各自 group 的必填项，只有 provider-site 的 apiTypeMatch 可选。
  assert.throws(
    () =>
      parseQuinBuiltinModelConfigRules({
        ...emptyModelRuleGroups,
        modelApiRules: [{ config: {}, modelMatch: "^gpt" }],
      }),
    ZodError,
  );
  assert.throws(
    () =>
      parseQuinBuiltinModelConfigRules({
        ...emptyModelRuleGroups,
        providerSiteRules: [{ config: {}, modelMatch: "^gpt" }],
      }),
    ZodError,
  );
  assert.equal(
    parseQuinBuiltinModelConfigRules({
      ...emptyModelRuleGroups,
      providerSiteRules: [{ baseUrlMatch: "^https://a", config: {}, modelMatch: "^gpt" }],
    }).rules().length,
    1,
  );
});

test("个人模型规则：智能配置与手动配置在同一 Provider/Model 上互斥", () => {
  const baseline = parsePersonalModelConfigRules({
    manualProviderModelRules: [{ config: manualModelConfig, modelId: "manual", providerId: "p1" }],
    providerModelRules: [{ config: { enabled: true }, modelId: "smart", providerId: "p1" }],
  });
  assert.deepEqual(
    baseline.rules().map((rule) => [rule.type, rule.providerId, rule.modelId]),
    [
      ["provider-model", "p1", "smart"],
      ["manual-provider-model", "p1", "manual"],
    ],
  );

  const withPricing = parsePersonalModelConfigRules({
    manualProviderModelRules: [
      {
        config: { ...manualModelConfig, pricing: { image: { perImage: 0.04 } } },
        modelId: "m1",
        providerId: "p1",
      },
    ],
    providerModelRules: [],
  });
  assert.deepEqual(
    withPricing.rules()[0]?.config.toJSON().pricing,
    { image: { perImage: 0.04 } },
    "价格必须能穿过解析层",
  );

  assert.throws(
    () =>
      parsePersonalModelConfigRules({
        manualProviderModelRules: [{ config: manualModelConfig, modelId: "m1", providerId: "p1" }],
        providerModelRules: [{ config: { enabled: true }, modelId: "m1", providerId: "p1" }],
      }),
    /同一 Provider\/Model 不能同时声明智能和手动配置/,
  );
  // 手动配置必须齐全，不能把半成品写进文件。
  assert.throws(
    () =>
      parsePersonalModelConfigRules({
        manualProviderModelRules: [{ config: { enabled: true }, modelId: "m1", providerId: "p1" }],
        providerModelRules: [],
      }),
    ZodError,
  );
});

test("模型配置：嵌套章节转成领域类，null 原样保留，越界值被拒", () => {
  const config = parseModelConfig({
    enabled: true,
    optionSpecs: { reasoningLevel: { values: ["low", "high"] } },
    properties: { contextWindow: 200000, inputFormat: { supportsImage: true } },
  });
  const properties = config.properties;
  assert.ok(config instanceof ModelConfig);
  assert.ok(properties instanceof ModelPropertiesConfig);
  assert.ok(properties.inputFormat instanceof ModelInputFormatConfig);
  assert.deepEqual(config.toJSON(), {
    enabled: true,
    optionSpecs: { reasoningLevel: { values: ["low", "high"] } },
    properties: { contextWindow: 200000, inputFormat: { supportsImage: true } },
  });

  const empty = parseModelConfig({ optionSpecs: null, properties: null });
  assert.equal(empty.properties, null);
  assert.equal(empty.optionSpecs, null);
  assert.deepEqual(empty.toJSON(), { optionSpecs: null, properties: null });
  assert.deepEqual(parseModelConfig({}).toJSON(), {}, "叶子全缺省的模型配置是合法的");

  assert.deepEqual(
    parseModelConfig({
      pricing: { text: { inputPerMillionTokens: 1, outputPerMillionTokens: 2 } },
    }).toJSON(),
    { pricing: { text: { inputPerMillionTokens: 1, outputPerMillionTokens: 2 } } },
  );
  assert.throws(() => parseModelConfig({ properties: { contextWindow: 0 } }), ZodError);
  assert.throws(
    () => parseModelConfig({ optionSpecs: { reasoningLevel: { values: [] } } }),
    /reasoningLevel.values 不能为空/,
  );
  assert.throws(() => parseModelConfig({ nope: 1 }), ZodError);
});
