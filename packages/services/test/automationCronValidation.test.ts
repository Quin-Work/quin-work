import assert from "node:assert/strict";
import test from "node:test";
import { isValidCronExpr } from "../src/session/automationCronValidation.js";

/**
 * cron 表达式校验（automationCronValidation）。
 *
 * 契约对象是 automationService 的 create/update 参数归一化：调用方直接把用户/模型给的
 * cronExpr 丢进来，因此入口必须**吞掉解析层的一切异常**，只回布尔值，调用方不需要 try/catch。
 * 底层（croner）的宽松程度同样是契约的一部分：这里只做语法校验，不判断目标日期在日历上是否真实存在。
 */

test("主路径：标准 5 段表达式通过校验", () => {
  assert.equal(isValidCronExpr("* * * * *"), true);
  assert.equal(isValidCronExpr("0 9 * * *"), true);
  assert.equal(isValidCronExpr("*/5 * * * *"), true);
  assert.equal(isValidCronExpr("0 0 1 1 *"), true);
  assert.equal(isValidCronExpr("30 8 * * 1-5"), true);
});

test("字段极值边界：各段取到合法上界仍通过，下界从 0 起", () => {
  assert.equal(isValidCronExpr("0 0 1 1 0"), true);
  assert.equal(isValidCronExpr("59 23 31 12 0"), true);
  // 星期字段 7 与 0 等价（都表示周日），是合法上界而不是非法值。
  assert.equal(isValidCronExpr("59 23 31 12 7"), true);
});

test("负例：基准样本合法，但任一字段越过其上界即被拒", () => {
  // 先证明同结构的基准样本确实合法，否则下面的 false 可能来自段数、分隔符等无关原因（假通过）。
  assert.equal(isValidCronExpr("59 23 31 12 0"), true);

  assert.equal(isValidCronExpr("60 23 31 12 0"), false, "分钟上界是 59");
  assert.equal(isValidCronExpr("59 24 31 12 0"), false, "小时上界是 23");
  assert.equal(isValidCronExpr("59 23 32 12 0"), false, "日上界是 31");
  assert.equal(isValidCronExpr("59 23 31 13 0"), false, "月上界是 12");
  assert.equal(isValidCronExpr("59 23 31 12 8"), false, "周上界是 7");
});

test("空值边界：空串与纯空白串都不会被当成合法表达式", () => {
  // 基准：同一次调用中，有内容的表达式为 true，说明 false 来自内容本身而非调用方式。
  assert.equal(isValidCronExpr("0 0 * * *"), true);
  assert.equal(isValidCronExpr(""), false);
  assert.equal(isValidCronExpr("   "), false);
  assert.equal(isValidCronExpr("\t"), false);
});

test("段数边界：少于 5 段、多于 7 段、以及普通文本都被拒", () => {
  assert.equal(isValidCronExpr("0 9 * * *"), true);
  assert.equal(isValidCronExpr("0 9 * *"), false);
  assert.equal(isValidCronExpr("0 9 *"), false);
  assert.equal(isValidCronExpr("0 9 * * * * * *"), false);
  assert.equal(isValidCronExpr("every day at nine"), false);
});

test("6 段（秒在前）与 7 段（末段年份）也被接受：比注释里的「5 段」更宽", () => {
  assert.equal(isValidCronExpr("0 0 * * *"), true);
  assert.equal(isValidCronExpr("0 0 0 * * *"), true);
  assert.equal(isValidCronExpr("0 0 0 1 1 * 2026"), true);
  assert.equal(isValidCronExpr("0 0 0 1 1 * 0"), false, "年份下界是 1");
  assert.equal(isValidCronExpr("0 0 0 1 1 * 10000"), false, "年份上界是 9999");
});

test("别名：@daily 一类别名被接受，@reboot 被拒", () => {
  for (const alias of [
    "@daily",
    "@DAILY",
    "@midnight",
    "@hourly",
    "@weekly",
    "@monthly",
    "@yearly",
  ]) {
    assert.equal(isValidCronExpr(alias), true, `${alias} 应被接受`);
  }
  assert.equal(isValidCronExpr("@reboot"), false);
  assert.equal(isValidCronExpr("@every_minute"), false);
});

test("步进与范围：合法步进/范围通过，步进 0 与倒序范围被拒", () => {
  assert.equal(isValidCronExpr("*/5 * * * *"), true);
  assert.equal(isValidCronExpr("2-5 * * * *"), true);
  assert.equal(isValidCronExpr("2-5/2 * * * *"), true);
  assert.equal(isValidCronExpr("*/0 * * * *"), false);
  assert.equal(isValidCronExpr("2-1 * * * *"), false);
});

test("只做语法校验，不做日历可达性判断：2 月 31 日也判为合法", () => {
  assert.equal(isValidCronExpr("0 0 31 3 *"), true, "3 月 31 日存在");
  assert.equal(isValidCronExpr("0 0 31 2 *"), true, "2 月 31 日不存在，但语法合法");
});

test("首尾空白与制表符不影响判定", () => {
  assert.equal(isValidCronExpr("0 9 * * *"), true);
  assert.equal(isValidCronExpr(" 0 9 * * *"), true);
  assert.equal(isValidCronExpr("0 9 * * * "), true);
  assert.equal(isValidCronExpr("0\t9\t*\t*\t*"), true);
});

test("当前实现的宽松点：含冒号的日期时间字符串被当成一次性时间点而通过校验", () => {
  // 无冒号 → 走 cron 解析，单段文本因段数不足被拒。
  assert.equal(isValidCronExpr("2026-09-22"), false);
  assert.equal(isValidCronExpr("12:00"), false);
  // 有冒号 → 被解析成一次性时间点，于是非 cron 的 ISO 时间也会返回 true。
  assert.equal(isValidCronExpr("2026-09-22T10:00:00Z"), true);
});

test("不变量：任何字符串输入都只回布尔值，异常不会外泄", () => {
  const hostileInputs = [
    "",
    " ",
    "\t",
    "@reboot",
    "not a cron",
    "*/0 * * * *",
    "12:00",
    "0 0 * * * ; rm -rf /",
    "\u0000 * * * *",
    `${"9".repeat(2000)} * * * *`,
  ];
  for (const input of hostileInputs) {
    const verdict = isValidCronExpr(input);
    assert.equal(
      typeof verdict,
      "boolean",
      `输入 ${JSON.stringify(input.slice(0, 20))} 应返回布尔值`,
    );
  }
});
