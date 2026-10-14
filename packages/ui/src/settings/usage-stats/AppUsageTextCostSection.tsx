import type { AppUsageModelUsage } from "@quin/shared";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  buildTextCostRows,
  hasTextCostContent,
} from "@/settings/usage-stats/appUsageTextCostViewModel.js";
import { AppUsageRecostCostButton } from "@/settings/usage-stats/AppUsageRecostCostButton.js";
import { UsageCostExportButton } from "@/settings/usage-stats/UsageCostExportButton.js";
import { summarizeComputedCost } from "@/settings/usage-stats/appUsageMediaCostViewModel.js";

/**
 * 用量面板里的"文本成本"（PRD-Quin-Work.md FR-10.5，与 FR-10.12 的媒体成本并列）。
 *
 * 为什么与媒体成本分成两节而不是合成一个"总花费"：
 * 两者**口径相同但来源不同**（模型账本 vs 工具账本），合起来会让"哪一类在花钱"彻底看不见；
 * 而且媒体侧有"单位不同不能相加"的约束，混合展示迟早会被误读成一个可以相加的总数。
 *
 * 三条与媒体侧一致的口径：
 *   ① 一次都没算出来时显示"未计算"，不显示 0；
 *   ② "N 次未计价"要显式说出来，否则用户会把已算出的那部分当成全部；
 *   ③ 金额保留到 6 位小数（便宜模型的单次成本常在 0.0001 量级）。
 */

export function AppUsageTextCostSection({
  models,
  costTotal,
  costUnknownCount,
  onRecosted,
}: {
  models: readonly AppUsageModelUsage[];
  /** `undefined` 与 `null` 同义：旧 host 的 payload 里没有这个字段（= 不知道）。 */
  costTotal: number | null | undefined;
  costUnknownCount: number | undefined;
  /** 传了就渲染"重新计算历史成本"（FR-10.4）：写成功后由它刷新面板快照。 */
  onRecosted?: () => void | Promise<void>;
}) {
  const { intl, locale } = useQuinIntl();
  const summary = summarizeComputedCost({
    costAmount: costTotal ?? null,
    costUnknownCount: costUnknownCount ?? 0,
    locale,
  });
  const rows = buildTextCostRows(models, locale);

  if (
    !hasTextCostContent({
      modelCostTotal: costTotal,
      modelCostUnknownCount: costUnknownCount,
      models,
    })
  ) {
    return null;
  }

  return (
    <section className="overflow-hidden rounded-xl bg-surface" data-app-usage-text-cost="true">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-3">
        <div className="text-ui-base font-medium text-foreground">
          {intl.formatMessage({ id: "settings.usage.textCost.title" })}
        </div>
        <div className="text-ui-base text-foreground-subtle">
          {summary.costText === null
            ? intl.formatMessage({ id: "settings.usage.textCost.unknown" })
            : `${intl.formatMessage({ id: "settings.usage.textCost.total" })} ${summary.costText}`}
          {summary.unknownCount > 0
            ? ` · ${intl.formatMessage({ id: "settings.usage.textCost.unknownCount" }, { count: summary.unknownCount })}`
            : ""}
        </div>
      </div>

      {/*
        有未计价的调用时给一句**可操作**的话（而不是只报一个数字）：
        "看不到金额"最常见的原因就是模型还没填价格，而用户往往不知道该去哪儿填。
      */}
      {summary.unknownCount > 0 ? (
        <p className="px-4 text-ui-sm text-foreground-subtlest">
          {intl.formatMessage({ id: "settings.usage.textCost.unpricedHint" })}
        </p>
      ) : null}

      <ul className="flex flex-col gap-1 px-4 pb-3 pt-2">
        {rows.map((row) => (
          <li
            className="flex flex-wrap items-baseline justify-between gap-2 text-ui-sm"
            key={row.modelId ?? "__unknown__"}
          >
            <span className="min-w-0 truncate text-foreground">
              {row.modelId ?? intl.formatMessage({ id: "settings.usage.textCost.unknownModel" })}
            </span>
            <span className="text-foreground-subtle">
              {row.costText === null
                ? intl.formatMessage({ id: "settings.usage.textCost.unknown" })
                : row.costText}
              {row.costUnknownCount > 0
                ? ` · ${intl.formatMessage({ id: "settings.usage.textCost.unknownCount" }, { count: row.costUnknownCount })}`
                : ""}
            </span>
          </li>
        ))}
      </ul>

      {onRecosted ? <AppUsageRecostCostButton onRecosted={onRecosted} /> : null}
      {/* 导出与重算并列：一个改动历史金额，一个把明细拿走，都是这一节的"下游动作"。 */}
      <UsageCostExportButton />
    </section>
  );
}
