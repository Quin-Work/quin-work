/**
 * 内置参考价（PRD-Quin-Work.md FR-10 的成本追踪）。
 *
 * 为什么需要它：成本账本的价格来自模型配置（用户填的），而**没人会去手填价**，
 * 于是报表里永远只有"未知"。给一份内置参考价，成本开箱就有数；用户填的价仍然优先。
 *
 * 三条口径（都是"宁可少写，也不编"）：
 *
 * 1. **只收录核对过官方定价页的条目**，每条都带 `source` 与 `asOf`。
 *    查不到官方页就不写——把猜来的数字写进产品，比留空更糟（用户会拿它做决策）。
 * 2. **只作为兜底**：用户配置的价、以及内置目录（远程 catalog）里的价都优先于这里。
 * 3. **币种是 USD**（按官方页面的原始币种），而 `CapabilityPricing` 刻意没有币种字段
 *    （见 `@quin/shared/model-pricing` 的说明：部署方用什么货币是部署方的事）。
 *    所以币种写在 `source` 里，界面沿用既有口径——不在这里发明第二套币种语义。
 *
 * **已知不精确之处（写在条目里，不藏）**：
 * - DeepSeek 现行价分**峰谷**（谷时是峰时的一半）。账本没有时段维度，这里记**峰时价**——
 *   也就是"最多这么多"，宁高不低：算少了会让用户以为预算够用。
 * - 缓存写入（cache write）在本仓库的价格表里没有独立字段，按普通输入价计。
 */

import type { CapabilityPricing } from "@quin/shared/model-pricing";

/** 这份内置价的核对日期（与每条 `asOf` 一致，便于一处替换）。 */
export const BUILTIN_PRICING_AS_OF = "2026-09-23";

export interface BuiltinPriceEntry {
  /** 核对日期（`YYYY-MM-DD`）。 */
  readonly asOf: string;
  /** 供应商家族：命中其中任一子串才算这家（避免把同名模型算到别家头上）。 */
  readonly providerFamilies: readonly string[];
  /** 模型 id 匹配（按 `RegExp.test`，一个个试；命中第一个即用）。 */
  readonly modelPatterns: readonly RegExp[];
  readonly note?: string | undefined;
  readonly pricing: CapabilityPricing;
  /** 官方定价页（币种也写在这里）。 */
  readonly source: string;
}

/**
 * 内置参考价表。
 *
 * 目前只有 DeepSeek：它是首次接入的默认供应商，且官方定价页可达、已核对。
 * 其它供应商（Anthropic 的页面在本机区域不可达、Moonshot 的数字未渲染）**留空**——
 * 补录时照着同一个形状加，并填 `source` 与 `asOf`。
 */
export const BUILTIN_PRICING: readonly BuiltinPriceEntry[] = [
  {
    asOf: BUILTIN_PRICING_AS_OF,
    modelPatterns: [/^deepseek-flash$/u, /^deepseek-v4-flash/u],
    note:
      "峰时价（谷时约为一半；账本没有时段维度，故取上界）。缓存写入按普通输入价计。",
    pricing: {
      text: {
        cachedInputPerMillionTokens: 0.006,
        inputPerMillionTokens: 0.3,
        outputPerMillionTokens: 1.2,
      },
    },
    providerFamilies: ["deepseek"],
    source: "https://api-docs.deepseek.com/quick_start/pricing （USD / 1M tokens，2026-09 核对）",
  },
  {
    asOf: BUILTIN_PRICING_AS_OF,
    modelPatterns: [/^deepseek-v4-pro/u],
    note: "峰时价（谷时约为一半）。缓存写入按普通输入价计。",
    pricing: {
      text: {
        cachedInputPerMillionTokens: 0.044,
        inputPerMillionTokens: 1.32,
        outputPerMillionTokens: 3.96,
      },
    },
    providerFamilies: ["deepseek"],
    source: "https://api-docs.deepseek.com/quick_start/pricing （USD / 1M tokens，2026-09 核对）",
  },
];

export interface BuiltinPricingQuery {
  readonly modelId: string;
  readonly providerId: string;
}

/**
 * 查内置参考价。**用户配置优先**是调用方的责任（本函数只回答"内置表里有没有"）。
 *
 * 匹配规则：先按 `providerFamilies` 认供应商，再按 `modelPatterns` 认模型；
 * 两者都命中才算——只按模型 id 匹配会把"别家代理转发过来的同名模型"也按这家的价算。
 */
export function builtinPricingFor(query: BuiltinPricingQuery): CapabilityPricing | undefined {
  const providerId = query.providerId.toLowerCase();
  for (const entry of BUILTIN_PRICING) {
    const providerMatches = entry.providerFamilies.some((family) => providerId.includes(family));
    if (!providerMatches) continue;
    if (!entry.modelPatterns.some((pattern) => pattern.test(query.modelId))) continue;
    return entry.pricing;
  }
  return undefined;
}

/** 命中的条目（诊断用：需要给人看 `source` 与 `asOf` 时用它，而不是只拿到价格数字）。 */
export function builtinPricingEntryFor(query: BuiltinPricingQuery): BuiltinPriceEntry | undefined {
  const providerId = query.providerId.toLowerCase();
  return BUILTIN_PRICING.find(
    (entry) =>
      entry.providerFamilies.some((family) => providerId.includes(family)) &&
      entry.modelPatterns.some((pattern) => pattern.test(query.modelId)),
  );
}

export type ResolvedPricing =
  | { readonly pricing: CapabilityPricing; readonly source: "configured" }
  | {
      readonly entry: BuiltinPriceEntry;
      readonly pricing: CapabilityPricing;
      readonly source: "builtin";
    };

/**
 * 优先级的**唯一实现**：用户/目录配置 > 内置参考价 > 未知（`undefined`）。
 *
 * 抽成纯函数是为了让"谁优先"这条契约可以被单测（写在调用点里就只能靠人读）：
 * 内置价只是兜底，**绝不能**盖掉用户填的价——那会让"我明明填了价、报表却按参考价算"
 * 变成一类查不出来的问题。
 */
export function resolveEffectivePricing(input: {
  readonly configured: CapabilityPricing | null | undefined;
  readonly modelId: string;
  readonly providerId: string;
}): ResolvedPricing | undefined {
  if (input.configured !== undefined && input.configured !== null) {
    return { pricing: input.configured, source: "configured" };
  }
  const entry = builtinPricingEntryFor({ modelId: input.modelId, providerId: input.providerId });
  return entry === undefined
    ? undefined
    : { entry, pricing: entry.pricing, source: "builtin" };
}
