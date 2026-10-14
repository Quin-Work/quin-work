import { z } from "zod";

/**
 * 按能力分列的价格表（PRD-Luan-Work.md FR-3.16 / FR-10）。
 *
 * 「文本按 token、图像按张、视频按秒、语音按时长/字符」——计量单位**逐能力不同**，
 * 所以价格不是一个数字，而是一张按能力分列的表。把不同单位的数字塞进同一个字段，
 * 得到的只能是"看起来有成本、实际上算错"的结果。
 *
 * 币种不在这里：自托管部署用什么货币、要不要换算，是部署方的事；这里只做数字与单位。
 * **没有价格时成本是"未知"，不是 0**（见 `packages/provider` 的 `computeCapabilityCost`）：
 * 代码里此前到处写 `cost: 0`，那是在用"免费"表达"没算过"，两者对用户的意义完全相反。
 *
 * schema 放在 shared 而不是 provider：模型配置的**数据合同**在 shared（`model-config.ts`），
 * 而 provider 依赖它。放错层会让 shared 反过来依赖 provider。
 */

const nonNegativeAmount = z.number().finite().nonnegative();

export const capabilityTextPriceSchema = z
  .object({
    /** 每百万输入 token 的价格。 */
    inputPerMillionTokens: nonNegativeAmount,
    outputPerMillionTokens: nonNegativeAmount,
    /** 命中缓存（如 prompt caching）的输入价格；缺省时按普通输入价计。 */
    cachedInputPerMillionTokens: nonNegativeAmount.optional(),
  })
  .strict();

export const capabilityImagePriceSchema = z.object({ perImage: nonNegativeAmount }).strict();
export const capabilityVideoPriceSchema = z.object({ perSecond: nonNegativeAmount }).strict();
export const capabilitySpeechPriceSchema = z
  .object({
    /** 按分钟计费（STT/TTS 常见）。 */
    perMinute: nonNegativeAmount.optional(),
    /** 按千字符计费（TTS 常见，与按分钟二选一或并存）。 */
    perThousandChars: nonNegativeAmount.optional(),
  })
  .strict()
  .refine(
    (value) => value.perMinute !== undefined || value.perThousandChars !== undefined,
    "语音价格至少要给出一种计量方式（按分钟或按千字符）",
  );
export const capabilityEmbeddingPriceSchema = z
  .object({ inputPerMillionTokens: nonNegativeAmount })
  .strict();

/** 价格表：每个能力各自可缺省（"这个 provider 不提供该能力"或"还没填价"）。 */
export const capabilityPricingDataSchema = z
  .object({
    text: capabilityTextPriceSchema.optional(),
    image: capabilityImagePriceSchema.optional(),
    video: capabilityVideoPriceSchema.optional(),
    embedding: capabilityEmbeddingPriceSchema.optional(),
    stt: capabilitySpeechPriceSchema.optional(),
    tts: capabilitySpeechPriceSchema.optional(),
  })
  .strict();
export type CapabilityPricing = z.infer<typeof capabilityPricingDataSchema>;

/**
 * 用量：按能力给各自的计量值。未提供的那几项视为"这次没用"。
 *
 * 它与价格表同处一层：`computeCapabilityCost`（provider 包）只做算术，
 * 而"一次调用用了多少"是跨层共享的**事实**，不该由某个包自己定义一份。
 */
export interface CapabilityUsage {
  cachedInputTokens?: number | undefined;
  chars?: number | undefined;
  images?: number | undefined;
  inputTokens?: number | undefined;
  minutes?: number | undefined;
  outputTokens?: number | undefined;
  seconds?: number | undefined;
}

/**
 * 文本成本的分项计算（PRD-Luan-Work.md FR-10.3）。
 *
 * **放在 shared 而不是 provider**：运行时要按输入/输出/缓存分列写入账本（`model_usage` 的
 * `cost_input` / `cost_output` / `cost_cache_*`），而运行时（`@luan/core`）不依赖 `@luan/provider`。
 * 算术只有一份实现：provider 的 `computeCapabilityCost` 也调这里，避免"两处各算一遍、
 * 差一点点没人发现"。
 *
 * 两条口径：
 * - **命中缓存的输入按缓存价算，其余输入按普通输入价**（`billedInputTokens` 先减去缓存命中，
 *   否则缓存部分会被收两次费）；
 * - **没有价格返回 `undefined`**，不返回 0：0 是"免费"，`undefined` 是"不知道"（FR-10.10）。
 */
export interface TextCostParts {
  readonly input: number;
  readonly output: number;
  readonly cacheRead: number;
  readonly cacheWrite: number;
  readonly total: number;
}

export function computeTextCostParts(
  price: NonNullable<CapabilityPricing["text"]>,
  usage: Pick<CapabilityUsage, "cachedInputTokens" | "inputTokens" | "outputTokens"> & {
    cacheCreationInputTokens?: number | undefined;
  },
): TextCostParts {
  const cachedTokens = Math.max(0, usage.cachedInputTokens ?? 0);
  const cacheWriteTokens = Math.max(0, usage.cacheCreationInputTokens ?? 0);
  const totalInputTokens = Math.max(0, usage.inputTokens ?? 0);
  // 命中缓存的 token 数不该再从普通输入里收一遍费；写入缓存的 token 同理单独按缓存写价。
  const billedInputTokens = Math.max(0, totalInputTokens - cachedTokens - cacheWriteTokens);
  const cachedRate = price.cachedInputPerMillionTokens ?? price.inputPerMillionTokens;

  const input = billedInputTokens * price.inputPerMillionTokens;
  const output = (usage.outputTokens ?? 0) * price.outputPerMillionTokens;
  const cacheRead = cachedTokens * cachedRate;
  const cacheWrite = cacheWriteTokens * cachedRate;
  return {
    cacheRead: cacheRead / 1_000_000,
    cacheWrite: cacheWrite / 1_000_000,
    input: input / 1_000_000,
    output: output / 1_000_000,
    total: (input + output + cacheRead + cacheWrite) / 1_000_000,
  };
}
