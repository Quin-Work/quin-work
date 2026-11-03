import type { V4UsageSessionDetailResult } from "@quin/shared/quin-protocol-v4";
import type {
  UsageStatusDetailModel,
  UsageStatusTone,
} from "./UsageStatusDetail.js";

/**
 * 状态栏视图模型的公开类型。
 *
 * 从 `resolveUsageStatusModel.ts` 拆出来：模型文件本身只保留构建函数，
 * 避免超过仓库 400 行/文件的上限；对外仍由 `resolveUsageStatusModel.js` 统一
 * re-export，调用方不需要改导入路径。
 */

/** 单会话用量明细的已知态（服务层整体 `null` 表示旧 CLI / 会话不存在）。 */
export type SessionUsageDetail = NonNullable<V4UsageSessionDetailResult>;

/** 格内数值分段：主数值高亮，单位与次要信息走次要色；分档色按速度/额度档位。 */
export interface UsageValueSegment {
  text: string;
  tone?: "primary" | "muted" | UsageStatusTone;
  /**
   * 独立徽章：`error` 渲染为红色圆角块（CircleSlash 图标 + 数字），紧跟主数值。
   * 与 `tone` 互斥使用——徽章自带底色与前景色，不再叠分段色。
   */
  badge?: "error";
}

/** 悬停面板里各字段的本地化标签（由组件的 useQuinIntl() 注入）。 */
export interface UsageStatusDetailLabels {
  turnTitle: (requests: number | string) => string;
  sessionTitle: string;
  /** 会话面板「总和」行标签。 */
  sessionTotal: string;
  /** 会话面板「规模」行标签（轮次 · 请求数）。 */
  sessionScale: string;
  /** 会话面板底部时间范围模板（{range}），取不到时传 — — —。 */
  sessionRange: (range: string) => string;
  /** 时间范围两侧都取不到时的整段占位（— — —）。 */
  rangeEmpty: string;
  /** 会话面板「按模型」小节标题。 */
  model: string;
  /** 本轮面板精确输出速度行标签。 */
  outputSpeed: string;
  /** 本轮面板「另有 N token 未参与测速」后缀（N 已按 locale 格式化）。 */
  unratedNote: (tokens: string) => string;
  contextTitle: string;
  /** 速度面板：标题、平均 / 最近 / 估算来源行与底部说明。 */
  speedTitle: string;
  /** 当前读数 / 最近一段 / 档位 / 口径 四个行标签。 */
  speedCurrent: string;
  speedRecent: string;
  speedTier: string;
  speedScope: string;
  speedScopeText: string;
  /** 十档档位名（与 SPEED_TIERS 顺序一一对应）。 */
  speedTierNames: readonly string[];
  /** 兼容旧字段：仍被部分面板引用。 */
  speedAverage: string;
  speedSource: string;
  speedSourceCompleted: string;
  speedSourceStream: string;
  speedNote: string;
  /** 速度分档对照前缀（如「速度档位：」）；与十个区间标签一起拼成一整行。 */
  speedScaleTitle: string;
  /** 十个速度区间标签，顺序必须与 SPEED_TIERS 一致（<40 … ✦≥2000）。 */
  speedScaleLabels: readonly string[];
  /** 工具面板标题，带本轮调用次数。 */
  toolTitle: (calls: number) => string;
  /** 工具面板标题/行内的错误后缀（例如「 · 错误 2」），单独渲染为红色。 */
  toolErrorsSuffix: (errors: number) => string;
  /** 工具分组行的调用次数（例如「16 次」）。 */
  toolCallCount: (calls: number) => string;
  /** 工具 0 次时的空态单行文案。 */
  toolsEmpty: string;
  /** 子代理面板标题与底部说明（独立统计口径）。 */
  subagentPanelTitle: string;
  subagentSeparateNote: string;
  input: string;
  output: string;
  cacheHit: string;
  /** 输入行的命中率后缀，例如「（命中 95%）」。 */
  cacheHitInline: (pct: string) => string;
  requests: string;
  perRequestDuration: string;
  firstTokenLatency: string;
  totalDuration: string;
  used: string;
  max: string;
  remaining: string;
  toCompactThreshold: string;
  calls: string;
  errors: string;
  runningStatus: string;
  noneRunning: string;
  runningCount: (count: number) => string;
  turnNote: string;
  contextNote: string;
  toolsNote: string;
}

/**
 * 数值文案由组件经 useQuinIntl() 注入，模型层不硬编码量词与空格：
 * en-US 的模板是「{count} req」，中文是「{count}次」，空格归属交给 locale。
 */
export interface UsageStatusFormat {
  requests: (count: number) => string;
  turns: (count: number) => string;
  /** 子智能体运行中文案（如「1运行中」），空格归属交给 locale。 */
  subagentRunning: (running: number) => string;
  detail: UsageStatusDetailLabels;
}

/** 状态栏各格指标（已格式化为可直接渲染的分段）。 */
export interface UsageStatusModel {
  speed: readonly UsageValueSegment[];
  /** 速度格恒有面板：当前读数取会话平均（回退实时速率），最近一段取 DB 最近一轮。 */
  speedDetail: UsageStatusDetailModel;
  turn: readonly UsageValueSegment[];
  /** 本轮悬停面板；无 turn 或请求数未知时为 undefined（不挂 tooltip）。 */
  turnDetail?: UsageStatusDetailModel;
  session: readonly UsageValueSegment[];
  sessionDetail?: UsageStatusDetailModel;
  context: readonly UsageValueSegment[];
  contextDetail?: UsageStatusDetailModel;
  /** 本轮工具调用次数；有错误时追加独立错误徽章（badge: "error"）。 */
  tool: readonly UsageValueSegment[];
  /** 当前可见行内的错误工具数，组件据此决定 error 色调。 */
  toolErrors: number;
  toolDetail?: UsageStatusDetailModel;
  /** 当前可见行内的子智能体总数；有运行中的附「· N运行中」。 */
  subagent: readonly UsageValueSegment[];
  /** 子代理格恒有面板：协议缺 token/请求数时逐行显示 —。 */
  subagentDetail: UsageStatusDetailModel;
  // 未知判定用布尔，组件据此决定空态标记与「—」，不再比对本地化文案。
  unknown: { speed: boolean; turn: boolean; context: boolean; tool: boolean };
}
