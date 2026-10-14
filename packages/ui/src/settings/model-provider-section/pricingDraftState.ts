import type { CapabilityPricing } from "@luan/shared/model-pricing";

/**
 * 模型价格草稿（PRD-Luan-Work.md FR-3.16 的 UI 侧，接线 FR-10 的成本账本）。
 *
 * 为什么单独成一个纯模块：价格是**每能力不同单位**的一串数字（文本按百万 token、
 * 图像按张、视频按秒、语音按分钟或千字符），校验规则又和 schema 的必填组合绑在一起
 * （文本必须同时给输入与输出价；语音至少给一种计量方式）。把这套规则写在组件里，
 * 就只能靠肉眼保证"界面允许填的"与"schema 接受的"一致——差一处就是保存时才报错。
 *
 * 草稿一律用**字符串**保存：空串表示"这一项没配"（价格缺席是合法状态，成本会记成
 * unknown 而不是 0），而不是 0 元。中间态（用户正打到一半的 `1.`）也必须能安全驻留。
 */

export const PROVIDER_MODEL_PRICE_FIELD_KEYS = [
  "text.inputPerMillionTokens",
  "text.outputPerMillionTokens",
  "text.cachedInputPerMillionTokens",
  "image.perImage",
  "video.perSecond",
  "embedding.inputPerMillionTokens",
  "tts.perMinute",
  "tts.perThousandChars",
  "stt.perMinute",
  "stt.perThousandChars",
] as const;

export type ProviderModelPriceFieldKey = (typeof PROVIDER_MODEL_PRICE_FIELD_KEYS)[number];

export type ProviderModelPricingDraft = Readonly<Record<ProviderModelPriceFieldKey, string>>;

export type ProviderModelPriceGroup = "text" | "image" | "video" | "embedding" | "tts" | "stt";

/** 分组的展示顺序：与"文本是主力，其余按媒体类型"的直觉一致。 */
export const PROVIDER_MODEL_PRICE_GROUPS: readonly {
  fields: readonly ProviderModelPriceFieldKey[];
  group: ProviderModelPriceGroup;
  /** 该组是否要求"成对填写"（文本的输入与输出价必须同时给出）。 */
  requiresPair?: boolean;
}[] = [
  {
    fields: [
      "text.inputPerMillionTokens",
      "text.outputPerMillionTokens",
      "text.cachedInputPerMillionTokens",
    ],
    group: "text",
    requiresPair: true,
  },
  { fields: ["image.perImage"], group: "image" },
  { fields: ["video.perSecond"], group: "video" },
  { fields: ["embedding.inputPerMillionTokens"], group: "embedding" },
  { fields: ["tts.perMinute", "tts.perThousandChars"], group: "tts" },
  { fields: ["stt.perMinute", "stt.perThousandChars"], group: "stt" },
];

const EMPTY_DRAFT: ProviderModelPricingDraft = Object.fromEntries(
  PROVIDER_MODEL_PRICE_FIELD_KEYS.map((key) => [key, ""]),
) as ProviderModelPricingDraft;

/** 空草稿：所有项都是"没配"。 */
export function createEmptyProviderModelPricingDraft(): ProviderModelPricingDraft {
  return { ...EMPTY_DRAFT };
}

export function createProviderModelPricingDraft(
  pricing: CapabilityPricing | null | undefined,
): ProviderModelPricingDraft {
  const priceToDraft = (value: number | undefined): string =>
    value === undefined ? "" : String(value);
  return {
    "embedding.inputPerMillionTokens": priceToDraft(pricing?.embedding?.inputPerMillionTokens),
    "image.perImage": priceToDraft(pricing?.image?.perImage),
    "stt.perMinute": priceToDraft(pricing?.stt?.perMinute),
    "stt.perThousandChars": priceToDraft(pricing?.stt?.perThousandChars),
    "text.cachedInputPerMillionTokens": priceToDraft(pricing?.text?.cachedInputPerMillionTokens),
    "text.inputPerMillionTokens": priceToDraft(pricing?.text?.inputPerMillionTokens),
    "text.outputPerMillionTokens": priceToDraft(pricing?.text?.outputPerMillionTokens),
    "tts.perMinute": priceToDraft(pricing?.tts?.perMinute),
    "tts.perThousandChars": priceToDraft(pricing?.tts?.perThousandChars),
    "video.perSecond": priceToDraft(pricing?.video?.perSecond),
  };
}

function parsePriceDraft(value: string): { ok: true; value: number | undefined } | { ok: false } {
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: undefined };
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return { ok: false };
  return { ok: true, value: parsed };
}

export type ProviderModelPricingDraftResolution =
  | { ok: true; pricing: CapabilityPricing | null }
  | { field: ProviderModelPriceFieldKey | ProviderModelPriceGroup; message: string; ok: false };

/**
 * 草稿 → `CapabilityPricing`。
 *
 * 三条判定都在这里收口，且与 `capabilityPricingDataSchema` 的必填组合一一对应：
 * 1. 数字必须是非负有限值（`-1`、`abc`、`1.2.3` 都是错，而不是被当成 0）；
 * 2. 文本价成对：只填输入价、不填输出价时 schema 会拒绝，所以在这里就先拒（错误指向缺失的那一项）；
 * 3. 语音至少一种计量：只填一半也算配置了（按分钟或按千字符都合法）。
 * 全空 → `null`：表示"这个模型不报价"，提交时把 `pricing` 字段整个移除，
 * 而不是留一个空对象（空对象在 schema 里是合法但无意义的第二种"没配"）。
 */
export function resolveProviderModelPricingDraft(
  draft: ProviderModelPricingDraft,
): ProviderModelPricingDraftResolution {
  const parsed = new Map<ProviderModelPriceFieldKey, number | undefined>();
  for (const key of PROVIDER_MODEL_PRICE_FIELD_KEYS) {
    const result = parsePriceDraft(draft[key]);
    if (!result.ok) {
      return { field: key, message: "价格必须是非负数字", ok: false };
    }
    parsed.set(key, result.value);
  }

  const textInput = parsed.get("text.inputPerMillionTokens");
  const textOutput = parsed.get("text.outputPerMillionTokens");
  const textCached = parsed.get("text.cachedInputPerMillionTokens");
  const textTouched =
    textInput !== undefined || textOutput !== undefined || textCached !== undefined;
  if (textTouched) {
    // 缓存价是可选加成项：只填它而没有基础输入价时，账单会算错，所以也要求成对。
    if (textInput === undefined) {
      return {
        field: "text.inputPerMillionTokens",
        message: "填了文本价格就必须同时给出输入价（每百万 token）",
        ok: false,
      };
    }
    if (textOutput === undefined) {
      return {
        field: "text.outputPerMillionTokens",
        message: "填了文本价格就必须同时给出输出价（每百万 token）",
        ok: false,
      };
    }
  }

  const image = parsed.get("image.perImage");
  const video = parsed.get("video.perSecond");
  const embedding = parsed.get("embedding.inputPerMillionTokens");
  const ttsMinute = parsed.get("tts.perMinute");
  const ttsChars = parsed.get("tts.perThousandChars");
  const sttMinute = parsed.get("stt.perMinute");
  const sttChars = parsed.get("stt.perThousandChars");

  const pricing: CapabilityPricing = {
    ...(textTouched
      ? {
          text: {
            inputPerMillionTokens: textInput!,
            outputPerMillionTokens: textOutput!,
            ...(textCached === undefined ? {} : { cachedInputPerMillionTokens: textCached }),
          },
        }
      : {}),
    ...(image === undefined ? {} : { image: { perImage: image } }),
    ...(video === undefined ? {} : { video: { perSecond: video } }),
    ...(embedding === undefined ? {} : { embedding: { inputPerMillionTokens: embedding } }),
    ...(ttsMinute === undefined && ttsChars === undefined
      ? {}
      : {
          tts: {
            ...(ttsMinute === undefined ? {} : { perMinute: ttsMinute }),
            ...(ttsChars === undefined ? {} : { perThousandChars: ttsChars }),
          },
        }),
    ...(sttMinute === undefined && sttChars === undefined
      ? {}
      : {
          stt: {
            ...(sttMinute === undefined ? {} : { perMinute: sttMinute }),
            ...(sttChars === undefined ? {} : { perThousandChars: sttChars }),
          },
        }),
  };

  return Object.keys(pricing).length === 0 ? { ok: true, pricing: null } : { ok: true, pricing };
}
