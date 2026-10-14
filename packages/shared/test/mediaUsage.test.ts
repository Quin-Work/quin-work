import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import type { MediaUsageCapability } from "../src/media-usage.js";
import {
  createMediaUsage,
  MEDIA_USAGE_CAPABILITIES,
  MEDIA_USAGE_UNIT_BY_CAPABILITY,
  MEDIA_USAGE_UNITS,
  mediaUsageSchema,
  readToolResultCost,
  readToolResultUsage,
  usagePatch,
} from "../src/media-usage.js";

/**
 * 媒体用量与成本的统一形状（PRD-Quin-Work.md FR-10.12）。
 *
 * 这个模块没有算法，承重的是**口径**，所以断言集中在四条边界上：
 * 1. 单位由能力决定，写入方不能自己挑（否则同一能力会出现两种记法）；
 * 2. 「未知」只能用字段缺席表达，不能用 0 —— 0 是「免费」这个结论，两者必须可区分；
 * 3. 读数层（`readToolResult*`）只做形状校验，形状不对就是「没有信息」，不抛错；
 * 4. `usagePatch` 拿到用量才写键：消费者是 `.strict()` 输出 schema，多余的键是硬错误。
 *
 * 每条负例前面都先证明同结构的正例能过，再断言只改一处的变体不过，
 * 否则负例可能因为别的原因失败而「假通过」。
 */

test("createMediaUsage 按能力补齐规范单位，结果一定过得了自己的 schema", () => {
  assert.deepEqual(createMediaUsage("image", 3), {
    capability: "image",
    quantity: 3,
    unit: "image",
  });
  assert.deepEqual(createMediaUsage("tts", 1.5), {
    capability: "tts",
    quantity: 1.5,
    unit: "thousand-chars",
  });
  assert.deepEqual(createMediaUsage("stt", 0.5), {
    capability: "stt",
    quantity: 0.5,
    unit: "minute",
  });
  assert.deepEqual(createMediaUsage("video", 12), {
    capability: "video",
    quantity: 12,
    unit: "second",
  });
  assert.deepEqual(createMediaUsage("embedding", 2048), {
    capability: "embedding",
    quantity: 2048,
    unit: "token",
  });
  assert.deepEqual(createMediaUsage("text", 700), {
    capability: "text",
    quantity: 700,
    unit: "token",
  });

  // 不变量：造出来的用量必须能原样穿过自己的 schema 与读数层（写进账本前的最后一关）
  for (const capability of MEDIA_USAGE_CAPABILITIES) {
    const usage = createMediaUsage(capability, 2.5);
    assert.equal(mediaUsageSchema.safeParse(usage).success, true, capability);
    assert.deepEqual(readToolResultUsage({ usage }), usage, capability);
  }
});

test("数量边界：0 与极大值合法，负数、NaN、无穷一律 undefined（宁可不记也不写假数）", () => {
  // 0 是「确实用了 0」这个合法事实（例如一张图都没写出来），不是「未知」
  const zero = createMediaUsage("image", 0);
  assert.notEqual(zero, undefined);
  assert.equal(zero?.quantity, 0);
  assert.equal(mediaUsageSchema.safeParse(zero).success, true);

  const huge = createMediaUsage("embedding", 1e308);
  assert.equal(huge?.quantity, 1e308);

  // 负零满足 `>= 0`，因此被放行，且 schema 也认（nonnegative 不排除负零）
  const negativeZero = createMediaUsage("text", -0);
  assert.notEqual(negativeZero, undefined);
  assert.equal(mediaUsageSchema.safeParse(negativeZero).success, true);

  assert.equal(createMediaUsage("text", -1), undefined);
  assert.equal(createMediaUsage("text", -0.001), undefined);
  assert.equal(createMediaUsage("text", Number.NaN), undefined);
  assert.equal(createMediaUsage("text", Number.POSITIVE_INFINITY), undefined);
  assert.equal(createMediaUsage("text", Number.NEGATIVE_INFINITY), undefined);
  // 只在数量上设防：能力由类型系统保证，运行时传进未知能力时不会返回 undefined，
  // 而是返回一个自己的 schema 都判非法的对象（unit 落到 undefined）
  const unknownCapability = createMediaUsage("hologram" as MediaUsageCapability, 1);
  assert.notEqual(unknownCapability, undefined);
  assert.equal(unknownCapability?.unit, undefined);
  assert.equal(mediaUsageSchema.safeParse(unknownCapability).success, false);
});

test("schema 是严格边界校验器：数量非负有限、两个枚举各自合法、多一个键就拒", () => {
  const valid = { capability: "text", quantity: 10, unit: "token" };
  assert.equal(mediaUsageSchema.safeParse(valid).success, true);

  assert.equal(mediaUsageSchema.safeParse({ ...valid, quantity: 0 }).success, true);
  assert.equal(mediaUsageSchema.safeParse({ ...valid, quantity: -1 }).success, false);
  assert.equal(mediaUsageSchema.safeParse({ ...valid, quantity: Number.NaN }).success, false);
  assert.equal(
    mediaUsageSchema.safeParse({ ...valid, quantity: Number.POSITIVE_INFINITY }).success,
    false,
  );
  // 溢出成 Infinity 的数值同样拦下（finite 是显式声明的）
  assert.equal(
    mediaUsageSchema.safeParse({ ...valid, quantity: Number.MAX_VALUE * 2 }).success,
    false,
  );

  assert.equal(mediaUsageSchema.safeParse({ ...valid, unit: "char" }).success, false);
  assert.equal(mediaUsageSchema.safeParse({ ...valid, unit: undefined }).success, false);
  assert.equal(mediaUsageSchema.safeParse({ ...valid, capability: "microphone" }).success, false);
  assert.equal(mediaUsageSchema.safeParse({ ...valid, quantity: "10" }).success, false);
  assert.equal(mediaUsageSchema.safeParse({ capability: "text", quantity: 10 }).success, false);
  assert.equal(mediaUsageSchema.safeParse({ ...valid, extra: 1 }).success, false);
  assert.equal(mediaUsageSchema.safeParse(null).success, false);
  assert.equal(mediaUsageSchema.safeParse(undefined).success, false);

  // 只分别校验两个枚举成员的合法性，**不校验能力与单位的配对**：
  // 「按能力定单位」这条口径只由 createMediaUsage 保证，外部 JSON 可以绕过它
  const mismatch = { capability: "image", quantity: 2, unit: "token" };
  assert.equal(mediaUsageSchema.safeParse(mismatch).success, true);
});

test("readToolResultUsage：形状不对就是没有用量信息，返回 undefined 而不是抛错", () => {
  const output = { usage: { capability: "stt", quantity: 1.5, unit: "minute" } };
  assert.deepEqual(readToolResultUsage(output), {
    capability: "stt",
    quantity: 1.5,
    unit: "minute",
  });

  assert.equal(readToolResultUsage({ usage: { ...output.usage, extra: 1 } }), undefined);
  assert.equal(readToolResultUsage({ usage: { capability: "stt", quantity: 1.5 } }), undefined);
  assert.equal(
    readToolResultUsage({ usage: { capability: "stt", quantity: -1.5, unit: "minute" } }),
    undefined,
  );

  // 「没有用量」的各种等价形态都必须是 undefined，而不是抛错或造一个假值
  assert.equal(readToolResultUsage({}), undefined);
  assert.equal(readToolResultUsage({ usage: null }), undefined);
  assert.equal(readToolResultUsage(null), undefined);
  assert.equal(readToolResultUsage(undefined), undefined);
  assert.equal(readToolResultUsage("ok"), undefined);
  assert.equal(readToolResultUsage(42), undefined);
});

test("readToolResultCost：只有 { amount: 数字 } 算已知，未知一律 undefined（0 不等于未知）", () => {
  assert.equal(readToolResultCost({ cost: { amount: 5 } }), 5);
  // 免费（0）与未知（undefined）必须给出不同结论，账本才算得对
  assert.equal(readToolResultCost({ cost: { amount: 0 } }), 0);
  assert.equal(readToolResultCost({ cost: { unknown: true } }), undefined);

  // 成本必须是对象：扁平的 `cost: 5` 在这里读不出来，也不会被误当成已知金额
  assert.equal(readToolResultCost({ cost: 5 }), undefined);
  assert.equal(readToolResultCost({ cost: null }), undefined);
  assert.equal(readToolResultCost({ cost: { amount: "5" } }), undefined);
  assert.equal(readToolResultCost({ cost: { amount: Number.NaN } }), undefined);
  assert.equal(readToolResultCost({ cost: { amount: Number.POSITIVE_INFINITY } }), undefined);
  assert.equal(readToolResultCost({}), undefined);
  assert.equal(readToolResultCost(null), undefined);
  assert.equal(readToolResultCost(undefined), undefined);

  // 读数层不做方向校验：负数金额原样透出（拦不拦是上游/账本的事，这里只负责读）
  assert.equal(readToolResultCost({ cost: { amount: -3 } }), -3);
});

test("usagePatch：有值才写键，缺省必须整项缺席（strict 输出 schema 下多余的键是硬错误）", () => {
  const outputSchema = z
    .object({ cost: z.object({ amount: z.number() }), usage: mediaUsageSchema.optional() })
    .strict();

  // 基准：不带 usage 的输出本身合法，所以下面关于 usage 键的结论不是被 cost 形状带偏的
  assert.equal(outputSchema.safeParse({ cost: { amount: 1 } }).success, true);

  const empty = usagePatch(undefined);
  assert.equal(Object.hasOwn(empty, "usage"), false);
  assert.equal(Object.keys(empty).length, 0);
  assert.equal(outputSchema.safeParse({ cost: { amount: 1 }, ...empty }).success, true);
  // 「空」不能写成 null：那是显式给了个非法值
  assert.equal(outputSchema.safeParse({ cost: { amount: 1 }, usage: null }).success, false);

  const patch = usagePatch(createMediaUsage("stt", 1.5));
  assert.deepEqual(patch, { usage: { capability: "stt", quantity: 1.5, unit: "minute" } });
  const parsed = outputSchema.safeParse({ cost: { amount: 1 }, ...patch });
  assert.equal(parsed.success, true);
  assert.deepEqual(parsed.data?.usage, patch.usage);

  // 模块注释称 strict schema 会把显式 `usage: undefined` 判为非法——zod 4 下并不成立：
  // 缺席与显式 undefined 都合法。usagePatch 的价值是「不产生无意义的键」，而不是躲校验。
  assert.equal(outputSchema.safeParse({ cost: { amount: 1 }, usage: undefined }).success, true);
});

test("单位表与两个枚举自洽：每个能力都有规范单位，且单位都取自单位枚举", () => {
  assert.deepEqual(
    Object.keys(MEDIA_USAGE_UNIT_BY_CAPABILITY).sort(),
    [...MEDIA_USAGE_CAPABILITIES].sort(),
  );
  for (const capability of MEDIA_USAGE_CAPABILITIES) {
    assert.ok(
      MEDIA_USAGE_UNITS.includes(MEDIA_USAGE_UNIT_BY_CAPABILITY[capability]),
      `${capability} 的规范单位必须落在 MEDIA_USAGE_UNITS 内`,
    );
  }
  assert.equal(new Set(MEDIA_USAGE_CAPABILITIES).size, MEDIA_USAGE_CAPABILITIES.length);
  assert.equal(new Set(MEDIA_USAGE_UNITS).size, MEDIA_USAGE_UNITS.length);
});
