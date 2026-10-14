import assert from "node:assert/strict";
import test from "node:test";
import { createCapabilityLatencyLedger } from "../src/capability-latency.js";
import {
  CAPABILITY_LATENCY_MAX_AGE_MS,
  createCapabilityLatencyLedgerPersister,
  restoreCapabilityLatencyLedger,
  serializeCapabilityLatencyLedger,
} from "../src/capability-latency-persistence.js";

/**
 * 延迟账本的落盘与恢复（PRD-Quin-Work.md FR-10.7）。
 *
 * 这一层的错法都是"静默地污染路由"：
 *   ① 把三个月前的样本当成今天的事实（provider 换过、网络换过）；
 *   ② 一条坏数据毁掉整份历史（那是"一个坏样本抹掉全部经验"）；
 *   ③ 版本不认识还硬猜旧格式。
 * 所以三条各有用例，外加一条"往返一致"。
 */

const NOW = 1_800_000_000_000;

function ledgerWith(samples: Array<[string, number, number]>) {
  const ledger = createCapabilityLatencyLedger({ minSamples: 1 });
  for (const [providerId, durationMs, at] of samples) {
    ledger.record({ capability: "text", durationMs, observedAt: at, providerId: providerId as never });
  }
  return ledger;
}

test("往返一致：落盘再恢复，样本数与中位数都不变", () => {
  const original = ledgerWith([
    ["a", 100, NOW],
    ["a", 200, NOW],
    ["b", 500, NOW],
  ]);
  const raw = serializeCapabilityLatencyLedger(original, NOW);
  const restored = restoreCapabilityLatencyLedger(raw, { ledgerOptions: { minSamples: 1 }, now: NOW });
  assert.equal(restored.restoredSamples, 3);
  assert.equal(restored.skipped, "none");
  assert.equal(restored.ledger.medianMs("text", "a" as never), 150);
  assert.equal(restored.ledger.sampleCount("text", "b" as never), 1);
});

test("过期样本被丢弃：陈旧事实不该把路由钉在历史上的快家身上", () => {
  const fresh = NOW - 1000;
  const stale = NOW - CAPABILITY_LATENCY_MAX_AGE_MS - 1;
  const raw = serializeCapabilityLatencyLedger(
    ledgerWith([
      ["old-fast", 10, stale],
      ["current", 800, fresh],
    ]),
    NOW,
  );
  const restored = restoreCapabilityLatencyLedger(raw, { ledgerOptions: { minSamples: 1 }, now: NOW });
  assert.equal(restored.restoredSamples, 1);
  assert.equal(restored.ledger.medianMs("text", "old-fast" as never), undefined);
  assert.equal(restored.ledger.medianMs("text", "current" as never), 800);
});

test("一条坏数据只丢那一条（截断的样本、负数耗时、缺字段）", () => {
  const raw = JSON.stringify({
    entries: [
      {
        capability: "text",
        providerId: "a",
        samples: [
          { at: NOW, durationMs: 120 },
          { at: NOW, durationMs: -5 },
          { durationMs: 130 },
          "not-an-object",
        ],
      },
      { capability: "text", providerId: "b" },
      "not-an-entry",
    ],
    savedAt: NOW,
    version: 1,
  });
  const restored = restoreCapabilityLatencyLedger(raw, { ledgerOptions: { minSamples: 1 }, now: NOW });
  assert.equal(restored.restoredSamples, 1, "只有合法的那一条进来");
  assert.equal(restored.ledger.medianMs("text", "a" as never), 120);
});

test("坏 JSON / 不认识的版本：整份放弃，返回空账本而不是抛异常", () => {
  for (const raw of ["{ truncated", "", "null", JSON.stringify({ entries: [], version: 99 })]) {
    const restored = restoreCapabilityLatencyLedger(raw, { ledgerOptions: { minSamples: 1 }, now: NOW });
    assert.equal(restored.restoredSamples, 0);
    assert.equal(restored.ledger.exportSamples().length, 0);
    assert.equal(restored.skipped, "invalid");
  }
});

test("全是过期样本时区分得出「过期」与「坏数据」（诊断要看得出是哪一种）", () => {
  const stale = NOW - CAPABILITY_LATENCY_MAX_AGE_MS * 2;
  const raw = serializeCapabilityLatencyLedger(ledgerWith([["a", 100, stale]]), NOW);
  assert.equal(restoreCapabilityLatencyLedger(raw, { ledgerOptions: { minSamples: 1 }, now: NOW }).skipped, "expired");
  assert.equal(restoreCapabilityLatencyLedger(JSON.stringify({ version: 1 }), { now: NOW }).skipped, "invalid");
});

test("落盘格式是人能读的 JSON：能直接看出是哪家、几次、多快", () => {
  const raw = serializeCapabilityLatencyLedger(ledgerWith([["deepseek", 321, NOW]]), NOW);
  const parsed = JSON.parse(raw) as {
    entries: Array<{ capability: string; providerId: string; samples: Array<{ durationMs: number }> }>;
    version: number;
  };
  assert.equal(parsed.version, 1);
  assert.equal(parsed.entries[0]?.providerId, "deepseek");
  assert.equal(parsed.entries[0]?.capability, "text");
  assert.equal(parsed.entries[0]?.samples[0]?.durationMs, 321);
});

/**
 * 定期落盘器的排期与关闭前 flush（PRD-Quin-Work.md FR-10.7）。
 *
 * 为什么要单独钉这一层：`schedule()` + `flush()` 是**跨进程生命周期**的约定——
 * 采样随时发生、写盘按批延后、退出前补写一次。少了最后那一步，丢的是"最近几秒"的样本，
 * 而症状是路由策略"时灵时不灵"（看起来像玄学，实际上是每次都丢尾巴）。
 */
test("定期落盘：到点才写，未到点不写（避免逐条采样把磁盘写放大）", async () => {
  const writes: string[] = [];
  let fire: (() => void) | undefined;
  const persister = createCapabilityLatencyLedgerPersister({
    filePath: "latency.json",
    ledger: ledgerWith([["deepseek", 100, NOW]]),
    // 用注入的排期替换真实定时器：测试要断言的是"谁在什么时候被调用"，不是等真实 5 秒。
    schedule: (callback) => {
      fire = callback;
      return undefined;
    },
    writeFile: (path) => writes.push(path),
  });

  persister.schedule();
  assert.equal(writes.length, 0, "排期不等于立刻写");
  fire?.();
  assert.equal(writes.length, 1, "到点应当写一次");
  assert.equal(writes[0], "latency.json");

  // 已排期的重复 schedule 不该叠加成多次写（采样很频繁，逐条排期会把写放大成 N 倍）。
  persister.schedule();
  persister.schedule();
  fire?.();
  assert.equal(writes.length, 2, "重复排期只应多写一次，而不是每次 schedule 各写一次");
});

test("关闭前 flush：挂起的样本会被补写，没有挂起就不写（退出路径要幂等）", () => {
  const writes: string[] = [];
  const persister = createCapabilityLatencyLedgerPersister({
    filePath: "latency.json",
    ledger: ledgerWith([["kimi", 250, NOW]]),
    schedule: () => undefined,
    writeFile: (path) => writes.push(path),
  });

  // 没有挂起写入时 flush 必须什么都不做：退出路径会被走多次（close + 启动失败 + dispose），
  // 每次退出都重写一遍文件既无意义，也会在只读磁盘上留下一串失败日志。
  persister.flush();
  assert.equal(writes.length, 0);

  persister.schedule();
  persister.flush();
  assert.equal(writes.length, 1, "挂了写入的样本必须在关闭前落盘");

  // flush 之后 pending 已清；再 flush 不该重复写（同一个理由：退出路径可能被走两次）。
  persister.flush();
  assert.equal(writes.length, 1);
});

test("写失败只留痕、不抛出：持久化是锦上添花，不能打断退出流程", () => {
  const failures: unknown[] = [];
  const persister = createCapabilityLatencyLedgerPersister({
    filePath: "latency.json",
    ledger: ledgerWith([["deepseek", 100, NOW]]),
    onFailure: (error) => failures.push(error),
    schedule: () => undefined,
    writeFile: () => {
      throw new Error("disk full");
    },
  });

  persister.schedule();
  assert.doesNotThrow(() => persister.flush());
  assert.equal(failures.length, 1);
  assert.match(String(failures[0]), /disk full/);
});
