// import { GripHorizontal, GripVertical } from "lucide-react";
import { useCallback, useRef } from "react";
import { cn } from "@/components/lib/utils.js";
import {
  Group,
  Panel,
  Separator,
  useDefaultLayout,
  type GroupProps,
  type Layout,
  type PanelProps,
  type SeparatorProps,
} from "react-resizable-panels";
import { isUsableLayout } from "@/components/ui/resizableLayout.js";

/* ------------------------------------------------------------------ */
/*  ResizablePanelGroup                                                */
/* ------------------------------------------------------------------ */

/**
 * 带 localStorage 持久化的 PanelGroup 封装。
 * 传入 layoutId 即可自动保存/恢复布局；不传则不持久化。
 * panelIds 用于支持条件渲染的面板（面板数量会变化时必须传）。
 *
 * `persistLayout={false}` 用来屏蔽**临时布局**：右侧面板全屏时布局是 0/100，
 * 这个值一旦写进 localStorage，下次启动就会在"没进全屏"的状态下把会话列还原成 0 宽（聊天区整块消失）。
 */
function ResizablePanelGroup({
  className,
  layoutId,
  panelIds,
  persistLayout = true,
  onLayoutSettled,
  ...props
}: Omit<GroupProps, "defaultLayout" | "onLayoutChange" | "onLayoutChanged"> & {
  /** 持久化 key，对应 useDefaultLayout 的 id */
  layoutId: string;
  /** 条件渲染面板时需要传当前可见面板的 id 列表 */
  panelIds?: string[];
  /** 是否把布局写进 localStorage；临时布局（全屏）必须传 false。 */
  persistLayout?: boolean;
  /** 布局停止变化后回调（含库内部重校验导致的布局变化），用于外层按目标态修正。 */
  onLayoutSettled?: (layout: Layout) => void;
}) {
  const { defaultLayout, onLayoutChange } = useDefaultLayout({
    id: layoutId,
    panelIds,
  });

  // 回调必须保持引用稳定：Group 内部的注册 effect 依赖 props，
  // 每次 render 换一个函数会让面板组反复重新注册、把受控布局重置回默认值。
  const persistLayoutRef = useRef(persistLayout);
  persistLayoutRef.current = persistLayout;
  const persistRef = useRef(onLayoutChange);
  persistRef.current = onLayoutChange;
  const onLayoutSettledRef = useRef(onLayoutSettled);
  onLayoutSettledRef.current = onLayoutSettled;

  const handleLayoutChange = useCallback((layout: Layout) => {
    // 退化布局（全 0 或总和不等于 100）不写盘：写进去之后库每次挂载都会原样还原，
    // 界面会永久停在"面板全折叠"且没有自愈路径（见 isUsableLayout 注释）。
    if (!persistLayoutRef.current || !isUsableLayout(layout)) {
      return;
    }
    persistRef.current(layout);
  }, []);

  // 只有一条写入路径：连续变化走 onLayoutChange（带库内置 debounce），
  // onLayoutChanged 只做"布局稳定"通知，避免同一份布局被写两次。
  const handleLayoutSettled = useCallback((layout: Layout) => {
    onLayoutSettledRef.current?.(layout);
  }, []);

  return (
    <Group
      className={cn("flex h-full w-full", className)}
      // 读盘时同样丢弃退化布局：历史版本可能已经把全 0 写过一次，不能让它再被恢复。
      defaultLayout={isUsableLayout(defaultLayout) ? defaultLayout : undefined}
      // onLayoutChanged 只在指针释放等"布局稳定"之后回调；除了原有的持久化路径
      // （连续变化仍走 onLayoutChange 的 debounce），它还承担"外层按目标态修正布局"的触发点：
      // 全屏布局会被库重校验成 35/65，必须在稳定后拉回 0/100。
      onLayoutChange={handleLayoutChange}
      onLayoutChanged={handleLayoutSettled}
      {...props}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  ResizablePanel                                                     */
/* ------------------------------------------------------------------ */

const ResizablePanel = Panel;
type ResizablePanelProps = PanelProps;

/* ------------------------------------------------------------------ */
/*  ResizableHandle                                                    */
/* ------------------------------------------------------------------ */

function ResizableHandle({ className, ...props }: SeparatorProps) {
  return (
    <Separator
      // react-resizable-panels 的 Separator 不会暴露 data-orientation，
      // 实际输出的是 aria-orientation，而且方向和 PanelGroup 相反。
      // 之前写的 data-[orientation=...] 一直没有命中，所以 w-px / h-px 看起来“没生效”。

      className={cn(
        "group/handle relative flex shrink-0 items-center justify-center bg-transparent outline-none transition-colors focus:outline-none focus-visible:outline-none focus-visible:bg-border-hover/60 focus-visible:ring-0",
        "hover:bg-border-hover/60 data-[separator=hover]:bg-border-hover/60 data-[separator=active]:bg-border-hover z-10",

        // react-resizable-panels 会在 pointerdown 时主动 focus 当前 Separator，
        // 如果这里不接管 focus 样式，Chromium 会给可聚焦的 role=separator 画默认黄色高亮。
        // 终端/浏览器打开后颜色恢复，本质上只是焦点被转移了，不是布局自己修好了。
        "aria-[orientation=vertical]:translate-x-px",
        "aria-[orientation=vertical]:my-6",
        "aria-[orientation=vertical]:w-px",
        "aria-[orientation=vertical]:h-[calc(100%-48px)]",
        "aria-[orientation=vertical]:[mask-image:linear-gradient(to_bottom,transparent_0%,black_18%,black_82%,transparent_100%)]",
        "aria-[orientation=vertical]:[-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,black_18%,black_82%,transparent_100%)]",

        "aria-[orientation=horizontal]:translate-y-px",
        "aria-[orientation=horizontal]:mx-6",
        "aria-[orientation=horizontal]:h-px",
        "aria-[orientation=horizontal]:w-[calc(100%-48px)]",
        "aria-[orientation=horizontal]:[mask-image:linear-gradient(to_right,transparent_0%,black_18%,black_82%,transparent_100%)]",
        "aria-[orientation=horizontal]:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_18%,black_82%,transparent_100%)]",

        className,
      )}
      {...props}
    >
      {/* <div
        className="z-10 flex items-center justify-center rounded-sm
          text-on-surface-muted/40
          transition-colors
          group-data-[orientation=horizontal]/handle:h-6
          group-data-[orientation=horizontal]/handle:w-3
          group-data-[orientation=vertical]/handle:h-3
          group-data-[orientation=vertical]/handle:w-6"
      >
        <GripVertical
          size={12}
          className="group-data-[orientation=vertical]/handle:hidden"
        />
        <GripHorizontal
          size={12}
          className="hidden group-data-[orientation=vertical]/handle:block"
        /> 
      </div>*/}
    </Separator>
  );
}

export { ResizablePanelGroup, ResizablePanel, ResizableHandle, type ResizablePanelProps };
