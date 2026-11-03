import type { ReactNode } from "react";
import { CircleSlash } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip.js";
import { cn } from "@/components/lib/utils.js";
import { UsageStatusDetail, usageStatusToneClass, type UsageStatusDetailModel } from "./UsageStatusDetail.js";
import type { UsageValueSegment } from "./resolveUsageStatusModel.js";

/**
 * 用量状态栏的单个格子：图标 + 分段数值。
 *
 * 有 detail 时挂到 tooltip 上。TooltipProvider 由外层的用量状态栏统一提供一次
 * （见 V4UsageStatusBar），本组件不再自带，避免每个格子各建一份 Radix 上下文树。
 * detailPanel 用于结构化面板：覆盖 TooltipContent 默认的 inline-flex/单行样式，
 * 让明细按块级两列布局铺开。
 *
 * priority 决定窄窗（<520px）是否折叠：high 恒显示，low 用容器查询在窄容器里
 * display:none。折叠只改显示，testid 与空态标记始终保留在 DOM 里。
 *
 * aria-label 用于给纯数值格补语义（屏幕阅读器读「速度: 0 t/s」而不是只有「速度」），
 * 因此仍需把分段拼成完整文本。empty 只在无真实数据时传 true。
 */
/** 分档颜色：红（危险/失败）、蓝（临近阈值）、绿（充足），默认走次要前景色。 */
function toneClass(tone: string | undefined): string {
  switch (tone) {
    case "error":
      return "text-destructive";
    case "info":
      return "text-sky-500";
    case "success":
      return "text-success";
    default:
      return "text-foreground-subtle";
  }
}

/** 分段颜色：主数值白色加粗（插件为 700），单位/次要信息灰色常规。 */
function segmentClass(tone: UsageValueSegment["tone"]): string | undefined {
  switch (tone) {
    case "primary":
      return "text-foreground font-bold";
    case "muted":
      return "text-foreground-subtle font-normal";
    default: {
      // 带档位色的主数值（速度、额度）同样要加粗，与其它格的主数值保持一致；
      // danger/warning/success/info/speed* 共用面板的同一张映射表。
      const toneColor = usageStatusToneClass(tone);
      return toneColor ? `${toneColor} font-bold` : undefined;
    }
  }
}

export function UsageStatusGroup(props: {
  icon: ReactNode;
  segments: readonly UsageValueSegment[];
  label: string;
  detail?: UsageStatusDetailModel;
  /** 明细是否为结构化多行面板（标题 + 键值行 + 说明）。 */
  detailPanel?: boolean;
  /** 数值分档颜色：error 红（失败/告警）、info 蓝（临近阈值）、success 绿（充足）。 */
  tone?: "default" | "error" | "info" | "warning" | "success" | "stale";
  /** 数据可能过期：只调透明度，与分档颜色正交（红/黄仍可见）。 */
  stale?: boolean;
  testId?: string;
  empty?: boolean;
  /** 容器宽度不足 520px 时是否折叠；默认恒显示。 */
  priority?: "high" | "low";
  /** 额外的悬停块最小宽度类（速度格用 min-w-[64px] 避免单符号时变成小方块）。 */
  minWidthClass?: string;
}) {
  const priority = props.priority ?? "high";
  // 折叠态不写 inline-flex，避免 display 工具类在编译产物里互相覆盖。
  const displayClass = priority === "low" ? "hidden @[520px]:inline-flex" : "inline-flex";
  // 仅在有 detail（挂 tooltip）时才让格子可聚焦并显示焦点环，保证键盘/读屏用户能打开浮层
  // （WCAG 2.1.1）；无 detail 的纯展示格保持不可聚焦，不进 Tab 序列。
  const interactive = Boolean(props.detail);
  // 徽章段与主数值之间补一个空格，读屏不会把「24」和「2」连读成「242」。
  const valueText = props.segments
    .map((segment) => (segment.badge === "error" ? ` ${segment.text}` : segment.text))
    .join("")
    .trim();
  const body = (
    <span
      className={cn(
        // min-h-5 与文字行高对齐：所有格的 hover 底色高度一致。
        "min-h-5 items-center gap-1 tabular-nums",
        // 悬停反馈与仓库既有控件同规格（CodingPlanUsageNotice 的刷新按钮）：
        // px-1 + -mx-1 让底色向两侧各扩 4px，文字仍与工具栏左右边缘对齐。
        // 悬停底色统一为圆角矩形（参考图的高亮框）。
        // 外扩由容器 -mx-1 承担，格内不再用负 margin，否则最左/最右格的圆角会被
        // 容器的 overflow-hidden 裁平（这正是之前两次都没修好的原因）。
        "rounded-md",
        "px-1 transition-colors hover:bg-hover hover:text-foreground",
        displayClass,
        toneClass(props.tone),
        props.minWidthClass,
        // 过期数据调暗：仍可见，但与实时值区分开（与颜色分档正交）。
        props.tone === "stale" || props.stale ? "opacity-60" : undefined,
        interactive &&
          "cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused/30",
      )}
      tabIndex={interactive ? 0 : undefined}
      aria-label={`${props.label}: ${valueText}`}
      data-testid={props.testId}
      data-usage-statusbar-priority={priority}
      data-usage-statusbar-empty={props.empty ? "true" : undefined}
    >
      <span
        className={cn(
          "inline-flex size-3.5 items-center justify-center",
          toneClass(props.tone),
        )}
      >
        {props.icon}
      </span>
      {/* 数值容器也走 flex 居中：否则徽章按文字基线对齐，会和左侧图标/数字错位。 */}
      <span className="inline-flex items-center gap-0.5">
        {props.segments.map((segment, index) =>
          // 错误徽章：独立圆角块，红底（destructive/15）+ 红图标 + 红数字，紧跟主数值。
          // 颜色全部走主题 token，不新增十六进制色值。
          segment.badge === "error" ? (
            <span
              key={`${index}-${segment.text}`}
              // 徽章始终红色（参考图）：圆角底色 + 红色图标与数字，图标与数字垂直居中。
              className="ml-1 inline-flex h-4 items-center justify-center gap-0.5 rounded-full bg-destructive/15 px-1 leading-none text-destructive"
            >
              <CircleSlash className="size-3 shrink-0" aria-hidden />
              <span className="leading-none tabular-nums">{segment.text}</span>
            </span>
          ) : (
            <span key={`${index}-${segment.text}`} className={segmentClass(segment.tone)}>
              {segment.text}
            </span>
          ),
        )}
      </span>
    </span>
  );
  if (!props.detail) return body;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{body}</TooltipTrigger>
      <TooltipContent
        side="top"
        // 面板与状态栏之间留出间距，避免浮层压住下面的格子（参考图 2）。
        sideOffset={props.detailPanel ? 10 : 0}
        // 结构化面板：沿用仓库同类浮层（上下文面板 PopoverContent）的视觉规格——
        // rounded-xl / bg-popover / shadow-md / border，而不是默认的 tooltip 单行胶囊。
        className={
          props.detailPanel
            ? "block w-auto max-w-none rounded-xl border border-border bg-popover p-2.5 text-ui-caption text-popover-foreground shadow-md"
            : undefined
        }
      >
        <UsageStatusDetail {...props.detail} />
      </TooltipContent>
    </Tooltip>
  );
}
