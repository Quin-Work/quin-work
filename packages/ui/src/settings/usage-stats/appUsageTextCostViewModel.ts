import type { AppUsageModelUsage } from "@quin/shared";
// 相对路径而不是 "@/"：这个模块要被 node:test 直接导入（别名在测试运行器里解析不了）。
import { formatCostNumber } from "./appUsageMediaCostViewModel.js";

/**
 * 文本成本的视图模型（PRD-Quin-Work.md FR-10.5）。
 *
 * 与媒体成本那份（`appUsageMediaCostViewModel`）共用同一套口径，只多一件事：
 * **文本成本按模型成行**——用户真正会问的是"钱花在哪个模型上"，
 * 只给一个总额等于让他自己去猜。
 *
 * 三条：
 * 1. **未计算 ≠ 0**：`costTotal` 为 null 时行里要显示"未计算"，而不是 0.00；
 * 2. **未计价的次数要能看见**：某模型里有 N 次调用没算出价，界面必须说出来，
 *    否则用户会把"已算出的那部分"当成全部；
 * 3. **金额 6 位以内小数**：便宜模型的单次成本常在 0.0001 量级，两位小数会全变成 0.00。
 */

export interface TextCostRowView {
  modelId: string | null;
  /** 已本地化的金额；`null` 表示这个模型一次都没算出成本。 */
  costText: string | null;
  costAmount: number | null;
  costUnknownCount: number;
  requestCount: number;
}

export function buildTextCostRows(
  models: readonly AppUsageModelUsage[],
  locale: string,
): TextCostRowView[] {
  return (
    models
      .map((model) => ({
        costAmount: model.costTotal ?? null,
        costText: model.costTotal == null ? null : formatCostNumber(locale, model.costTotal),
        costUnknownCount: model.costUnknownCount ?? 0,
        modelId: model.modelId,
        requestCount: model.requestCount,
      }))
      // 金额高的在前；都没算出来的排在后面（用请求数兜底排序，避免顺序随机）。
      .sort((left, right) => {
        const leftAmount = left.costAmount ?? -1;
        const rightAmount = right.costAmount ?? -1;
        return rightAmount - leftAmount || right.requestCount - left.requestCount;
      })
  );
}

/** 有金额或有未计价调用时这一节才值得显示（一条用量都没有时不占位）。 */
export function hasTextCostContent(input: {
  modelCostTotal: number | null | undefined;
  modelCostUnknownCount: number | undefined;
  models: readonly AppUsageModelUsage[];
}): boolean {
  if (input.modelCostTotal != null) return true;
  if ((input.modelCostUnknownCount ?? 0) > 0) return true;
  return input.models.some((model) => (model.costUnknownCount ?? 0) > 0);
}
