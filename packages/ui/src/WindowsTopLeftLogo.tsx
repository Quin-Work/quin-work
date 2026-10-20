import { cn } from "@/components/lib/utils.js";
import { PanelLeftClose } from "lucide-react";

/**
 * Windows 设置页左上角的装饰图标。
 *
 * Workspace 左上角已直接显示侧栏切换图标，这里同步显示同一枚图标保持视觉一致；
 * 设置页没有可折叠的 Workspace 侧栏，因此只做装饰，不绑定点击（避免无效交互）。
 */
export function WindowsTopLeftLogo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        // Workspace 的左侧工具组从 1px 面板边框之后开始，Settings 旧标题层却从窗口 0 点开始；
        // 计入 4px 外层留白、1px 边框和按钮内 4px 后，两处图标左侧起点一致。
        "absolute start-1 top-1 mt-px ms-px z-20 flex h-12 items-center px-3 [app-region:drag]",
        className,
      )}
    >
      <PanelLeftClose className="pointer-events-none size-4 select-none" aria-hidden="true" />
    </div>
  );
}
