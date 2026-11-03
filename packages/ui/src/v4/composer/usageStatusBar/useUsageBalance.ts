import { useEffect, useState } from "react";
import type { UsageBalanceSnapshot, UsageBalanceUnavailableReason } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import type {
  UsageStatusDetailModel,
  UsageStatusDetailNotePart,
} from "./UsageStatusDetail.js";

/** 挂载时查一次，之后每 5 分钟刷新（60s 级轮询留待后续按需接入）。 */
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

/** 远端 workspace 未装配额度链路时的稳定错误码。 */
const USAGE_STATS_UNAVAILABLE = "usage_stats_unavailable";

/** 币种符号；未知币种回退成「CODE 金额」，绝不吞掉币种信息。 */
const CURRENCY_SYMBOLS: Readonly<Record<string, string>> = { CNY: "¥", USD: "$" };

/** 套餐窗口用到这个比例开始预警 / 告警（已用口径）。 */
const PLAN_WARNING_PCT = 70;
const PLAN_DANGER_PCT = 90;

/** 余额分档阈值（按币种）；未列出的币种不做分级，避免用错购买力口径。 */
const BALANCE_SCALES: Readonly<Record<string, { warning: number; danger: number }>> = {
  CNY: { warning: 50, danger: 10 },
  USD: { warning: 5, danger: 1 },
};

/** 额度格要渲染的最终文案；null 表示整格不显示。 */
export interface UsageQuotaCell {
  text: string;
  /** 结构化悬停面板；undefined 表示不挂 tooltip。 */
  detail?: UsageStatusDetailModel;
  /** 数值分档：套餐按已用比例、余额按币种金额（红/蓝/绿三档）。 */
  tone?: "danger" | "info" | "success";
  /** 数据可能过期（沿用上次成功值）。 */
  stale?: boolean;
  /** 无真实数据（查询不可用）时置 true，供 testid 断言空态。 */
  empty?: boolean;
}

/** 额度面板的本地化文案（由组件的 useQuinIntl() 注入）。 */
export interface UsageQuotaFormat {
  reason: (reason: UsageBalanceUnavailableReason) => string;
  stale: () => string;
  title: string;
  balance: string;
  status: string;
  /**
   * 档位说明：告诉用户什么数值会变红/蓝/绿。
   * 返回分段数组（金额与百分比都已格式化），便于面板里逐段着色；
   * 段内空格由 i18n 文案自带，拼接后中英都不出现「·」。
   */
  scale: (input: {
    kind: "plan" | "balance";
    danger: string;
    warning: string;
  }) => ReadonlyArray<UsageStatusDetailNotePart>;
}

/** 金额保留两位小数并带上币种符号。 */
export function formatQuotaAmount(amount: number, currency: string): string {
  const fixed = amount.toFixed(2);
  const symbol = CURRENCY_SYMBOLS[currency] ?? CURRENCY_SYMBOLS[currency.toUpperCase()];
  return symbol ? `${symbol}${fixed}` : `${currency} ${fixed}`;
}

/** 百分比：整数不带小数，非整数保留一位（14 / 14.3）。 */
function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}

/**
 * 纯函数：把额度快照折成状态栏文案与结构化面板。
 *
 * - `null`（该 provider 未配置 / 无适配器）→ 整格隐藏；
 * - `balance` → 单元格 `¥42.18` / `$37.50`，面板给出余额行；
 * - `plan` → 首个窗口 `5h 14%`，面板逐个列出窗口用量；
 * - `unavailableReason` → `—` + 五种原因文案（面板状态行）；
 * - `stale` → 单元格追加 `·` 并调暗，面板说明注明数据可能过期。
 */
export function resolveUsageQuotaCell(
  snapshot: UsageBalanceSnapshot | null,
  format: UsageQuotaFormat,
): UsageQuotaCell | null {
  if (!snapshot) return null;
  const staleNote = snapshot.stale ? format.stale() : undefined;

  if (snapshot.unavailableReason) {
    const reason = format.reason(snapshot.unavailableReason);
    return {
      text: "—",
      // stale 的不可用快照同样要保留过期标记，不能只给原因吞掉「数据可能过期」。
      detail: {
        title: format.title,
        rows: [{ label: format.status, value: reason }],
        ...(staleNote ? { note: staleNote } : {}),
      },
      empty: true,
      ...(snapshot.stale ? { stale: true } : {}),
    };
  }

  const text = snapshot.kind === "plan" ? planText(snapshot) : balanceText(snapshot);

  if (!text) {
    // 成功快照缺字段属于适配器契约违约：按解析失败呈现，不伪造 0。
    return {
      text: "—",
      detail: {
        title: format.title,
        rows: [{ label: format.status, value: format.reason("parse_error") }],
      },
      empty: true,
    };
  }

  const detail =
    snapshot.kind === "plan" ? planDetail(snapshot, format) : balanceDetail(snapshot, format);
  // 面板里同时给「档位规则」与「数据可能过期」，让颜色阈值可解释、过期可感知。
  // 档位说明是分段数组（红/蓝/绿各自着色）；stale 作为最后一段以默认色追加。
  const scaleParts = quotaScaleParts(snapshot, format);
  const notedDetail: UsageStatusDetailModel = scaleParts
    ? {
        ...detail,
        noteParts: staleNote ? [...scaleParts, { text: ` ${staleNote}` }] : scaleParts,
      }
    : staleNote
      ? { ...detail, note: staleNote }
      : detail;
  const tone = quotaTone(snapshot);
  return {
    text: snapshot.stale ? `${text} ·` : text,
    detail: notedDetail,
    ...(tone ? { tone } : {}),
    ...(snapshot.stale ? { stale: true } : {}),
  };
}

/** 数值分档：套餐看已用比例峰值，余额看币种金额；没有可用数值时不分级。 */
function quotaTone(snapshot: UsageBalanceSnapshot): "danger" | "info" | "success" | undefined {
  if (snapshot.kind === "plan") {
    const percents = (snapshot.windows ?? [])
      .map((window) => window.usedPct)
      .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
    if (percents.length === 0) return undefined;
    const peak = Math.max(...percents);
    if (peak >= PLAN_DANGER_PCT) return "danger";
    if (peak >= PLAN_WARNING_PCT) return "info";
    return "success";
  }
  const currency = snapshot.balance?.currency?.toUpperCase();
  const scale = currency ? BALANCE_SCALES[currency] : undefined;
  const amount = snapshot.balance?.amount;
  if (!scale || typeof amount !== "number" || !Number.isFinite(amount)) return undefined;
  if (amount <= scale.danger) return "danger";
  if (amount <= scale.warning) return "info";
  return "success";
}

/** 档位说明：把「多少会变红/蓝/绿」写成面板里的分段文案，用户不用猜。 */
function quotaScaleParts(
  snapshot: UsageBalanceSnapshot,
  format: UsageQuotaFormat,
): ReadonlyArray<UsageStatusDetailNotePart> | undefined {
  if (snapshot.kind === "plan") {
    return format.scale({
      kind: "plan",
      danger: `${PLAN_DANGER_PCT}%`,
      warning: `${PLAN_WARNING_PCT}%`,
    });
  }
  const currency = snapshot.balance?.currency?.toUpperCase();
  const scale = currency ? BALANCE_SCALES[currency] : undefined;
  if (!currency || !scale) return undefined;
  return format.scale({
    kind: "balance",
    danger: formatQuotaAmount(scale.danger, currency),
    warning: formatQuotaAmount(scale.warning, currency),
  });
}

function balanceDetail(
  snapshot: UsageBalanceSnapshot,
  format: UsageQuotaFormat,
): UsageStatusDetailModel {
  const balance = snapshot.balance;
  const value =
    balance && Number.isFinite(balance.amount)
      ? formatQuotaAmount(balance.amount, balance.currency)
      : "—";
  // 余额行与状态栏格子用同一分档色，面板里的金额和格子颜色一致。
  const tone = quotaTone(snapshot);
  return {
    title: format.title,
    rows: [{ label: format.balance, value, ...(tone ? { tone } : {}) }],
  };
}

/** 套餐：逐窗口列出行；usedPct 缺失时显示 —，不补 0。 */
function planDetail(
  snapshot: UsageBalanceSnapshot,
  format: UsageQuotaFormat,
): UsageStatusDetailModel {
  const rows = (snapshot.windows ?? []).map((window) => ({
    label: window.label,
    value:
      window.usedPct === undefined || !Number.isFinite(window.usedPct)
        ? "—"
        : formatPercent(window.usedPct),
  }));
  return { title: format.title, rows };
}

function balanceText(snapshot: UsageBalanceSnapshot): string | null {
  const balance = snapshot.balance;
  if (!balance || !Number.isFinite(balance.amount)) return null;
  return formatQuotaAmount(balance.amount, balance.currency);
}

function planText(snapshot: UsageBalanceSnapshot): string | null {
  const first = snapshot.windows?.[0];
  if (!first) return null;
  if (first.usedPct === undefined || !Number.isFinite(first.usedPct)) return first.label;
  return `${first.label} ${formatPercent(first.usedPct)}`;
}

interface UsageBalanceState {
  snapshot: UsageBalanceSnapshot | null;
  /** 是否渲染额度格：null 结果与能力不可用都保持隐藏。 */
  visible: boolean;
  /** 非能力缺失的查询失败：显示「—」并给出网络原因。 */
  failed: boolean;
}

const INITIAL_STATE: UsageBalanceState = { snapshot: null, visible: false, failed: false };

function isUsageStatsUnavailableError(error: unknown): boolean {
  if (typeof error === "object" && error !== null) {
    const code = (error as { code?: unknown }).code;
    if (code === USAGE_STATS_UNAVAILABLE) return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  return message.includes(USAGE_STATS_UNAVAILABLE);
}

/**
 * 当前 provider 的额度格数据。
 *
 * renderer 只传 providerId / templateId，凭据由服务端读取；本钩子不发任何直接网络请求。
 * 挂载查询一次并每 5 分钟刷新，切换 provider 时丢弃上一家的迟到结果。
 */
export function useUsageBalance(input: {
  providerId?: string;
  templateId?: string;
}): UsageQuotaCell | null {
  const { intl } = useQuinIntl();
  // 额度是可选能力：无 ServiceProvider 的独立渲染场景下整格不渲染，而不是抛错。
  const services = useOptionalServices();
  const service = services?.usageStatsService;
  const { providerId, templateId } = input;
  const [state, setState] = useState<UsageBalanceState>(INITIAL_STATE);

  useEffect(() => {
    if (!providerId || !service) {
      setState(INITIAL_STATE);
      return;
    }
    let cancelled = false;
    // 切换 provider 时先清空：新数据回来前不能继续显示上一家的余额。
    setState(INITIAL_STATE);

    const load = async (): Promise<void> => {
      try {
        const snapshot = await service.getUsageBalance({
          providerId,
          ...(templateId ? { templateId } : {}),
        });
        if (cancelled) return;
        setState({ snapshot, visible: snapshot !== null, failed: false });
      } catch (error) {
        if (cancelled) return;
        // 能力缺失是确定性事实，静默隐藏；其他失败让用户看到「暂时查不到」。
        if (isUsageStatsUnavailableError(error)) {
          setState(INITIAL_STATE);
        } else {
          setState({ snapshot: null, visible: true, failed: true });
        }
      }
    };

    void load();
    const timer = setInterval(() => void load(), REFRESH_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [providerId, templateId, service]);

  if (!state.visible) return null;

  const cell =
    state.snapshot !== null
      ? resolveUsageQuotaCell(state.snapshot, {
          reason: (reason) => intl.formatMessage({ id: `usageStatusBar.quotaReason.${reason}` }),
          stale: () => intl.formatMessage({ id: "usageStatusBar.quotaStale" }),
          title: intl.formatMessage({ id: "usageStatusBar.quota" }),
          balance: intl.formatMessage({ id: "usageStatusBar.detail.balance" }),
          status: intl.formatMessage({ id: "usageStatusBar.detail.status" }),
          // 档位说明拆成片段键再拼段落，避免整句翻译锁死语言顺序；
          // 红/蓝/绿三段各自带 tone，由面板按主题色渲染。
          scale: ({ kind, danger, warning }) => {
            const plan = kind === "plan";
            return [
              { text: intl.formatMessage({ id: "usageStatusBar.quotaScale.prefix" }) },
              {
                text: intl.formatMessage(
                  {
                    id: plan
                      ? "usageStatusBar.quotaScale.planDanger"
                      : "usageStatusBar.quotaScale.balanceDanger",
                  },
                  { value: danger },
                ),
              },
              {
                text: intl.formatMessage({ id: "usageStatusBar.quotaScale.red" }),
                tone: "danger",
              },
              {
                text: intl.formatMessage(
                  {
                    id: plan
                      ? "usageStatusBar.quotaScale.planWarn"
                      : "usageStatusBar.quotaScale.balanceWarn",
                  },
                  { value: warning },
                ),
              },
              {
                text: intl.formatMessage({ id: "usageStatusBar.quotaScale.blue" }),
                tone: "info",
              },
              { text: intl.formatMessage({ id: "usageStatusBar.quotaScale.otherwise" }) },
              {
                text: intl.formatMessage({ id: "usageStatusBar.quotaScale.green" }),
                tone: "success",
              },
            ];
          },
        })
      : null;
  if (cell) return cell;
  if (state.failed) {
    return {
      text: "—",
      detail: {
        title: intl.formatMessage({ id: "usageStatusBar.quota" }),
        rows: [
          {
            label: intl.formatMessage({ id: "usageStatusBar.detail.status" }),
            value: intl.formatMessage({ id: "usageStatusBar.quotaReason.network" }),
          },
        ],
      },
      empty: true,
    };
  }
  return null;
}
