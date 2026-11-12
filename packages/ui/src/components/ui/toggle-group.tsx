import * as React from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";

import { cn } from "../lib/utils.js";

/**
 * 分段切换（Radix ToggleGroup 标准件，经 radix-ui 聚合包接入）。
 *
 * Quin Work 此前没有这类组件：远程连接表单用的是上游自绘的 `RemoteSegmentedControl`。
 * 这里按仓库既有控件惯例补标准件，样式直接沿用那套已验证的分段视觉，因此四套主题块
 * （:root / .dark / .theme-zai-light / .theme-zai-dark）经变量自动适配：
 * - 外框 `border-input-border`，相邻项之间用同色竖线分隔；
 * - 未选中 `text-remote-foreground-muted`，hover/focus 提亮到 `text-foreground` + `bg-hover`
 *   （全局样式禁用了 focus outline/box-shadow，键盘焦点改用背景提示，勿改成 ring）；
 * - 选中 `bg-selected` + 加粗字重。
 *
 * 用法：`<ToggleGroup type="single" value={v} onValueChange={setV}>` + 若干 `ToggleGroupItem`。
 * 单选模式下 Radix 的 `onValueChange` 在点到已选项时会传空值，调用方需自行忽略空串。
 */
function ToggleGroup({
  className,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root>) {
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      className={cn(
        "flex w-fit max-w-full items-center overflow-hidden rounded-lg border border-input-border",
        className,
      )}
      {...props}
    />
  );
}

function ToggleGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(
        "inline-flex min-h-8 min-w-0 items-center justify-center gap-1.5 px-3 text-ui-base whitespace-nowrap transition-colors disabled:opacity-50",
        "[&:not(:first-child)]:border-l [&:not(:first-child)]:border-input-border",
        "text-remote-foreground-muted hover:text-foreground focus-visible:bg-hover focus-visible:text-foreground",
        "data-[state=on]:bg-selected data-[state=on]:font-medium data-[state=on]:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
