import assert from "node:assert/strict";
import test from "node:test";
import { createLocaleFormatters } from "../src/i18n/formatters.js";

/**
 * 区域格式统一入口（PRD-Luan-Work.md FR-9.6 / FR-9.7）。
 *
 * 断言的重点是**跟随应用语言而不是系统区域**：同一个值在 zh-CN 与 en-US 下必须给出各自的格式。
 * 这层差异在英文系统上完全看不出来，只在「中文系统 + 英文界面」或反过来时才现形，
 * 所以必须由测试固定，而不是靠肉眼。
 */

const zh = createLocaleFormatters("zh-CN");
const en = createLocaleFormatters("en-US");

test("货币：同一美元金额在两个语言下格式不同（这就是 locale 真的生效的证据）", () => {
  const zhText = zh.currencyUSD(1.23);
  const enText = en.currencyUSD(1.23);
  assert.notEqual(zhText, enText, "中文与英文的美元格式不应相同");
  assert.match(enText, /\$1\.23/u);
  // 中文区域里美元带 US 前缀（`US$1.23` 或 `US$1.23` 的变体），关键是它不再冒充本地货币。
  assert.match(zhText, /US\$/u);
});

test("日期与时间：跟语言走，且不再依赖系统区域", () => {
  const at = new Date("2026-09-21T14:30:00.000Z");
  assert.notEqual(zh.date(at), en.date(at), "日期格式应随语言变化");
  assert.notEqual(zh.time(at), en.time(at), "时间格式应随语言变化（12/24 小时制）");
  assert.notEqual(zh.dateTime(at), en.dateTime(at));
  // 同一语言下重复调用必须稳定（内部每次新建 Intl 实例，但结果不能漂）
  assert.equal(zh.dateTime(at), zh.dateTime(at));
});

test("字节：沿用既有位数策略，只把数字交给区域格式化", () => {
  assert.equal(zh.bytes(0), "0 B");
  assert.equal(zh.bytes(-1), "0 B", "非正值按 0 处理（既有行为）");
  assert.equal(zh.bytes(1023), "1023 B");
  assert.equal(zh.bytes(1024), "1 KB");
  assert.equal(zh.bytes(1536), "1.5 KB");
  assert.equal(zh.bytes(1024 * 1024), "1 MB");
  assert.equal(zh.bytes(1024 * 1024 * 1024), "1 GB");
  // 三位数以上取整：1536 KB → 1.5 MB；但 100 KB 以上不留小数。
  assert.equal(zh.bytes(1024 * 100), "100 KB");
  assert.equal(zh.bytes(1024 * 102.4), "102 KB");
  // 同一个值在两个语言下单位一致（单位符号不本地化），差别只在数字的分隔符归属上。
  assert.equal(zh.bytes(1024 * 500), "500 KB");
  assert.equal(en.bytes(1024 * 500), zh.bytes(1024 * 500));
  // 不引入千分位：1023 KB 不该变成 "1,023 KB"（既有实现的外观保持不变）。
  assert.equal(zh.bytes(1024 * 1023), "1023 KB");
});

test("数字与百分比：跟随语言，且百分比入参是 0..1 比例", () => {
  assert.equal(zh.number(1234567), en.number(1234567), "中英文的千分位一致（都用逗号）");
  assert.equal(zh.number(42, { maximumFractionDigits: 0 }), "42");
  assert.equal(zh.percent(0.42), "42%");
  assert.equal(zh.percent(0.4215, { maximumFractionDigits: 1 }), "42.2%");
  assert.equal(zh.percent(0), "0%");
  // 紧凑数字：大数缩写，语言相关（中文用「万」体系，英文用 K/M）。
  assert.notEqual(zh.compactNumber(12000), en.compactNumber(12000));
  assert.match(en.compactNumber(12000), /12K/u);
});

test("非法输入不抛错（格式化器在渲染路径上，抛错会白屏）", () => {
  assert.equal(zh.bytes(Number.NaN), "0 B");
  assert.equal(zh.bytes(Number.POSITIVE_INFINITY), "0 B");
  assert.equal(zh.number(Number.NaN), "NaN", "Intl 对 NaN 的行为保持原样，不额外兜底");
});

test("样式覆盖：定宽时间戳仍跟随语言，但不被强行改成 12 小时制", () => {
  const at = new Date("2026-09-21T14:30:00.000Z");
  // 默认走语言约定
  assert.equal(typeof en.time(at), "string");
  // 覆盖后是 24 小时定宽（连接日志那种场景），两个语言下都是 HH:MM
  const override = { hour: "2-digit", hour12: false, minute: "2-digit" } as const;
  assert.match(en.time(at, override), /^\d{2}:\d{2}$/u);
  assert.match(zh.time(at, override), /^\d{2}:\d{2}$/u);
  assert.equal(en.time(at, override), zh.time(at, override), "定宽覆盖下两者应一致");
  // 日期同样可覆盖
  assert.match(en.date(at, { day: "numeric", month: "numeric", year: "numeric" }), /2026/u);
});

test("preciseDateTime：字段集合与旧的 toLocaleString() 默认值一致，但跟随语言", () => {
  const at = new Date("2026-09-21T14:30:45.000Z");
  const zhText = zh.preciseDateTime(at);
  const enText = en.preciseDateTime(at);
  assert.notEqual(zhText, enText, "两个语言下的完整时间应不同（日期顺序与 12/24 小时制）");
  // 含秒：字段集合与旧默认值一致，迁移时外观不变。
  assert.match(enText, /45/u);
  assert.match(zhText, /45/u);
});
