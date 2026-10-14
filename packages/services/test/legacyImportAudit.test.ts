import assert from "node:assert/strict";
import test from "node:test";
import type { ImportReport } from "@quin/shared/legacy-import";
import { AuditEventClass, AuditOutcome, type AuditEvent } from "../src/audit/events.js";
import {
  buildLegacyImportAuditEvent,
  recordLegacyImportAudit,
} from "../src/audit/legacyImportAudit.js";

function report(overrides: Partial<ImportReport> = {}): ImportReport {
  return {
    dryRun: false,
    sourceDir: "/tmp/example-legacy",
    targetDir: "/tmp/example-quin",
    conflictMode: "skip",
    credentialsIncluded: false,
    snapshotDir: "/tmp/example-quin/.import-snapshots/2026-01-01",
    copiedCount: 5,
    skippedCount: 4,
    failedCount: 0,
    totalBytes: 1234,
    copied: ["v2", "skills"],
    skipped: ["cli"],
    failed: [],
    ...overrides,
  };
}

test("成功导入记一条 destructive_tool/succeeded 事件，目标目录是 targetDir", () => {
  const event = buildLegacyImportAuditEvent({ report: report() });

  assert.equal(event.class, AuditEventClass.DestructiveTool);
  assert.equal(event.outcome, AuditOutcome.Succeeded);
  assert.equal(event.target, "/tmp/example-quin");
  assert.equal(event.detail?.copiedCount, 5);
  assert.equal(event.detail?.skippedCount, 4);
  assert.equal(event.detail?.failedCount, 0);
  assert.equal(event.detail?.conflictMode, "skip");
  assert.equal(event.detail?.sourceDir, "/tmp/example-legacy");
});

test("有失败项时 outcome 是 failed（不因部分成功就记成功）", () => {
  const event = buildLegacyImportAuditEvent({
    report: report({ failedCount: 1, failed: [{ path: "v2/x", reason: "boom" }] }),
  });

  assert.equal(event.outcome, AuditOutcome.Failed);
});

test("「是否搬动了凭据目录」这个事实必须活过 detail 净化器", () => {
  // 净化器会**整体丢弃**键名命中 /credential|secret|token|key|password/ 的字段。
  // 这正是该字段不能叫 credentialsIncluded 的原因：那样会被静默丢掉，
  // 审计里就永远看不出「这次导入动过凭据目录」。
  const withSecurity = buildLegacyImportAuditEvent({
    report: report({ credentialsIncluded: true }),
  });

  assert.equal(withSecurity.detail?.includedSecurity, true);
});

test("注入 sink 时写一条；没有 sink 时是 no-op", async () => {
  const written: AuditEvent[] = [];
  await recordLegacyImportAudit(
    async (event) => {
      written.push(event);
    },
    { report: report() },
  );
  assert.equal(written.length, 1);
  assert.equal(written[0]?.class, AuditEventClass.DestructiveTool);

  // 桌面本地宿主没有审计文件，不注入即 no-op——不能抛。
  await recordLegacyImportAudit(undefined, { report: report() });
});

test("审计写入失败只留痕、不把导入判成失败", async () => {
  const failures: unknown[] = [];
  await recordLegacyImportAudit(
    () => Promise.reject(new Error("audit sink down")),
    { report: report() },
    (error) => {
      failures.push(error);
    },
  );

  assert.equal(failures.length, 1);
  assert.match(String(failures[0]), /audit sink down/);
});
