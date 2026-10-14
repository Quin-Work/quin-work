import assert from "node:assert/strict";
import test from "node:test";
import { SessionEventType } from "../src/events/session.events.js";
import { parseSessionEventEnvelope } from "../src/events/session-event-schema.js";

/**
 * 会话事件帧的运行时校验（PRD-Quin-Work.md FR-13.2 ①）。
 *
 * 这一层补的是一个**长期空缺**：会话事件会跨越进程、网络与存储边界，但此前
 * `payload` 是 `unknown`、帧本身也没有任何运行时校验——类型只在编译期存在，
 * 对端发来的字节不会被 TypeScript 检查。
 *
 * 帧是**所有事件共用**的，它错了会同时影响投影、重放与 UI 归并，所以先测它。
 * `payload` 的校验边界也在这里钉住：保持不透明是有意的，不是遗漏。
 */

const validEvent = (overrides: Record<string, unknown> = {}) => ({
  id: "evt-1",
  payload: { anything: true },
  sequenceNumber: 1,
  sessionId: "sess-1",
  timestamp: "2026-03-04T05:06:07.000Z",
  traceId: "trace-1",
  type: SessionEventType.TurnStarted,
  ...overrides,
});

// -----------------------------------------------
// 通过路径
// -----------------------------------------------

test("合法的 ISO 时间戳通过，并被归一化成 Date", () => {
  const result = parseSessionEventEnvelope(validEvent());
  assert.equal(result.ok, true);
  assert.ok(result.ok && result.event.timestamp instanceof Date, "必须归一化成 Date");
  assert.equal(result.ok && result.event.timestamp.toISOString(), "2026-03-04T05:06:07.000Z");
});

test("Date 实例同样通过——本地直接构造的事件不该因为类型不同而验不过", () => {
  const at = new Date("2026-01-02T03:04:05.000Z");
  const result = parseSessionEventEnvelope(validEvent({ timestamp: at }));
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.event.timestamp.getTime(), at.getTime());
});

test("带时区偏移的时间戳被正确换算", () => {
  const result = parseSessionEventEnvelope(validEvent({ timestamp: "2026-03-04T13:06:07+08:00" }));
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.event.timestamp.toISOString(), "2026-03-04T05:06:07.000Z");
});

test("turnId 可省；payload 保持不透明（原样带回）", () => {
  const withoutTurn = parseSessionEventEnvelope(validEvent());
  assert.equal(withoutTurn.ok && withoutTurn.event.turnId, undefined);

  const payload = { nested: { deep: [1, 2, 3] } };
  const withPayload = parseSessionEventEnvelope(validEvent({ payload }));
  assert.deepEqual(withPayload.ok && withPayload.event.payload, payload);
  // 保持 `unknown` 是刻意的：payload 有上百种形态，逐个 schema 化是独立工程。
  // 用一个虚假的 `z.unknown()` 假装校验过，只会制造「已经验过」的错觉。
  assert.equal(withPayload.ok && withPayload.event.payload === payload, true, "不应被 clone 或改写");
});

test("sequenceNumber 为 0 合法（非负而非正）", () => {
  assert.equal(parseSessionEventEnvelope(validEvent({ sequenceNumber: 0 })).ok, true);
});

test("全部已知事件类型都能通过", () => {
  for (const type of Object.values(SessionEventType)) {
    assert.equal(
      parseSessionEventEnvelope(validEvent({ type })).ok,
      true,
      `已知类型应通过：${type}`,
    );
  }
});

// -----------------------------------------------
// 拒绝路径
// -----------------------------------------------

test("未知事件类型必须显式失败，而不是被下游静默忽略", () => {
  const result = parseSessionEventEnvelope(validEvent({ type: "totally_new_event" }));
  assert.equal(result.ok, false);
  // 静默忽略的表现是「某个版本之后部分事件不再生效」，极难定位——所以这里必须报出来。
  assert.ok(!result.ok && result.issues.some((issue) => issue.startsWith("type")));
});

test("序列号必须是非负整数：小数、负数、NaN 都要被拒", () => {
  for (const sequenceNumber of [1.5, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    const result = parseSessionEventEnvelope(validEvent({ sequenceNumber }));
    assert.equal(result.ok, false, `不该接受 sequenceNumber=${String(sequenceNumber)}`);
  }
  // 投影与重放依赖它排序，上面任何一种被放过都会静默破坏顺序。
  assert.equal(parseSessionEventEnvelope(validEvent({ sequenceNumber: "3" })).ok, false, "字符串数字也不行");
});

test("标识字段必须是非空字符串", () => {
  for (const field of ["id", "sessionId", "traceId"]) {
    for (const value of ["", "   ", 42, null, undefined]) {
      assert.equal(
        parseSessionEventEnvelope(validEvent({ [field]: value })).ok,
        false,
        `${field} 不该接受 ${String(value)}`,
      );
    }
  }
  assert.equal(parseSessionEventEnvelope(validEvent({ turnId: "" })).ok, false, "turnId 若存在也不能为空");
});

test("非法时间戳被拒：不可解析的字符串、数字、缺失", () => {
  for (const timestamp of ["not-a-date", "2026-13-45T00:00:00Z", 1_700_000_000_000, undefined]) {
    assert.equal(
      parseSessionEventEnvelope(validEvent({ timestamp })).ok,
      false,
      `不该接受 timestamp=${String(timestamp)}`,
    );
  }
});

test("缺失 payload 字段本身是合法的（值不透明），但帧必须存在", () => {
  const withoutPayload = validEvent();
  delete (withoutPayload as Record<string, unknown>)["payload"];
  // `payload: z.unknown()` 接受 undefined，这是刻意的——帧的存在性由其他字段保证。
  assert.equal(parseSessionEventEnvelope(withoutPayload).ok, true);

  for (const input of [undefined, null, "string", 42, []]) {
    assert.equal(parseSessionEventEnvelope(input).ok, false, `不该接受 ${String(input)}`);
  }
});

test("失败结果带回可读的问题列表，且形如 `字段: 说明`", () => {
  const result = parseSessionEventEnvelope(validEvent({ id: "", sequenceNumber: -1 }));
  assert.equal(result.ok, false);
  assert.ok(!result.ok && result.issues.length >= 2, "两处问题都要报出来，不能只报第一个");
  for (const issue of !result.ok ? result.issues : []) {
    assert.match(issue, /^[\w.<>]+: /, `问题条目格式不符：${issue}`);
  }
});

test("额外字段被忽略而不是拒绝——前向兼容", () => {
  // 新版本可能给帧加上新字段；旧版本收到时应继续工作，而不是整条流失败。
  const result = parseSessionEventEnvelope(validEvent({ futureField: "x" }));
  assert.equal(result.ok, true);
});
