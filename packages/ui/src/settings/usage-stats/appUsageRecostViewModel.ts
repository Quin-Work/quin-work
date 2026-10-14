import type { AppUsageCostRecostResult } from "@quin/shared";

/**
 * "重新计算历史成本"的展示口径（PRD-Quin-Work.md FR-10.4）。
 *
 * 抽成纯函数的原因与其它 *ViewModel 一样：**哪一个状态该显示哪一句话**是产品判断
 * （比如"没有要改的行"必须说成结论、而不是继续让人点确认），
 * 只能靠测试钉，不能靠在界面上点。
 *
 * 与 CLI（`quin usage recost`）共用同一套四分类计数：
 * `updated` 是待写/已写的行数，其余三个分别解释"为什么没动"。
 */

export type AppUsageRecostUiState =
  | { kind: "idle" }
  | { kind: "planning" }
  | { kind: "plan"; result: AppUsageCostRecostResult }
  | { kind: "applying"; result: AppUsageCostRecostResult }
  | { kind: "applied"; result: AppUsageCostRecostResult }
  | { kind: "failed"; message: string };

/** 只依赖"取一条文本"的能力，便于测试；组件传 intl.formatMessage 即可。 */
export type RecostMessageFormatter = (
  descriptor: { id: string },
  values?: Record<string, number | string>,
) => string;

export function describeRecostState(
  state: AppUsageRecostUiState,
  format: RecostMessageFormatter,
): string | null {
  switch (state.kind) {
    case "plan":
      return format(
        { id: "settings.usage.textCost.recost.plan" },
        {
          count: state.result.updated,
          noPricing: state.result.skippedNoPricing,
          noUsage: state.result.skippedNoUsage,
          unchanged: state.result.unchanged,
        },
      );
    case "applied": {
      // 没有改动：这是结论，不是"待确认"。虚报一次"已更新 0 行"会让人怀疑按钮没生效。
      if (state.result.updated === 0) {
        return format({ id: "settings.usage.textCost.recost.nothing" });
      }
      const applied = format(
        { id: "settings.usage.textCost.recost.applied" },
        { count: state.result.updated },
      );
      // "N 行没价格"要单独说：否则用户会把"只更新了一部分"读成重算坏了。
      const unpriced =
        state.result.skippedNoPricing > 0
          ? format(
              { id: "settings.usage.textCost.recost.unpriced" },
              { count: state.result.skippedNoPricing },
            )
          : null;
      return unpriced === null ? applied : `${applied} ${unpriced}`;
    }
    case "failed":
      return format({ id: "settings.usage.textCost.recost.failed" }, { message: state.message });
    case "idle":
    case "planning":
    case "applying":
      return null;
  }
}
