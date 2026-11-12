import type { QuinAppLogoProps } from "@/components/mobile-ui/contract.js";
import { cn } from "@/components/lib/utils.js";
// 品牌标：墨黑圆角方块 + 白色 Q + 群青斜笔（与桌面端、安装包图标同一份资产）。
// 这里曾误引 @/assets/provider-icons/logo-zai.svg（Z.ai 的服务商图标），
// 一旦被移动端外壳复用就会把第三方品牌当成 Quin 的 logo，故改为与 QuinAboutLogo 同源。
import appLogoUrl from "@/assets/quin-mark.png";

/**
 * 移动端外壳的应用 logo（圆角方块 + Q 标，自带底色，深浅主题通用）。
 * 装饰性图片：调用方负责在旁边给出可读的品牌文字，避免屏幕阅读器重复朗读。
 */
export function QuinAppLogo({ className }: QuinAppLogoProps) {
  return (
    <img
      src={appLogoUrl}
      alt=""
      aria-hidden="true"
      draggable={false}
      // 稳定的测试/E2E 钩子：打包器可能把 SVG 内联为 data URL，不能靠文件名断言。
      data-app-logo="quin"
      className={cn("shrink-0 select-none object-contain", className)}
    />
  );
}
