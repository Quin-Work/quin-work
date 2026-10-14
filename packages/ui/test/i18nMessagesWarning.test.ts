import assert from "node:assert/strict";
import test from "node:test";

/**
 * 缺键告警的**去重**行为（PRD-Quin-Work.md FR-9.2）。
 *
 * 为什么单独一个文件：`ui/logger.ts` 在模块加载时就把 `console.warn` 存进了一张函数表
 * （见 `consoleFns`），所以要在**任何 import 之前**打桩才能捕获到输出。
 * 混在解析用例里会得到一个「捕获 0 条」的假失败——本文件第一次跑就踩到了这一点。
 */

const captured: string[] = [];
const originalWarn = console.warn;
const originalLog = console.log;
console.warn = (...args: unknown[]) => {
  captured.push(args.map(String).join(" "));
};
console.log = (...args: unknown[]) => {
  captured.push(args.map(String).join(" "));
};

const { reportMissingMessage, resetMissingMessageWarningsForTests } =
  await import("../src/i18n/messages.js");

test("缺键告警：不同 id 各报一次，同一个 id 重复调用不再刷屏", () => {
  try {
    captured.length = 0;
    resetMissingMessageWarningsForTests();
    reportMissingMessage("zh-CN", "chat.unknown");
    reportMissingMessage("zh-CN", "chat.unknown");
    reportMissingMessage("zh-CN", "chat.another");

    const warnings = captured.filter((line) => line.includes("Missing i18n message"));
    assert.equal(warnings.length, 2, "两个不同的 id 各一次，重复的不再报");
    assert.match(warnings[0] as string, /chat\.unknown \(locale=zh-CN\)/u);
    assert.match(warnings[1] as string, /chat\.another/u);
  } finally {
    resetMissingMessageWarningsForTests();
    console.warn = originalWarn;
    console.log = originalLog;
  }
});
