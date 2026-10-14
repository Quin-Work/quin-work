import { useState } from "react";
import { Button } from "@/components/ui/button.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useServices } from "@/hooks/useServices.js";
import {
  describeRecostState,
  type AppUsageRecostUiState,
} from "@/settings/usage-stats/appUsageRecostViewModel.js";
import type { AppUsageCostRecostResult } from "@quin/shared";

/**
 * "重新计算历史成本"（PRD-Quin-Work.md FR-10.4）的界面入口。
 *
 * 为什么是**两步**而不是一键直达：重算是**不可逆**的——它按当前价格表改写历史金额。
 * 一键直达意味着用户点下去之前不知道会动多少行、更不知道为什么有些行不会动。
 * 所以第一次点击只做 plan（`apply: false`，服务端保证默认不写），
 * 把"将更新 N 行 / 价格未变 M / 无价格 K"摊开给用户看，确认后才真正写。
 *
 * 显示口径在 `appUsageRecostViewModel.ts`（纯函数，有测试）；这里只管状态机与副作用。
 */

export interface AppUsageRecostCostButtonProps {
  /** 写入成功后触发快照刷新：本组件只负责动作，数据仍由面板单一来源读取。 */
  onRecosted?: () => void | Promise<void>;
}

export function AppUsageRecostCostButton({ onRecosted }: AppUsageRecostCostButtonProps) {
  const { intl } = useQuinIntl();
  const { usageStatsService } = useServices();
  const [state, setState] = useState<AppUsageRecostUiState>({ kind: "idle" });

  const pending = state.kind === "planning" || state.kind === "applying";
  const summary = describeRecostState(state, (descriptor, values) =>
    intl.formatMessage(descriptor, values),
  );

  const runPlan = async () => {
    setState({ kind: "planning" });
    try {
      const result = await usageStatsService.recostAppUsageCost({ apply: false });
      // 没有要改的行：直接把结论说出来，不要求用户再点一次"确认"却没有实际动作。
      setState(result.updated === 0 ? { kind: "applied", result } : { kind: "plan", result });
    } catch (error) {
      setState({ kind: "failed", message: errorMessage(error) });
    }
  };

  const runApply = async (planned: AppUsageCostRecostResult) => {
    setState({ kind: "applying", result: planned });
    try {
      const result = await usageStatsService.recostAppUsageCost({ apply: true });
      setState({ kind: "applied", result });
      await onRecosted?.();
    } catch (error) {
      setState({ kind: "failed", message: errorMessage(error) });
    }
  };

  return (
    <div
      className="flex flex-col gap-2 border-t border-border/60 px-4 py-3"
      data-app-usage-recost="true"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-md bg-background"
          disabled={pending}
          onClick={() => {
            void runPlan();
          }}
        >
          {intl.formatMessage({ id: "settings.usage.textCost.recost.button" })}
        </Button>

        {state.kind === "plan" ? (
          <>
            <Button
              type="button"
              size="sm"
              className="h-8 rounded-md"
              onClick={() => {
                void runApply(state.result);
              }}
            >
              {intl.formatMessage({ id: "settings.usage.textCost.recost.confirm" })}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 rounded-md"
              onClick={() => setState({ kind: "idle" })}
            >
              {intl.formatMessage({ id: "settings.usage.textCost.recost.cancel" })}
            </Button>
          </>
        ) : null}
      </div>

      {summary === null ? null : <p className="text-ui-sm text-foreground-subtle">{summary}</p>}
    </div>
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
