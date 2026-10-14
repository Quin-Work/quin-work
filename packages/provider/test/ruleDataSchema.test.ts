import assert from "node:assert/strict";
import test from "node:test";
import {
  builtinModelConfigRulesSchema,
  builtinProviderConfigRuleSchema,
  builtinProviderConfigRulesSchema,
  manualProviderModelConfigRuleSchema,
  modelApiMatchConfigRuleSchema,
  modelMatchConfigRuleSchema,
  personalModelConfigRulesSchema,
  personalProviderConfigRulesSchema,
  providerConfigRuleSchema,
  providerModelConfigRuleSchema,
  providerSiteMatchConfigRuleSchema,
  providerTemplateConfigRuleSchema,
  templateModelConfigRuleSchema,
} from "../src/config/rule-data-schema.js";

/**
 * `rule-data-schema.ts` 是「规则数据」这一层的边界校验器。
 *
 * 它不是普通的数据合同：同一份 `modelConfigDataSchema` 在这里被派生出**语义完全不同**的三份 schema——
 * 智能配置是稀疏覆盖（`{}` 合法），手动配置是完整白名单（叶子必填），模板配置只能决定模板说话算数的那几个叶子。
 * 这种「同名不同形」的差异在类型层面看不出来，只有把输入喂进去才知道，所以这里按行为钉住：
 *
 * 1. **每个负例前面都先给出同结构的合法基准**，否则「被拒」可能只是因为我拼错了样本。
 * 2. **身份字段的措辞**（`providerModelRules` / `providerRules` / `templateRules`）**不许串用**——
 *    AGENTS.md 要求「避免重复状态和多条写入路径」，规则层的落法就是靠 strict + 槽位名区分写入路径。
 */

interface ParseOutcome {
  success: boolean;
  error?: unknown;
}

function issuePaths(result: ParseOutcome): string[] {
  const error = result.error as
    | { issues?: readonly { path: readonly (string | number)[] }[] }
    | undefined;
  return (error?.issues ?? []).map((issue) => issue.path.join("."));
}

function issueMessages(result: ParseOutcome): string[] {
  const error = result.error as { issues?: readonly { message: string }[] } | undefined;
  return (error?.issues ?? []).map((issue) => issue.message);
}

function assertAccepted(result: ParseOutcome, label: string): void {
  assert.equal(
    result.success,
    true,
    `${label} 应当被接受，实际问题：${JSON.stringify(issuePaths(result))}`,
  );
}

function assertRejected(result: ParseOutcome, label: string): void {
  assert.equal(result.success, false, `${label} 应当被拒绝`);
}

/** 手动配置的合法基准：白名单叶子**一个不少**（见「白名单叶子是必填」那条用例）。 */
function validManualModelConfig() {
  return {
    properties: {
      contextWindow: 128000,
      supportsJsonSchemaOutput: true,
      supportsNativeWebSearch: false,
      supportsMidConversationSystem: false,
      inputFormat: { supportsImage: false, supportsVideo: false, supportsPdf: false },
    },
    optionSpecs: {
      reasoningLevel: { values: ["low", "high"], map: '{"reasoning_effort": reasoningLevel}' },
      maxOutputTokens: { max: 8192 },
    },
  };
}

const smartRule = (providerId: string, modelId: string) => ({
  providerId,
  modelId,
  config: {},
});
const manualRule = (providerId: string, modelId: string) => ({
  providerId,
  modelId,
  config: validManualModelConfig(),
});

test("模型匹配规则：合法形状通过，未知字段被拒", () => {
  assertAccepted(
    modelMatchConfigRuleSchema.safeParse({ modelMatch: "gpt-4o", config: {} }),
    "基准样本",
  );
  assertRejected(
    modelMatchConfigRuleSchema.safeParse({ modelMatch: "gpt-4o", config: {}, extra: 1 }),
    "多带一个未知字段",
  );
  assert.deepEqual(
    issuePaths(modelMatchConfigRuleSchema.safeParse({ modelMatch: "a", config: {}, extra: 1 })),
    [""],
    "未知字段的 issue 挂在根上",
  );
});

test("规则的 config 是稀疏覆盖：整块省略也合法，但 null 不行", () => {
  assertAccepted(
    modelMatchConfigRuleSchema.safeParse({ modelMatch: "a", config: {} }),
    "空 config",
  );
  assertAccepted(
    modelMatchConfigRuleSchema.safeParse({
      modelMatch: "a",
      config: { enabled: true, properties: { contextWindow: 1000 } },
    }),
    "部分 config",
  );
  assert.deepEqual(
    issuePaths(modelMatchConfigRuleSchema.safeParse({ modelMatch: "a" })),
    ["config"],
    "config 整体缺失时挂 config 路径",
  );
  assertRejected(
    modelMatchConfigRuleSchema.safeParse({ modelMatch: "a", config: null }),
    "config 显式 null",
  );
});

test("modelMatch 必须能编译成正则，且空串不是合法模式", () => {
  assertAccepted(modelMatchConfigRuleSchema.safeParse({ modelMatch: ".*", config: {} }), ".*");
  assertAccepted(modelMatchConfigRuleSchema.safeParse({ modelMatch: "a|", config: {} }), "a|");

  for (const pattern of ["[", ")"]) {
    const result = modelMatchConfigRuleSchema.safeParse({ modelMatch: pattern, config: {} });
    assertRejected(result, `不可编译的模式 ${pattern}`);
    assert.deepEqual(issuePaths(result), ["modelMatch"]);
    assert.deepEqual(issueMessages(result), ["无效匹配正则"], "正则校验用自定义中文文案");
  }

  assert.equal(
    modelMatchConfigRuleSchema.safeParse({ modelMatch: "", config: {} }).success,
    false,
    "空串虽然能编译，但被 min(1) 拦住",
  );
});

test("apiTypeMatch 在 modelApi 规则里必填，在 providerSite 规则里可选", () => {
  const apiRuleWithout = modelApiMatchConfigRuleSchema.safeParse({ modelMatch: "a", config: {} });
  assertRejected(apiRuleWithout, "modelApi 规则缺 apiTypeMatch");
  assert.deepEqual(issuePaths(apiRuleWithout), ["apiTypeMatch"]);
  assertAccepted(
    modelApiMatchConfigRuleSchema.safeParse({
      modelMatch: "a",
      apiTypeMatch: "anthropic.*",
      config: {},
    }),
    "modelApi 规则给全 apiTypeMatch",
  );
  assert.deepEqual(
    issuePaths(
      modelApiMatchConfigRuleSchema.safeParse({ modelMatch: "a", apiTypeMatch: "(", config: {} }),
    ),
    ["apiTypeMatch"],
    "apiTypeMatch 走的是同一套正则校验",
  );

  assertAccepted(
    providerSiteMatchConfigRuleSchema.safeParse({
      modelMatch: "a",
      baseUrlMatch: ".*",
      config: {},
    }),
    "providerSite 规则不带 apiTypeMatch",
  );
  assertAccepted(
    providerSiteMatchConfigRuleSchema.safeParse({
      modelMatch: "a",
      baseUrlMatch: ".*",
      apiTypeMatch: "x",
      config: {},
    }),
    "providerSite 规则带上 apiTypeMatch",
  );
  assert.deepEqual(
    issuePaths(providerSiteMatchConfigRuleSchema.safeParse({ modelMatch: "a", config: {} })),
    ["baseUrlMatch"],
    "providerSite 规则真正必填的是 baseUrlMatch",
  );
});

test("builtinModelConfigRulesSchema：五个槽位全必填，嵌套错误路径能定位到条目", () => {
  const allEmpty = {
    modelRules: [],
    modelApiRules: [],
    providerSiteRules: [],
    templateModelRules: [],
    builtinProviderModelRules: [],
  };
  assertAccepted(builtinModelConfigRulesSchema.safeParse(allEmpty), "五个空数组");

  const missing = builtinModelConfigRulesSchema.safeParse({ modelRules: [] });
  assertRejected(missing, "只给一个槽位");
  assert.deepEqual(
    issuePaths(missing).sort(),
    ["builtinProviderModelRules", "modelApiRules", "providerSiteRules", "templateModelRules"],
    "缺的每个槽位各报一条",
  );

  const badNested = builtinModelConfigRulesSchema.safeParse({
    ...allEmpty,
    modelRules: [{ modelMatch: "[", config: {} }],
  });
  assertRejected(badNested, "数组里某一条的模式不可编译");
  assert.deepEqual(issuePaths(badNested), ["modelRules.0.modelMatch"], "路径能定位到具体条目");
});

test("providerModelConfigRuleSchema 只认 providerId，模板身份不许混进来", () => {
  assertAccepted(
    templateModelConfigRuleSchema.safeParse({ templateId: "t", modelId: "m", config: {} }),
    "模板侧基准",
  );
  assert.deepEqual(
    issuePaths(templateModelConfigRuleSchema.safeParse({ modelId: "m", config: {} })),
    ["templateId"],
    "模板侧必须有 templateId",
  );

  assertAccepted(
    providerModelConfigRuleSchema.safeParse({ providerId: "p", modelId: "m", config: {} }),
    "Provider 侧基准",
  );
  assert.deepEqual(
    issuePaths(
      providerModelConfigRuleSchema.safeParse({
        templateId: "t",
        providerId: "p",
        modelId: "m",
        config: {},
      }),
    ),
    [""],
    "templateId 在 Provider 侧是未知字段（omit 后仍 strict）",
  );
  assert.deepEqual(
    issuePaths(
      providerModelConfigRuleSchema.safeParse({ providerId: "", modelId: "m", config: {} }),
    ),
    ["providerId"],
    "id 不允许空串",
  );
});

test("手动规则基准：白名单叶子给全时通过", () => {
  assertAccepted(
    manualProviderModelConfigRuleSchema.safeParse(manualRule("p", "m")),
    "白名单叶子齐全",
  );
  assertAccepted(
    manualProviderModelConfigRuleSchema.safeParse({
      providerId: "p",
      modelId: "m",
      config: {
        enabled: true,
        ...validManualModelConfig(),
        pricing: { image: { perImage: 0.04 } },
      },
    }),
    "再加上 enabled 与价格",
  );
});

test("手动规则的白名单叶子是必填，不是稀疏覆盖", () => {
  const base = manualRule("p", "m");
  assertAccepted(manualProviderModelConfigRuleSchema.safeParse(base), "基准样本");

  const noProperties = manualProviderModelConfigRuleSchema.safeParse({
    ...base,
    config: { optionSpecs: base.config.optionSpecs },
  });
  assertRejected(noProperties, "缺 properties");
  assert.deepEqual(issuePaths(noProperties), ["config.properties"]);

  const noOptionSpecs = manualProviderModelConfigRuleSchema.safeParse({
    ...base,
    config: { properties: base.config.properties },
  });
  assertRejected(noOptionSpecs, "缺 optionSpecs");
  assert.deepEqual(issuePaths(noOptionSpecs), ["config.optionSpecs"]);

  const noInputFormat = manualProviderModelConfigRuleSchema.safeParse({
    ...base,
    config: {
      ...base.config,
      properties: {
        contextWindow: 1,
        supportsJsonSchemaOutput: true,
        supportsNativeWebSearch: true,
        supportsMidConversationSystem: true,
      },
    },
  });
  assertRejected(noInputFormat, "properties 里缺 inputFormat");
  assert.deepEqual(issuePaths(noInputFormat), ["config.properties.inputFormat"]);
});

test("手动规则只冻结白名单叶子，系统叶子进不来", () => {
  const base = manualRule("p", "m");
  assertAccepted(manualProviderModelConfigRuleSchema.safeParse(base), "基准样本");

  for (const extraLeaf of ["requiresMfjsToolSchema", "supportsToolCall", "outputFormat"]) {
    const result = manualProviderModelConfigRuleSchema.safeParse({
      ...base,
      config: { ...base.config, properties: { ...base.config.properties, [extraLeaf]: true } },
    });
    assertRejected(result, `properties.${extraLeaf} 不在白名单里`);
    assert.deepEqual(issuePaths(result), ["config.properties"]);
    assert.deepEqual(
      issueMessages(result),
      [`Unrecognized key: "${extraLeaf}"`],
      "报的是未知字段，不是类型错误",
    );
  }

  assertRejected(
    manualProviderModelConfigRuleSchema.safeParse({
      ...base,
      config: {
        ...base.config,
        properties: {
          ...base.config.properties,
          inputFormat: {
            supportsImage: true,
            supportsVideo: true,
            supportsPdf: true,
            supportsAudio: true,
          },
        },
      },
    }),
    "inputFormat 的 supportsAudio 不在白名单里",
  );
});

test("手动规则的边界值：contextWindow 与 maxOutputTokens 必须是正整数", () => {
  const base = manualRule("p", "m");
  assertAccepted(manualProviderModelConfigRuleSchema.safeParse(base), "基准样本");

  assert.deepEqual(
    issuePaths(
      manualProviderModelConfigRuleSchema.safeParse({
        ...base,
        config: {
          ...base.config,
          properties: { ...base.config.properties, contextWindow: 0 },
        },
      }),
    ),
    ["config.properties.contextWindow"],
    "contextWindow 0 越界",
  );
  assert.deepEqual(
    issuePaths(
      manualProviderModelConfigRuleSchema.safeParse({
        ...base,
        config: {
          ...base.config,
          optionSpecs: { ...base.config.optionSpecs, maxOutputTokens: { max: 0 } },
        },
      }),
    ),
    ["config.optionSpecs.maxOutputTokens.max"],
    "maxOutputTokens.max 0 越界",
  );
  assert.deepEqual(
    issuePaths(
      manualProviderModelConfigRuleSchema.safeParse({
        ...base,
        config: {
          ...base.config,
          optionSpecs: {
            ...base.config.optionSpecs,
            reasoningLevel: { values: ["a", "a"], map: '{"x": reasoningLevel}' },
          },
        },
      }),
    ),
    ["config.optionSpecs.reasoningLevel.values"],
    "reasoningLevel.values 不许重复",
  );
});

test("手动规则的价格可留空，但语音价格不能一句不填", () => {
  const base = manualRule("p", "m");
  assertAccepted(manualProviderModelConfigRuleSchema.safeParse(base), "不带 pricing 的基准样本");
  assertAccepted(
    manualProviderModelConfigRuleSchema.safeParse({
      ...base,
      config: { ...base.config, pricing: null },
    }),
    "pricing 显式 null",
  );

  const sttEmpty = manualProviderModelConfigRuleSchema.safeParse({
    ...base,
    config: { ...base.config, pricing: { stt: {} } },
  });
  assertRejected(sttEmpty, "stt 价格一个计量都没给");
  assert.deepEqual(issuePaths(sttEmpty), ["config.pricing.stt"]);

  assertAccepted(
    manualProviderModelConfigRuleSchema.safeParse({
      ...base,
      config: { ...base.config, pricing: { stt: { perMinute: 0.006 } } },
    }),
    "stt 给出按分钟计量",
  );
  assert.deepEqual(
    issuePaths(
      manualProviderModelConfigRuleSchema.safeParse({
        ...base,
        config: { ...base.config, pricing: { image: { perImage: -1 } } },
      }),
    ),
    ["config.pricing.image.perImage"],
    "价格不允许负数",
  );
});

test("同一个 Provider/Model 不能同时声明智能与手动配置", () => {
  assertAccepted(
    personalModelConfigRulesSchema.safeParse({
      providerModelRules: [smartRule("p", "m")],
      manualProviderModelRules: [manualRule("p", "other")],
    }),
    "同 provider 不同 model",
  );
  assertAccepted(
    personalModelConfigRulesSchema.safeParse({
      providerModelRules: [smartRule("p", "m")],
      manualProviderModelRules: [],
    }),
    "只有智能规则",
  );
  assertAccepted(
    personalModelConfigRulesSchema.safeParse({
      providerModelRules: [],
      manualProviderModelRules: [],
    }),
    "两边都空",
  );

  const clash = personalModelConfigRulesSchema.safeParse({
    providerModelRules: [smartRule("p", "m")],
    manualProviderModelRules: [manualRule("p", "m")],
  });
  assertRejected(clash, "同一对身份两边都声明");
  assert.deepEqual(issuePaths(clash), ["manualProviderModelRules.0"]);
  assert.deepEqual(issueMessages(clash), ["同一 Provider/Model 不能同时声明智能和手动配置"]);

  const clashAtIndexOne = personalModelConfigRulesSchema.safeParse({
    providerModelRules: [smartRule("p", "m")],
    manualProviderModelRules: [manualRule("q", "z"), manualRule("p", "m")],
  });
  assert.deepEqual(
    issuePaths(clashAtIndexOne),
    ["manualProviderModelRules.1"],
    "冲突条目的索引要准确",
  );

  assert.deepEqual(
    issuePaths(
      personalModelConfigRulesSchema.safeParse({
        providerModelRules: [],
        manualProviderModelRules: [],
      }),
    ),
    [],
    "合法输入不产生任何 issue",
  );
});

test("身份按元组编码，id 内含冒号不会造成假冲突", () => {
  assertAccepted(
    personalModelConfigRulesSchema.safeParse({
      providerModelRules: [smartRule("a:b", "c")],
      manualProviderModelRules: [manualRule("a", "b:c")],
    }),
    "a:b + c 与 a + b:c 是两对身份",
  );

  // 证明这条校验确实是活的：真碰撞仍被拦。
  assertRejected(
    personalModelConfigRulesSchema.safeParse({
      providerModelRules: [smartRule("a:b", "c")],
      manualProviderModelRules: [manualRule("a:b", "c")],
    }),
    "a:b + c 与 a:b + c",
  );
});

test("智能规则的重复声明当前不做唯一性校验", () => {
  // 已观察到的现状：personal 只校验 providerRules 的唯一性与智能/手动交叉冲突，
  // providerModelRules 自身重复目前可以通过（见交付说明中的可疑行为记录）。
  assertAccepted(
    personalModelConfigRulesSchema.safeParse({
      providerModelRules: [smartRule("p", "m"), smartRule("p", "m")],
      manualProviderModelRules: [],
    }),
    "同一对身份在智能规则里重复两次",
  );
});

test("身份字段只校验非空串，纯空白串当前可以通过", () => {
  // 已观察到的现状：idSchema 是 min(1) 而非 trim 后非空，而 provider-data-schema.ts 里的
  // nonBlankRequiredString 明确要求 trim 后非空。见交付说明中的可疑行为记录。
  assertAccepted(
    providerModelConfigRuleSchema.safeParse({ providerId: " ", modelId: " \t", config: {} }),
    "纯空白身份",
  );
  assert.deepEqual(
    issuePaths(
      providerModelConfigRuleSchema.safeParse({ providerId: "", modelId: "m", config: {} }),
    ),
    ["providerId"],
    "真正被拦住的是零长度",
  );
});

test("providerConfigRuleSchema：providerId 与 config 必填，templateId 可为 null", () => {
  assertAccepted(providerConfigRuleSchema.safeParse({ providerId: "p", config: {} }), "最简基准");
  assertAccepted(
    providerConfigRuleSchema.safeParse({
      providerId: "p",
      templateId: null,
      providerName: "某实例",
      enabled: false,
      config: {},
    }),
    "templateId 显式 null + 实例名与启用位",
  );

  assert.deepEqual(issuePaths(providerConfigRuleSchema.safeParse({ providerId: "p" })), ["config"]);
  assert.deepEqual(
    issuePaths(providerConfigRuleSchema.safeParse({ providerId: "p", templateId: "", config: {} })),
    ["templateId"],
    "templateId 给了就必须是非空串",
  );
  assert.deepEqual(
    issuePaths(providerConfigRuleSchema.safeParse({ providerId: "p", config: {}, nope: 1 })),
    [""],
    "规则本身也 strict",
  );
});

test("builtin 规则必须声明非个人分组，且不携带个人模型字段", () => {
  assertAccepted(
    builtinProviderConfigRuleSchema.safeParse({ providerId: "p", config: { group: "zai-family" } }),
    "zai-family",
  );
  assertAccepted(
    builtinProviderConfigRuleSchema.safeParse({
      providerId: "p",
      config: { group: "local", builtinModelIds: ["a"], visibility: "hidden" },
    }),
    "local 组 + 内置模型清单 + 可见性",
  );

  const personalGroup = builtinProviderConfigRuleSchema.safeParse({
    providerId: "p",
    config: { group: "standard-personal" },
  });
  assertRejected(personalGroup, "内置规则声明个人分组");
  assert.deepEqual(issuePaths(personalGroup), ["config.group"]);
  assert.deepEqual(issueMessages(personalGroup), [
    'Invalid option: expected one of "zai-family"|"bigmodel-family"|"local"',
  ]);

  assert.deepEqual(
    issuePaths(builtinProviderConfigRuleSchema.safeParse({ providerId: "p", config: {} })),
    ["config.group"],
    "内置规则的 group 是必填，缺省不等于默认分组",
  );
  assert.deepEqual(
    issuePaths(
      builtinProviderConfigRuleSchema.safeParse({ providerId: "p", config: { group: null } }),
    ),
    ["config.group"],
    "内置规则不接受 null 分组",
  );

  for (const personalOnly of ["personalModelIds", "modelOrder"]) {
    const result = builtinProviderConfigRuleSchema.safeParse({
      providerId: "p",
      config: { group: "local", [personalOnly]: ["a"] },
    });
    assertRejected(result, `内置规则带 ${personalOnly}`);
    assert.deepEqual(issuePaths(result), ["config"]);
  }
});

test("模板规则 config 可整块省略，但只认模板说话算数的叶子", () => {
  const template = (config: unknown) =>
    providerTemplateConfigRuleSchema.safeParse({ templateId: "t", templateNameMap: {}, config });

  assertAccepted(template({}), "空 config");
  assertAccepted(template({ group: null }), "分组显式 null");
  assertAccepted(
    template({ logo: { type: "builtin", key: "k" }, builtinModelIds: ["a"], api: null }),
    "logo + 内置模型清单 + api 为 null",
  );

  for (const personalOnly of ["visibility", "modelOrder", "personalModelIds"]) {
    const result = template({ [personalOnly]: ["a"] });
    assertRejected(result, `模板带 ${personalOnly}`);
    assert.deepEqual(issuePaths(result), ["config"], `${personalOnly} 是未知字段`);
  }

  assertRejected(
    providerTemplateConfigRuleSchema.safeParse({
      templateId: "t",
      templateNameMap: {},
      config: {},
      extra: 1,
    }),
    "模板规则整体 strict",
  );
  assert.deepEqual(
    issuePaths(
      providerTemplateConfigRuleSchema.safeParse({
        templateId: "",
        templateNameMap: {},
        config: {},
      }),
    ),
    ["templateId"],
    "templateId 不允许空串",
  );
});

test("模板 access 不带 key 值，分组只能是 local", () => {
  const template = (config: unknown) =>
    providerTemplateConfigRuleSchema.safeParse({ templateId: "t", templateNameMap: {}, config });

  assertAccepted(template({ access: { type: "api-key" } }), "api-key 但不带 apiKey");
  assertAccepted(
    template({ access: { type: "api-key", apiKeyManagementUrl: "https://example.com/keys" } }),
    "带申请地址",
  );
  assertAccepted(template({ access: { type: "local" } }), "local 访问方式");
  assertAccepted(template({ access: null }), "access 为 null");

  const withKey = template({ access: { type: "api-key", apiKey: "sk-1" } });
  assertRejected(withKey, "模板里带 key 值");
  assert.deepEqual(issuePaths(withKey), ["config.access"]);

  const accountAccess = template({ access: { type: "zhipu-account" } });
  assertRejected(accountAccess, "模板声明 zhipu-account 访问方式");
  assert.deepEqual(issuePaths(accountAccess), ["config.access.type"]);

  assertAccepted(template({ group: "local" }), "local 分组");
  for (const group of ["zai-family", "standard-personal"]) {
    const result = template({ group });
    assertRejected(result, `模板分组 ${group}`);
    assert.deepEqual(issuePaths(result), ["config.group"]);
  }
});

test("模板名只认 zh-CN 与 en-US，能力不能声明为空", () => {
  assertAccepted(
    providerTemplateConfigRuleSchema.safeParse({
      templateId: "t",
      templateNameMap: { "zh-CN": "某模板", "en-US": "Some Template" },
      config: {},
    }),
    "中英文名都给",
  );
  assert.deepEqual(
    issuePaths(
      providerTemplateConfigRuleSchema.safeParse({
        templateId: "t",
        templateNameMap: { "ja-JP": "テンプレート" },
        config: {},
      }),
    ),
    ["templateNameMap"],
    "未支持的语言是未知字段",
  );

  assertAccepted(
    providerTemplateConfigRuleSchema.safeParse({
      templateId: "t",
      templateNameMap: {},
      config: { capabilities: ["image"] },
    }),
    "只做图像的能力声明",
  );
  const emptyCapabilities = providerTemplateConfigRuleSchema.safeParse({
    templateId: "t",
    templateNameMap: {},
    config: { capabilities: [] },
  });
  assertRejected(emptyCapabilities, "空能力数组");
  assert.deepEqual(issuePaths(emptyCapabilities), ["config.capabilities"]);
});

test("builtinProviderConfigRulesSchema 校验 templateId 与 providerId 唯一，但两类之间不互相占位", () => {
  assertAccepted(
    builtinProviderConfigRulesSchema.safeParse({
      templateRules: [{ templateId: "t", templateNameMap: {}, config: {} }],
      providerRules: [{ providerId: "p", config: { group: "local" } }],
    }),
    "一份模板 + 一个 provider",
  );
  assertAccepted(
    builtinProviderConfigRulesSchema.safeParse({
      templateRules: [{ templateId: "shared", templateNameMap: {}, config: {} }],
      providerRules: [{ providerId: "shared", config: { group: "local" } }],
    }),
    "templateId 与 providerId 同名是两套命名空间",
  );

  const dupTemplate = builtinProviderConfigRulesSchema.safeParse({
    templateRules: [
      { templateId: "t", templateNameMap: {}, config: {} },
      { templateId: "t", templateNameMap: {}, config: {} },
    ],
    providerRules: [],
  });
  assertRejected(dupTemplate, "重复 templateId");
  assert.deepEqual(issuePaths(dupTemplate), ["templateRules.1.templateId"]);
  assert.deepEqual(issueMessages(dupTemplate), ["重复 templateId: t"]);

  const dupProvider = builtinProviderConfigRulesSchema.safeParse({
    templateRules: [],
    providerRules: [
      { providerId: "p", config: { group: "local" } },
      { providerId: "p", config: { group: "zai-family" } },
    ],
  });
  assertRejected(dupProvider, "重复 providerId");
  assert.deepEqual(issuePaths(dupProvider), ["providerRules.1.providerId"]);
  assert.deepEqual(issueMessages(dupProvider), ["重复 providerId: p"]);

  assert.deepEqual(
    issuePaths(builtinProviderConfigRulesSchema.safeParse({ templateRules: [] })),
    ["providerRules"],
    "两个槽位都必填",
  );
});

test("personal 规则的 providerId 唯一，且 account 前缀不能自带 access", () => {
  const personal = (providerRules: unknown[]) =>
    personalProviderConfigRulesSchema.safeParse({ providerRules });

  assertAccepted(personal([]), "空列表");
  assertAccepted(personal([{ providerId: "p", config: {} }]), "普通 provider");
  assertAccepted(
    personal([{ providerId: "account:a", config: {} }]),
    "account provider 不声明 access",
  );
  assertAccepted(
    personal([{ providerId: "xaccount:y", config: { access: { type: "local" } } }]),
    "前缀不在开头，不触发限制",
  );

  for (const access of [{ type: "api-key", apiKey: "sk-1" }, null]) {
    const result = personal([
      { providerId: "account:a", config: { access } },
      { providerId: "p", config: { access: { type: "local" } } },
    ]);
    assertRejected(result, `account provider 声明 ${JSON.stringify(access)}`);
    assert.deepEqual(issuePaths(result), ["providerRules.0.config.access"]);
    assert.deepEqual(issueMessages(result), [
      "固定 Account Provider 的 Access 只能由 Quin Built-in Config 声明",
    ]);
    assert.equal(result.success, false, "显式 null 也算声明，只有整个字段缺席才放行");
  }

  const dup = personal([
    { providerId: "p", config: {} },
    { providerId: "p", config: {} },
  ]);
  assertRejected(dup, "重复 providerId");
  assert.deepEqual(issuePaths(dup), ["providerRules.1.providerId"]);
  assert.deepEqual(issueMessages(dup), ["重复 providerId: p"]);

  assert.deepEqual(
    issuePaths(personal([{ providerId: "p", config: {}, zz: 1 }])),
    ["providerRules.0"],
    "规则条目本身 strict",
  );
  assert.deepEqual(
    issuePaths(personal([{ providerId: "p", config: { builtinModelIds: ["a"] } }])),
    ["providerRules.0.config"],
    "个人规则不携带内置模型清单",
  );
  assert.deepEqual(
    issuePaths(personal([{ providerId: "p", config: { group: "local" } }])),
    ["providerRules.0.config.group"],
    "个人规则的分组只能是 standard-personal",
  );
  assertAccepted(
    personal([{ providerId: "p", config: { group: "standard-personal" } }]),
    "个人规则声明 standard-personal",
  );
});

test("personal 规则允许暂存未完成的自定义 endpoint", () => {
  const personal = (baseUrl: string) =>
    personalProviderConfigRulesSchema.safeParse({
      providerRules: [{ providerId: "p", config: { api: { baseUrl } } }],
    });

  assertAccepted(personal("https://api.example.com"), "合法 URL 的基准样本");
  assertAccepted(personal(""), "编辑中的空 endpoint 允许暂存");
  assertAccepted(personal("not-a-url"), "编辑中的半成品 endpoint 允许暂存");
});
