import appLogoUrl from "@/assets/quin-mark.png";
import { cn } from "@/components/lib/utils.js";

/** 应用品牌标（Quin徽章）。用于欢迎页、引导页与应用内品牌位。 */
export function QuinAboutLogo({ className }: { className?: string }) {
  return (
    <img
      src={appLogoUrl}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn("shrink-0 object-contain", className)}
    />
  );
}

/** 徽章 + 产品名的横向组合标。 */
export function QuinWordmarkLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2", className)} aria-hidden="true">
      <QuinAboutLogo className="h-6 w-6" />
      <span className="text-ui-base font-semibold tracking-tight text-current">Quin Work</span>
    </span>
  );
}
