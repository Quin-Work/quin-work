import assert from "node:assert/strict";
import test from "node:test";
import {
  BUILTIN_PRICING,
  BUILTIN_PRICING_AS_OF,
  builtinPricingEntryFor,
  builtinPricingFor,
  resolveEffectivePricing,
} from "../src/config/builtin-pricing.js";

/**
 * 内置参考价（PRD-Luan-Work.md FR-10 的成本追踪）。
 *
 * 这一层的价值全在"**数字对不对**"与"**该不该命中**"：
 *   - 数字写错了，报表会给出一个看起来很确定的错数（比"未知"更糟）；
 *   - 匹配写宽了，别家代理转发的同名模型会被按这家的价算；
 *   - 匹配写窄了，默认供应商的成本永远是"未知"。
 */

test("每个条目都带 source 与 asOf（没有出处的数字不许进表）", () => {
  for (const entry of BUILTIN_PRICING) {
    assert.match(entry.asOf, /^\d{4}-\d{2}-\d{2}$/u, `asOf 形状不对：${entry.asOf}`);
    assert.match(entry.source, /^https:\/\//u, `source 必须是 https 出处：${entry.source}`);
    assert.ok(entry.providerFamilies.length > 0);
    assert.ok(entry.modelPatterns.length > 0);
    assert.ok(entry.pricing.text, "目前只有文本轴的价格");
  }
});

test("表格整体带核对日期，且条目日期与它一致（一处替换，避免逐条漂移）", () => {
  assert.match(BUILTIN_PRICING_AS_OF, /^\d{4}-\d{2}-\d{2}$/u);
  for (const entry of BUILTIN_PRICING) assert.equal(entry.asOf, BUILTIN_PRICING_AS_OF);
});

test("DeepSeek：数字与官方页核对结果一致（峰时价 / USD per 1M）", () => {
  // 这几个数字来自官方定价页（见条目的 source）。它们是**回归钉子**：
  // 有人"顺手改一下"数字时，至少要在测试里说清改的依据。
  const flash = builtinPricingFor({ modelId: "deepseek-flash", providerId: "deepseek" });
  assert.deepEqual(flash, {
    text: {
      cachedInputPerMillionTokens: 0.006,
      inputPerMillionTokens: 0.3,
      outputPerMillionTokens: 1.2,
    },
  });

  const pro = builtinPricingFor({ modelId: "deepseek-v4-pro", providerId: "deepseek" });
  assert.deepEqual(pro, {
    text: {
      cachedInputPerMillionTokens: 0.044,
      inputPerMillionTokens: 1.32,
      outputPerMillionTokens: 3.96,
    },
  });

  // 旧名仍被官方接受并按其对应模型的价计费，所以也要命中。
  assert.deepEqual(
    builtinPricingFor({ modelId: "deepseek-v4-flash-vision-exp", providerId: "deepseek" }),
    flash,
  );
});

test("供应商也要对上：别家代理转发的同名模型不按这家的价算", () => {
  assert.equal(builtinPricingFor({ modelId: "deepseek-flash", providerId: "openrouter" }), undefined);
  assert.equal(
    builtinPricingFor({ modelId: "deepseek-flash", providerId: "my-deepseek-mirror" })?.text
      ?.inputPerMillionTokens,
    0.3,
    "供应商 id 里含 deepseek 家族的镜像仍应命中（这是刻意的宽匹配）",
  );
});

test("未知模型返回 undefined（未知不是 0——报表要能把两者分开）", () => {
  assert.equal(builtinPricingFor({ modelId: "some-unknown-model", providerId: "deepseek" }), undefined);
  assert.equal(builtinPricingFor({ modelId: "kimi-k3", providerId: "moonshot" }), undefined);
  assert.equal(builtinPricingFor({ modelId: "claude-opus-4-1", providerId: "anthropic" }), undefined);
});

test("诊断面：能拿到出处与核对日期（只给数字会让人无法判断时效）", () => {
  const entry = builtinPricingEntryFor({ modelId: "deepseek-flash", providerId: "deepseek" });
  assert.ok(entry);
  assert.match(entry.source, /api-docs\.deepseek\.com/u);
  assert.equal(entry.asOf, BUILTIN_PRICING_AS_OF);
  assert.match(entry.note ?? "", /峰时/u, "峰时口径必须写出来，否则用户会以为数字偏高是 bug");
});

/**
 * 优先级契约：**用户配置 > 内置参考价 > 未知**。
 *
 * 这条如果反了（内置价盖掉用户填的价），症状是"我明明填了价、报表却按参考价算"——
 * 用户只能靠对数字心生怀疑才能发现。
 */
test("优先级：配置的价永远优先于内置价", () => {
  const configured = { text: { inputPerMillionTokens: 99, outputPerMillionTokens: 99 } };
  const resolved = resolveEffectivePricing({
    configured,
    modelId: "deepseek-flash",
    providerId: "deepseek",
  });
  assert.equal(resolved?.source, "configured");
  assert.deepEqual(resolved?.pricing, configured, "配置的价不能被内置价替换");
});

test("优先级：没配置时用内置价，并把出处带出来（供日志/诊断）", () => {
  const resolved = resolveEffectivePricing({
    configured: undefined,
    modelId: "deepseek-flash",
    providerId: "deepseek",
  });
  assert.equal(resolved?.source, "builtin");
  assert.equal(resolved?.source === "builtin" ? resolved.entry.asOf : "", BUILTIN_PRICING_AS_OF);
});

test("优先级：既没配置也没内置 → undefined（未知，不是 0）", () => {
  assert.equal(
    resolveEffectivePricing({ configured: undefined, modelId: "unknown", providerId: "deepseek" }),
    undefined,
  );
});

test("优先级：`null` 与 `undefined` 一样视为未配置（配置结构里 null 表示显式清空）", () => {
  const resolved = resolveEffectivePricing({
    configured: null,
    modelId: "deepseek-flash",
    providerId: "deepseek",
  });
  assert.equal(resolved?.source, "builtin");
});
