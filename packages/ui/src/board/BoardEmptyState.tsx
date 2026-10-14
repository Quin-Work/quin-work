import { useLuanIntl } from "@/i18n/IntlProvider.js";

/**
 * 画板空态引导：**一个看得见的东西都没有**时的提示。
 *
 * 文案复用既有键（`canvas.emptyTitle` / `canvas.emptyHint`）——两套引擎说的是同一件事，
 * 不该有两套说法。单独成组件只是为了给画板宿主腾出行数（那边顶着 400 行上限）。
 */
export function BoardEmptyState() {
  const { intl } = useLuanIntl();
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className="rounded-xl border border-border bg-surface px-6 py-4 text-center">
        <p className="text-ui-base text-foreground">
          {intl.formatMessage({ id: "canvas.emptyTitle" })}
        </p>
        <p className="mt-1 text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "canvas.emptyHint" })}
        </p>
      </div>
    </div>
  );
}
