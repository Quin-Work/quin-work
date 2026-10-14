import type { AppUsageMediaUsage } from "@quin/shared";

/**
 * 用量面板里"成本与媒体用量"的视图模型（PRD-Quin-Work.md FR-10.12）。
 *
 * 纯函数、显式传 locale（FR-9.6：数字格式必须跟随应用语言，不能用系统默认）。
 *
 * 三条口径会被这个文件兑现，改它之前先读这三条：
 * 1. **单位不同不能相加**——每个 (能力, 单位) 单独成行，这个模块绝不产出"总量"字段；
 * 2. **未计算 ≠ 0**——`costAmount` 为 null 与"没算出成本的行数 > 0"都要能被表达；
 * 3. **成本一律 6 位以内小数**——图像/千字符的单价常常是 0.004 这种量级，
 *    用两位小数会把它们全部显示成 0.00，看起来就像免费。
 */

export interface MediaCostRowView {
  capability: string;
  unit: string;
  /** 已本地化的用量数值（例如 `1,234`）。 */
  quantityText: string;
  /** 已本地化的金额；`null` 表示这一组一次都没算出成本。 */
  costAmount: number | null;
  /** 该组里没算出成本的调用次数（> 0 时界面必须显示出来）。 */
  costUnknownCount: number;
  callCount: number;
}

const COST_FORMAT: Intl.NumberFormatOptions = {
  maximumFractionDigits: 6,
  minimumFractionDigits: 0,
};

/** 金额/用量的本地化数字；locale 一律由调用方给出。 */
export function formatCostNumber(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, COST_FORMAT).format(value);
}

export function formatUsageQuantity(locale: string, value: number): string {
  // 千字符会出现 1.5 这种小数；token/张/秒都是整数，但同一个格式化器够用。
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(value);
}

export function buildMediaCostRows(
  media: readonly AppUsageMediaUsage[],
  locale: string,
): MediaCostRowView[] {
  return media.map((row) => ({
    callCount: row.callCount,
    capability: row.capability,
    costAmount: row.costAmount,
    costUnknownCount: row.costUnknownCount,
    quantityText: formatUsageQuantity(locale, row.quantity),
    unit: row.unit,
  }));
}

/**
 * 已计算成本的汇总；`null` 表示**一次都没算出来**（界面要显示"未计算"，不是 0）。
 * 注意这里刻意不做跨单位换算：金额本身已经按各自单价算好，可以直接相加；
 * 但**用量**（张/秒/字符）不能相加，那部分只在行里展示。
 */
export function summarizeComputedCost(input: {
  costAmount: number | null;
  costUnknownCount: number;
  locale: string;
}): { costText: string | null; unknownCount: number } {
  return {
    costText: input.costAmount === null ? null : formatCostNumber(input.locale, input.costAmount),
    unknownCount: input.costUnknownCount,
  };
}
