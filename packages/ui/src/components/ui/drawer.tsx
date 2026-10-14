import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { cn } from "../lib/utils.js";
import { Button } from "./button.js";
import { XIcon } from "lucide-react";
import { DialogOverlay, DialogPortal } from "./dialog.js";

/**
 * 抽屉（DESIGN.md：「移动远控保持单列 + 抽屉」）。
 *
 * 为什么建在 Radix Dialog 之上而不是自己写一个 div：抽屉要的就是 Dialog 已经做对的那几件事
 * ——焦点陷阱、`Esc` 关闭、`aria-modal`、滚动锁、打开时把内容挂到 portal 外。
 * 自己实现这些是本项目最容易埋无障碍和"背景还能点"的地方，还多一份要维护的代码。
 *
 * 三条刻意的取舍：
 * - **从 `inline-start` 滑入**（`side="start"`）：RTL 下自动换成右侧，不需要调用方判断方向；
 * - **宽度上限 360px、至少 80vw 起**：手机上够宽好点，横屏/平板上不会拉成半屏空面板；
 * - **顶部与底部安全区留白**：iOS/安卓浏览器有刘海与手势条，抽屉贴边内容会被吃掉。
 */

export interface DrawerContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  readonly side?: "start" | "end" | undefined;
}

function Drawer(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="drawer" {...props} />;
}

function DrawerTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="drawer-close" {...props} />;
}

function DrawerContent({ children, className, side = "start", ...props }: DrawerContentProps) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="drawer-content"
        data-side={side}
        className={cn(
          "fixed inset-y-0 z-50 flex h-full w-[86vw] max-w-[360px] flex-col gap-3 border-border bg-popover p-3 text-ui-base text-foreground shadow-md outline-none duration-150",
          side === "start"
            ? "start-0 rounded-e-2xl border-e data-open:animate-in data-open:slide-in-from-left data-closed:animate-out data-closed:slide-out-to-left"
            : "end-0 rounded-s-2xl border-s data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right",
          "pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] [app-region:no-drag]",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close data-slot="drawer-close" asChild>
          <Button
            aria-label="Close"
            className="absolute top-2 end-2 z-20 hover:bg-surface-hover"
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <XIcon aria-hidden="true" />
          </Button>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn("flex flex-col gap-1 pe-8 text-start", className)}
      {...props}
    />
  );
}

function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="drawer-title"
      className={cn("text-ui-base font-medium text-foreground", className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-ui-sm text-foreground-subtle", className)}
      {...props}
    />
  );
}

function DrawerBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-body"
      className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
};
