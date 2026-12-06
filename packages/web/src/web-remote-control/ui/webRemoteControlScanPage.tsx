// 上游 a4b44451 packages/web/src/web-remote-control/ui/webRemoteControlScanPage.tsx
//
// Quin 适配点：仅把品牌组件换成同目录的 Quin 版（logo/文字品牌化），文案、结构、样式类不变。
import { WebRemoteControlBrand } from "./webRemoteControlBrand.js";

/** 没有二维码参数、也还没选设备时的引导页：提示用户去桌面端扫码。 */
export function WebRemoteControlScanPage({ locale }: { locale: "zh-CN" | "en-US" }) {
  const zh = locale === "zh-CN";
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
      <section className="w-full max-w-sm rounded-xl border border-card-border bg-card p-5 shadow-sm">
        <WebRemoteControlBrand className="mb-2" />
        <h1 className="text-ui-lg font-medium">
          {zh ? "请扫描桌面二维码" : "Scan the desktop QR code"}
        </h1>
        <p className="mt-2 text-ui-xs leading-6 text-foreground-subtle">
          {zh
            ? "在电脑端打开 Web 远程控制，再用手机扫描二维码连接。"
            : "Open Web remote control on your computer, then scan its QR code to connect."}
        </p>
      </section>
    </main>
  );
}
