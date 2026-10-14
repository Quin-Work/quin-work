import type { AppUsageMediaUsage } from "@quin/shared";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  buildMediaCostRows,
  summarizeComputedCost,
} from "@/settings/usage-stats/appUsageMediaCostViewModel.js";

/**
 * 用量面板里的"成本与媒体用量"（PRD-Quin-Work.md FR-10.12）。
 *
 * 为什么不显示一个"总花费"就完事：账本里有三类数字——**已计算成本**、**未计算的调用次数**、
 * **各单位的用量**。只显示一个总额，用户会把"已算出的那部分"当成全部（漏掉未计算的那些），
 * 也会以为张和秒是可以相加的。所以这里三样都摆出来：
 *   ① 已计算成本合计（没算过就显示"未计算"，不是 0）；
 *   ② "N 次未计算"（有就显示，没有就不显示）；
 *   ③ 一行一个 (能力, 单位)：用量 + 该组金额（或"未计算"）。
 */

function capabilityLabelKey(capability: string): string {
  // 与 provider 设置里的能力名同一套文案，避免两处各写一份"图像生成/视频生成"。
  return `settings.modelProvider.capability.${capability}`;
}

function unitLabelKey(unit: string): string {
  return `settings.usage.mediaCost.unit.${unit}`;
}

export function AppUsageMediaCostSection({
  media,
  costAmount,
  costUnknownCount,
}: {
  media: readonly AppUsageMediaUsage[];
  costAmount: number | null;
  costUnknownCount: number;
}) {
  const { intl, locale } = useQuinIntl();
  const summary = summarizeComputedCost({ costAmount, costUnknownCount, locale });
  const rows = buildMediaCostRows(media, locale);

  return (
    <section className="overflow-hidden rounded-xl bg-surface" data-app-usage-media-cost="true">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-3">
        <div className="text-ui-base font-medium text-foreground">
          {intl.formatMessage({ id: "settings.usage.mediaCost.title" })}
        </div>
        <div className="text-ui-base text-foreground-subtle">
          {summary.costText === null
            ? intl.formatMessage({ id: "settings.usage.mediaCost.unknown" })
            : `${intl.formatMessage({ id: "settings.usage.mediaCost.costTotal" })} ${summary.costText}`}
          {summary.unknownCount > 0
            ? ` · ${intl.formatMessage(
                { id: "settings.usage.mediaCost.unknownCount" },
                { count: summary.unknownCount },
              )}`
            : ""}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-4 pt-2 pb-3 text-ui-base text-foreground-subtlest">
          {intl.formatMessage({ id: "settings.usage.mediaCost.empty" })}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {rows.map((row) => (
            <li
              key={`${row.capability}:${row.unit}`}
              data-app-usage-media-row={`${row.capability}:${row.unit}`}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2"
            >
              <div className="min-w-0">
                <div className="text-ui-base text-foreground">
                  {intl.formatMessage({ id: capabilityLabelKey(row.capability) })}
                </div>
                <div className="text-ui-base text-foreground-subtlest">
                  {intl.formatMessage(
                    { id: "settings.usage.mediaCost.callCount" },
                    { count: row.callCount },
                  )}
                  {row.costUnknownCount > 0
                    ? ` · ${intl.formatMessage(
                        { id: "settings.usage.mediaCost.unknownCount" },
                        { count: row.costUnknownCount },
                      )}`
                    : ""}
                </div>
              </div>
              <div className="text-end">
                <div className="text-ui-lg text-foreground">
                  {`${row.quantityText} ${intl.formatMessage({ id: unitLabelKey(row.unit) })}`}
                </div>
                <div className="text-ui-base text-foreground-subtle">
                  {row.costAmount === null
                    ? intl.formatMessage({ id: "settings.usage.mediaCost.unknown" })
                    : summarizeComputedCost({
                        costAmount: row.costAmount,
                        costUnknownCount: 0,
                        locale,
                      }).costText}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="px-4 pt-2 pb-3 text-ui-base text-foreground-subtlest">
        {intl.formatMessage({ id: "settings.usage.mediaCost.hint" })}
      </p>
    </section>
  );
}
