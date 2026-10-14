import assert from "node:assert/strict";
import test from "node:test";
import {
  clearManualModelConfig,
  extractManualModelConfig,
} from "../src/config/manual-model-config.js";

/**
 * 价格进"个人手动配置"白名单（PRD-Quin-Work.md FR-3.16）。
 *
 * 手动配置只冻结**产品明确开放**的叶子，其余字段一律被 `extractManualModelConfig` 丢掉。
 * 这条规则的好处是"用户乱填的字段不会进持久层"，代价是**新开放的字段必须显式加进白名单**——
 * 漏加的表现是"界面填了价、保存后不见了"，而且不会报错。所以这里钉住两件事：
 * 价格能被提取、也能被清除。
 */

test("extractManualModelConfig 保留价格（按能力分列的四种计量）", () => {
  const extracted = extractManualModelConfig({
    enabled: true,
    optionSpecs: {
      maxOutputTokens: { max: 8192 },
      reasoningLevel: { map: '{"reasoning_effort": reasoningLevel}', values: ["low", "high"] },
    },
    pricing: {
      image: { perImage: 0.04 },
      stt: { perMinute: 0.006 },
      text: { inputPerMillionTokens: 1, outputPerMillionTokens: 2 },
      video: { perSecond: 0.1 },
    },
    properties: {
      contextWindow: 128000,
      inputFormat: {
        supportsImage: false,
        supportsPdf: false,
        supportsText: true,
        supportsVideo: false,
      },
      supportsJsonSchemaOutput: true,
      supportsMidConversationSystem: false,
      supportsNativeWebSearch: false,
      // 系统字段：不在白名单里，必须被丢掉（否则会污染个人配置）。
      requiresMfjsToolSchema: true,
    },
  });

  assert.deepEqual(extracted.pricing, {
    image: { perImage: 0.04 },
    stt: { perMinute: 0.006 },
    text: { inputPerMillionTokens: 1, outputPerMillionTokens: 2 },
    video: { perSecond: 0.1 },
  });
  assert.equal(
    Object.hasOwn(extracted.properties ?? {}, "requiresMfjsToolSchema"),
    false,
    "系统字段不该因为这次改动溜进个人配置",
  );
});

test("clearManualModelConfig 连价格一起清掉（恢复推荐配置时不留残影）", () => {
  const cleared = clearManualModelConfig({
    enabled: true,
    pricing: { text: { inputPerMillionTokens: 1, outputPerMillionTokens: 2 } },
  } as never);

  assert.equal(Object.hasOwn(cleared, "pricing"), false);
  assert.equal(cleared.enabled, true, "enabled 由模型列表行单独管理，恢复推荐不应动它");
});
