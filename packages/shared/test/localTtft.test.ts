import assert from "node:assert/strict";
import test from "node:test";
import {
  LOCAL_TTFT_BUCKETS_MS,
  LOCAL_TTFT_CLOCK_MAX_ERROR_MS,
  LOCAL_TTFT_MAX_DETAILS,
  LOCAL_TTFT_MAX_PENDING,
  LOCAL_TTFT_PREPARATION_STAGES,
  LOCAL_TTFT_STAGES,
  LOCAL_TTFT_TTL_MS,
  calibrateLocalTtftClock,
  localTtftBatchSchema,
  localTtftClockSchema,
  localTtftContextSchema,
  localTtftDetailSchema,
  localTtftFactsSchema,
  localTtftNow,
  localTtftRecordSchema,
} from "../src/localTtft.js";

/**
 * 本地首字延迟（Local TTFT）观测链路的线上契约。
 *
 * 这条数据要跨 renderer / CLI / Desktop main / 手机端四个进程，schema 是唯一的守门人：
 * 放行之后它会被直接算进直方图、span 和手机端回放，错值没法事后分辨。所以这里钉住三类
 * 最容易翻车的点：
 *
 * 1. **严格模式**：任何一层出现多余字段都拒绝。协议只能靠显式字段演进，不能靠"顺手多带
 *    一个字段"；线上多字段往往意味着两端的版本已经悄悄错开。
 * 2. **边界是闭区间**：64 条明细、6 段区间、32 条可见性变更都是硬上限，第 N+1 条要判非法
 *    而不是静默截断——截断会让"丢了多少"这个信息也随之丢掉。
 * 3. **时钟换算的方向**：offsetMs 是把对端时间戳搬回本地时间的偏移量，对端时钟快它就该是
 *    负数；符号写反会把整条时间线搬到未来，后面的阶段耗时全是负的。
 */

const OBSERVATION_ID = "11111111-2222-3333-8444-555555555555";

type Parseable = { safeParse: (value: unknown) => { success: boolean } };
const accepts = (schema: Parseable, value: unknown): boolean => schema.safeParse(value).success;
const rejects = (schema: Parseable, value: unknown): boolean => !schema.safeParse(value).success;

function omit(source: Record<string, unknown>, key: string): Record<string, unknown> {
  return Object.fromEntries(Object.entries(source).filter(([name]) => name !== key));
}

function detail(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "detail-1",
    stage: "attempt",
    start: 1_000,
    end: 1_010,
    source: "cli",
    ...overrides,
  };
}

function interval(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { stage: "model_request", start: 1_000, end: 1_010, source: "cli", ...overrides };
}

function facts(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: 1,
    observationId: OBSERVATION_ID,
    instanceId: "cli-1",
    commandId: "cmd-1",
    receivedAt: 1_000,
    ...overrides,
  };
}

function record(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: 1,
    observationId: OBSERVATION_ID,
    kind: "first_output",
    outcome: "success",
    quality: "complete",
    start: 1_000,
    end: 1_010,
    intervals: [],
    ...overrides,
  };
}

function batch(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: 1,
    rendererInstanceId: "renderer-1",
    sequence: 0,
    records: [],
    dropped: 0,
    ...overrides,
  };
}

test("契约常量与桶表：阶段表固定，桶严格升序且最大桶覆盖 TTL 窗口", () => {
  assert.deepEqual(
    [...LOCAL_TTFT_STAGES],
    [
      "renderer_prepare",
      "command_admission",
      "execution_wait",
      "request_prepare",
      "model_request",
      "output_return",
    ],
  );
  assert.equal(LOCAL_TTFT_MAX_DETAILS, 64);
  assert.equal(LOCAL_TTFT_MAX_PENDING, 128);
  assert.equal(LOCAL_TTFT_TTL_MS, 300_000);
  assert.equal(LOCAL_TTFT_CLOCK_MAX_ERROR_MS, 10);

  for (let index = 1; index < LOCAL_TTFT_BUCKETS_MS.length; index += 1) {
    assert.ok(
      LOCAL_TTFT_BUCKETS_MS[index]! > LOCAL_TTFT_BUCKETS_MS[index - 1]!,
      "桶必须严格升序，直方图划分与导出顺序都建立在这一点上",
    );
  }
  assert.equal(LOCAL_TTFT_BUCKETS_MS[0], 1);
  assert.equal(
    LOCAL_TTFT_BUCKETS_MS.at(-1),
    LOCAL_TTFT_TTL_MS,
    "最后一个桶要覆盖 TTL 窗口，窗口内的记录才不会被溢出桶兜住",
  );
});

test("明细：end 允许等于 start，但不允许早于 start", () => {
  assert.ok(accepts(localTtftDetailSchema, detail()), "基线：end 晚于 start 的明细必须合法");
  assert.ok(
    accepts(localTtftDetailSchema, detail({ end: 1_000 })),
    "零耗时阶段用 end === start 表达",
  );
  assert.ok(
    accepts(localTtftDetailSchema, detail({ end: undefined })),
    "尚未结束的阶段靠省略 end 表达，不是负区间",
  );
  assert.ok(rejects(localTtftDetailSchema, detail({ end: 999 })));
  assert.ok(rejects(localTtftDetailSchema, detail({ start: -1 })));
  assert.ok(rejects(localTtftDetailSchema, detail({ start: Number.NaN })));
  assert.ok(rejects(localTtftDetailSchema, detail({ start: Number.POSITIVE_INFINITY })));
});

test("明细：对齐后的小数毫秒必须被接受，但 aligned 不是明细自己的 source 取值", () => {
  assert.ok(
    accepts(localTtftDetailSchema, detail({ start: 1_000.5, end: 1_010.5 })),
    "时钟对齐会把 start 加上 x.5 的偏移，小数是正常的",
  );
  assert.ok(accepts(localTtftDetailSchema, detail({ source: "renderer" })));
  assert.ok(
    rejects(localTtftDetailSchema, detail({ source: "aligned" })),
    "aligned 只出现在 record.intervals，明细沿用产生它的进程",
  );
  assert.ok(rejects(localTtftDetailSchema, detail({ source: "desktop" })));
  assert.ok(rejects(localTtftDetailSchema, detail({ role: "preparation_turn" })));
  assert.ok(accepts(localTtftDetailSchema, detail({ role: "preparation" })));
});

test("明细：三组阶段枚举全部被接受，未知阶段被拒绝", () => {
  assert.equal(LOCAL_TTFT_PREPARATION_STAGES.length, 7);
  for (const stage of LOCAL_TTFT_PREPARATION_STAGES) {
    assert.ok(accepts(localTtftDetailSchema, detail({ stage })), `${stage} 是已定义的准备阶段`);
  }
  for (const stage of ["attempt", "retry_wait", "user_confirmation"]) {
    assert.ok(accepts(localTtftDetailSchema, detail({ stage })), `${stage} 是已定义的响应阶段`);
  }
  assert.ok(rejects(localTtftDetailSchema, detail({ stage: "compaction_started" })));
  assert.ok(rejects(localTtftDetailSchema, detail({ stage: "ATTEMPT" })));
});

test("明细：id 长度是 1 到 128 的闭区间", () => {
  assert.ok(accepts(localTtftDetailSchema, detail({ id: "x".repeat(128) })));
  assert.ok(rejects(localTtftDetailSchema, detail({ id: "x".repeat(129) })));
  assert.ok(rejects(localTtftDetailSchema, detail({ id: "" })));
});

test("严格模式：各层出现未知字段一律拒绝", () => {
  assert.ok(
    accepts(localTtftContextSchema, { version: 1, observationId: OBSERVATION_ID }),
    "基线：上下文的最小形状",
  );
  assert.ok(
    accepts(localTtftClockSchema, { instanceId: "cli-1", receivedAt: 1_000, sentAt: 1_010 }),
  );
  assert.ok(accepts(localTtftFactsSchema, facts()));
  assert.ok(accepts(localTtftRecordSchema, record()));
  assert.ok(accepts(localTtftBatchSchema, batch()));

  assert.ok(rejects(localTtftDetailSchema, detail({ extra: 1 })));
  assert.ok(
    rejects(localTtftContextSchema, { version: 1, observationId: OBSERVATION_ID, extra: 1 }),
  );
  assert.ok(
    rejects(localTtftClockSchema, {
      instanceId: "cli-1",
      receivedAt: 1_000,
      sentAt: 1_010,
      extra: 1,
    }),
  );
  assert.ok(rejects(localTtftFactsSchema, facts({ extra: 1 })));
  assert.ok(rejects(localTtftRecordSchema, record({ extra: 1 })));
  assert.ok(rejects(localTtftBatchSchema, batch({ extra: 1 })));
  assert.ok(
    rejects(
      localTtftRecordSchema,
      record({ visibilityChanges: [{ at: 1_000, foreground: true, extra: 1 }] }),
    ),
    "嵌套对象也要严格，可见性变更不能夹带私货",
  );
  assert.ok(
    rejects(localTtftRecordSchema, record({ details: [detail({ extra: 1 })] })),
    "明细嵌在记录里同样严格",
  );
});

test("观测上下文：version 只认 1，observationId 必须是合法 UUID", () => {
  assert.ok(
    accepts(localTtftContextSchema, { version: 1, observationId: OBSERVATION_ID }),
    "基线：合法上下文",
  );
  assert.ok(rejects(localTtftContextSchema, { version: 2, observationId: OBSERVATION_ID }));
  assert.ok(rejects(localTtftContextSchema, { version: "1", observationId: OBSERVATION_ID }));
  assert.ok(rejects(localTtftContextSchema, { version: 1, observationId: "not-a-uuid" }));
  assert.ok(
    rejects(localTtftContextSchema, { version: 1, observationId: OBSERVATION_ID.slice(1) }),
  );

  // 形状像 UUID 还不够：校验会看变体位与版本位。
  assert.ok(
    rejects(localTtftContextSchema, {
      version: 1,
      observationId: "11111111-2222-3333-4444-555555555555",
    }),
    "变体位是 4 的字符串不算合法 UUID",
  );
  assert.ok(
    rejects(localTtftContextSchema, {
      version: 1,
      observationId: "11111111-2222-0333-8444-555555555555",
    }),
  );
  assert.ok(
    rejects(localTtftContextSchema, {
      version: 1,
      observationId: "11111111-2222-9333-8444-555555555555",
    }),
  );
  assert.ok(
    accepts(localTtftContextSchema, {
      version: 1,
      observationId: "00000000-0000-0000-0000-000000000000",
    }),
  );
});

test("facts：明细最多 64 条，第 65 条直接判非法", () => {
  const one = detail();
  const fill = (count: number) => Array.from({ length: count }, () => one);

  assert.ok(accepts(localTtftFactsSchema, facts({ details: fill(1) })), "基线：少量明细合法");
  assert.ok(accepts(localTtftFactsSchema, facts({ details: [] })));
  assert.ok(accepts(localTtftFactsSchema, facts({ details: fill(LOCAL_TTFT_MAX_DETAILS) })));
  assert.ok(
    accepts(
      localTtftFactsSchema,
      facts({ details: fill(LOCAL_TTFT_MAX_DETAILS), truncated: true }),
    ),
    "正好写满 64 条时靠 truncated 说明上游还丢过明细",
  );
  assert.ok(rejects(localTtftFactsSchema, facts({ details: fill(LOCAL_TTFT_MAX_DETAILS + 1) })));
});

test("facts：instanceId 与 commandId 必填，revision 是非负整数", () => {
  assert.ok(accepts(localTtftFactsSchema, facts()), "基线：最小 facts 合法");
  assert.ok(rejects(localTtftFactsSchema, omit(facts(), "instanceId")));
  assert.ok(rejects(localTtftFactsSchema, omit(facts(), "commandId")));
  assert.ok(rejects(localTtftFactsSchema, facts({ instanceId: "" })));
  assert.ok(rejects(localTtftFactsSchema, omit(facts(), "receivedAt")));
  assert.ok(rejects(localTtftFactsSchema, facts({ observationId: "not-a-uuid" })));
  assert.ok(rejects(localTtftFactsSchema, facts({ version: 2 })));

  assert.ok(accepts(localTtftFactsSchema, facts({ revision: 0 })));
  assert.ok(
    accepts(localTtftFactsSchema, facts({ revision: 7, truncated: true, sendMode: "queued" })),
  );
  assert.ok(rejects(localTtftFactsSchema, facts({ revision: -1 })));
  assert.ok(rejects(localTtftFactsSchema, facts({ revision: 1.5 })));
  assert.ok(rejects(localTtftFactsSchema, facts({ sendMode: "guarded" })));
  assert.ok(rejects(localTtftFactsSchema, facts({ terminal: "done" })));
  assert.ok(rejects(localTtftFactsSchema, facts({ excluded: "unknown" })));
});

test("record：区间最多 6 段、可见性变更最多 32 条，且区间不得倒挂", () => {
  assert.ok(accepts(localTtftRecordSchema, record()), "基线：不带区间的最简记录合法");
  assert.ok(accepts(localTtftRecordSchema, record({ intervals: [interval()] })));
  assert.ok(
    accepts(
      localTtftRecordSchema,
      record({ intervals: Array.from({ length: 6 }, () => interval()) }),
    ),
  );
  for (const stage of LOCAL_TTFT_STAGES) {
    assert.ok(
      accepts(localTtftRecordSchema, record({ intervals: [interval({ stage })] })),
      `${stage} 是区间的合法阶段`,
    );
  }
  for (const source of ["renderer", "cli", "aligned"]) {
    assert.ok(
      accepts(localTtftRecordSchema, record({ intervals: [interval({ source })] })),
      `${source} 是区间的合法来源`,
    );
  }

  assert.ok(
    rejects(
      localTtftRecordSchema,
      record({ intervals: Array.from({ length: 7 }, () => interval()) }),
    ),
  );
  assert.ok(rejects(localTtftRecordSchema, record({ intervals: [interval({ end: 999 })] })));
  assert.ok(rejects(localTtftRecordSchema, record({ intervals: [interval({ start: -1 })] })));
  assert.ok(
    rejects(localTtftRecordSchema, record({ intervals: [interval({ stage: "attempt" })] })),
    "区间阶段是六个总线阶段，不含 preparation 与 attempt",
  );
  assert.ok(rejects(localTtftRecordSchema, record({ intervals: [interval({ source: "peer" })] })));

  const change = { at: 1_000, foreground: true };
  assert.ok(accepts(localTtftRecordSchema, record({ visibilityChanges: [change] })));
  assert.ok(
    accepts(
      localTtftRecordSchema,
      record({ visibilityChanges: Array.from({ length: 32 }, () => change) }),
    ),
  );
  assert.ok(
    rejects(
      localTtftRecordSchema,
      record({ visibilityChanges: Array.from({ length: 33 }, () => change) }),
    ),
  );
  assert.ok(
    rejects(localTtftRecordSchema, record({ visibilityChanges: [{ at: -1, foreground: true }] })),
  );

  assert.ok(accepts(localTtftRecordSchema, record({ start: 1_010, end: 1_010 })));
  assert.ok(accepts(localTtftRecordSchema, record({ start: 1_000.5, end: 1_010.5 })));
  assert.ok(rejects(localTtftRecordSchema, record({ start: 1_010, end: 1_000 })));
  assert.ok(rejects(localTtftRecordSchema, record({ end: Number.NaN })));
});

test("record：kind、outcome 与 quality 都是必填，取值受枚举约束", () => {
  assert.ok(accepts(localTtftRecordSchema, record()), "基线：完整记录合法");
  assert.ok(
    rejects(localTtftRecordSchema, omit(record(), "outcome")),
    "每条记录都要带终局语义，缺了不能当成成功",
  );
  assert.ok(rejects(localTtftRecordSchema, omit(record(), "kind")));
  assert.ok(rejects(localTtftRecordSchema, omit(record(), "quality")));
  assert.ok(rejects(localTtftRecordSchema, omit(record(), "start")));
  assert.ok(rejects(localTtftRecordSchema, record({ observationId: "not-a-uuid" })));
  assert.ok(rejects(localTtftRecordSchema, record({ version: 2 })));

  for (const outcome of [
    "resync",
    "clock_invalid",
    "unclosed",
    "guided",
    "rejected",
    "interrupted",
  ]) {
    assert.ok(accepts(localTtftRecordSchema, record({ outcome })), `${outcome} 是已定义的终局`);
  }
  for (const kind of ["start", "first_output", "first_text", "no_text", "excluded", "checkpoint"]) {
    assert.ok(accepts(localTtftRecordSchema, record({ kind })), `${kind} 是已定义的记录类型`);
  }
  for (const quality of ["complete", "missing", "clock_invalid"]) {
    assert.ok(accepts(localTtftRecordSchema, record({ quality })), `${quality} 是已定义的完整度`);
  }
  assert.ok(rejects(localTtftRecordSchema, record({ outcome: "successful" })));
  assert.ok(rejects(localTtftRecordSchema, record({ kind: "first_token" })));
  assert.ok(rejects(localTtftRecordSchema, record({ quality: "unknown" })));
});

test("batch：一批最多 32 条记录，序号与丢弃计数是非负整数", () => {
  assert.ok(accepts(localTtftBatchSchema, batch()), "基线：空批次合法（心跳要靠它维持序号推进）");
  assert.ok(accepts(localTtftBatchSchema, batch({ records: [record()] })));
  assert.ok(
    accepts(localTtftBatchSchema, batch({ records: Array.from({ length: 32 }, () => record()) })),
  );
  assert.ok(accepts(localTtftBatchSchema, batch({ dropped: 3, sequence: 12 })));

  assert.ok(
    rejects(localTtftBatchSchema, batch({ records: Array.from({ length: 33 }, () => record()) })),
  );
  assert.ok(
    rejects(localTtftBatchSchema, batch({ records: [record(), record({ end: 999 })] })),
    "批内任意一条非法，整批都进不来",
  );
  assert.ok(rejects(localTtftBatchSchema, batch({ sequence: -1 })));
  assert.ok(rejects(localTtftBatchSchema, batch({ sequence: 1.5 })));
  assert.ok(rejects(localTtftBatchSchema, batch({ dropped: -1 })));
  assert.ok(rejects(localTtftBatchSchema, batch({ dropped: 0.5 })));
  assert.ok(rejects(localTtftBatchSchema, omit(batch(), "dropped")));
  assert.ok(rejects(localTtftBatchSchema, batch({ rendererInstanceId: "" })));
  assert.ok(rejects(localTtftBatchSchema, batch({ version: 2 })));
});

test("时钟校准：offsetMs 把对端时间戳搬回本地时间，对端走得快就为负", () => {
  const aheadClock = { instanceId: "cli-1", receivedAt: 1_502, sentAt: 1_508 };
  const ahead = calibrateLocalTtftClock(1_000, 1_010, aheadClock);
  assert.ok(ahead, "基线：单程误差在阈值内的样本必须被接受");
  assert.equal(ahead.instanceId, "cli-1");
  assert.equal(ahead.measuredAt, 1_010);
  assert.equal(ahead.errorMs, 2, "单程误差是往返开销的一半");
  assert.equal(ahead.offsetMs, -500, "对端时钟比本地快 500ms，偏移量就该是 -500");
  assert.equal(aheadClock.receivedAt + ahead.offsetMs, 1_002);
  assert.equal(aheadClock.sentAt + ahead.offsetMs, 1_008);
  assert.equal(
    1_000 + ahead.errorMs,
    aheadClock.receivedAt + ahead.offsetMs,
    "换算后的收包时刻落在观测窗口内",
  );

  const behindClock = { instanceId: "cli-2", receivedAt: 502, sentAt: 508 };
  const behind = calibrateLocalTtftClock(1_000, 1_010, behindClock);
  assert.ok(behind, "同结构的样本，只是对端时钟慢 500ms");
  assert.equal(behind.instanceId, "cli-2");
  assert.equal(behind.errorMs, 2);
  assert.equal(behind.offsetMs, 500);
  assert.equal(behindClock.receivedAt + behind.offsetMs, 1_002);
  assert.equal(behindClock.sentAt + behind.offsetMs, 1_008);

  const symmetric = calibrateLocalTtftClock(1_000.5, 1_010.5, {
    instanceId: "cli-3",
    receivedAt: 1_005,
    sentAt: 1_005,
  });
  assert.ok(symmetric);
  assert.equal(symmetric.offsetMs, 0.5, "两边时钟只差半毫秒时也要如实返回小数");
  assert.equal(symmetric.errorMs, 5);
});

test("时钟校准：单程误差超过 10ms 或时序倒挂一律判为不可用", () => {
  const baseline = { instanceId: "cli-1", receivedAt: 1_000, sentAt: 1_000 };
  const ok = calibrateLocalTtftClock(1_000, 1_020, baseline);
  assert.ok(ok, "基线：往返 20ms 全在网络上，单程误差正好等于阈值");
  assert.equal(ok.errorMs, LOCAL_TTFT_CLOCK_MAX_ERROR_MS);

  assert.equal(
    calibrateLocalTtftClock(1_000, 1_020.002, baseline),
    undefined,
    "刚好越过阈值就该丢弃",
  );
  assert.equal(calibrateLocalTtftClock(1_020, 1_000, baseline), undefined, "本地窗口倒挂");
  assert.equal(
    calibrateLocalTtftClock(1_000, 1_020, {
      instanceId: "cli-1",
      receivedAt: 1_010,
      sentAt: 1_009,
    }),
    undefined,
    "对端先发后收说明顺序不可信",
  );
  assert.equal(
    calibrateLocalTtftClock(1_000, 1_020, {
      instanceId: "cli-1",
      receivedAt: 1_000,
      sentAt: 1_021,
    }),
    undefined,
    "对端处理时间超过本地往返时间，网络耗时为负",
  );
  assert.equal(calibrateLocalTtftClock(Number.NaN, 1_020, baseline), undefined);
  assert.equal(calibrateLocalTtftClock(1_000, Number.POSITIVE_INFINITY, baseline), undefined);
  assert.equal(
    calibrateLocalTtftClock(1_000, 1_020, {
      instanceId: "cli-1",
      receivedAt: 1_000,
      sentAt: Number.NaN,
    }),
    undefined,
  );

  const zero = calibrateLocalTtftClock(0, 0, { instanceId: "cli-1", receivedAt: 0, sentAt: 0 });
  assert.ok(zero, "起点为零的样本是合法的，0 不能被当成缺值");
  assert.equal(zero.errorMs, 0);
  assert.equal(zero.offsetMs, 0);
});

test("localTtftNow：返回与 Date.now 同量级的 epoch 毫秒，且不回退", () => {
  const first = localTtftNow();
  const second = localTtftNow();
  assert.ok(Number.isFinite(first));
  assert.ok(first > 1_600_000_000_000, "必须是 epoch 毫秒，两条链路才能用同一把尺子");
  assert.ok(Math.abs(first - Date.now()) < 1_000, "与墙上时钟同一量级，偏差只在调用间隔内");
  assert.ok(second >= first, "后一次调用不能回到过去");
});
