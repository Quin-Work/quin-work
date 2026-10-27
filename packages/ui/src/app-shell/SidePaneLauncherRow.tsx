import type { LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * 「打开标签页」条目：对齐上游 ZCode 的横向行（图标 + 标题/描述 + 右侧「打开」胶囊）。
 * 整行是一个按钮，尾部胶囊只做视觉提示，避免按钮嵌套按钮。
 */
export function SidePaneLauncherRow({
  itemId,
  icon: Icon,
  label,
  description,
  actionLabel,
  onOpen,
}: {
  itemId: string;
  icon: LucideIcon;
  label: string;
  description?: string;
  actionLabel?: string;
  onOpen: () => void;
}) {
  const { intl } = useQuinIntl();
  return (
    <button
      type="button"
      data-side-pane-open-tab-item={itemId}
      className="flex w-full min-w-0 items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
      onClick={onOpen}
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface">
        <Icon className="size-6 text-foreground-subtle" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ui-base font-semibold text-foreground">{label}</span>
        {description ? (
          <span
            className="mt-0.5 block truncate text-ui-sm text-foreground-subtle"
            title={description}
          >
            {description}
          </span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          buttonVariants({ variant: "secondary", size: "sm" }),
          "shrink-0 rounded-full",
        )}
      >
        {actionLabel ?? intl.formatMessage({ id: "common.open" })}
      </span>
    </button>
  );
}
