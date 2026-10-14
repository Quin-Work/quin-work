import { useState } from "react";
import {
  evaluateUsageBudgets,
  type UsageBudgetSettings,
  type UsageBudgetSpend,
  type UsageBudgetStatus,
} from "@luan/shared";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { formatCostNumber } from "@/settings/usage-stats/appUsageMediaCostViewModel.js";

/**
 * 预算与告警（PRD-Luan-Work.md FR-10.6）。
 *
 * 这一节只做一件事：把"这个月/今天最多花多少"写进设置，并让用户立刻看到**离上限还有多远**。
 * 判定本身在 `@luan/shared/usage-budget`（纯函数，有测试），这里只负责输入与呈现——
 * 于是面板上的数字与将来运行时的阻断判定必然出自同一个函数，不会出现
 * "面板说超了、调用却照跑"。
 *
 * 三条呈现口径：
 *   ① 金额未知（这段时间有调用没算出价）时显示"金额未知"，**不显示 0**；
 *   ② 超限与接近上限是两种不同的说法，颜色与措辞都不同；
 *   ③ 「阻断」只是把动作记下来（`action: block`）——运行时的拒绝在阻断半里接，
 *      界面上必须如实说清"阻断会在模型调用前生效"，而不是暗示现在已经拦住了。
 */

const SCOPE_LABELS: Record<"day" | "month", string> = {
  day: "settings.usage.budget.day",
  month: "settings.usage.budget.month",
};

type BudgetDraft = {
  dayLimit: string;
  dayAction: "warn" | "block";
  monthLimit: string;
  monthAction: "warn" | "block";
};

const EMPTY_DRAFT: BudgetDraft = {
  dayAction: "warn",
  dayLimit: "",
  monthAction: "warn",
  monthLimit: "",
};

function draftFromBudget(budget: UsageBudgetSettings | undefined): BudgetDraft {
  if (!budget) return EMPTY_DRAFT;
  return {
    dayAction: budget?.day?.action ?? "warn",
    dayLimit: budget?.day ? String(budget.day.limit) : "",
    monthAction: budget?.month?.action ?? "warn",
    monthLimit: budget?.month ? String(budget.month.limit) : "",
  };
}

/** 空串 = 不设上限；非法（0、负数、非数）返回 null，交给调用方拒绝保存。 */
function parseLimit(raw: string): number | null | undefined {
  const trimmed = raw.trim();
  if (trimmed === "") return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function budgetFromDraft(draft: BudgetDraft): UsageBudgetSettings | null | undefined {
  const day = parseLimit(draft.dayLimit);
  const month = parseLimit(draft.monthLimit);
  if (day === null || month === null) return null;

  const settings: UsageBudgetSettings = {
    ...(day === undefined ? {} : { day: { action: draft.dayAction, limit: day } }),
    ...(month === undefined ? {} : { month: { action: draft.monthAction, limit: month } }),
  };
  return settings.day === undefined && settings.month === undefined ? undefined : settings;
}

export function UsageBudgetSection({
  budget,
  spend,
  onSave,
}: {
  budget?: UsageBudgetSettings;
  spend: UsageBudgetSpend;
  onSave: (next: UsageBudgetSettings | undefined) => Promise<void>;
}) {
  const { intl } = useLuanIntl();
  const [draft, setDraft] = useState<BudgetDraft>(() => draftFromBudget(budget));
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 预览用当前保存值判定（而不是草稿）：数字只有当它真的写进设置之后才算数。
  const statuses = evaluateUsageBudgets({ settings: budget, spend });

  const save = () => {
    const next = budgetFromDraft(draft);
    if (next === null) {
      setStatus("error");
      setErrorMessage(intl.formatMessage({ id: "settings.usage.budget.invalidLimit" }));
      return;
    }
    setStatus("idle");
    void onSave(next).then(
      () => {
        setErrorMessage(null);
        setStatus("saved");
      },
      (error: unknown) => {
        setStatus("error");
        setErrorMessage(error instanceof Error ? error.message : String(error));
      },
    );
  };

  return (
    <section className="overflow-hidden rounded-xl bg-surface" data-usage-budget="true">
      <div className="flex flex-col gap-1 px-4 pt-3">
        <div className="text-ui-base font-medium text-foreground">
          {intl.formatMessage({ id: "settings.usage.budget.title" })}
        </div>
        <div className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "settings.usage.budget.description" })}
        </div>
      </div>

      <div className="flex flex-col gap-3 px-4 py-3">
        {(["day", "month"] as const).map((scope) => {
          const limitKey = scope === "day" ? "dayLimit" : "monthLimit";
          const actionKey = scope === "day" ? "dayAction" : "monthAction";
          const entry = scope === "day" ? draft.dayLimit : draft.monthLimit;
          return (
            <div className="flex flex-wrap items-center gap-2" key={scope}>
              <span className="min-w-24 text-ui-sm text-foreground">
                {intl.formatMessage({ id: SCOPE_LABELS[scope] })}
              </span>
              <Input
                className="h-8 w-32 rounded-md"
                inputMode="decimal"
                onChange={(event) =>
                  setDraft((current) => ({ ...current, [limitKey]: event.target.value }))
                }
                placeholder={intl.formatMessage({ id: "settings.usage.budget.limitPlaceholder" })}
                value={entry}
              />
              <Select
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, [actionKey]: value as "warn" | "block" }))
                }
                value={scope === "day" ? draft.dayAction : draft.monthAction}
              >
                <SelectTrigger className="h-8 w-28 rounded-md text-ui-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="warn">
                    {intl.formatMessage({ id: "settings.usage.budget.action.warn" })}
                  </SelectItem>
                  <SelectItem value="block">
                    {intl.formatMessage({ id: "settings.usage.budget.action.block" })}
                  </SelectItem>
                </SelectContent>
              </Select>
              <BudgetStatusText status={statuses.find((item) => item.scope === scope)} />
            </div>
          );
        })}

        <div className="flex flex-wrap items-center gap-3">
          <Button className="h-8 rounded-md" onClick={save} size="sm" type="button">
            {intl.formatMessage({ id: "settings.usage.budget.save" })}
          </Button>
          {status === "saved" ? (
            <span className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "settings.usage.budget.saved" })}
            </span>
          ) : null}
          {status === "error" ? (
            <span className="text-ui-sm text-danger">
              {intl.formatMessage(
                { id: "settings.usage.budget.saveFailed" },
                { message: errorMessage ?? "" },
              )}
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** 一行状态：未知 / 正常 / 接近上限 / 已超限，各说各的，不共用一句话。 */
function BudgetStatusText({ status }: { status: UsageBudgetStatus | undefined }) {
  const { intl, locale } = useLuanIntl();
  if (!status) return null;

  // 与文本/媒体成本用同一个格式化器：面板里三处金额必须长得一样。
  const amount = (value: number) => formatCostNumber(locale, value);
  const limit = amount(status.limit);

  if (status.state === "unknown") {
    return (
      <span className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "settings.usage.budget.status.unknown" })}
      </span>
    );
  }

  const spent = amount(status.spent ?? 0);
  const percent = Math.round((status.ratio ?? 0) * 100);
  const id =
    status.state === "exceeded"
      ? "settings.usage.budget.status.exceeded"
      : status.state === "warning"
        ? "settings.usage.budget.status.warning"
        : "settings.usage.budget.status.ok";
  const tone =
    status.state === "exceeded"
      ? "text-danger"
      : status.state === "warning"
        ? "text-warning"
        : "text-foreground-subtle";

  return (
    <span className={`text-ui-sm ${tone}`}>
      {intl.formatMessage({ id }, { limit, percent, spent })}
    </span>
  );
}
