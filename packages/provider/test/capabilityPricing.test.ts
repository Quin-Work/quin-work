import assert from "node:assert/strict";
import test from "node:test";
import { computeCapabilityCost } from "../src/config/pricing.js";
import { ModelConfig } from "../src/config/model-config.js";
import { capabilityPricingDataSchema } from "@luan/shared/model-pricing";

/**
 * 按能力分列的价格与成本（PRD-Luan-Work.md FR-3.16 / FR-10）。
 *
 * 最重要的一条不是算术，而是**"未知 ≠ 0"**：代码里此前到处写 `cost: 0`，
 * 那是在用"免费"表达"没算过"。界面上这两者必须分开——一个是好消息，一个是没钱也没数。
 */

test("文本按百万 token 计，缓存命中走缓存价", () => {
  const pricing = capabilityPricingDataSchema.parse({
    text: {
      cachedInputPerMillionTokens: 1,
      inputPerMillionTokens: 10,
      outputPerMillionTokens: 30,
    },
  });

  const result = computeCapabilityCost({
    capability: "text",
    pricing,
    usage: { cachedInputTokens: 500_000, inputTokens: 1_000_000, outputTokens: 1_000_000 },
  });

  assert.equal(result.ok, true);
  // 计费输入 500k × 10 + 缓存 500k × 1 + 输出 1M × 30 = 5 + 0.5 + 30
  assert.equal(result.ok === true ? result.cost : -1, 35.5);
  assert.equal(result.ok === true ? result.unit : "", "tokens");
});

test("图像按张、视频按秒：单位不同，各自算各自的", () => {
  const pricing = capabilityPricingDataSchema.parse({
    image: { perImage: 0.04 },
    video: { perSecond: 0.12 },
  });

  assert.deepEqual(computeCapabilityCost({ capability: "image", pricing, usage: { images: 3 } }), {
    capability: "image",
    cost: 0.12,
    ok: true,
    unit: "image",
  });
  assert.deepEqual(
    computeCapabilityCost({ capability: "video", pricing, usage: { seconds: 10 } }),
    { capability: "video", cost: 1.2, ok: true, unit: "second" },
  );
});

test("语音按分钟与按千字符都支持，两种用量都给时相加", () => {
  const pricing = capabilityPricingDataSchema.parse({
    stt: { perMinute: 0.006 },
    tts: { perMinute: 0.015, perThousandChars: 0.03 },
  });

  assert.deepEqual(computeCapabilityCost({ capability: "stt", pricing, usage: { minutes: 2.5 } }), {
    capability: "stt",
    cost: 0.015,
    ok: true,
    unit: "minute",
  });
  assert.deepEqual(
    computeCapabilityCost({
      capability: "tts",
      pricing,
      usage: { chars: 2_000, minutes: 1 },
    }),
    // 1 分钟 × 0.015 + 2 千字符 × 0.03
    { capability: "tts", cost: 0.075, ok: true, unit: "minute" },
  );
});

test("没有价格时是 missing-price，而不是 0 元", () => {
  const pricing = capabilityPricingDataSchema.parse({
    text: { inputPerMillionTokens: 1, outputPerMillionTokens: 1 },
  });

  assert.deepEqual(
    computeCapabilityCost({ capability: "image", pricing, usage: { images: 5 } }),
    { ok: false, reason: "missing-price" },
    "图像没配价格：成本未知",
  );
  assert.deepEqual(
    computeCapabilityCost({ capability: "text", pricing: null, usage: { inputTokens: 10 } }),
    { ok: false, reason: "missing-price" },
  );
});

test("有价格但没有用量：missing-usage（不是 0 元，也不是错误）", () => {
  const pricing = capabilityPricingDataSchema.parse({ image: { perImage: 0.04 } });
  assert.deepEqual(computeCapabilityCost({ capability: "image", pricing, usage: {} }), {
    ok: false,
    reason: "missing-usage",
  });
});

test("价格表进了模型配置：toJSON 往返保留，overlay 能改", () => {
  const pricing = capabilityPricingDataSchema.parse({ image: { perImage: 0.04 } });
  const config = ModelConfig.fromData({ enabled: true, pricing });
  assert.deepEqual(config.toJSON().pricing, pricing);

  const overlaid = config.overlay(ModelConfig.fromData({ pricing: { video: { perSecond: 0.2 } } }));
  assert.deepEqual(overlaid.toJSON().pricing, { video: { perSecond: 0.2 } }, "overlay 覆盖整张表");

  const untouched = config.overlay(ModelConfig.fromData({}));
  assert.deepEqual(untouched.toJSON().pricing, pricing, "未提供则继承");
});

test("schema：语音价格至少要有一种计量方式", () => {
  assert.equal(capabilityPricingDataSchema.safeParse({ stt: {} }).success, false);
  assert.equal(capabilityPricingDataSchema.safeParse({ stt: { perMinute: 0.006 } }).success, true);
  assert.equal(capabilityPricingDataSchema.safeParse({ image: { perImage: -1 } }).success, false);
});
