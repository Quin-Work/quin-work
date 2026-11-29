import type { ReactNode } from "react";
import appIconUrl from "@/assets/quin-app-icon.png";
import { cn } from "@/components/lib/utils.js";

interface RootStartupLoadingProps {
  label: string;
  children?: ReactNode;
  busy?: boolean;
}

export function RootStartupLoading({ label, children, busy = true }: RootStartupLoadingProps) {
  return (
    <div
      // Web 端全局 html/body/#root 为 Electron 透明背景让路，React 接管后会替换 HTML 启动壳。
      // 这里必须由阻塞态自身承接主题背景，否则远控链接会在 Root 恢复期间继续露出浏览器白底。
      className="flex h-full min-h-dvh flex-col items-center justify-center gap-6 bg-background text-foreground"
      role="status"
      aria-busy={busy}
      aria-label={label}
      data-testid="root-startup-loading"
    >
      <QuinStartupLogoBadge />
      {children}
    </div>
  );
}

/** 初始化与引导共用品牌图标：直接用「墨黑 squircle 底板 + 白 Q」应用图标，不再套浅色渐变外壳。 */
export function QuinStartupLogoBadge({
  animated = true,
  className,
}: {
  animated?: boolean;
  /** 覆盖默认尺寸（默认 96px；标题栏角标用 `size-5`）。 */
  className?: string;
}) {
  return (
    <img
      src={appIconUrl}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn(
        "size-24 shrink-0 object-contain",
        // 动效保持低戏剧性：仅透明度脉冲，不做位移或缩放。
        animated && "motion-safe:animate-[quin-brand-pulse_1.5s_ease-in-out_infinite]",
        className,
      )}
    />
  );
}
