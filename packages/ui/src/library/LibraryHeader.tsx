import { Fragment, type ReactNode } from "react";
import { PanelLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/** 顶栏面包屑节点：中间层级提供 `onClick` 时渲染为可点击按钮。 */
export interface LibraryBreadcrumbItem {
  readonly label: string;
  readonly onClick?: () => void;
}

/**
 * 资料库右侧顶栏：收起/展开侧栏 + 可点击面包屑 + 右侧动作插槽。
 * 最后一级使用粗体表示当前位置，中间层级点击后由调用方负责跳转。
 */
export function LibraryHeader({
  crumbs,
  navCollapsed,
  onToggleNav,
  children,
}: {
  crumbs: readonly LibraryBreadcrumbItem[];
  navCollapsed: boolean;
  onToggleNav(): void;
  children?: ReactNode;
}) {
  const { intl } = useQuinIntl();
  const toggleLabel = intl.formatMessage({
    id: navCollapsed ? "library.nav.expand" : "library.nav.collapse",
  });

  return (
    <div className="flex h-11 shrink-0 items-center gap-1.5 border-b border-border px-3">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={toggleLabel}
        title={toggleLabel}
        aria-pressed={navCollapsed}
        onClick={onToggleNav}
      >
        <PanelLeftIcon className="size-4" />
      </Button>
      {crumbs.length > 0 ? (
        <nav
          aria-label={intl.formatMessage({ id: "library.breadcrumb" })}
          className="flex min-w-0 items-center gap-1 text-ui-base"
        >
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            return (
              <Fragment key={`${index}:${crumb.label}`}>
                {index > 0 ? (
                  <span className="shrink-0 text-foreground-subtlest" aria-hidden="true">
                    /
                  </span>
                ) : null}
                {last || !crumb.onClick ? (
                  <span
                    className={cn(
                      "min-w-0 truncate",
                      last
                        ? "font-semibold text-foreground"
                        : "text-foreground-subtle",
                    )}
                    aria-current={last ? "page" : undefined}
                  >
                    {crumb.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="min-w-0 truncate rounded-sm text-foreground-subtle transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    onClick={crumb.onClick}
                  >
                    {crumb.label}
                  </button>
                )}
              </Fragment>
            );
          })}
        </nav>
      ) : null}
      {children ? (
        <div className="ms-auto flex shrink-0 items-center gap-1">{children}</div>
      ) : null}
    </div>
  );
}
