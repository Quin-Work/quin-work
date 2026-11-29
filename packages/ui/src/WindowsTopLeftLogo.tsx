import { cn } from "@/components/lib/utils.js";
import { QuinStartupLogoBadge } from "@/root/RootStartupLoading.js";

/**
 * Windows 设置页左上角的品牌角标：盖在系统标题栏按钮左侧的可拖动区域上。
 *
 * 底座与外部占位统一 20px，并保留原中心点；`[app-region:drag]` 让这块空白仍可拖动窗口。
 */
export function WindowsTopLeftLogo({
  className,
  imageClassName,
}: {
  className?: string;
  imageClassName?: string;
}) {
  return (
    <div
      className={cn(
        "absolute left-1 top-1 mt-px ml-px z-20 flex h-12 items-center px-3 [app-region:drag]",
        className,
      )}
    >
      <span
        role="img"
        aria-label="Quin"
        data-testid="settings-logo"
        className={cn(
          "pointer-events-none flex size-5 items-center justify-center select-none",
          imageClassName,
        )}
      >
        <QuinStartupLogoBadge animated={false} className="size-5" />
      </span>
    </div>
  );
}
