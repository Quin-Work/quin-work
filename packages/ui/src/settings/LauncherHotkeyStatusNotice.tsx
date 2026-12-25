import { useCallback, useEffect, useState } from "react";
import type { IPlatformService, LauncherHotkeyStatus } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { logger } from "@/logger.js";
import { cn } from "@/components/lib/utils.js";

/**
 * 启动器热键真实状态提示。
 *
 * 主进程侧 helper 注册失败（尤其是 macOS 未授予「辅助功能」）必须让用户看得见，
 * 不能把失败吞成「已设置快捷键」。未授权时给出「打开系统设置」+「重新检测」，
 * 授权完后主进程会自动重新拉起 helper 并通过状态事件刷新这里。
 */
function useLauncherHotkeyStatus(platform: IPlatformService | null) {
  const [status, setStatus] = useState<LauncherHotkeyStatus | null>(null);

  useEffect(() => {
    if (!platform?.getLauncherHotkeyStatus) {
      setStatus(null);
      return;
    }
    let disposed = false;
    const dispose = platform.onLauncherHotkeyStatusChanged?.((next) => {
      if (!disposed) setStatus(next);
    });
    void platform.getLauncherHotkeyStatus().then(
      (next) => {
        if (!disposed) setStatus(next);
      },
      (error) => {
        logger.warn("[launcher-hotkey] 读取启动器热键状态失败", { error: String(error) });
      },
    );
    return () => {
      disposed = true;
      dispose?.();
    };
  }, [platform]);

  const retry = useCallback(async () => {
    if (!platform?.retryLauncherHotkey) return;
    try {
      const next = await platform.retryLauncherHotkey();
      setStatus(next);
    } catch (error) {
      logger.warn("[launcher-hotkey] 重新检测启动器热键失败", { error: String(error) });
    }
  }, [platform]);

  return { status, retry };
}

export function LauncherHotkeyStatusNotice({ className }: { className?: string }) {
  const { intl } = useQuinIntl();
  const platform = useOptionalPlatform();
  const { status, retry } = useLauncherHotkeyStatus(platform);

  if (!status) return null;

  // 已注册但只有单击触发能力（helper 不可用，Electron globalShortcut 兜底）：如实提示不支持按住听写。
  if (status.state === "registered" && status.mode === "tap-only") {
    return (
      <div
        role="status"
        data-testid="launcher-hotkey-status-tap-only"
        className={cn(
          "flex flex-wrap items-center gap-2 text-ui-sm text-foreground",
          className,
        )}
      >
        <span className="min-w-0 flex-1 text-warning">
          {intl.formatMessage({ id: "settings.launcher.hotkeyUnavailable.tapOnly" })}
        </span>
      </div>
    );
  }

  if (status.state !== "unavailable") return null;

  const isAccessibility = status.reason === "accessibility";
  const messageId = isAccessibility
    ? "settings.launcher.hotkeyUnavailable.accessibility"
    : "settings.launcher.hotkeyUnavailable.other";

  return (
    <div
      role="status"
      data-testid="launcher-hotkey-status-unavailable"
      className={cn(
        "flex flex-wrap items-center gap-2 text-ui-sm text-foreground",
        className,
      )}
    >
      <span className="min-w-0 flex-1 text-warning">{intl.formatMessage({ id: messageId })}</span>
      {isAccessibility && platform?.openLauncherAccessibilitySettings ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-testid="launcher-hotkey-open-settings"
          onClick={() => platform.openLauncherAccessibilitySettings?.()}
        >
          {intl.formatMessage({ id: "settings.launcher.hotkeyUnavailable.openSettings" })}
        </Button>
      ) : null}
      {platform?.retryLauncherHotkey ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="launcher-hotkey-retry"
          onClick={() => void retry()}
        >
          {intl.formatMessage({ id: "settings.launcher.hotkeyUnavailable.retry" })}
        </Button>
      ) : null}
    </div>
  );
}
