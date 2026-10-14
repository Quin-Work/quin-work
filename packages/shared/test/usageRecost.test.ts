import assert from "node:assert/strict";
import test from "node:test";
import {
  v4UsageRecostParamsSchema,
  v4UsageRecostResultSchema,
} from "../src/luan-protocol-v4/transport.js";

/**
 * `v4/usage/recost` 的线上契约（PRD-Luan-Work.md FR-10.4）。
 *
 * 它是 usage 族里唯一**有副作用**的方法，所以这里钉的不是字段清单，而是两条纪律：
 *   ① 入参**严格**：多一个字段就拒（.strict()）——写历史金额的通道不接收"顺便多带点东西"；
 *   ② `apply` 可以缺席（= 只出计划），但结果里**六个字段一个都不能少**：
 *      界面靠它们说清"哪几行为什么没动"，缺一个就会把"没动"显示成"没跑"。
 */

test("入参：空对象合法（只出计划），三个可选窗各自可单独给", () => {
  assert.deepEqual(v4UsageRecostParamsSchema.parse({}), {});
  assert.deepEqual(v4UsageRecostParamsSchema.parse({ apply: true }), { apply: true });
  assert.deepEqual(v4UsageRecostParamsSchema.parse({ since: 1, until: 2, limit: 3 }), {
    since: 1,
    until: 2,
    limit: 3,
  });
});

test("入参：越界与非整数一律拒（不靠下游断言兜底）", () => {
  assert.equal(v4UsageRecostParamsSchema.safeParse({ since: -1 }).success, false);
  assert.equal(v4UsageRecostParamsSchema.safeParse({ limit: 0 }).success, false);
  assert.equal(v4UsageRecostParamsSchema.safeParse({ limit: 1_000_001 }).success, false);
  assert.equal(v4UsageRecostParamsSchema.safeParse({ limit: 1.5 }).success, false);
  assert.equal(v4UsageRecostParamsSchema.safeParse({ until: "now" }).success, false);
  // 严格模式：写通道不接受未知字段（打错的开关必须报错，而不是被忽略）。
  assert.equal(v4UsageRecostParamsSchema.safeParse({ dryRun: true }).success, false);
});

test("结果：六字段齐备才合法，缺任一即拒", () => {
  const full = {
    applied: true,
    scanned: 10,
    updated: 3,
    unchanged: 5,
    skippedNoPricing: 2,
    skippedNoUsage: 0,
  };
  assert.deepEqual(v4UsageRecostResultSchema.parse(full), full);

  for (const key of Object.keys(full)) {
    const partial: Record<string, unknown> = { ...full };
    delete partial[key];
    assert.equal(
      v4UsageRecostResultSchema.safeParse(partial).success,
      false,
      `缺少 ${key} 时应解析失败`,
    );
  }
});

test("结果：计数一律非负整数，`applied` 必须是布尔", () => {
  const base = {
    applied: false,
    scanned: 0,
    updated: 0,
    unchanged: 0,
    skippedNoPricing: 0,
    skippedNoUsage: 0,
  };
  assert.equal(v4UsageRecostResultSchema.safeParse({ ...base, updated: -1 }).success, false);
  assert.equal(v4UsageRecostResultSchema.safeParse({ ...base, applied: "true" }).success, false);
  assert.equal(v4UsageRecostResultSchema.safeParse({ ...base, extra: 1 }).success, false);
});
