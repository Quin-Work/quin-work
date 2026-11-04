import * as React from "react";
import { Slider as SliderPrimitive } from "radix-ui";

import { cn } from "../lib/utils.js";

/**
 * 滑条（shadcn/Slider 标准件，@radix-ui/react-slider 经 radix-ui 聚合包接入）。
 *
 * 主题适配沿用 Quin Work 控件惯例：
 * - 轨道 `bg-input-border`，hover 提亮为 `hover:bg-input-border-hover`（与 Input 一致）；
 * - 已填充区间 `bg-primary`；
 * - 滑块 hover/focus 环沿用 Checkbox 的 `ring-input-border-focused/30` 焦点惯例，
 *   hover 追加 `ring-primary/20` 光环与按压缩放反馈。
 * 四套主题块（:root / .dark / .theme-zai-light / .theme-zai-dark）经变量自动适配。
 */
function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max],
  );

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        "relative flex w-full touch-none cursor-pointer items-center select-none data-disabled:cursor-default data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="bg-input-border relative h-1 w-full grow overflow-hidden rounded-full transition-colors hover:bg-input-border-hover"
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="bg-primary absolute h-full"
        />
      </SliderPrimitive.Track>
      {Array.from({ length: values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          className="border-primary bg-background block size-3.5 shrink-0 cursor-grab rounded-full border shadow-sm outline-none transition-[color,box-shadow,transform] hover:ring-4 hover:ring-primary/20 focus-visible:ring-2 focus-visible:ring-input-border-focused/30 active:cursor-grabbing active:scale-95 disabled:pointer-events-none disabled:opacity-50 data-disabled:cursor-default"
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
