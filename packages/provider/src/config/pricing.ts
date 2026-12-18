import { computeTextCostParts } from "@quin/shared/model-pricing";
import type { CapabilityPricing, CapabilityUsage } from "@quin/shared/model-pricing";
import type { ProviderCapability } from "./provider-data-schema.js";

/**
 * 按能力算成本（PRD-Quin-Work.md FR-3.16 / FR-10）。
 *
 * 价格表的**数据合同**在 `@quin/shared/model-pricing`（模型配置在 shared）；这里只放计算。
 */

export type { CapabilityPricing, CapabilityUsage } from "@quin/shared/model-pricing";

export type CapabilityCostResult =
  | { capability: ProviderCapability; cost: number; ok: true; unit: string }
  | { ok: false; reason: "missing-price" | "missing-usage" };

function textCost(price: NonNullable<CapabilityPricing["text"]>, usage: CapabilityUsage): number {
  // 分项算术在 `@quin/shared/model-pricing`（运行时按分列写账本，需要同一份实现）。
  return computeTextCostParts(price, usage).total;
}

/**
 * 按能力算一次用量的成本。
 *
 * 返回值刻意用**判别联合**而不是 `number`：`{ ok: false, reason: "missing-price" }`
 * 与 `cost: 0` 是两件事——前者该在界面上显示"未配置价格/未知"，
 * 后者才是真的免费。把两者混起来是这类功能最常见、也最难发现的错误。
 */
export function computeCapabilityCost(input: {
  capability: ProviderCapability;
  pricing: CapabilityPricing | null | undefined;
  usage: CapabilityUsage;
}): CapabilityCostResult {
  const { capability, pricing, usage } = input;
  if (!pricing) return { ok: false, reason: "missing-price" };

  switch (capability) {
    case "text": {
      const price = pricing.text;
      if (!price) return { ok: false, reason: "missing-price" };
      if (usage.inputTokens === undefined && usage.outputTokens === undefined) {
        return { ok: false, reason: "missing-usage" };
      }
      return { capability, cost: textCost(price, usage), ok: true, unit: "tokens" };
    }
    case "image": {
      const price = pricing.image;
      if (!price) return { ok: false, reason: "missing-price" };
      if (usage.images === undefined) return { ok: false, reason: "missing-usage" };
      return { capability, cost: usage.images * price.perImage, ok: true, unit: "image" };
    }
    case "video": {
      const price = pricing.video;
      if (!price) return { ok: false, reason: "missing-price" };
      if (usage.seconds === undefined) return { ok: false, reason: "missing-usage" };
      return { capability, cost: usage.seconds * price.perSecond, ok: true, unit: "second" };
    }
    case "embedding": {
      const price = pricing.embedding;
      if (!price) return { ok: false, reason: "missing-price" };
      if (usage.inputTokens === undefined) return { ok: false, reason: "missing-usage" };
      return {
        capability,
        cost: (usage.inputTokens * price.inputPerMillionTokens) / 1_000_000,
        ok: true,
        unit: "tokens",
      };
    }
    case "stt":
    case "tts": {
      const price = pricing[capability];
      if (!price) return { ok: false, reason: "missing-price" };
      const byMinute =
        price.perMinute !== undefined && usage.minutes !== undefined
          ? usage.minutes * price.perMinute
          : undefined;
      const byChars =
        price.perThousandChars !== undefined && usage.chars !== undefined
          ? (usage.chars / 1_000) * price.perThousandChars
          : undefined;
      // 两种计量都配了时**相加**：调用方给的是两种独立用量（例如 TTS 既按分钟又按字符计价）。
      if (byMinute === undefined && byChars === undefined) {
        return { ok: false, reason: "missing-usage" };
      }
      return {
        capability,
        cost: (byMinute ?? 0) + (byChars ?? 0),
        ok: true,
        unit: byMinute !== undefined ? "minute" : "thousand-chars",
      };
    }
    case "ocr":
      // OCR 目前没有独立价格表（多走通用视觉/文本模型或本地引擎），按缺价处理。
      return { ok: false, reason: "missing-price" };
    default: {
      // 穷尽性检查：新增能力时这里会编译报错，而不是静默返回"未知"。
      const exhaustive: never = capability;
      return exhaustive;
    }
  }
}

/**
 * 该能力在价格表里的**单价**（PRD-Quin-Work.md FR-10.7 的"最便宜"要一个可比的数）。
 *
 * 为什么是"单价"而不是"某次调用的总价"：路由要在**没有请求**的时候就排序，
 * 而总价依赖这次用了多少。同一能力内单位相同（文本按 token、图像按张、视频按秒、
 * 语音按分钟/千字符），所以单价可比；跨能力不可比——那正是能力链各排各的原因。
 *
 * 返回 `undefined` = 这个能力没配价（未知）。**不是 0**：未知不等于免费。
 * 语音同时配了按分钟与按千字符时，用**每分钟**价作为可比数（两种计价无法换算，
 * 取其一并在注释里写清楚，比编一个混合数诚实）。
 */
export function capabilityUnitPrice(
  capability: ProviderCapability,
  pricing: CapabilityPricing | null | undefined,
): number | undefined {
  if (!pricing) return undefined;
  switch (capability) {
    case "text":
      // 文本用输入价：输出价与缓存价因模型而异，输入价是与"贵不贵"最相关的单一名次。
      return pricing.text?.inputPerMillionTokens;
    case "image":
      return pricing.image?.perImage;
    case "video":
      return pricing.video?.perSecond;
    case "embedding":
      return pricing.embedding?.inputPerMillionTokens;
    case "stt":
      return pricing.stt?.perMinute ?? pricing.stt?.perThousandChars;
    case "tts":
      return pricing.tts?.perMinute ?? pricing.tts?.perThousandChars;
    case "ocr":
      return undefined;
    default: {
      const exhaustive: never = capability;
      return exhaustive;
    }
  }
}
