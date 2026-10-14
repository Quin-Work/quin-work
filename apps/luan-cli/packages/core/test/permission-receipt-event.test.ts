import assert from "node:assert/strict";
import test from "node:test";
import { SessionEventType } from "@luan/contracts";
import { parsePermissionReceiptEventOrThrow } from "../src/runtime/helpers/permission-receipt-event.js";

/**
 * 持久化 receipt 里的事件帧校验。
 *
 * 依据：`contracts/src/interfaces/permission-full-access.ts` 明确
 * 「持久化 receipt 是授权重试事实源；损坏时拒绝重试，不能按当前队列重新扩大授权范围」。
 * 这组测试钉住「损坏即抛」，避免有人把这里改成「宽容跳过」——那会在记录损坏时
 * 按当前队列放宽授权范围。
 */

function validEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: "evt-1",
    payload: { mode: "yolo", planEnabled: false },
    sequenceNumber: 1,
    sessionId: "session-1",
    timestamp: "2026-01-01T00:00:00.000Z",
    traceId: "trace-1",
    type: SessionEventType.SessionModeChanged,
    ...overrides,
  };
}

test("合法帧被接受，且时间戳归一化成 Date", () => {
  const event = parsePermissionReceiptEventOrThrow(validEvent());

  assert.equal(event.id, "evt-1");
  assert.equal(event.sessionId, "session-1");
  assert.ok(event.timestamp instanceof Date);
});

test("缺字段的帧抛错，而不是被当成合法事件放行", () => {
  const { traceId: _dropped, ...withoutTraceId } = validEvent();
  assert.throws(
    () => parsePermissionReceiptEventOrThrow(withoutTraceId),
    /Permission receipt event frame is invalid/,
  );
});

test("未知 type 抛错（下游 reducer 会静默忽略，不能靠它兜底）", () => {
  assert.throws(
    () => parsePermissionReceiptEventOrThrow(validEvent({ type: "not_a_real_event_type" })),
    /Permission receipt event frame is invalid/,
  );
});

test("序号被破坏时抛错（投影与重放依赖它排序）", () => {
  for (const sequenceNumber of [-1, 1.5, Number.NaN]) {
    assert.throws(
      () => parsePermissionReceiptEventOrThrow(validEvent({ sequenceNumber })),
      /Permission receipt event frame is invalid/,
      `sequenceNumber=${sequenceNumber} 应被拒绝`,
    );
  }
});

test("非对象输入抛错", () => {
  assert.throws(() => parsePermissionReceiptEventOrThrow(null), /invalid/);
  assert.throws(() => parsePermissionReceiptEventOrThrow("not-an-event"), /invalid/);
});
