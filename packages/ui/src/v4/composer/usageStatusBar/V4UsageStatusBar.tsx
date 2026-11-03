import {
  Activity,
  CalendarDays,
  CircleGauge,
  GitBranch,
  MessagesSquare,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";
import { useMemo } from "react";
import type {
  ConversationRow,
  SessionUsageState,
  SubagentRow,
  TurnHeaderRow,
} from "@quin/shared/quin-protocol-v4";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import {
  resolveUsageStatusModel,
  type UsageStatusDetailLabels,
} from "./resolveUsageStatusModel.js";
import { useTodayUsage } from "./useTodayUsage.js";
import { useUsageBalance } from "./useUsageBalance.js";
import { useSessionUsageDetail } from "./useSessionUsageDetail.js";
import { UsageStatusGroup } from "./UsageStatusGroup.js";

/**
 * 对话输入框下方的单行用量状态栏。
 *
 * 设计约定：常驻在输入卡内底部（工具栏下一行），格子常驻（零值也展示），
 * 整行撑满卡片内容区（与工具栏「+」左缘、发送按钮右缘对齐），分组之间用 1px 竖线
 * 分隔并由 justify-between 均匀分布，不提供齿轮/设置入口。
 * 七格指标（速度/本轮/会话/工具/上下文/今日/子智能体）走 resolveUsageStatusModel；今日由
 * useTodayUsage 从 App Usage 的 dailyModelUsage 求和（按浏览器本地时区取当天），未就绪且
 * 从未成功时显示 `—`（未知语义，不冒充 0）。数值文案（「N次 / N轮 / N运行中」）由 useQuinIntl() 的模板注入
 * 模型层，空格随 locale 走（en：「N req」），避免中英混排；未知判定用模型返回的
 * unknown 布尔，不比对本地化文本。locale 同时交给 formatTokens 决定 万/亿 还是 K/M 的紧凑写法。
 *
 * 工具与子智能体由组件从 rowsWindow 过滤（kind === "toolCall" / "subagent"），Composer
 * 只负责传窗口，不承载业务口径：工具错误数按「当前可见行」近似，明细里已注明来源。
 *
 * 悬停明细：各格把模型给的结构化 detail（标题/键值行/说明）交给 UsageStatusGroup，
 * undefined 表示暂无明细，组件层不再包 Tooltip。
 *
 * 窄窗折叠：容器声明 [container-type:inline-size]，用 Tailwind 容器查询按「状态栏自身
 * 宽度」而非窗口宽度折叠。低优先级格（本轮/会话/工具/今日/子智能体）在 <520px 隐藏，速度与
 * 上下文恒显示；折叠只改 display，testid 与空态标记不受影响，分组顺序也不变。
 *
 * TooltipProvider：这里包一层是给独立挂载/单测的兜底；正常路径复用 Root 根层的 Provider，
 * 多包一层 Radix 上下文树的成本可以忽略。
 */
export function V4UsageStatusBar(props: {
  usage: SessionUsageState | null;
  turn: TurnHeaderRow | null;
  locale: string;
  /** 流式阶段的估算速率（cps 语义上的 token/s），完成态会被真实速率覆盖。 */
  streamRate?: number | null;
  /** 当前可见行窗口；工具与子智能体口径由组件自行过滤，调用方不写业务逻辑。 */
  rowsWindow?: readonly ConversationRow[];
  /** 当前选择 provider；缺省不渲染额度格（额度查询是可选能力）。 */
  providerId?: string;
  /** 自定义 provider 的模板 id，用于命中内置额度适配器。 */
  templateId?: string;
  /**
   * 「今日」格的刷新信号：最近一个已完成 turn 的 endedAt（回退 startedAt）。
   * 变化时重取今日合计（仍受 60s 缓存约束），让常驻状态栏在对话推进后跟得上。
   */
  todayRefreshKey?: number;
  /**
   * 当前会话 id：用于拉取单会话明细（请求数 / 时间范围 / 按模型 / 最近一轮速度）。
   * 草稿态或旧 CLI 未提供时保持 undefined/null，对应明细位置降级为 `—`。
   */
  sessionId?: string | null;
}) {
  const { intl } = useQuinIntl();
  // 会话明细复用 todayRefreshKey 作为刷新信号：一轮结束时两个面板一起跟上。
  const sessionDetail = useSessionUsageDetail({
    sessionId: props.sessionId ?? null,
    refreshKey: props.todayRefreshKey,
  });
  // 窗口过滤按引用缓存：composer 随流式高频重渲染，行数组未变时不重复扫描。
  const { toolErrorRows, subagentRows } = useMemo(() => {
    const rows = props.rowsWindow ?? [];
    return {
      toolErrorRows: rows.filter((row) => row.kind === "toolCall" && row.status === "error").length,
      subagentRows: rows.filter((row): row is SubagentRow => row.kind === "subagent"),
    };
  }, [props.rowsWindow]);
  const detailLabels: UsageStatusDetailLabels = {
    turnTitle: (requests) =>
      intl.formatMessage({ id: "usageStatusBar.detail.turnTitle" }, { requests }),
    sessionTitle: intl.formatMessage({ id: "usageStatusBar.detail.sessionTitle" }),
    sessionTotal: intl.formatMessage({ id: "usageStatusBar.detail.sessionTotal" }),
    sessionScale: intl.formatMessage({ id: "usageStatusBar.detail.sessionScale" }),
    sessionRange: (range) =>
      intl.formatMessage({ id: "usageStatusBar.detail.sessionRange" }, { range }),
    rangeEmpty: intl.formatMessage({ id: "usageStatusBar.detail.rangeEmpty" }),
    model: intl.formatMessage({ id: "usageStatusBar.detail.model" }),
    outputSpeed: intl.formatMessage({ id: "usageStatusBar.detail.outputSpeed" }),
    unratedNote: (tokens) =>
      intl.formatMessage({ id: "usageStatusBar.detail.unratedNote" }, { tokens }),
    contextTitle: intl.formatMessage({ id: "usageStatusBar.detail.contextTitle" }),
    speedTitle: intl.formatMessage({ id: "usageStatusBar.detail.speedTitle" }),
    speedCurrent: intl.formatMessage({ id: "usageStatusBar.detail.speedCurrent" }),
    speedTier: intl.formatMessage({ id: "usageStatusBar.detail.speedTier" }),
    speedScope: intl.formatMessage({ id: "usageStatusBar.detail.speedScope" }),
    speedScopeText: intl.formatMessage({ id: "usageStatusBar.detail.speedScopeText" }),
    speedTierNames: Array.from({ length: 10 }, (_, index) =>
      intl.formatMessage({ id: `usageStatusBar.speedTier.${index}` }),
    ),
    speedAverage: intl.formatMessage({ id: "usageStatusBar.detail.speedAverage" }),
    speedRecent: intl.formatMessage({ id: "usageStatusBar.detail.speedRecent" }),
    speedSource: intl.formatMessage({ id: "usageStatusBar.detail.speedSource" }),
    speedSourceCompleted: intl.formatMessage({ id: "usageStatusBar.detail.speedSourceCompleted" }),
    speedSourceStream: intl.formatMessage({ id: "usageStatusBar.detail.speedSourceStream" }),
    speedNote: intl.formatMessage({ id: "usageStatusBar.detail.speedNote" }),
    speedScaleTitle: intl.formatMessage({ id: "usageStatusBar.detail.speedScale.title" }),
    speedScaleLabels: [
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.lt40" }),
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.40to70" }),
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.70to150" }),
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.150to200" }),
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.200to300" }),
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.300to500" }),
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.500to800" }),
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.800to1000" }),
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.1000to2000" }),
      intl.formatMessage({ id: "usageStatusBar.detail.speedScale.gt2000" }),
    ],
    toolTitle: (calls) =>
      intl.formatMessage({ id: "usageStatusBar.detail.toolTitle" }, { calls }),
    toolErrorsSuffix: (errors) =>
      intl.formatMessage({ id: "usageStatusBar.detail.toolErrorsSuffix" }, { errors }),
    toolCallCount: (calls) =>
      intl.formatMessage({ id: "usageStatusBar.detail.toolCallCount" }, { calls }),
    toolsEmpty: intl.formatMessage({ id: "usageStatusBar.detail.toolsEmpty" }),
    subagentPanelTitle: intl.formatMessage({ id: "usageStatusBar.detail.subagentPanelTitle" }),
    subagentSeparateNote: intl.formatMessage({
      id: "usageStatusBar.detail.subagentSeparateNote",
    }),
    input: intl.formatMessage({ id: "usageStatusBar.detail.input" }),
    output: intl.formatMessage({ id: "usageStatusBar.detail.output" }),
    cacheHit: intl.formatMessage({ id: "usageStatusBar.detail.cacheHit" }),
    cacheHitInline: (pct) =>
      intl.formatMessage({ id: "usageStatusBar.detail.cacheHitInline" }, { pct }),
    requests: intl.formatMessage({ id: "usageStatusBar.detail.requests" }),
    perRequestDuration: intl.formatMessage({ id: "usageStatusBar.detail.perRequestDuration" }),
    firstTokenLatency: intl.formatMessage({ id: "usageStatusBar.detail.firstTokenLatency" }),
    totalDuration: intl.formatMessage({ id: "usageStatusBar.detail.totalDuration" }),
    used: intl.formatMessage({ id: "usageStatusBar.detail.used" }),
    max: intl.formatMessage({ id: "usageStatusBar.detail.max" }),
    remaining: intl.formatMessage({ id: "usageStatusBar.detail.remaining" }),
    toCompactThreshold: intl.formatMessage({ id: "usageStatusBar.detail.toCompactThreshold" }),
    calls: intl.formatMessage({ id: "usageStatusBar.detail.calls" }),
    errors: intl.formatMessage({ id: "usageStatusBar.detail.errors" }),
    runningStatus: intl.formatMessage({ id: "usageStatusBar.detail.runningStatus" }),
    noneRunning: intl.formatMessage({ id: "usageStatusBar.detail.subagentNoneRunning" }),
    runningCount: (count) =>
      intl.formatMessage({ id: "usageStatusBar.detail.subagentRunningCount" }, { count }),
    turnNote: intl.formatMessage({ id: "usageStatusBar.detail.turnNote" }),
    contextNote: intl.formatMessage({ id: "usageStatusBar.detail.contextNote" }),
    toolsNote: intl.formatMessage({ id: "usageStatusBar.detail.toolsNote" }),
  };
  const model = resolveUsageStatusModel({
    usage: props.usage,
    turn: props.turn,
    locale: props.locale,
    streamRate: props.streamRate ?? null,
    toolErrorRows,
    subagentRows,
    sessionDetail,
    format: {
      requests: (count) => intl.formatMessage({ id: "usageStatusBar.count.requests" }, { count }),
      turns: (count) => intl.formatMessage({ id: "usageStatusBar.count.turns" }, { count }),
      subagentRunning: (running) =>
        intl.formatMessage({ id: "usageStatusBar.subagentRunning" }, { running }),
      detail: detailLabels,
    },
  });

  return (
    <TooltipProvider>
      <div
        className="-mx-1 -mt-1 flex min-w-0 items-center justify-between overflow-hidden py-0.5 text-ui-caption text-foreground-subtle [container-type:inline-size]"
        data-usage-statusbar="true"
      >
        <UsageStatusGroup
          icon={<Zap className="size-3.5" />}
          segments={model.speed}
          label={intl.formatMessage({ id: "usageStatusBar.speed" })}
          detail={model.speedDetail}
          detailPanel
          // 速度格只有一个单位（— / 48.6 t/s）时，给 hover 块一个最小宽度，避免变成窄方块。
          minWidthClass="min-w-[64px]"
          testId="usage-statusbar-speed"
          empty={model.unknown.speed}
          priority="high"
        />
        <UsageStatusDivider />
        <UsageStatusGroup
          icon={<Activity className="size-3.5" />}
          segments={model.turn}
          label={intl.formatMessage({ id: "usageStatusBar.turn" })}
          detail={model.turnDetail}
          detailPanel
          testId="usage-statusbar-turn"
          empty={model.unknown.turn}
          priority="low"
        />
        <UsageStatusDivider />
        <UsageStatusGroup
          icon={<MessagesSquare className="size-3.5" />}
          segments={model.session}
          label={intl.formatMessage({ id: "usageStatusBar.session" })}
          detail={model.sessionDetail}
          detailPanel
          testId="usage-statusbar-session"
          priority="low"
        />
        <UsageStatusDivider />
        <UsageStatusGroup
          icon={<CircleGauge className="size-3.5" />}
          segments={model.context}
          label={intl.formatMessage({ id: "usageStatusBar.context" })}
          detail={model.contextDetail}
          detailPanel
          testId="usage-statusbar-context"
          empty={model.unknown.context}
          priority="high"
        />
        <UsageStatusDivider />
        <UsageStatusGroup
          icon={<Wrench className="size-3.5" />}
          segments={model.tool}
          label={intl.formatMessage({ id: "usageStatusBar.tool" })}
          detail={model.toolDetail}
          detailPanel
          // 冷恢复（unknown.tool）时整格已是「—」，即便窗口内有历史错误也不该染红。
          tone={model.toolErrors > 0 && !model.unknown.tool ? "error" : "default"}
          testId="usage-statusbar-tool"
          empty={model.unknown.tool}
          priority="low"
        />
        <UsageStatusDivider />
        <UsageTodayStatusGroup locale={props.locale} refreshKey={props.todayRefreshKey} />
        <UsageStatusDivider />
        <UsageStatusGroup
          icon={<GitBranch className="size-3.5" />}
          segments={model.subagent}
          label={intl.formatMessage({ id: "usageStatusBar.subagent" })}
          detail={model.subagentDetail}
          detailPanel
          testId="usage-statusbar-subagent"
          priority="low"
        />
        {props.providerId ? (
          <>
            <UsageStatusDivider />
            <UsageQuotaStatusGroup providerId={props.providerId} templateId={props.templateId} />
          </>
        ) : null}
      </div>
    </TooltipProvider>
  );
}

/** 分组之间的 1px 细分隔线：作为独立 flex 项参与 justify-between 分布，不参与折叠。 */
function UsageStatusDivider() {
  return (
    <span
      aria-hidden="true"
      className="h-3 w-px shrink-0 bg-border/60"
      data-usage-statusbar-divider="true"
    />
  );
}

/**
 * 今日格：数值来自 App Usage（agent 数据库按日聚合的 dailyModelUsage）。
 *
 * 纯渲染单测 / SSR 没有 ServiceProvider，拿不到 usageStatsService：此时数据从未就绪，
 * 按「未知」渲染 `—`（与其它格的未知语义一致），且不阻断整条状态栏（和额度格的隐藏策略不同——今日格常驻）。
 */
function UsageTodayStatusGroup(props: { locale: string; refreshKey?: number }) {
  const { intl } = useQuinIntl();
  const services = useOptionalServices();
  const label = intl.formatMessage({ id: "usageStatusBar.today" });
  if (!services) {
    return (
      <UsageStatusGroup
        icon={<CalendarDays className="size-3.5" />}
        segments={[{ text: "—" }]}
        label={label}
        detailPanel
        testId="usage-statusbar-today"
        empty
        priority="low"
      />
    );
  }
  // 单独组件承载取数 Hook，避免无服务场景也触发 useServices 的抛错。
  return <UsageTodayCell locale={props.locale} label={label} refreshKey={props.refreshKey} />;
}

function UsageTodayCell(props: { locale: string; label: string; refreshKey?: number }) {
  const { intl } = useQuinIntl();
  const cell = useTodayUsage(props.locale, props.refreshKey);
  const title = intl.formatMessage({ id: "usageStatusBar.detail.todayTitle" });
  // 今日三项分项：数据源未提供时 cell 已返回 —，这里不再补 0。
  const inputLabel = intl.formatMessage({ id: "usageStatusBar.detail.todayInput" });
  const outputLabel = intl.formatMessage({ id: "usageStatusBar.detail.todayOutput" });
  const requestsLabel = intl.formatMessage({ id: "usageStatusBar.detail.todayRequests" });
  // 就绪或有旧值（stale）时才挂面板：从未成功过就没有可解释的数值，只留 `—`。
  const detail =
    cell.ready || cell.stale
      ? {
          title,
          rows: [
            { label: inputLabel, value: cell.inputText },
            { label: outputLabel, value: cell.outputText },
            { label: requestsLabel, value: cell.requestsText },
          ],
          // stale 时把「数据可能过期」并入说明，别把旧值当成实时值。
          note: cell.stale ? intl.formatMessage({ id: "usageStatusBar.quotaStale" }) : undefined,
        }
      : undefined;
  return (
    <UsageStatusGroup
      icon={<CalendarDays className="size-3.5" />}
      // 未就绪且从未成功过（无旧值）→ `—`；就绪后展示真实合计（主数值白色）。
      segments={
        cell.ready
          ? [{ text: cell.text, tone: "primary" }]
          : [{ text: "—" }]
      }
      label={props.label}
      detail={detail}
      detailPanel
      stale={cell.stale}
      testId="usage-statusbar-today"
      empty={!cell.ready}
      priority="low"
    />
  );
}

/**
 * 额度格：单独组件承载 Hook，未传 providerId 时整块不挂载，
 * 避免状态栏被服务依赖（useServices）绑定。
 */
function UsageQuotaStatusGroup(props: { providerId: string; templateId?: string }) {
  const { intl } = useQuinIntl();
  const cell = useUsageBalance({ providerId: props.providerId, templateId: props.templateId });
  if (!cell) return null;
  return (
    <UsageStatusGroup
      icon={<Wallet className="size-3.5" />}
      // 金额整段跟随档位色（红/蓝/绿），无档位时继承格子的默认前景色。
      segments={[{ text: cell.text, ...(cell.tone ? { tone: cell.tone } : {}) }]}
      label={intl.formatMessage({ id: "usageStatusBar.quota" })}
      detail={cell.detail}
      detailPanel
      // 额度分档：danger 复用红色，info 蓝、success 绿；过期与颜色正交，单独传 stale。
      tone={cell.tone === "danger" ? "error" : cell.tone}
      stale={cell.stale}
      testId="usage-statusbar-quota"
      empty={cell.empty}
      priority="low"
    />
  );
}
