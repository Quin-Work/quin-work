import { z } from "zod";

/**
 * 媒体用量与成本的统一形状（PRD-Quin-Work.md FR-10.12）。
 *
 * 为什么需要"单位"这一列：文本按 token、图像按张、视频按秒、语音按分钟或千字符——
 * **单位不同的数字不能相加**。把 3 张图和 3 秒视频记成两条 `quantity: 3` 再求和，
 * 得到的是没有意义的 6；所以用量记录必须自带单位，聚合时按单位分组。
 *
 * 与 `cost` 的关系：用量是"用了多少"，成本是"花了多少"，两者都可能**未知**——
 * 未知一律用**字段缺席**表达（不是 0），因为 0 是"免费"这个结论（见 FR-10 的口径）。
 */

export const MEDIA_USAGE_CAPABILITIES = [
  "embedding",
  "image",
  "stt",
  "text",
  "tts",
  "video",
] as const;
export type MediaUsageCapability = (typeof MEDIA_USAGE_CAPABILITIES)[number];

/**
 * 计费单位。`thousand-chars` 的 quantity 是**千字符数**（例如 1500 字符 → 1.5），
 * 与价格表的 `perThousandChars` 同口径——这样"用量 × 单价"不需要再做一次隐式换算。
 */
export const MEDIA_USAGE_UNITS = ["image", "second", "minute", "thousand-chars", "token"] as const;
export type MediaUsageUnit = (typeof MEDIA_USAGE_UNITS)[number];

/** 每个能力的**规范单位**：写入方不该自己挑单位，否则同一能力会出现两种记法。 */
export const MEDIA_USAGE_UNIT_BY_CAPABILITY: Readonly<
  Record<MediaUsageCapability, MediaUsageUnit>
> = {
  embedding: "token",
  image: "image",
  stt: "minute",
  text: "token",
  tts: "thousand-chars",
  video: "second",
};

export const mediaUsageSchema = z
  .object({
    capability: z.enum(MEDIA_USAGE_CAPABILITIES),
    /** 用量数值；非负有限数。 */
    quantity: z.number().finite().nonnegative(),
    unit: z.enum(MEDIA_USAGE_UNITS),
  })
  .strict();
export type MediaUsage = z.infer<typeof mediaUsageSchema>;

/**
 * 生成类工具（图像 / 视频）的降级路由标注（FR-10.8）。
 * 只在**真的发生降级**时出现在输出里，没降级时输出形状与历史逐字一致。
 */
export const mediaGenerationRoutingSchema = z
  .object({
    /** 依次尝试过的 provider 链（含最终成功的那个）。 */
    attempted: z.array(z.string().trim().min(1)),
    downgraded: z.literal(true),
    /** 实际产出结果的 provider。 */
    provider_id: z.string().trim().min(1),
  })
  .strict();
export type MediaGenerationRouting = z.infer<typeof mediaGenerationRoutingSchema>;

/**
 * 造一条用量，单位由能力决定（`unit` 只能省略，不能乱填成别的单位）。
 * 数量非法时返回 undefined：宁可记"没有用量"，也不写一个假数进账。
 */
export function createMediaUsage(
  capability: MediaUsageCapability,
  quantity: number,
): MediaUsage | undefined {
  if (!Number.isFinite(quantity) || quantity < 0) return undefined;
  return { capability, quantity, unit: MEDIA_USAGE_UNIT_BY_CAPABILITY[capability] };
}

/** 工具结果里的成本：`{ amount }` 是已知，`{ unknown: true }` 与缺席都是未知。 */
export function readToolResultCost(output: unknown): number | undefined {
  const cost = (output as { cost?: unknown } | null | undefined)?.cost;
  if (!cost || typeof cost !== "object") return undefined;
  const amount = (cost as { amount?: unknown }).amount;
  return typeof amount === "number" && Number.isFinite(amount) ? amount : undefined;
}

/** 工具结果里的用量；形状不对就是"没有用量信息"，不抛错（观测失败不该影响业务）。 */
export function readToolResultUsage(output: unknown): MediaUsage | undefined {
  const parsed = mediaUsageSchema.safeParse(
    (output as { usage?: unknown } | null | undefined)?.usage,
  );
  return parsed.success ? parsed.data : undefined;
}

/**
 * 给工具结果拼上可选的 `usage` 键：拿到用量才写，拿不到就整项缺席。
 *
 * 存在的理由：输出 schema 是 `.strict()` 的，多写一个 `usage: undefined` 会被判为非法输入；
 * 而 `{...(x ? {usage: x} : {})}` 这种写法在四个 handler 里重复三遍就该收口到一处。
 */
export function usagePatch(usage: MediaUsage | undefined): { usage?: MediaUsage } {
  return usage === undefined ? {} : { usage };
}
