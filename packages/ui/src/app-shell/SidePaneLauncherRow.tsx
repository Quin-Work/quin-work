import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * 「打开标签页」条目：对齐上游的横向行（图标 + 标题/描述 + 右侧「打开」胶囊）。
 * 整行是一个按钮，尾部胶囊只做视觉提示，避免按钮嵌套按钮。
 *
 * 扩展侧栏（extension-slots）复用同一行：额外接受 `avatar`（插件品牌图）、`descriptionTag`
 * （条目种类标签）、`loading` / `disabled`、`title`（悬停说明）与 `testId`。
 */
export function SidePaneLauncherRow({
  itemId,
  icon: Icon,
  avatar,
  label,
  description,
  descriptionTag,
  actionLabel,
  loading,
  disabled,
  title,
  testId,
  onOpen,
}: {
  itemId: string;
  icon: LucideIcon;
  /** 已发布的品牌图；缺省回落到 icon。 */
  avatar?: ReactNode;
  label: string;
  description?: string;
  /** 条目种类标签（例如"视图"/"日志"）；只做展示，不参与行为。 */
  descriptionTag?: string;
  actionLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  /** 整行的悬停说明。 */
  title?: string;
  testId?: string;
  onOpen?: () => void;
}) {
  const { intl } = useQuinIntl();
  const busy = loading === true;
  return (
    <button
      type="button"
      data-side-pane-open-tab-item={itemId}
      {...(testId ? { "data-testid": testId } : {})}
      {...(title ? { title } : {})}
      disabled={busy || disabled === true}
      aria-busy={busy ? true : undefined}
      className="flex w-full min-w-0 items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent"
      onClick={onOpen}
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface">
        {avatar ?? <Icon className="size-6 text-foreground-subtle" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ui-base font-semibold text-foreground">{label}</span>
        {description || descriptionTag ? (
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-ui-sm text-foreground-subtle">
            {descriptionTag ? (
              <span className="shrink-0 rounded-full bg-surface px-1.5 py-0.5 text-ui-xs">
                {descriptionTag}
              </span>
            ) : null}
            {description ? (
              <span className="truncate" title={description}>
                {description}
              </span>
            ) : null}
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
        {busy
          ? intl.formatMessage({ id: "common.loading" })
          : (actionLabel ?? intl.formatMessage({ id: "common.open" }))}
      </span>
    </button>
  );
}
