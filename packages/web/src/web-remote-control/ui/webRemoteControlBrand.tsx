// 上游 a4b44451 packages/web/src/web-remote-control/ui/webRemoteControlBrand.tsx
//
// Quin 适配点（相对上游）：
//   1. `@zcode/ui/app-logo` 的 `ZCodeAppLogo` → `@quin/ui` 的 `QuinAppLogo`：同一份品牌资产
//      （墨黑圆角方块 + 白色 Q + 群青斜笔），与桌面端、安装包图标同源，不新造 logo。
//   2. 品牌文字 ZCode → Quin。样式类与上游逐字一致（`text-ui-xs` 等 token Quin 全有）。
import { QuinAppLogo } from "@quin/ui";

/** 连接前各页的页头品牌：桌面端同款 logo 图标 + “Quin”文字，纯静态标识，不可点击。 */
export function WebRemoteControlBrand({ className }: { className?: string }) {
  return (
    <span className={["inline-flex items-center gap-2", className].filter(Boolean).join(" ")}>
      <QuinAppLogo className="size-5" />
      <span className="text-ui-xs font-medium">Quin</span>
    </span>
  );
}
