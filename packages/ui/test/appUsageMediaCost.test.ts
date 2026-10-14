import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMediaCostRows,
  formatCostNumber,
  summarizeComputedCost,
} from "../src/settings/usage-stats/appUsageMediaCostViewModel.js";

/**
 * 「成本与媒体用量」视图模型（PRD-Luan-Work.md FR-10.12）。
 *
 * 这里钉住三条会直接影响用户判断的口径：
 *   ① **单位不合并**：每个 (能力, 单位) 各自成行，模块不产出"总量"；
 *   ② **未计算 ≠ 0**：一次都没算出来时 `costText` 是 null（界面显示"未计算"），不是 "0"；
 *   ③ **小金额不能被显示成 0.00**：图像单价常是 0.004 这种量级，两位小数会让人以为免费。
 */

test("单位不合并：张与秒各自成行，用量按 locale 格式化", () => {
  const rows = buildMediaCostRows(
    [
      {
        callCount: 2,
        capability: "image",
        costAmount: 0.08,
        costUnknownCount: 1,
        quantity: 1234,
        unit: "image",
      },
      {
        callCount: 1,
        capability: "video",
        costAmount: null,
        costUnknownCount: 1,
        quantity: 5,
        unit: "second",
      },
    ],
    "en-US",
  );

  assert.equal(rows.length, 2);
  assert.equal(rows[0]?.quantityText, "1,234", "数字格式必须跟随 locale");
  assert.equal(rows[0]?.unit, "image");
  assert.equal(rows[1]?.unit, "second");
  assert.equal(rows[1]?.quantityText, "5");
  assert.equal(Object.hasOwn(rows[0] ?? {}, "totalQuantity"), false, "不该产出跨单位的总量");
});

test("未计算 ≠ 0：null 汇总出 null 文案，显式 0 是 0", () => {
  assert.deepEqual(
    summarizeComputedCost({ costAmount: null, costUnknownCount: 3, locale: "zh-CN" }),
    { costText: null, unknownCount: 3 },
  );
  assert.deepEqual(summarizeComputedCost({ costAmount: 0, costUnknownCount: 0, locale: "zh-CN" }), {
    costText: "0",
    unknownCount: 0,
  });
});

test("小金额保留有效位数：0.004 不能被显示成 0.00", () => {
  assert.equal(formatCostNumber("zh-CN", 0.004), "0.004");
  assert.equal(formatCostNumber("en-US", 0.08), "0.08");
  // 千分位跟随 locale（zh-CN 与 en-US 都用逗号，这里主要防"忘了传 locale"）
  assert.equal(formatCostNumber("en-US", 1234.5), "1,234.5");
});

test("千字符的用量会出现小数：1.5 不被抹成 2 或 1", () => {
  const rows = buildMediaCostRows(
    [
      {
        callCount: 1,
        capability: "tts",
        costAmount: 0.015,
        costUnknownCount: 0,
        quantity: 1.5,
        unit: "thousand-chars",
      },
    ],
    "en-US",
  );
  assert.equal(rows[0]?.quantityText, "1.5");
});
