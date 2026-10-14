import assert from "node:assert/strict";
import test from "node:test";
import {
  AuditEventClass,
  AuditOutcome,
  buildAuditEvent,
  isAuditEvent,
  isAuditEventClass,
  isAuditOutcome,
  sanitizeAuditDetail,
} from "../src/audit/events.js";

/**
 * 审计事件的构造与净化（FR-4.7，P0）。
 *
 * 这组断言守的是**泄露面**：审计文件长期留存、供人翻阅，写进去的凭据等于从"日志"
 * 升格成"归档"。所以净化器的行为要钉死——命中凭据类键名就整体丢弃、
 * 嵌套对象一律不进、超长串截断、条目数封顶，而不是"脱敏后保留"。
 */

test("凭据类键名整体丢弃（不脱敏后保留）", () => {
  const sanitized = sanitizeAuditDetail({
    authorization: "Bearer abc",
    api_key: "sk-1",
    credentialId: "c-1",
    decision: "allow",
    passwordHash: "deadbeef",
    refreshToken: "rt",
    secret: "s",
    username: "alice",
  });

  assert.deepEqual(sanitized, { decision: "allow", username: "alice" });
});

test("键名匹配不区分大小写，且命中子串即算（含 passphrase / hash / secret）", () => {
  const sanitized = sanitizeAuditDetail({
    API_TOKEN: "x",
    Passphrase: "x",
    Sha256HASH: "x",
    SecretAccessKey: "x",
    ok: 1,
  });

  assert.deepEqual(sanitized, { ok: 1 });
});

test("只留标量：嵌套对象、数组、null、undefined 一律不进", () => {
  const sanitized = sanitizeAuditDetail({
    arr: [1, 2, 3],
    nested: { a: 1 },
    nothing: null,
    ok: true,
    undef: undefined,
  });

  assert.deepEqual(sanitized, { ok: true });
});

test("非有限数字被丢弃（NaN / Infinity 会让聚合与展示都失真）", () => {
  assert.deepEqual(
    sanitizeAuditDetail({ bad: Number.NaN, worse: Number.POSITIVE_INFINITY }),
    undefined,
  );
  assert.deepEqual(sanitizeAuditDetail({ good: 0, alsoGood: -1.5 }), { good: 0, alsoGood: -1.5 });
});

test("超长字符串截断到 512；超长键名截断到 64", () => {
  const longValue = "v".repeat(600);
  const longKey = "k".repeat(80);
  const sanitized = sanitizeAuditDetail({ [longKey]: longValue, short: "s" });

  assert.equal(Object.values(sanitized ?? {})[0]?.toString().length, 512);
  const keys = Object.keys(sanitized ?? {});
  assert.equal(keys.includes("k".repeat(64)), true);
  assert.equal(keys.includes("short"), true);
});

test("条目数封顶 24：超出的部分被丢弃，不会把整份原始载荷带进审计", () => {
  const detail: Record<string, unknown> = {};
  for (let index = 0; index < 40; index += 1) {
    detail[`field${index}`] = index;
  }

  assert.equal(Object.keys(sanitizeAuditDetail(detail) ?? {}).length, 24);
});

test("空 detail 归一成 undefined，而不是无信息量的 {}", () => {
  assert.equal(sanitizeAuditDetail(undefined), undefined);
  assert.equal(sanitizeAuditDetail({}), undefined);
  // 全部字段都被丢掉时同样是 undefined：写一个空对象只会让每行更长。
  assert.equal(sanitizeAuditDetail({ token: "x" }), undefined);
});

test("buildAuditEvent：时间归一成 ISO；空的可选字段不出现在结果里", () => {
  const built = buildAuditEvent({
    at: new Date("2026-01-02T03:04:05.000Z"),
    class: AuditEventClass.Login,
    outcome: AuditOutcome.Succeeded,
  });

  assert.equal(built.at, "2026-01-02T03:04:05.000Z");
  assert.equal("actor" in built, false);
  assert.equal("detail" in built, false);
  assert.equal("target" in built, false);
  assert.equal("traceId" in built, false);
});

test("buildAuditEvent：ISO 字符串按原样归一到毫秒精度；非法时间退回当前时刻", () => {
  const fromString = buildAuditEvent({
    at: "2026-01-02T03:04:05Z",
    class: AuditEventClass.Share,
    outcome: AuditOutcome.Allowed,
  });
  assert.equal(fromString.at, "2026-01-02T03:04:05.000Z");

  const fromGarbage = buildAuditEvent({
    at: "not-a-date",
    class: AuditEventClass.Share,
    outcome: AuditOutcome.Allowed,
  });
  assert.equal(Number.isNaN(new Date(fromGarbage.at).getTime()), false);
});

test("buildAuditEvent 会经过净化：凭据字段不可能被构造进来", () => {
  const built = buildAuditEvent({
    class: AuditEventClass.Credential,
    detail: { accessToken: "x", reason: "expired" },
    outcome: AuditOutcome.Failed,
  });

  assert.deepEqual(built.detail, { reason: "expired" });
});

test("isAuditEventClass / isAuditOutcome：只认白名单值", () => {
  for (const value of Object.values(AuditEventClass)) {
    assert.equal(isAuditEventClass(value), true);
  }
  assert.equal(isAuditEventClass("unknown_class"), false);
  assert.equal(isAuditEventClass(1), false);
  assert.equal(isAuditEventClass(undefined), false);

  for (const value of Object.values(AuditOutcome)) {
    assert.equal(isAuditOutcome(value), true);
  }
  assert.equal(isAuditOutcome("maybe"), false);
  assert.equal(isAuditOutcome(null), false);
});

test("isAuditEvent：不信任磁盘内容——类别/结果/时间任一不合法即判损坏", () => {
  const valid = {
    at: "2026-01-02T03:04:05.000Z",
    class: AuditEventClass.Login,
    outcome: AuditOutcome.Succeeded,
  };
  assert.equal(isAuditEvent(valid), true);

  assert.equal(isAuditEvent({ ...valid, class: "nope" }), false);
  assert.equal(isAuditEvent({ ...valid, outcome: "nope" }), false);
  assert.equal(isAuditEvent({ ...valid, at: "not-a-date" }), false);
  assert.equal(isAuditEvent({ ...valid, at: 123 }), false);
  assert.equal(isAuditEvent(null), false);
  assert.equal(isAuditEvent("string"), false);
  assert.equal(isAuditEvent([]), false);
});
