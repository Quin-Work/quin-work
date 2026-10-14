import assert from "node:assert/strict";
import test from "node:test";
import {
  AUDIT_CLASS_FILTER_OPTIONS,
  auditDetailPairs,
  auditEventRowKey,
  filterAuditEventsByClass,
  resolveAuditEmptyMessageId,
} from "../src/app-shell/auditLogPresentation.js";
import type { AuditEvent } from "@luan/services";

/**
 * 审计查看器的纯逻辑（FR-4.7）。
 *
 * 重点在**两种"空"必须分开**：一条事件都没有 vs 这个类别下没有。
 * 合并成一句会让用户以为筛选坏了，或者以为系统什么都没记录——
 * 而"系统什么都没记录"在审计场景里是一句很重的话。
 */

function event(overrides: Partial<AuditEvent> = {}): AuditEvent {
  return {
    at: "2026-06-01T00:00:00.000Z",
    class: "permission_grant",
    outcome: "allowed",
    ...overrides,
  };
}

test("筛选选项覆盖全部九类，且顺序与事件模型声明一致", () => {
  assert.deepEqual(
    [...AUDIT_CLASS_FILTER_OPTIONS],
    [
      "credential",
      "destructive_tool",
      "login",
      "member_change",
      "permission_grant",
      "sandbox_denial",
      "share",
      "bot_approval",
      "bot_turn",
    ],
  );
});

test("按类别过滤：all 原样返回（不复制内容、不改顺序）", () => {
  const events = [event({ class: "login", target: "a" }), event({ class: "share", target: "b" })];
  assert.deepEqual(
    filterAuditEventsByClass(events, "all").map((entry) => entry.target),
    ["a", "b"],
  );
});

test("按类别过滤：命中才留下，且保持原顺序", () => {
  const events = [
    event({ class: "login", target: "a" }),
    event({ class: "share", target: "b" }),
    event({ class: "login", target: "c" }),
  ];
  assert.deepEqual(
    filterAuditEventsByClass(events, "login").map((entry) => entry.target),
    ["a", "c"],
  );
  assert.deepEqual(filterAuditEventsByClass(events, "bot_approval"), []);
});

test("空态文案：有可见行时不给空态", () => {
  assert.equal(resolveAuditEmptyMessageId({ totalEvents: 3, visibleEvents: 1 }), null);
});

test("空态文案：一条都没有 vs 该类没有，两句话不能混", () => {
  assert.equal(resolveAuditEmptyMessageId({ totalEvents: 0, visibleEvents: 0 }), "audit.empty");
  assert.equal(
    resolveAuditEmptyMessageId({ totalEvents: 5, visibleEvents: 0 }),
    "audit.emptyForFilter",
  );
});

test("详情对：没有 detail 就是空数组，有则按 key=value 展开（值是标量，直接字符串化）", () => {
  assert.deepEqual(auditDetailPairs(event()), []);
  assert.deepEqual(auditDetailPairs(event({ detail: { reason: "manual", count: 2, ok: true } })), [
    "reason=manual",
    "count=2",
    "ok=true",
  ]);
});

test("行 key：同一毫秒的多条事件不会撞 key（否则 React 会把行渲染串）", () => {
  const at = "2026-06-01T00:00:00.000Z";
  const first = auditEventRowKey(event({ at, class: "member_change" }), 0);
  const second = auditEventRowKey(event({ at, class: "member_change" }), 1);

  assert.notEqual(first, second);
  assert.equal(first, auditEventRowKey(event({ at, class: "member_change" }), 0));
});

test("行 key 区分不同主体与结果（同刻同类的两条不同事件不该共享 key）", () => {
  const at = "2026-06-01T00:00:00.000Z";
  const a = auditEventRowKey(event({ at, actor: "u1", target: "t" }), 0);
  const b = auditEventRowKey(event({ at, actor: "u2", target: "t" }), 0);
  const c = auditEventRowKey(event({ at, actor: "u1", target: "t", outcome: "denied" }), 0);

  assert.notEqual(a, b);
  assert.notEqual(a, c);
});
