import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import {
  hasCodingPlanUpgradePath,
  useOptionalCodingPlanUpgradeDialog,
} from "@/settings/CodingPlanUpgradeDialogProvider.js";

/**
 * 购买入口的统一门槛。
 *
 * `available` 是这一层最要紧的一个字段：**没有购买通路时就不该有购买入口**。
 * 本 fork 的购买面板已随官方商业集成移除（Root 不再注入 Provider），这些入口此前的表现是
 * "按钮在、点了没反应"——那比"看不到"更糟：用户会以为是坏的。现在缺 Provider 即整块不渲染，
 * 而 Provider 一旦回来（装载购买面板），入口自动恢复，不需要在各处再改一遍。
 */
export function useCodingPlanEntryGate() {
  const dialog = useOptionalCodingPlanUpgradeDialog();
  const { intl } = useLuanIntl();
  const available = hasCodingPlanUpgradePath(dialog);
  const status = dialog?.inventory?.status ?? "ready";
  const label =
    status === "ready"
      ? undefined
      : intl.formatMessage({
          id: status === "loading" ? "purchase.entry.loading" : "purchase.entry.retry",
        });
  return { available, status, label, retry: dialog?.inventory?.retry };
}

/** 各入口共享同一查询状态；失败时按钮只重试，不继续执行购买动作。没有购买通路时整块不渲染。 */
export function CodingPlanEntryButton({
  children,
  disabled,
  onClick,
  bypassGate = false,
  ...props
}: ComponentProps<typeof Button> & { bypassGate?: boolean }) {
  const gate = useCodingPlanEntryGate();
  if (!gate.available) {
    return null;
  }
  const status = bypassGate ? "ready" : gate.status;
  return (
    <Button
      {...props}
      disabled={disabled || status === "loading"}
      aria-label={status === "ready" ? props["aria-label"] : gate.label}
      aria-busy={status === "loading"}
      title={status === "ready" ? props.title : gate.label}
      onClick={(event) => {
        if (status === "error") {
          event.preventDefault();
          event.stopPropagation();
          gate.retry?.();
          return;
        }
        if (status === "ready") onClick?.(event);
      }}
    >
      {status === "ready" ? children : gate.label}
    </Button>
  );
}
