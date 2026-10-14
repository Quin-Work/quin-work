import assert from "node:assert/strict";
import test from "node:test";
import {
  completeEnumOptionSpecDataSchema,
  completeLimitOptionSpecDataSchema,
  completeModelConfigDataSchema,
  completeModelInputFormatDataSchema,
  completeModelOptionSpecsDataSchema,
  completeModelOutputFormatDataSchema,
  completeModelPropertiesDataSchema,
  enumOptionSpecDataSchema,
  limitOptionSpecDataSchema,
  modelConfigDataSchema,
  modelInputFormatDataSchema,
  modelOptionSpecsDataSchema,
  modelOutputFormatDataSchema,
  modelPropertiesDataSchema,
} from "../src/model-config.js";

/**
 * 模型配置的数据合同（PRD-Luan-Work.md FR-3.16）。
 *
 * 这个模块里没有可调用的函数，只有一对 schema：`complete*` 是**完整形状**（每个键必填，
 * Provider 侧组合完成后校验），其余是 **sparse 形状**（每个键 `nullable().optional()`，
 * 用于分层 overlay 的中间态）。因此断言集中在三类可观察契约上：
 * 1. sparse 层"省略"与"显式 null"都合法，但**给了值就要满足完整形状的字段约束**；
 * 2. 每个对象都是 strict——**未知键一律拒绝**，而不是静默丢弃；
 * 3. `optionSpecs.*.map` 不是普通字符串，它必须能被受限表达式编译器编译，且结果必须是 JSON 对象；
 *    变量名与槽位绑定（reasoningLevel 槽位里写 maxOutputTokens 是被拒的）。
 */

const completeProperties = {
  requiresMfjsToolSchema: false,
  contextWindow: 200_000,
  inputFormat: {
    supportsText: true,
    supportsImage: true,
    supportsVideo: false,
    supportsAudio: false,
    supportsPdf: true,
  },
  outputFormat: { supportsText: true },
  supportsToolCall: true,
  supportsJsonSchemaOutput: true,
  supportsNativeWebSearch: false,
  supportsMidConversationSystem: false,
};

const completeOptionSpecs = {
  reasoningLevel: { values: ["disabled", "low", "high"], map: "{}" },
  maxOutputTokens: { max: 8192, map: "{'max_tokens': maxOutputTokens}" },
};

const completeConfig = {
  enabled: true,
  properties: completeProperties,
  optionSpecs: completeOptionSpecs,
};

interface SchemaOutcome {
  readonly success: boolean;
  readonly error?: unknown;
}

interface SchemaIssue {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

function schemaIssues(result: SchemaOutcome): readonly SchemaIssue[] {
  return (result.error as { issues: readonly SchemaIssue[] } | undefined)?.issues ?? [];
}

/** 报错落在哪个字段上——只断言"哪个键被拒"，不绑定 zod 的错误码。 */
function rejectedPaths(result: SchemaOutcome): string {
  return schemaIssues(result)
    .map((issue) => (issue.path.length === 0 ? "<root>" : issue.path.join(".")))
    .join(",");
}

test("完整档位规格：合法形状通过，且 values 顺序被原样保留", () => {
  // 注释写明 values「按语义强度从低到高排序」，顺序是语义，schema 不得重排或去重。
  const parsed = completeEnumOptionSpecDataSchema.parse({
    values: ["disabled", "low", "medium", "high"],
    map: "{}",
  });
  assert.deepEqual(parsed.values, ["disabled", "low", "medium", "high"]);

  assert.equal(
    completeLimitOptionSpecDataSchema.safeParse({
      max: 64_000,
      map: "{'max_tokens': maxOutputTokens}",
    }).success,
    true,
  );
});

test("sparse 档位规格：整体省略与显式 null 都合法，但给了值仍受字段约束", () => {
  assert.equal(enumOptionSpecDataSchema.safeParse({}).success, true);
  assert.equal(enumOptionSpecDataSchema.safeParse({ values: null, map: null }).success, true);
  assert.equal(limitOptionSpecDataSchema.safeParse({}).success, true);
  assert.equal(limitOptionSpecDataSchema.safeParse({ max: null, map: null }).success, true);
  // 半配合法：先只填 max，map 留给上层 overlay 补。
  assert.equal(limitOptionSpecDataSchema.safeParse({ max: 4096 }).success, true);

  assert.equal(
    limitOptionSpecDataSchema.safeParse({ max: 0 }).success,
    false,
    "sparse 不等于无约束",
  );
});

test("档位列表边界：空数组、纯空白串、重复项都被拒绝", () => {
  assert.equal(
    completeEnumOptionSpecDataSchema.safeParse({ values: ["low", "high"], map: "{}" }).success,
    true,
    "基准样本必须先合法",
  );

  const empty = completeEnumOptionSpecDataSchema.safeParse({ values: [], map: "{}" });
  assert.equal(empty.success, false);
  assert.equal(rejectedPaths(empty), "values");

  const blank = completeEnumOptionSpecDataSchema.safeParse({ values: ["low", "   "], map: "{}" });
  assert.equal(blank.success, false);
  assert.equal(rejectedPaths(blank), "values.1");

  const duplicated = completeEnumOptionSpecDataSchema.safeParse({
    values: ["low", "low"],
    map: "{}",
  });
  assert.equal(duplicated.success, false);
  assert.equal(rejectedPaths(duplicated), "values");
});

test("输出上限边界：max 必须是正的安全整数", () => {
  assert.equal(completeLimitOptionSpecDataSchema.safeParse({ max: 1, map: "{}" }).success, true);
  assert.equal(
    completeLimitOptionSpecDataSchema.safeParse({ max: Number.MAX_SAFE_INTEGER, map: "{}" })
      .success,
    true,
    "上界是安全整数，不是普通 number",
  );

  const zero = completeLimitOptionSpecDataSchema.safeParse({ max: 0, map: "{}" });
  assert.equal(zero.success, false);
  assert.equal(rejectedPaths(zero), "max");

  assert.equal(completeLimitOptionSpecDataSchema.safeParse({ max: 1.5, map: "{}" }).success, false);
  assert.equal(
    completeLimitOptionSpecDataSchema.safeParse({ max: Number.MAX_SAFE_INTEGER + 1, map: "{}" })
      .success,
    false,
  );
  assert.equal(
    completeLimitOptionSpecDataSchema.safeParse({ max: Number.POSITIVE_INFINITY, map: "{}" })
      .success,
    false,
  );
});

test("map 必须是能编译成 JSON 对象的受限表达式", () => {
  assert.equal(
    completeLimitOptionSpecDataSchema.safeParse({
      max: 100,
      map: "{'max_tokens': maxOutputTokens}",
    }).success,
    true,
    "基准：引用本槽位变量名的对象字面量必须先通过",
  );
  assert.equal(
    completeEnumOptionSpecDataSchema.safeParse({
      values: ["disabled", "high"],
      map: 'reasoningLevel == "disabled" ? { "thinking": { "type": "disabled" } } : { "effort": reasoningLevel }',
    }).success,
    true,
    "三目表达式只要两支都返回对象就合法",
  );

  const notAnObject = completeLimitOptionSpecDataSchema.safeParse({ max: 100, map: "1 + 1" });
  assert.equal(notAnObject.success, false);
  assert.equal(rejectedPaths(notAnObject), "map");
  assert.ok(
    schemaIssues(notAnObject).some((issue) => /must return a JSON object/.test(issue.message)),
    "编译器给出的原因必须透传到校验错误里，而不是被吞成一句通用提示",
  );

  const syntaxError = completeLimitOptionSpecDataSchema.safeParse({ max: 100, map: "{" });
  assert.equal(syntaxError.success, false, "编译失败是校验错误，不是抛异常");
  assert.equal(rejectedPaths(syntaxError), "map");

  const wrongVariable = completeLimitOptionSpecDataSchema.safeParse({
    max: 100,
    map: "{'effort': reasoningLevel}",
  });
  assert.equal(wrongVariable.success, false, "变量名与槽位绑定，不能借用另一个槽位的变量");
});

test("空 map 串：空串与纯空白都被拒，并报出编译器的原始原因", () => {
  assert.equal(completeLimitOptionSpecDataSchema.safeParse({ max: 1, map: "{}" }).success, true);

  const empty = completeLimitOptionSpecDataSchema.safeParse({ max: 1, map: "" });
  assert.equal(empty.success, false);
  assert.ok(
    schemaIssues(empty).every((issue) => issue.path.join(".") === "map"),
    "报错必须落在 map 上",
  );
  assert.ok(
    schemaIssues(empty).some((issue) => /expression must not be empty/.test(issue.message)),
  );

  const whitespaceOnly = completeLimitOptionSpecDataSchema.safeParse({ max: 1, map: "   " });
  assert.equal(whitespaceOnly.success, false, "纯空白长度不为 0，靠编译器裁剪成空才发现");
  assert.equal(rejectedPaths(whitespaceOnly), "map");
});

test("map 只做校验、不改写原文，裁剪发生在编译期", () => {
  const parsed = completeLimitOptionSpecDataSchema.safeParse({ max: 1, map: "  {}  " });
  assert.ok(parsed.success);
  assert.equal(parsed.data.map, "  {}  ", "用户填写的文本原样保留，便于界面回显");
});

test("输入/输出形状：sparse 允许空对象，完整形状要求键齐全", () => {
  assert.equal(modelInputFormatDataSchema.safeParse({}).success, true);
  assert.equal(modelOutputFormatDataSchema.safeParse({}).success, true);
  assert.equal(modelOutputFormatDataSchema.safeParse({ supportsText: null }).success, true);
  assert.equal(modelInputFormatDataSchema.safeParse({ supportsImage: true }).success, true);

  assert.equal(
    completeModelOutputFormatDataSchema.safeParse({ supportsText: true }).success,
    true,
    "基准：完整形状只有一个键",
  );
  assert.equal(completeModelOutputFormatDataSchema.safeParse({}).success, false);
  assert.equal(modelInputFormatDataSchema.safeParse({ supportsImage: "yes" }).success, false);
  assert.equal(modelInputFormatDataSchema.safeParse({ supportsNonsense: true }).success, false);
});

test("属性 sparse 形状：null 只被父层接受，对象本身不能是 null", () => {
  assert.equal(modelPropertiesDataSchema.safeParse({}).success, true);
  assert.equal(modelPropertiesDataSchema.safeParse({ contextWindow: 8192 }).success, true);
  assert.equal(modelPropertiesDataSchema.safeParse({ contextWindow: null }).success, true);
  assert.equal(
    modelPropertiesDataSchema.safeParse({ inputFormat: null, outputFormat: null }).success,
    true,
  );
  assert.equal(
    modelPropertiesDataSchema.safeParse({ inputFormat: {} }).success,
    true,
    "嵌套形状自己也是 sparse",
  );
  assert.equal(
    modelConfigDataSchema.safeParse({ properties: null }).success,
    true,
    "允许整个 properties 为 null 的是父层",
  );

  assert.equal(modelPropertiesDataSchema.safeParse(null).success, false);
});

test("属性字段边界：contextWindow 必须正整数，未知键一律拒绝", () => {
  assert.equal(
    modelPropertiesDataSchema.safeParse({ contextWindow: 1 }).success,
    true,
    "基准：下界",
  );

  const zero = modelPropertiesDataSchema.safeParse({ contextWindow: 0 });
  assert.equal(zero.success, false);
  assert.equal(rejectedPaths(zero), "contextWindow");

  assert.equal(
    modelPropertiesDataSchema.safeParse({ contextWindow: 8192.5 }).success,
    false,
    "窗口是 token 整数，不接受小数",
  );

  const unknownKey = modelPropertiesDataSchema.safeParse({ contextWindow: null, nonsense: 1 });
  assert.equal(unknownKey.success, false);
  assert.equal(rejectedPaths(unknownKey), "<root>");

  assert.equal(
    modelPropertiesDataSchema.safeParse({ inputFormat: { nonsense: true } }).success,
    false,
    "嵌套对象同样是 strict",
  );
});

test("完整属性形状：键必须齐全，缺一即拒，且不允许额外键", () => {
  assert.equal(completeModelPropertiesDataSchema.safeParse(completeProperties).success, true);

  const { inputFormat, ...withoutInputFormat } = completeProperties;
  assert.equal(completeModelInputFormatDataSchema.safeParse(inputFormat).success, true);

  const missing = completeModelPropertiesDataSchema.safeParse(withoutInputFormat);
  assert.equal(missing.success, false);
  assert.equal(rejectedPaths(missing), "inputFormat");

  assert.equal(
    completeModelPropertiesDataSchema.safeParse({ ...completeProperties, extra: 1 }).success,
    false,
  );
});

test("顶层 sparse 配置：空对象合法，enabled 也可为 null", () => {
  assert.equal(modelConfigDataSchema.safeParse({}).success, true);
  assert.equal(modelConfigDataSchema.safeParse({ enabled: true }).success, true);
  assert.equal(modelConfigDataSchema.safeParse({ enabled: null }).success, true);
  assert.equal(
    modelConfigDataSchema.safeParse({ enabled: true, properties: {}, optionSpecs: {} }).success,
    true,
  );
  assert.equal(
    modelConfigDataSchema.safeParse({ properties: null, optionSpecs: null, pricing: null }).success,
    true,
  );

  const unknownKey = modelConfigDataSchema.safeParse({ zzz: 1 });
  assert.equal(unknownKey.success, false);
  assert.equal(rejectedPaths(unknownKey), "<root>");

  const wrongType = modelConfigDataSchema.safeParse({ enabled: "true" });
  assert.equal(wrongType.success, false);
  assert.equal(rejectedPaths(wrongType), "enabled");
});

test("完整配置形状：三个键必填，价格表不在这一层", () => {
  assert.equal(completeModelConfigDataSchema.safeParse(completeConfig).success, true);

  const { optionSpecs, ...withoutOptionSpecs } = completeConfig;
  assert.equal(completeModelOptionSpecsDataSchema.safeParse(optionSpecs).success, true);

  const missing = completeModelConfigDataSchema.safeParse(withoutOptionSpecs);
  assert.equal(missing.success, false);
  assert.equal(rejectedPaths(missing), "optionSpecs");

  const withPricing = completeModelConfigDataSchema.safeParse({ ...completeConfig, pricing: {} });
  assert.equal(withPricing.success, false);
  assert.equal(
    rejectedPaths(withPricing),
    "<root>",
    "pricing 只挂在 sparse 层，完整形状里出现即为未知键",
  );
});

test("optionSpecs：两个槽位可省略为 null，map 的变量名必须与槽位一致", () => {
  assert.equal(modelOptionSpecsDataSchema.safeParse({}).success, true);
  assert.equal(
    modelOptionSpecsDataSchema.safeParse({ reasoningLevel: null, maxOutputTokens: null }).success,
    true,
  );
  assert.equal(modelOptionSpecsDataSchema.safeParse({ reasoningLevel: {} }).success, true);
  assert.equal(modelOptionSpecsDataSchema.safeParse({ nonsense: {} }).success, false);

  assert.equal(
    modelOptionSpecsDataSchema.safeParse({
      maxOutputTokens: { max: 4096, map: "{'max_tokens': maxOutputTokens}" },
    }).success,
    true,
    "基准：槽位与变量名一致",
  );
  const swapped = modelOptionSpecsDataSchema.safeParse({
    reasoningLevel: { values: ["low"], map: "{'x': maxOutputTokens}" },
  });
  assert.equal(swapped.success, false, "档位槽位里不能引用 maxOutputTokens");
  assert.equal(rejectedPaths(swapped), "reasoningLevel.map");
});

test("价格表：缺省即成本未知，0 是合法价格，越界数值被拒", () => {
  assert.equal(modelConfigDataSchema.safeParse({}).success, true, "没填价格合法：成本未知不是 0");
  assert.equal(
    modelConfigDataSchema.safeParse({
      pricing: {
        text: {
          inputPerMillionTokens: 0,
          outputPerMillionTokens: 1.5,
          cachedInputPerMillionTokens: 0.25,
        },
      },
    }).success,
    true,
  );
  assert.equal(
    modelConfigDataSchema.safeParse({ pricing: { image: { perImage: 0 } } }).success,
    true,
  );
  assert.equal(
    modelConfigDataSchema.safeParse({ pricing: { video: { perSecond: 0.1 } } }).success,
    true,
  );
  assert.equal(
    modelConfigDataSchema.safeParse({ pricing: { stt: { perMinute: 0.6 } } }).success,
    true,
  );

  const negative = modelConfigDataSchema.safeParse({ pricing: { video: { perSecond: -1 } } });
  assert.equal(negative.success, false);
  assert.equal(rejectedPaths(negative), "pricing.video.perSecond");

  const unknownCapability = modelConfigDataSchema.safeParse({ pricing: { nonsense: { x: 1 } } });
  assert.equal(unknownCapability.success, false);

  const incompleteText = modelConfigDataSchema.safeParse({
    pricing: { text: { inputPerMillionTokens: 1 } },
  });
  assert.equal(incompleteText.success, false, "文本价必须同时给出输入与输出单价");
  assert.equal(rejectedPaths(incompleteText), "pricing.text.outputPerMillionTokens");

  const speechWithoutUnit = modelConfigDataSchema.safeParse({ pricing: { stt: {} } });
  assert.equal(speechWithoutUnit.success, false);
  assert.equal(rejectedPaths(speechWithoutUnit), "pricing.stt");
});
