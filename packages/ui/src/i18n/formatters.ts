import { useMemo } from "react";
import type { Locale } from "@luan/shared";
import { useLuanIntl } from "./IntlProvider.js";

/**
 * 区域格式的**统一入口**（PRD-Luan-Work.md FR-9.6 / FR-9.7）。
 *
 * 存在的理由只有一个：`new Intl.NumberFormat(undefined, …)` 与 `toLocaleString()` 跟随**系统**区域，
 * 而产品要的是跟随**应用语言**（FR-9.7 的原话：「日期/时间/数字/字节/token/货币全部跟随 App locale」）。
 * 用户在设置里把界面切成中文、日期却还是 `9/21/2026`，就是这条缺口的表现——
 * 而且它在英文系统上完全看不出来，只在中文系统的英文界面（或反过来）才现形。
 *
 * 两条使用规则：
 * - React 组件用 `useLocaleFormatters()`：它绑定当前应用语言，语言切换后自动重建。
 * - 非 React 代码（纯函数、导出逻辑）用 `createLocaleFormatters(locale)`：**必须显式传语言**，
 *   不要在里面偷偷读系统区域——那正是这条入口要消灭的东西。
 *
 * 字节与 token 的**格式策略**沿用仓库既有实现（`resource-manager/resourceUsageView.ts` 的
 * 1024 进制与位数规则），这里只把数字部分交给区域格式化：换的是"谁决定分隔符",
 * 不是"长什么样"。单位符号（B/KB/MB）在本产品里不做本地化。
 */

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB", "PB"] as const;

export interface LocaleFormatters {
  /** 1024 进制字节；位数策略与资源管理器一致。 */
  bytes(value: number): string;
  /** 大数缩写（1.2K / 3.4M），用于 token、命中次数这类量级展示。 */
  compactNumber(value: number): string;
  /** 美元成本；zh-CN 下是 `US$1.23`，en-US 下是 `$1.23`。 */
  currencyUSD(value: number): string;
  date(value: Date | number, options?: Intl.DateTimeFormatOptions): string;
  dateTime(value: Date | number, options?: Intl.DateTimeFormatOptions): string;
  /** 纯数字；可传 Intl 选项进一步收窄。 */
  number(value: number, options?: Intl.NumberFormatOptions): string;
  /**
   * 「完整日期 + 时间（含秒）」。字段集合刻意与 `toLocaleString()` 的默认值一致
   * （年/月/日/时/分/秒）——这样从旧写法迁过来时**外观不变**，变的只是它现在跟随应用语言。
   */
  preciseDateTime(value: Date | number): string;
  /** 0.42 → `42%`（入参是 0..1 的比例）。 */
  percent(value: number, options?: Intl.NumberFormatOptions): string;
  /**
   * 时间。**可传样式覆盖**：有些调用点刻意要 24 小时制或定宽（例如连接日志的时间戳），
   * 那种场景要换的是「分隔符与语言归属」，不是「顺手改成 12 小时制」。
   * 注意 Intl 的约束：给了具体字段（`hour`/`minute`）就不能再给 `timeStyle`，反之亦然，
   * 所以覆盖存在时不再附加 style 简写。
   */
  time(value: Date | number, options?: Intl.DateTimeFormatOptions): string;
}

export function createLocaleFormatters(locale: Locale): LocaleFormatters {
  const numberFormat = (options?: Intl.NumberFormatOptions): Intl.NumberFormat =>
    new Intl.NumberFormat(locale, options);

  return {
    bytes(value) {
      if (!Number.isFinite(value) || value <= 0) return "0 B";
      let scaled = value;
      let unitIndex = 0;
      while (scaled >= 1024 && unitIndex < BYTE_UNITS.length - 1) {
        scaled /= 1024;
        unitIndex += 1;
      }
      // 位数策略与既有实现一致：整数单位取整，三位数以上取整，其余保留一位小数。
      const digits = unitIndex === 0 ? 0 : scaled >= 100 ? 0 : 1;
      // `useGrouping: false`：既有实现（resource-manager 的 formatBytes）不做千分位，
      // 这里换的是「小数点/分隔符由语言决定」，不是「顺手把 1023 B 变成 1,023 B」。
      const text = numberFormat({
        maximumFractionDigits: digits,
        minimumFractionDigits: 0,
        useGrouping: false,
      }).format(scaled);
      return `${text} ${BYTE_UNITS[unitIndex] as string}`;
    },

    compactNumber(value) {
      return numberFormat({ maximumFractionDigits: 1, notation: "compact" }).format(value);
    },

    currencyUSD(value) {
      return numberFormat({ currency: "USD", style: "currency" }).format(value);
    },

    date(value, options) {
      return new Intl.DateTimeFormat(locale, options ?? { dateStyle: "medium" }).format(value);
    },

    dateTime(value, options) {
      return new Intl.DateTimeFormat(
        locale,
        options ?? { dateStyle: "short", timeStyle: "short" },
      ).format(value);
    },

    preciseDateTime(value) {
      return new Intl.DateTimeFormat(locale, {
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        month: "numeric",
        second: "numeric",
        year: "numeric",
      }).format(value);
    },

    number(value, options) {
      return numberFormat(options).format(value);
    },

    percent(value, options) {
      // 入参就是 0..1 的比例：`style: "percent"` 自身会做 ×100 与加号，
      // 再除一次 100 会让 42% 变成 0%（第一版就是这么错的）。
      return numberFormat({ style: "percent", ...options }).format(value);
    },

    time(value, options) {
      return new Intl.DateTimeFormat(locale, options ?? { timeStyle: "short" }).format(value);
    },
  };
}

/** 绑定当前应用语言的格式化器；语言切换后自动重建。 */
export function useLocaleFormatters(): LocaleFormatters {
  const { locale } = useLuanIntl();
  return useMemo(() => createLocaleFormatters(locale), [locale]);
}
