import assert from "node:assert/strict";
import test from "node:test";
import {
  CAPABILITY_LATENCY_MIN_SAMPLES,
  createCapabilityLatencyLedger,
  recordCapabilityAttempt,
  textLatencySampleFromFacts,
  type CapabilityAttemptResult,
} from "../src/index.js";

/**
 * 能力延迟账本（PRD-Luan-Work.md FR-10.7 的 `fastest`）。
 *
 * 这一层是路由的**事实来源**，所以四条口径各钉一组用例：
 *   ① 只记成功（失败很快不代表这家快）；
 *   ② 中位数而不是平均（一次抖动不该改变结论）；
 *   ③ 样本不足 = 未知（返回 undefined，路由把未知排最后）；
 *   ④ 非法样本被忽略（负值/NaN 是测量错误，不是"极快"）。
 */

const CAP = "image" as const;

test("样本不足时不给数：未知不是快", () => {
  const ledger = createCapabilityLatencyLedger();
  assert.equal(ledger.medianMs(CAP, "a"), undefined);
  ledger.record({ capability: CAP, durationMs: 100, providerId: "a" });
  assert.equal(ledger.sampleCount(CAP, "a"), 1);
  assert.equal(
    ledger.medianMs(CAP, "a"),
    undefined,
    `${CAPABILITY_LATENCY_MIN_SAMPLES} 条以下不下结论`,
  );
  ledger.record({ capability: CAP, durationMs: 200, providerId: "a" });
  ledger.record({ capability: CAP, durationMs: 300, providerId: "a" });
  assert.equal(ledger.medianMs(CAP, "a"), 200);
});

test("中位数：偶数条取中间两个的平均，且对离群值不敏感", () => {
  const ledger = createCapabilityLatencyLedger();
  for (const durationMs of [100, 110, 120, 9000]) {
    ledger.record({ capability: CAP, durationMs, providerId: "a" });
  }
  // 平均会被 9000 拉到 2332，中位数仍是 115。
  assert.equal(ledger.medianMs(CAP, "a"), 115);
});

test("非法样本被忽略：负值、0、NaN、Infinity 都不进账本", () => {
  const ledger = createCapabilityLatencyLedger();
  for (const durationMs of [-1, 0, Number.NaN, Number.POSITIVE_INFINITY]) {
    ledger.record({ capability: CAP, durationMs, providerId: "a" });
  }
  assert.equal(ledger.sampleCount(CAP, "a"), 0);
  assert.equal(ledger.medianMs(CAP, "a"), undefined);
});

test("键是（能力, provider）：同 provider 的不同能力互不干扰", () => {
  const ledger = createCapabilityLatencyLedger();
  for (const durationMs of [10, 20, 30]) {
    ledger.record({ capability: "tts", durationMs, providerId: "a" });
  }
  assert.equal(ledger.medianMs("tts", "a"), 20);
  assert.equal(ledger.medianMs(CAP, "a"), undefined);
});

test("环形保留：超出上限丢最旧的样本", () => {
  const ledger = createCapabilityLatencyLedger({ maxSamplesPerKey: 3 });
  for (const durationMs of [1000, 1000, 1, 1, 1]) {
    ledger.record({ capability: CAP, durationMs, providerId: "a" });
  }
  assert.equal(ledger.sampleCount(CAP, "a"), 3);
  assert.equal(ledger.medianMs(CAP, "a"), 1, "早期那两条 1000ms 已被挤出");
});

test("lookup 与 medianMs 同源，可直接交给路由", () => {
  const ledger = createCapabilityLatencyLedger({ minSamples: 1 });
  ledger.record({ capability: CAP, durationMs: 42, providerId: "a" });
  assert.equal(ledger.lookup("a", CAP), 42);
  assert.equal(ledger.lookup("b", CAP), undefined);
  assert.deepEqual(ledger.snapshot(), [
    { capability: CAP, medianMs: 42, providerId: "a", sampleCount: 1 },
  ]);
});

test("计时包装：成功才记，失败不记（失败快 ≠ 这家快）", async () => {
  const ledger = createCapabilityLatencyLedger();
  let clock = 0;
  const now = () => clock;
  const attempt = async (): Promise<CapabilityAttemptResult<string>> => {
    clock += 250;
    return { ok: true, value: "done" };
  };
  await recordCapabilityAttempt({
    attempt,
    capability: CAP,
    ledger,
    now,
    providerId: "a",
  });
  assert.equal(ledger.sampleCount(CAP, "a"), 1);

  const failing = async (): Promise<CapabilityAttemptResult<string>> => {
    clock += 1;
    return { message: "boom", ok: false, retryable: true };
  };
  await recordCapabilityAttempt({
    attempt: failing,
    capability: CAP,
    ledger,
    now,
    providerId: "a",
  });
  assert.equal(ledger.sampleCount(CAP, "a"), 1, "失败不进账本");
});

test("没有账本时原样转发：不改变出网结果", async () => {
  const result = await recordCapabilityAttempt({
    attempt: async () => ({ ok: true as const, value: 7 }),
    capability: CAP,
    ledger: undefined,
    providerId: "a",
  });
  assert.deepEqual(result, { ok: true, value: 7 });
});

/**
 * 文本轴的样本提取（FR-10.7 的"最快"用于模型推荐时靠它）。
 *
 * 这些用例的价值在于**不采样**的四种情况：它们的错法都是"样本被污染"，
 * 而污染的表现是路由慢慢偏向一个不该被偏向的 provider，没有任何报错。
 */
test("文本样本：取 outputAt - requestAt（与 UI 同一个口径）", () => {
  const sample = textLatencySampleFromFacts({
    outputAt: 1_500,
    provider: "deepseek",
    requestAt: 1_000,
  });
  assert.deepEqual(sample, { durationMs: 500, providerId: "deepseek" });
});

test("文本样本：busy / retry / failed 等被标记排除的一律不采样", () => {
  for (const excluded of ["busy", "retry", "unsupported", "failed", "capacity"]) {
    assert.equal(
      textLatencySampleFromFacts({
        excluded,
        outputAt: 1_500,
        provider: "deepseek",
        requestAt: 1_000,
      }),
      undefined,
      `${excluded} 的样本不该进账本`,
    );
  }
});

test("文本样本：时钟不可比时不采样（减出来的差值没有意义）", () => {
  assert.equal(
    textLatencySampleFromFacts({
      clockInvalid: true,
      outputAt: 1_500,
      provider: "deepseek",
      requestAt: 1_000,
    }),
    undefined,
  );
});

test("文本样本：缺 provider 或任一时刻都不采样；差值非正也不采样", () => {
  assert.equal(
    textLatencySampleFromFacts({ outputAt: 1_500, requestAt: 1_000 }),
    undefined,
    "没有 provider 就不知道这是哪家的速度",
  );
  assert.equal(
    textLatencySampleFromFacts({ outputAt: 1_500, provider: "x" }),
    undefined,
    "缺 requestAt",
  );
  assert.equal(
    textLatencySampleFromFacts({ outputAt: 1_000, provider: "x", requestAt: 1_500 }),
    undefined,
    "负差值",
  );
  assert.equal(
    textLatencySampleFromFacts({ outputAt: 1_000, provider: "x", requestAt: 1_000 }),
    undefined,
    "零差值：测量异常，不是极快",
  );
  assert.equal(
    textLatencySampleFromFacts({
      outputAt: Number.POSITIVE_INFINITY,
      provider: "x",
      requestAt: 1_000,
    }),
    undefined,
  );
});
