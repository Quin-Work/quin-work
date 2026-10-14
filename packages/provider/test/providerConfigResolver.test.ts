import assert from "node:assert/strict";
import test from "node:test";
import {
  ApiKeyAccessConfig,
  LocalAccessConfig,
  ModelConfig,
  ModelConfigRules,
  ModelOptionSpecsConfig,
  ModelPropertiesConfig,
  ProviderApiConfig,
  ProviderConfig,
  ProviderConfigMap,
  ProviderTemplate,
  ProviderTemplateMap,
  ZhipuAccountAccessConfig,
} from "../src/config/index.js";
import {
  ProviderConfigResolver,
  createRegistryModelConfig,
  createRegistryProviderConfig,
  serializeRegistryModelConfig,
  serializeRegistryProviderConfig,
  type ProviderConfigResolverInput,
} from "../src/resolver.js";

/**
 * Provider 配置分层解析与 Registry 发布（PRD-Luan-Work.md FR-13.2）。
 *
 * 这一层把三层配置（builtin / personal / account）与实时账号事实合成两份**不同的**视图：
 * `resolvedProviders` 是设置页要看的全量（含不可执行、含问题的条目），
 * `registryProviders` 是执行侧唯一可用的发布结果（只含校验通过且至少有一个可执行模型者）。
 * 把两者混为一谈的失败形态是"设置里看不到 provider"或"不能用的模型被选中"，因此这里同时钉住：
 * 顺序（family → builtin → personal）、可执行/可选的区别、以及问题条目绝不进入 Registry。
 *
 * 夹具自建而不读取 `config/provider/luan-builtin.json`：内置数据会随版本演进，
 * 把断言绑在它上面会随数据更新一起失效；这里关心的是解析规则本身。
 */

const api = (baseUrl = "https://api.example.com/v1") =>
  new ProviderApiConfig({ type: "openai-chat-completions", baseUrl });

const completeModel = (enabled = true) =>
  new ModelConfig({
    enabled,
    properties: new ModelPropertiesConfig({
      requiresMfjsToolSchema: false,
      contextWindow: 200000,
      inputFormat: {
        supportsText: true,
        supportsImage: false,
        supportsVideo: false,
        supportsAudio: false,
        supportsPdf: false,
      },
      outputFormat: { supportsText: true },
      supportsToolCall: true,
      supportsJsonSchemaOutput: false,
      supportsNativeWebSearch: false,
      supportsMidConversationSystem: false,
    }),
    optionSpecs: new ModelOptionSpecsConfig({
      reasoningLevel: { values: ["disabled", "enabled"], map: "{}" },
      maxOutputTokens: { max: 32000, map: "{}" },
    }),
  });

const providerConfig = (overrides: Record<string, unknown> = {}) =>
  new ProviderConfig({
    group: "standard-personal",
    access: new LocalAccessConfig(),
    api: api(),
    capabilities: ["text"],
    ...overrides,
  });

const mapOf = (
  ...rules: Array<{
    readonly providerId: string;
    readonly config: ProviderConfig;
    readonly templateId?: string;
    readonly enabled?: boolean;
  }>
) => new ProviderConfigMap(rules as never);

const modelRules = (
  entries: Array<{
    readonly providerId: string;
    readonly modelId: string;
    readonly config: ModelConfig;
  }>,
) => new ModelConfigRules(entries.map((entry) => ({ type: "provider-model" as const, ...entry })));

const resolver = new ProviderConfigResolver();

const resolve = (input: Partial<ProviderConfigResolverInput> = {}) =>
  resolver.resolve({
    luanBuiltinProviders: ProviderConfigMap.empty(),
    personalProviders: ProviderConfigMap.empty(),
    luanBuiltinModelRules: new ModelConfigRules([]),
    personalModels: new ModelConfigRules([]),
    accountProviders: ProviderConfigMap.empty(),
    ...input,
  });

const modelFlags = (provider: {
  readonly models: readonly {
    readonly modelId: string;
    readonly executable: boolean;
    readonly selectable: boolean;
  }[];
}) => provider.models.map((model) => [model.modelId, model.executable, model.selectable]);

test("主路径：完整的内置 Provider 与其模型进入 Registry", () => {
  const resolution = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({ builtinModelIds: ["m1", "m2"] }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "m1", config: completeModel() },
      { providerId: "p1", modelId: "m2", config: completeModel() },
    ]),
  });

  assert.equal(resolution.resolvedProviders.length, 1);
  const provider = resolution.resolvedProviders[0]!;
  assert.equal(provider.providerId, "p1");
  assert.equal(provider.enabled, true);
  assert.equal(provider.templateId, undefined);
  assert.deepEqual(provider.providerIssues, []);
  assert.deepEqual(
    provider.models.map((model) => [
      model.modelId,
      model.source,
      model.enabled,
      model.executable,
      model.selectable,
      model.issues.length,
    ]),
    [
      ["m1", "builtin", true, true, true, 0],
      ["m2", "builtin", true, true, true, 0],
    ],
  );
  assert.deepEqual(resolution.issues, [], "全部合法时不应产生任何问题");

  assert.equal(resolution.registryProviders.length, 1);
  const published = resolution.registryProviders[0]!;
  assert.equal(published.providerId, "p1");
  assert.deepEqual(
    published.models.map((model) => model.modelId),
    ["m1", "m2"],
  );
  assert.equal(published.models[0]!.config.enabled, true);
});

test("模型顺序：内置在前、modelOrder 插队、个人追加，重复与未知 id 都被忽略", () => {
  const resolution = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({
        builtinModelIds: ["b1", "b2", "b1"],
        personalModelIds: ["u1", "b1"],
        modelOrder: ["u1", "b2", "unknown"],
      }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "b1", config: completeModel() },
      { providerId: "p1", modelId: "b2", config: completeModel() },
      { providerId: "p1", modelId: "u1", config: completeModel() },
    ]),
  });

  assert.deepEqual(
    resolution.resolvedProviders[0]!.models.map((model) => [model.modelId, model.source]),
    [
      ["b1", "builtin"],
      ["u1", "personal"],
      ["b2", "builtin"],
    ],
    "内置未排序项在前、requested 顺序居中、个人未排序项在后",
  );
  assert.deepEqual(
    resolution.registryProviders[0]!.models.map((model) => model.modelId),
    ["b1", "u1", "b2"],
  );
});

test("模型有效配置是个人层叠加结果，内置基线另行保留", () => {
  const resolution = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({ builtinModelIds: ["b1"], personalModelIds: ["u1"] }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "b1", config: completeModel() },
      { providerId: "p1", modelId: "u1", config: completeModel() },
    ]),
    personalModels: modelRules([
      { providerId: "p1", modelId: "b1", config: new ModelConfig({ enabled: false }) },
    ]),
  });

  const [disabled, enabled] = resolution.resolvedProviders[0]!.models;
  assert.equal(disabled!.modelId, "b1");
  assert.equal(disabled!.config.enabled, false, "个人层只改 enabled，叠加后生效");
  assert.equal(disabled!.enabled, false);
  assert.equal(disabled!.executable, false);
  assert.equal(disabled!.selectable, false);
  assert.deepEqual(disabled!.issues, [], "被禁用不是配置错误");
  assert.equal(
    disabled!.config.properties?.contextWindow,
    200000,
    "个人层未提供的字段继续继承内置",
  );
  assert.equal(disabled!.effectiveBuiltinConfig.enabled, true, "内置基线不被个人层污染");
  assert.equal(disabled!.effectiveBuiltinConfig.properties?.contextWindow, 200000);
  assert.equal(enabled!.modelId, "u1");
  assert.equal(enabled!.source, "personal", "只在内置成员表里的模型才记作 builtin");

  assert.deepEqual(
    resolution.registryProviders[0]!.models.map((model) => model.modelId),
    ["u1"],
    "被禁用的模型不进 Registry，同一 Provider 的其他模型照常发布",
  );
});

test("边界：visibility 为 hidden 的 Provider 仍发布可执行模型，但模型不可选", () => {
  const resolution = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({ builtinModelIds: ["m1"], visibility: "hidden" }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "m1", config: completeModel() },
    ]),
  });

  assert.equal(resolution.resolvedProviders[0]!.config.visibility, "hidden");
  assert.deepEqual(modelFlags(resolution.resolvedProviders[0]!), [["m1", true, false]]);
  assert.deepEqual(
    resolution.registryProviders[0]!.models.map((model) => model.modelId),
    ["m1"],
    "隐藏是展示层概念：模型仍可执行，也仍要发布",
  );
});

test("边界：enabled=false 的模型合法但不可执行，Provider 因其他模型仍发布", () => {
  const resolution = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({ builtinModelIds: ["m1", "m2"] }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "m1", config: completeModel() },
      { providerId: "p1", modelId: "m2", config: completeModel(false) },
    ]),
  });

  const [, disabled] = resolution.resolvedProviders[0]!.models;
  assert.equal(disabled!.enabled, false);
  assert.equal(disabled!.executable, false);
  assert.equal(disabled!.selectable, false);
  assert.deepEqual(disabled!.issues, [], "显式 false 是完整合法配置，不是问题条目");
  assert.deepEqual(resolution.issues, []);
  assert.deepEqual(
    resolution.registryProviders[0]!.models.map((model) => model.modelId),
    ["m1"],
  );
});

test("边界：非法模型不进 Registry，问题路径精确到模型字段", () => {
  const resolution = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({ builtinModelIds: ["m1", "m2"] }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "m1", config: completeModel() },
    ]),
  });

  const [, broken] = resolution.resolvedProviders[0]!.models;
  assert.equal(broken!.modelId, "m2");
  assert.equal(broken!.executable, false);
  assert.equal(broken!.selectable, false);
  assert.deepEqual(
    broken!.issues.map((issue) => issue.code),
    ["required-field-missing", "required-field-missing", "required-field-missing"],
  );
  assert.deepEqual(
    broken!.issues.map((issue) => issue.path.join(".")).sort(),
    [
      "providers.p1.models.m2.enabled",
      "providers.p1.models.m2.optionSpecs",
      "providers.p1.models.m2.properties",
    ],
    "问题必须能定位到具体 provider 下的具体模型字段",
  );
  assert.deepEqual(
    resolution.registryProviders[0]!.models.map((model) => model.modelId),
    ["m1"],
    "只有出问题的那个模型被剔除，Provider 仍带着可用模型发布",
  );
});

test("边界：账号层只叠加内置已有的 Provider，且不改变 group", () => {
  const resolution = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({ group: "zai-family", builtinModelIds: ["m1"] }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "m1", config: completeModel() },
    ]),
    accountProviders: mapOf(
      {
        providerId: "p1",
        config: new ProviderConfig({
          group: "local",
          access: new ZhipuAccountAccessConfig({
            accountType: "zai",
            mode: "start-plan",
            entitled: true,
          }),
          api: api("https://account.example.com/v1"),
        }),
      },
      { providerId: "ghost", config: new ProviderConfig({ api: api() }) },
    ),
  });

  const effective = resolution.effectiveBuiltinProviders.get("p1" as never);
  assert.equal(effective?.group, "zai-family", "group 属于内置身份，账号层无权改写");
  assert.equal(effective?.api?.baseUrl, "https://account.example.com/v1", "账号层覆盖 api");
  assert.equal(effective?.access?.type, "zhipu-account");
  assert.equal(
    resolution.effectiveBuiltinProviders.has("ghost" as never),
    false,
    "账号层不能凭空引入 Provider",
  );
  assert.deepEqual(
    resolution.resolvedProviders.map((provider) => provider.providerId),
    ["p1"],
  );
  assert.equal(resolution.resolvedProviders[0]!.config.access?.type, "zhipu-account");

  const published = resolution.registryProviders[0]!;
  assert.equal(published.config.access.type, "zhipu-account");
  assert.deepEqual(
    published.models.map((model) => model.modelId),
    ["m1"],
  );
});

test("边界：zhipu-account 的启用不受规则控制，但权益与当前连接决定可执行", () => {
  const accountProvider = (entitled: boolean) =>
    mapOf({
      providerId: "zai-account",
      enabled: false,
      config: new ProviderConfig({
        group: "zai-family",
        access: new ZhipuAccountAccessConfig({
          accountType: "zai",
          mode: "start-plan",
          entitled,
        }),
        api: api(),
        builtinModelIds: ["m1"],
      }),
    });
  const common = {
    luanBuiltinModelRules: modelRules([
      { providerId: "zai-account", modelId: "m1", config: completeModel() },
    ]),
  };

  const notEntitled = resolve({
    ...common,
    luanBuiltinProviders: accountProvider(false),
  });
  assert.equal(
    notEntitled.resolvedProviders[0]!.enabled,
    true,
    "账号 Provider 没有总开关，旧覆盖值不能让无开关的账号永久失效",
  );
  assert.equal(notEntitled.resolvedProviders[0]!.models[0]!.executable, false);
  assert.equal(notEntitled.registryProviders.length, 0);
  assert.deepEqual(notEntitled.issues, [], "权益不足是可执行性事实，不是配置问题");

  const notCurrent = resolve({
    ...common,
    luanBuiltinProviders: accountProvider(true),
    accountStates: {
      "zai-account": { availability: "available", entitled: true, current: false },
    },
  });
  assert.equal(notCurrent.resolvedProviders[0]!.enabled, true);
  assert.equal(notCurrent.resolvedProviders[0]!.models[0]!.executable, false);
  assert.equal(notCurrent.registryProviders.length, 0, "非当前账号不向普通 Registry 发布模型");
  assert.deepEqual(
    notCurrent.resolvedProviders.map((provider) => provider.providerId),
    ["zai-account"],
    "设置页仍要看到它，只是不能执行",
  );
});

test("Provider 顺序：family 优先，其后内置，个人按 personalProviderOrder 靠前", () => {
  const personal = (baseUrl: string) =>
    providerConfig({ api: api(baseUrl), personalModelIds: ["m1"] });

  const resolution = resolve({
    luanBuiltinProviders: mapOf(
      { providerId: "b1", config: providerConfig({ builtinModelIds: ["m1"] }) },
      {
        providerId: "fam",
        config: providerConfig({ group: "zai-family", builtinModelIds: ["m1"] }),
      },
    ),
    personalProviders: mapOf(
      { providerId: "u1", config: personal("https://u1.example.com/v1") },
      { providerId: "u2", config: personal("https://u2.example.com/v1") },
    ),
    luanBuiltinModelRules: modelRules([
      { providerId: "b1", modelId: "m1", config: completeModel() },
      { providerId: "fam", modelId: "m1", config: completeModel() },
    ]),
    personalModels: modelRules([
      { providerId: "u1", modelId: "m1", config: completeModel() },
      { providerId: "u2", modelId: "m1", config: completeModel() },
    ]),
    personalProviderOrder: ["u2"],
  });

  assert.deepEqual(
    resolution.resolvedProviders.map((provider) => provider.providerId),
    ["fam", "b1", "u2", "u1"],
  );
  assert.deepEqual(
    resolution.registryProviders.map((provider) => provider.providerId),
    ["fam", "b1", "u2", "u1"],
    "Registry 顺序与解析顺序一致，列表不会跳序",
  );
  assert.deepEqual(resolution.issues, []);
});

test("负例：缺 apiKey 的 api-key Provider 记为缺失字段且不发布", () => {
  const withKey = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({
        access: new ApiKeyAccessConfig({ apiKey: "k-1" }),
        builtinModelIds: ["m1"],
      }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "m1", config: completeModel() },
    ]),
  });
  assert.deepEqual(withKey.issues, [], "同结构填了钥匙的样本必须通过");
  assert.deepEqual(
    withKey.registryProviders[0]!.models.map((model) => model.modelId),
    ["m1"],
  );

  const blankKey = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({
        access: new ApiKeyAccessConfig({ apiKey: "   " }),
        builtinModelIds: ["m1"],
      }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "m1", config: completeModel() },
    ]),
  });

  assert.deepEqual(
    blankKey.issues.map((issue) => [issue.code, issue.path.join(".")]),
    [["required-field-missing", "providers.p1.access.apiKey"]],
  );
  assert.equal(blankKey.registryProviders.length, 0, "自身有问题的 Provider 不进 Registry");
  assert.equal(blankKey.resolvedProviders[0]!.models[0]!.executable, false);
  assert.equal(blankKey.resolvedProviders[0]!.models[0]!.issues.length, 0);
  assert.equal(Object.isFrozen(blankKey.issues), true);
});

test("负例：templateId 指向不存在的模板记为 missing-template 且不发布", () => {
  const templates = new ProviderTemplateMap([
    [
      "t1",
      new ProviderTemplate({
        templateId: "t1",
        templateNameMap: { "zh-CN": "模板一" },
        config: new ProviderConfig({
          api: api("https://template.example.com/v1"),
          capabilities: ["text"],
        }),
      }),
    ],
  ]);
  const shared = {
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      templateId: "t1",
      config: providerConfig({ builtinModelIds: ["m1"] }),
    }),
    luanBuiltinProviderTemplates: templates,
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "m1", config: completeModel() },
    ]),
  };

  const known = resolve(shared);
  assert.deepEqual(known.issues, [], "模板存在时样本必须通过");
  assert.equal(known.registryProviders.length, 1);
  assert.equal(
    known.resolvedProviders[0]!.templateConfig?.api?.baseUrl,
    "https://template.example.com/v1",
    "模板配置作为基线，供设置页对照展示",
  );
  assert.equal(
    known.effectiveBuiltinProviders.get("p1" as never)?.api?.baseUrl,
    "https://api.example.com/v1",
    "Provider 自身配置覆盖模板",
  );

  const unknown = resolve({
    ...shared,
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      templateId: "missing",
      config: providerConfig({ builtinModelIds: ["m1"] }),
    }),
  });
  assert.deepEqual(
    unknown.issues.map((issue) => [issue.code, issue.path.join("."), issue.message]),
    [["missing-template", "providers.p1.templateId", "Provider Template 不存在: missing"]],
  );
  assert.equal(unknown.registryProviders.length, 0);
  assert.equal(
    unknown.resolvedProviders[0]!.templateId,
    "missing",
    "设置页仍要看到这条悬空引用才能修",
  );
  assert.equal("templateConfig" in unknown.resolvedProviders[0]!, false);
});

test("序列化 Provider：api-key 分支逐字段列出，zhipu-account 分支不写可编辑字段", () => {
  const apiKeyResult = createRegistryProviderConfig(
    new ProviderConfig({
      group: "standard-personal",
      logo: { type: "builtin", key: "zai" },
      access: new ApiKeyAccessConfig({
        apiKey: "k",
        apiKeyManagementUrl: "https://x.example.com/keys",
      }),
      api: new ProviderApiConfig({
        type: "anthropic-messages",
        baseUrl: "https://api.example.com",
        headers: { a: "b" },
      }),
      builtinModelIds: ["m1"],
      capabilities: ["text"],
      visibility: "hidden",
    }),
    ["providers", "p1"],
  );
  assert.equal(apiKeyResult.ok, true);
  if (!apiKeyResult.ok) return;
  assert.deepEqual(serializeRegistryProviderConfig(apiKeyResult.config), {
    group: "standard-personal",
    logo: { type: "builtin", key: "zai" },
    access: {
      type: "api-key",
      apiKey: "k",
      apiKeyManagementUrl: "https://x.example.com/keys",
    },
    api: {
      type: "anthropic-messages",
      baseUrl: "https://api.example.com",
      headers: { a: "b" },
    },
    builtinModelIds: ["m1"],
    visibility: "hidden",
  });

  const zhipuResult = createRegistryProviderConfig(
    new ProviderConfig({
      group: "zai-family",
      access: new ZhipuAccountAccessConfig({
        accountType: "zai",
        mode: "start-plan",
        entitled: true,
      }),
      api: api(),
    }),
    ["providers", "zai-account"],
  );
  assert.equal(zhipuResult.ok, true);
  if (!zhipuResult.ok) return;
  assert.deepEqual(serializeRegistryProviderConfig(zhipuResult.config), {
    group: "zai-family",
    access: { type: "zhipu-account", accountType: "zai", mode: "start-plan", entitled: true },
    api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" },
  });

  const minimalResult = createRegistryProviderConfig(
    new ProviderConfig({
      group: "local",
      access: new LocalAccessConfig(),
      api: api(),
      modelOrder: ["m1"],
    }),
    ["providers", "p1"],
  );
  assert.equal(minimalResult.ok, true);
  if (!minimalResult.ok) return;
  const minimal = serializeRegistryProviderConfig(minimalResult.config);
  // 序列化结果的消费者是 JSON 持久化：按 JSON 形态断言，避免把不可见的 undefined 键当契约。
  assert.deepEqual(JSON.parse(JSON.stringify(minimal)), {
    group: "local",
    access: { type: "local" },
    api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" },
    modelOrder: ["m1"],
  });
  assert.equal(Object.hasOwn(minimal, "logo"), false, "缺省字段不出现在序列化结果里");
  assert.equal(Object.hasOwn(minimal, "builtinModelIds"), false);
  assert.equal(Object.hasOwn(minimal, "personalModelIds"), false);
  assert.equal(Object.hasOwn(minimal, "visibility"), false);
});

test("序列化 Model：输出经 JSON 往返等于模型配置数据，字段不可增删", () => {
  const result = createRegistryModelConfig(completeModel(), ["providers", "p1", "models", "m1"]);
  assert.equal(result.ok, true);
  if (!result.ok) return;

  const serialized = serializeRegistryModelConfig(result.config);
  assert.deepEqual(JSON.parse(JSON.stringify(serialized)), completeModel().toJSON());
  assert.deepEqual(Object.keys(serialized).sort(), ["enabled", "optionSpecs", "properties"]);
  assert.deepEqual(Object.keys(serialized.properties).sort(), [
    "contextWindow",
    "inputFormat",
    "outputFormat",
    "requiresMfjsToolSchema",
    "supportsJsonSchemaOutput",
    "supportsMidConversationSystem",
    "supportsNativeWebSearch",
    "supportsToolCall",
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(serialized.optionSpecs)), {
    reasoningLevel: { values: ["disabled", "enabled"], map: "{}" },
    maxOutputTokens: { max: 32000, map: "{}" },
  });
  assert.deepEqual(Object.keys(serialized.properties.inputFormat).sort(), [
    "supportsAudio",
    "supportsImage",
    "supportsPdf",
    "supportsText",
    "supportsVideo",
  ]);
});

test("边界校验器：越界枚举与非法 URL 分别归类，路径前缀由调用方给出", () => {
  const badGroup = createRegistryProviderConfig(
    new ProviderConfig({
      group: "bogus-group" as never,
      access: new LocalAccessConfig(),
      api: api(),
    }),
  );
  assert.equal(badGroup.ok, false);
  if (badGroup.ok) return;
  assert.deepEqual(
    badGroup.issues.map((issue) => [issue.code, issue.path.join(".")]),
    [["invalid-config", "provider.group"]],
    "缺省前缀是 provider；值越界而不是缺字段",
  );

  const badUrl = createRegistryProviderConfig(
    new ProviderConfig({
      group: "local",
      access: new LocalAccessConfig(),
      api: new ProviderApiConfig({ type: "openai-chat-completions", baseUrl: "not-a-url" }),
    }),
    ["providers", "p1"],
  );
  assert.equal(badUrl.ok, false);
  if (badUrl.ok) return;
  assert.deepEqual(
    badUrl.issues.map((issue) => [issue.code, issue.path.join(".")]),
    [["invalid-url", "providers.p1.api.baseUrl"]],
  );

  const incompleteModel = createRegistryModelConfig(new ModelConfig({ enabled: true }), [
    "providers",
    "p1",
    "models",
    "m1",
  ]);
  assert.equal(incompleteModel.ok, false);
  if (incompleteModel.ok) return;
  assert.deepEqual(
    incompleteModel.issues.map((issue) => [issue.code, issue.path.join(".")]).sort(),
    [
      ["required-field-missing", "providers.p1.models.m1.optionSpecs"],
      ["required-field-missing", "providers.p1.models.m1.properties"],
    ],
  );

  const known = createRegistryProviderConfig(
    new ProviderConfig({ group: "local", access: new LocalAccessConfig(), api: api() }),
    ["providers", "p1"],
  );
  assert.equal(known.ok, true, "同结构的合法 Provider 必须通过，负例才成立");
});

test("解析结果与问题列表都是冻结的，调用方改不动已发布事实", () => {
  const resolution = resolve({
    luanBuiltinProviders: mapOf({
      providerId: "p1",
      config: providerConfig({ builtinModelIds: ["m1"] }),
    }),
    luanBuiltinModelRules: modelRules([
      { providerId: "p1", modelId: "m1", config: completeModel() },
    ]),
  });

  assert.equal(Object.isFrozen(resolution), true);
  assert.equal(Object.isFrozen(resolution.resolvedProviders), true);
  assert.equal(Object.isFrozen(resolution.registryProviders), true);
  assert.equal(Object.isFrozen(resolution.issues), true);
  const provider = resolution.resolvedProviders[0]!;
  assert.equal(Object.isFrozen(provider), true);
  assert.equal(Object.isFrozen(provider.models), true);
  assert.equal(Object.isFrozen(provider.providerIssues), true);
  assert.equal(Object.isFrozen(provider.models[0]), true);
  assert.equal(Object.isFrozen(resolution.registryProviders[0]), true);
  assert.equal(Object.isFrozen(resolution.registryProviders[0]!.models), true);
});
