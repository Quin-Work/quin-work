import { Slot } from "radix-ui";
import { cloneElement, createContext, useContext, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { cn } from "@/components/lib/utils.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";

/**
 * 侧栏提示边界。
 *
 * 上游把它放在全局 `ControlHintTooltip` 里；Quin 的该组件是公共基础件，
 * 这里改为模块内自持，避免为了侧栏开关去动所有页面的提示行为。
 */
const SidebarTooltipContext = createContext(false);

export function SidebarTooltipProvider({ children }: { children: ReactNode }) {
  // 侧栏先前继承全局零延迟，连续划过按钮会跳过等待；在边界统一配置为每处等待 300ms。
  return (
    <SidebarTooltipContext.Provider value>
      <TooltipProvider delayDuration={300} skipDelayDuration={0}>
        {children}
      </TooltipProvider>
    </SidebarTooltipContext.Provider>
  );
}

/** 原生 title 无法配置延迟；只在侧栏范围内替换，其它页面行为不变。 */
export function SidebarNativeTooltip({
  children,
  ...triggerProps
}: Omit<ComponentProps<typeof Slot.Root>, "children"> & {
  children: ReactElement<{ title?: string; disabled?: boolean; className?: string }>;
}) {
  const inSidebar = useContext(SidebarTooltipContext);
  if (!inSidebar || !children.props.title) return <Slot.Root {...triggerProps}>{children}</Slot.Root>;
  const trigger = cloneElement(children, { title: undefined });
  return (
    <ControlHintTooltip
      title={children.props.title}
      // 原生标题所在元素可能需要收缩；不能继承图标按钮提示的 shrink-0。
      triggerClassName={cn("shrink", children.props.className)}
    >
      {/* 菜单/树行的 asChild 会把事件和 ref 注入这个适配层，必须通过 Slot 合并回真实触发器。 */}
      {children.props.disabled ? (
        <span className="block min-w-0">
          <Slot.Root {...triggerProps}>{trigger}</Slot.Root>
        </span>
      ) : (
        <Slot.Root {...triggerProps}>{trigger}</Slot.Root>
      )}
    </ControlHintTooltip>
  );
}
