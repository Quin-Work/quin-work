import { useCallback, type CSSProperties } from "react";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { MenuIcon } from "lucide-react";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import type { DesktopAppMenuId } from "@quin/shared";

const TITLE_BAR_MENUS: readonly { id: DesktopAppMenuId; labelId: string }[] = [
  { id: "file", labelId: "titleBar.menu.file" },
  { id: "edit", labelId: "titleBar.menu.edit" },
  { id: "view", labelId: "titleBar.menu.view" },
  { id: "help", labelId: "titleBar.menu.help" },
] as const;

/**
 * 标题栏「文件 / 编辑 / 视图 / 帮助」菜单。
 *
 * 菜单本身由主进程用 `Menu.popup` 渲染（原生菜单），这里只负责触发与定位；
 * 窄窗口时四项收起成一个 ☰，弹出的仍是同一份原生菜单。
 */
export function TitleBarMenuBar({
  collapsed = false,
  className,
  style,
}: {
  collapsed?: boolean;
  className?: string;
  /** 调用方注入 `-webkit-app-region: no-drag`，保证按钮不被标题栏拖拽区吞掉。 */
  style?: CSSProperties;
}) {
  const platform = usePlatform();
  const { intl } = useQuinIntl();

  const popupMenu = useCallback(
    (menuId: DesktopAppMenuId, trigger: HTMLElement) => {
      if (!platform.popupAppMenu) {
        logger.warn("[TitleBarMenuBar] 当前平台不支持原生菜单");
        return;
      }
      // 原生菜单坐标沿用窗口相对坐标（Electron 会自行换算到屏幕）：
      // 之前误改成屏幕坐标，导致菜单整体偏移一个窗口位置。
      const rect = trigger.getBoundingClientRect();
      void platform
        .popupAppMenu(menuId, {
          x: Math.round(rect.left),
          y: Math.round(rect.bottom + 4),
        })
        .catch((error) => {
          logger.warn("[TitleBarMenuBar] 弹出原生菜单失败", { menuId, error });
        });
    },
    [platform],
  );

  if (collapsed) {
    const triggerLabel = intl.formatMessage({ id: "titleBar.menu.more" });
    return (
      <div className={cn("flex items-center [app-region:no-drag]", className)} style={style}>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-foreground-subtle hover:bg-hover hover:text-foreground"
          aria-label={triggerLabel}
          aria-haspopup="menu"
          title={triggerLabel}
          onClick={(event) => popupMenu("file", event.currentTarget)}
        >
          <MenuIcon className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <nav
      aria-label={intl.formatMessage({ id: "titleBar.menu.label" })}
      className={cn("ms-2 flex items-center gap-0.5 [app-region:no-drag]", className)}
      style={style}
    >
      {TITLE_BAR_MENUS.map(({ id, labelId }) => {
        const label = intl.formatMessage({ id: labelId });
        return (
          <button
            key={id}
            type="button"
            className="h-7 rounded-md px-2 text-ui-base text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground aria-expanded:bg-hover aria-expanded:text-foreground"
            aria-haspopup="menu"
            data-title-bar-menu={id}
            onClick={(event) => popupMenu(id, event.currentTarget)}
          >
            {label}
          </button>
        );
      })}
    </nav>
  );
}
