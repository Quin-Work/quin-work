import type {
  UsageStatusDetailModel,
  UsageStatusDetailNotePart,
  UsageStatusTone,
} from "./UsageStatusDetail.js";
import type {
  UsageStatusDetailLabels,
  UsageValueSegment,
} from "./usageStatusModelTypes.js";

/**
 * 速度档位（t/s）：与参考图一致，按上界（不含）分十档。
 *
 * 最后一档用 `Infinity` 表示「≥2000」；区间标签由 i18n 按同一顺序注入，
 * 组件与模型层只认这个数组的顺序，不各自硬编码阈值。
 */
export interface SpeedTier {
  /** 上界（不含）。 */
  max: number;
  /** 该档的着色 tone。 */
  tone: UsageStatusTone;
}

export const SPEED_TIERS: readonly SpeedTier[] = [
  { max: 40, tone: "speed0" },
  { max: 70, tone: "speed1" },
  { max: 150, tone: "speed2" },
  // 150-200 青：项目没有 info-cyan token，用 Tailwind teal 色板。
  { max: 200, tone: "speed3" },
  // 200-300 蓝：复用既有 info（sky-500）。
  { max: 300, tone: "speed4" },
  { max: 500, tone: "speed5" },
  { max: 800, tone: "speed6" },
  { max: 1000, tone: "speed7" },
  { max: 2000, tone: "speed8" },
  { max: Number.POSITIVE_INFINITY, tone: "speed9" },
];

/**
 * 速率 → 档位 tone。未知/非有限返回 undefined（整格保持 `—`，不着色）。
 *
 * 负数按显示口径钳到 0（见 `formatSpeedValue`），因此归入 `<40` 红档，
 * 不让「显示 0 却是别的颜色」这种不一致出现。
 */
export function resolveSpeedTone(rate: number | null): UsageStatusTone | undefined {
  if (rate === null || !Number.isFinite(rate)) return undefined;
  const normalized = Math.max(0, rate);
  return SPEED_TIERS.find((tier) => normalized < tier.max)?.tone;
}

/** 未知值的统一呈现：不要用 0 冒充「没测到」。 */
const UNKNOWN = "—";

/** 速率数值：保留一位小数并去掉多余的 .0；负数钳制为 0。 */
export function formatSpeedValue(rate: number): string {
  return Math.max(0, rate).toFixed(1).replace(/\.0$/, "");
}

/** 速率分段：数值按速度档位着色，单位走次要色；无数据整格「—」。 */
export function speedSegments(rate: number | null): UsageValueSegment[] {
  if (rate === null) return [{ text: UNKNOWN }];
  return [
    { text: formatSpeedValue(rate), tone: resolveSpeedTone(rate) ?? "primary" },
    { text: " t/s", tone: "muted" },
  ];
}

/** 速率来源：完成态取真实生成时长；流式阶段用字符增量估算。 */
export type SpeedSource = "completed" | "stream" | null;

/**
 * 速度分档对照行：前缀不着色，十个区间各自按档位着色。
 * 段与段之间的分隔符写在这里（语言无关的视觉标点），区间文案全部来自 i18n。
 */
export function speedScaleParts(detail: UsageStatusDetailLabels): UsageStatusDetailNotePart[] {
  const parts: UsageStatusDetailNotePart[] = [{ text: detail.speedScaleTitle }];
  SPEED_TIERS.forEach((tier, index) => {
    const label = detail.speedScaleLabels[index];
    if (!label) return;
    parts.push({ text: `${index === 0 ? "" : " · "}${label}`, tone: tier.tone });
  });
  return parts;
}

/** 速率 → 「档位名 · 区间」（例：一般 · 40-70）。未知返回 —。 */
export function speedTierLabel(rate: number | null, detail: UsageStatusDetailLabels): string {
  if (rate === null || !Number.isFinite(rate)) return UNKNOWN;
  const normalized = Math.max(0, rate);
  const index = SPEED_TIERS.findIndex((tier) => normalized < tier.max);
  if (index < 0) return UNKNOWN;
  const tier = SPEED_TIERS[index]!;
  const prev = index === 0 ? 0 : SPEED_TIERS[index - 1]!.max;
  const range =
    index === 0
      ? `<${tier.max}`
      : Number.isFinite(tier.max)
        ? `${prev}-${tier.max}`
        : `≥${prev}`;
  const name = detail.speedTierNames[index] ?? "";
  return name ? `${name} · ${range}` : range;
}

/**
 * 速度悬停面板（对齐参考图）：当前读数 / 最近一段 / 档位 / 口径 四行，
 * 其下是十档颜色对照，底部说明刷新口径。
 *
 * `rate` 是「当前读数」：会话平均优先、回退实时速率；`recentRate` 是「最近一段」：
 * DB 最近一轮的加权速度（没有时由调用方回退实时速率）。档位跟随当前读数。
 */
export function speedDetailModel(
  rate: number | null,
  recentRate: number | null,
  detail: UsageStatusDetailLabels,
): UsageStatusDetailModel {
  const current = rate === null ? UNKNOWN : `${formatSpeedValue(rate)} t/s`;
  const recent = recentRate === null ? UNKNOWN : `${formatSpeedValue(recentRate)} t/s`;
  return {
    title: detail.speedTitle,
    rows: [
      { label: detail.speedCurrent, value: current },
      { label: detail.speedRecent, value: recent },
      { label: detail.speedTier, value: speedTierLabel(rate, detail) },
    ],
    // 口径是整段说明，不走键值表（否则会跟随数值列右对齐）。
    description: { label: detail.speedScope, text: detail.speedScopeText },
    scaleParts: speedScaleParts(detail),
    note: detail.speedNote,
    wide: true,
  };
}
