import { z } from "zod";

/**
 * 路由策略（PRD-Luan-Work.md FR-10.7，与 FR-10.9 的默认策略并列）。
 *
 * - `local-first`（**默认**）：本地优先，组内保持用户顺序 —— FR-10.9 的"默认走本地"；
 * - `cheapest`：按该能力的**单价**升序。**没有价格的排在有价者之后**：未知不是便宜；
 * - `fastest`：按该能力上**实测耗时**的中位数升序。样本不足（默认 < 3 次成功）视为未知，
 *   同样排在已知之后 —— 未知也不是快；
 * - `fixed`：完全按用户配置的顺序，不做任何重排（用户自己排好了就听他的）。
 *
 * `fastest` 的延迟事实来自 `@luan/provider` 的能力延迟账本：只记成功、取中位数、
 * 进程内滚动。冷启动没有样本时它等价于 `local-first`（未知全部排在后面，退回用户顺序），
 * 这是刻意的——宁可暂时不优，也不要让一次抖动决定用户的默认 provider。
 *
 * schema 放 shared 而不是 provider：设置项（AppSettings / agent 配置）与路由实现
 * 要共用同一份取值，两处各写一遍字符串迟早漂移。
 */
export const CAPABILITY_ROUTING_STRATEGIES = [
  "local-first",
  "cheapest",
  "fastest",
  "fixed",
] as const;
export type CapabilityRoutingStrategy = (typeof CAPABILITY_ROUTING_STRATEGIES)[number];

export const capabilityRoutingStrategySchema = z.enum(CAPABILITY_ROUTING_STRATEGIES);

/** 路由设置（当前只有策略；将来加"每能力的显式默认"也放这里）。 */
export const usageRoutingSettingsSchema = z
  .object({ strategy: capabilityRoutingStrategySchema })
  .strict();
export type UsageRoutingSettings = z.infer<typeof usageRoutingSettingsSchema>;
