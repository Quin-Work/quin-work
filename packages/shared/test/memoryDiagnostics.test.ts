import assert from "node:assert/strict";
import test from "node:test";
import {
  MEMORY_SAMPLE_HEARTBEAT_MS,
  MEMORY_SAMPLE_HEAP_DELTA_RATIO,
  MEMORY_SAMPLE_INTERVAL_MS,
  MEMORY_SAMPLE_NATIVE_DELTA_RATIO,
  bytesToKb,
  createMemoryDiagnosticsRegistry,
  createMemorySampleWriteGate,
  formatMemorySampleLine,
  memoryUsageToSampleFields,
  type MemorySample,
} from "../src/memoryDiagnostics.js";

/**
 * 内存诊断的共享纯逻辑（main / renderer / host / agent CLI 四类进程共用这一份）。
 *
 * 这里钉住三件事，它们都是「采样日志」这类功能最容易悄悄坏掉的地方：
 * ① **门控基准是上一次写盘值**，不是上一次样本——否则一次缓慢爬升会被每一帧的
 *    微小差值判成未变化，整段增长在日志里彻底消失；
 * ② **阈值是严格大于**，恰好等于阈值不写盘；heap 与 native 用两套比例，且
 *    heap 不动、rss/external 暴涨时也必须写盘（真机上 host 就是这样冲到 GB 级的）；
 * ③ **行格式与注册表是稳定的下游契约**：字段顺序、字典序、非有限值过滤，
 *    以及 provider 抛错不能连累其他计数器。
 */

function sample(overrides: Partial<MemorySample> = {}): MemorySample {
  return { role: "main", counters: {}, ...overrides };
}

test("采样常量是写死的门控契约", () => {
  assert.equal(MEMORY_SAMPLE_INTERVAL_MS, 60_000);
  assert.equal(MEMORY_SAMPLE_HEAP_DELTA_RATIO, 0.05);
  assert.equal(MEMORY_SAMPLE_NATIVE_DELTA_RATIO, 0.1);
  assert.equal(MEMORY_SAMPLE_HEARTBEAT_MS, 300_000);
});

test("首个样本无条件写盘，空样本也算合法输入", () => {
  const withFields = createMemorySampleWriteGate();
  assert.equal(withFields.evaluate(sample({ rssKb: 240_000, heapUsedKb: 1_000 }), 0), "first");

  const bare = createMemorySampleWriteGate();
  assert.equal(bare.evaluate({ role: "renderer", counters: {} }, 1_000_000), "first");
});

test("无变化时静默，心跳恰好到期才写盘并重新计时", () => {
  const gate = createMemorySampleWriteGate();
  const stable = sample({ counters: { "app.windows": 1 }, heapUsedKb: 1_000, rssKb: 240_000 });

  assert.equal(gate.evaluate(stable, 0), "first");
  assert.equal(gate.evaluate(stable, 60_000), null);
  assert.equal(gate.evaluate(stable, 299_999), null);
  assert.equal(gate.evaluate(stable, 300_000), "heartbeat");
  assert.equal(gate.evaluate(stable, 300_001), null);
});

test("变化比例相对上一次写盘值计算，慢速爬升累加到达阈值仍然写盘", () => {
  const gate = createMemorySampleWriteGate();

  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_000 }), 0), "first");
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_002 }), 60_000), null);
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_005 }), 120_000), null);
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_050 }), 180_000), null);
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_051 }), 240_000), "changed");
});

test("heap 恰好 5% 不写盘，多 1KB 就写盘", () => {
  const gate = createMemorySampleWriteGate();

  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_000 }), 0), "first");
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_050 }), 60_000), null);
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_051 }), 120_000), "changed");
});

test("rss 与 external 各按 10% 判定：heap 不动、native 暴涨也要写盘", () => {
  const gate = createMemorySampleWriteGate();
  const host = (overrides: Partial<MemorySample> = {}) =>
    sample({
      role: "utility_host",
      heapUsedKb: 10_000,
      rssKb: 240_000,
      externalKb: 1_000,
      ...overrides,
    });

  assert.equal(gate.evaluate(host(), 0), "first");
  assert.equal(gate.evaluate(host({ rssKb: 264_000 }), 60_000), null);
  assert.equal(gate.evaluate(host({ rssKb: 264_000, externalKb: 1_100 }), 120_000), null);
  assert.equal(
    gate.evaluate(host({ rssKb: 1_500_000, externalKb: 1_300_000 }), 180_000),
    "changed",
  );
});

test("heapTotal 与 arrayBuffers 不参与门控，只靠心跳落地", () => {
  const gate = createMemorySampleWriteGate();

  assert.equal(gate.evaluate(sample({ heapTotalKb: 1_000, arrayBuffersKb: 10 }), 0), "first");
  assert.equal(gate.evaluate(sample({ heapTotalKb: 9_000_000, arrayBuffersKb: 10 }), 60_000), null);
  assert.equal(
    gate.evaluate(sample({ heapTotalKb: 9_000_000, arrayBuffersKb: 9_000_000 }), 120_000),
    null,
  );
  assert.equal(
    gate.evaluate(sample({ heapTotalKb: 9_000_000, arrayBuffersKb: 9_000_000 }), 360_000),
    "heartbeat",
  );
});

test("内存回落同样算变化（比例判定取绝对值）", () => {
  const gate = createMemorySampleWriteGate();

  assert.equal(gate.evaluate(sample({ heapUsedKb: 10_000, rssKb: 100_000 }), 0), "first");
  assert.equal(gate.evaluate(sample({ heapUsedKb: 9_000, rssKb: 100_000 }), 60_000), "changed");
});

test("计数器变化即写盘：新增键、改值、丢键都算", () => {
  const gate = createMemorySampleWriteGate();
  const withCounters = (counters: Record<string, number>) => sample({ counters });

  assert.equal(gate.evaluate(withCounters({ "app.windows": 1 }), 0), "first");
  assert.equal(gate.evaluate(withCounters({ "app.windows": 1 }), 60_000), null);
  assert.equal(
    gate.evaluate(withCounters({ "app.windows": 1, "app.tabs": 0 }), 120_000),
    "changed",
  );
  assert.equal(
    gate.evaluate(withCounters({ "app.windows": 1, "app.tabs": 1 }), 180_000),
    "changed",
  );
  assert.equal(gate.evaluate(withCounters({}), 240_000), "changed");
});

test("门控保存的是副本：调用方改写样本对象不影响后续判定", () => {
  const gate = createMemorySampleWriteGate();
  const counters = { "app.windows": 1 };
  const mutable: MemorySample = { role: "main", counters, heapUsedKb: 1_000 };

  assert.equal(gate.evaluate(mutable, 0), "first");
  counters["app.windows"] = 999;
  mutable.heapUsedKb = 999_999;

  assert.equal(
    gate.evaluate(sample({ counters: { "app.windows": 1 }, heapUsedKb: 1_000 }), 60_000),
    null,
  );
});

test("字段缺失时不参与比例判定：首次出现的字段要等心跳", () => {
  const gate = createMemorySampleWriteGate();

  assert.equal(gate.evaluate(sample({ heapUsedKb: 100 }), 0), "first");
  assert.equal(gate.evaluate(sample({ heapUsedKb: 100, rssKb: 1_000_000 }), 60_000), null);
  assert.equal(gate.evaluate(sample({ heapUsedKb: 9_000, rssKb: 1_000_000 }), 120_000), "changed");
});

test("上一次写盘有值、这一次缺字段也不写盘", () => {
  const gate = createMemorySampleWriteGate();

  assert.equal(gate.evaluate(sample({ rssKb: 100_000, heapUsedKb: 1_000 }), 0), "first");
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_000 }), 60_000), null);
});

test("零基准：0 对 0 不算变化，0 涨到 1KB 就算（阈值下限按 1KB 计）", () => {
  const gate = createMemorySampleWriteGate();

  assert.equal(gate.evaluate(sample({ heapUsedKb: 0, rssKb: 0 }), 0), "first");
  assert.equal(gate.evaluate(sample({ heapUsedKb: 0, rssKb: 0 }), 60_000), null);
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1, rssKb: 0 }), 120_000), "changed");
});

test("心跳间隔为 0 时不再静默，每个样本都写盘", () => {
  const gate = createMemorySampleWriteGate({ heartbeatMs: 0 });

  assert.equal(gate.evaluate(sample(), 5_000), "first");
  assert.equal(gate.evaluate(sample(), 5_000), "heartbeat");
});

test("自定义比例覆盖默认值：比例为 0 时任何差值都算变化", () => {
  const gate = createMemorySampleWriteGate({ heapDeltaRatio: 0, heartbeatMs: 3_600_000 });

  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_000 }), 0), "first");
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_001 }), 60_000), "changed");
  assert.equal(gate.evaluate(sample({ heapUsedKb: 1_001 }), 120_000), null);
});

test("写盘行：固定字段按固定顺序在前，计数器按字典序在后", () => {
  assert.equal(
    formatMemorySampleLine(
      {
        role: "agent_node",
        counters: { zzz: 1, "app.windows": 2, App: 3 },
        rssKb: 100,
        heapUsedKb: 1_234.6,
        heapTotalKb: 0,
        externalKb: Number.NaN,
        arrayBuffersKb: 1.5,
      },
      "heartbeat",
    ),
    "[memory] role=agent_node reason=heartbeat rssKb=100 heapUsedKb=1235 heapTotalKb=0 arrayBuffersKb=2 App=3 app.windows=2 zzz=1",
  );
});

test("写盘行：没有内存字段时不留下多余空格", () => {
  assert.equal(
    formatMemorySampleLine({ role: "main", counters: {} }, "first"),
    "[memory] role=main reason=first",
  );
});

test("写盘行：非有限值直接丢弃，有限值保留（含 0）", () => {
  assert.equal(
    formatMemorySampleLine(
      { role: "main", counters: { a: Number.NaN, b: Number.POSITIVE_INFINITY, c: 1 } },
      "changed",
    ),
    "[memory] role=main reason=changed c=1",
  );
  assert.equal(
    formatMemorySampleLine(
      { role: "main", counters: { c: 0 }, heapTotalKb: 0, rssKb: 0 },
      "changed",
    ),
    "[memory] role=main reason=changed rssKb=0 heapTotalKb=0 c=0",
  );
});

test("写盘行：取整规则与 -0 的落笔", () => {
  assert.equal(
    formatMemorySampleLine(
      { role: "main", counters: { a: -2.5, b: -0.4 }, heapUsedKb: -0 },
      "changed",
    ),
    "[memory] role=main reason=changed heapUsedKb=0 a=-2 b=0",
  );
});

test("写盘行：计数器名原样拼接，不做转义（调用方必须自己保证键名合法）", () => {
  assert.equal(
    formatMemorySampleLine({ role: "main", counters: { role: 7 } }, "changed"),
    "[memory] role=main reason=changed role=7",
  );
  assert.equal(
    formatMemorySampleLine({ role: "main", counters: { "a b": 1 } }, "changed"),
    "[memory] role=main reason=changed a b=1",
  );
});

test("字节换 KB：按四舍五入，半 KB 向上取整", () => {
  assert.equal(bytesToKb(0), 0);
  assert.equal(bytesToKb(511), 0);
  assert.equal(bytesToKb(512), 1);
  assert.equal(bytesToKb(1_023), 1);
  assert.equal(bytesToKb(1_024), 1);
  assert.equal(bytesToKb(1_025), 1);
  assert.equal(bytesToKb(1_536), 2);
  assert.equal(bytesToKb(1_048_576), 1_024);
});

test("memoryUsage 换算：只输出存在的字段，0 与缺字段区别对待", () => {
  assert.deepEqual(
    memoryUsageToSampleFields({
      rss: 1_024,
      heapUsed: 2_048,
      heapTotal: 4_096,
      external: 512,
      arrayBuffers: 0,
    }),
    { rssKb: 1, heapUsedKb: 2, heapTotalKb: 4, externalKb: 1, arrayBuffersKb: 0 },
  );
  assert.deepEqual(memoryUsageToSampleFields({}), {});
  assert.deepEqual(memoryUsageToSampleFields({ rss: undefined }), {});
  assert.deepEqual(memoryUsageToSampleFields({ heapUsed: 1_536 }), { heapUsedKb: 2 });

  const extraKeys: { rss?: number; foo?: number } = { rss: 1_024, foo: 99 };
  assert.deepEqual(memoryUsageToSampleFields(extraKeys), { rssKb: 1 });
});

test("memoryUsage 换算：NaN 会当成有效字段透传，写盘行才把它滤掉", () => {
  const fields = memoryUsageToSampleFields({ rss: Number.NaN });

  assert.deepEqual(Object.keys(fields), ["rssKb"]);
  assert.ok(Number.isNaN(fields.rssKb));
  assert.equal(
    formatMemorySampleLine({ role: "main", counters: {}, ...fields }, "first"),
    "[memory] role=main reason=first",
  );
});

test("注册表：空表收集为空对象，注册后按注册名前缀展开", () => {
  const registry = createMemoryDiagnosticsRegistry();
  assert.deepEqual(registry.collect(), {});

  registry.register("proc", () => ({ windows: 2, tabs: 3 }));
  registry.register("agent", () => ({ sessions: 1 }));

  assert.deepEqual(registry.collect(), { "proc.windows": 2, "proc.tabs": 3, "agent.sessions": 1 });
});

test("注册表：同名重复注册后者覆盖，旧句柄的 dispose 不生效", () => {
  const registry = createMemoryDiagnosticsRegistry();
  const stale = registry.register("proc", () => ({ windows: 2 }));
  const current = registry.register("proc", () => ({ windows: 3 }));

  assert.deepEqual(registry.collect(), { "proc.windows": 3 });

  stale.dispose();
  assert.deepEqual(registry.collect(), { "proc.windows": 3 });

  current.dispose();
  assert.deepEqual(registry.collect(), {});
});

test("注册表：provider 抛错只跳过它自己，非有限值也不进结果", () => {
  const registry = createMemoryDiagnosticsRegistry();
  registry.register("ok", () => ({ a: 1 }));
  assert.deepEqual(registry.collect(), { "ok.a": 1 });

  registry.register("boom", () => {
    throw new Error("provider 不可用");
  });
  registry.register("bad", () => ({
    nan: Number.NaN,
    inf: Number.POSITIVE_INFINITY,
    negInf: Number.NEGATIVE_INFINITY,
    c: 2,
  }));

  assert.deepEqual(registry.collect(), { "ok.a": 1, "bad.c": 2 });
});

test("注册表：collect 每次返回新对象，调用方改不动内部状态", () => {
  const registry = createMemoryDiagnosticsRegistry();
  registry.register("x", () => ({ a: 1 }));

  const snapshot = registry.collect();
  snapshot["x.a"] = 999;

  assert.deepEqual(registry.collect(), { "x.a": 1 });
});
