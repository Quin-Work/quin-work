import assert from "node:assert/strict";
import test from "node:test";
import type { AppUsageModelUsage } from "@luan/shared";
import {
  buildTextCostRows,
  hasTextCostContent,
} from "../src/settings/usage-stats/appUsageTextCostViewModel.js";

/**
 * 文本成本的视图模型（PRD-Luan-Work.md FR-10.5 / 10.10）。
 *
 * 两条口径：**未计算 ≠ 0**（null 要能一路传到界面）、**未计价次数要能看见**；
 * 排序则是"钱多的在前"，都没算出来时退回请求数，避免顺序每次刷新都变。
 */

function modelUsage(overrides: Partial<AppUsageModelUsage> = {}): AppUsageModelUsage {
  return {
    costTotal: null,
    costUnknownCount: 0,
    inputTokens: 0,
    modelId: "m",
    outputTokens: 0,
    requestCount: 1,
    share: 0,
    totalTokens: 0,
    ...overrides,
  };
}

test("有金额就有文本；没金额是 null（不是 0.00）", () => {
  const rows = buildTextCostRows(
    [
      modelUsage({ costTotal: 0.000123, modelId: "cheap" }),
      modelUsage({ costTotal: null, costUnknownCount: 3, modelId: "unknown" }),
    ],
    "zh-CN",
  );

  const cheap = rows.find((row) => row.modelId === "cheap");
  const unknown = rows.find((row) => row.modelId === "unknown");

  assert.equal(cheap?.costText, "0.000123");
  assert.equal(unknown?.costText, null);
  assert.equal(unknown?.costUnknownCount, 3);
});

test("按金额倒序；都没算出来时按请求数倒序（顺序稳定，不随机）", () => {
  const rows = buildTextCostRows(
    [
      modelUsage({ costTotal: 1, modelId: "mid" }),
      modelUsage({ costTotal: 5, modelId: "high" }),
      modelUsage({ costTotal: null, modelId: "cold" }),
      modelUsage({ costTotal: null, modelId: "warm", requestCount: 9 }),
    ],
    "en-US",
  );

  assert.deepEqual(
    rows.map((row) => row.modelId),
    ["high", "mid", "warm", "cold"],
  );
});

test("金额精度保留到 6 位（便宜模型的单次成本不会显示成 0.00）", () => {
  const [row] = buildTextCostRows([modelUsage({ costTotal: 0.000012 })], "en-US");

  assert.notEqual(row?.costText, "0");
  assert.equal(row?.costText, "0.000012");
});

test("这一节只在有内容时显示：没有金额也没有未计价调用时为 false", () => {
  assert.equal(
    hasTextCostContent({ modelCostTotal: null, modelCostUnknownCount: 0, models: [modelUsage()] }),
    false,
  );
  assert.equal(
    hasTextCostContent({ modelCostTotal: 0, modelCostUnknownCount: 0, models: [modelUsage()] }),
    true,
  );
  assert.equal(
    hasTextCostContent({ modelCostTotal: null, modelCostUnknownCount: 2, models: [modelUsage()] }),
    true,
  );
  assert.equal(
    hasTextCostContent({
      modelCostTotal: null,
      modelCostUnknownCount: 0,
      models: [modelUsage({ costUnknownCount: 1 })],
    }),
    true,
  );
});
