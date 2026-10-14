import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  buildCuaActionAuditEvent,
  cuaResultElementName,
  cuaResultMaskedRegions,
  cuaResultScreenshotSha256,
  cuaScreenshotSha256,
  recordCuaActionAudit,
} from "../src/audit/cuaActionAudit.js";
import { AuditEventClass, AuditOutcome } from "../src/audit/events.js";

/**
 * Computer Use 动作审计（PRD FR-7.9）：每次动作都要留下
 * 目标应用、动作、元素、结果、截图哈希——「安全模型比两家对手更明确」这句话要能被审计证明。
 *
 * 用例盯四件事：类别与结果映射、目标应用作为"对象"、**截图只记哈希**、
 * 以及哈希字段不会因为脱敏规则被悄悄丢掉（真丢过就白记了）。
 */

test("写动作：对象是目标应用，结果映射成 allowed/denied/failed 三态", () => {
  const denied = buildCuaActionAuditEvent({
    isReadOnly: false,
    method: "click",
    outcome: "denied",
    targetExePath: String.raw`C:\Apps\Editor.exe`,
    targetName: "记事本",
    element: "保存按钮",
  });

  assert.equal(denied.class, AuditEventClass.DestructiveTool);
  assert.equal(denied.outcome, AuditOutcome.Denied);
  assert.equal(denied.target, "记事本");
  assert.equal(denied.detail?.actionKind, "write");
  assert.equal(denied.detail?.method, "click");
  assert.equal(denied.detail?.element, "保存按钮");
  assert.equal(denied.detail?.targetExePath, String.raw`C:\Apps\Editor.exe`);

  const failed = buildCuaActionAuditEvent({
    detail: { reason: "元素不在前台" },
    isReadOnly: false,
    method: "type",
    outcome: "failed",
  });
  assert.equal(failed.outcome, AuditOutcome.Failed);
  assert.equal(failed.target, "type", "拿不到应用身份时退化成动作名，不编一个应用名");
  assert.equal(failed.detail?.reason, "元素不在前台");
});

test("只读动作也留痕，但必须能从 actionKind 区分出来", () => {
  const event = buildCuaActionAuditEvent({
    isReadOnly: true,
    method: "screenshot",
    outcome: "succeeded",
  });
  assert.equal(event.detail?.actionKind, "read");
  assert.equal(event.class, AuditEventClass.DestructiveTool);
});

test("截图哈希：字段名必须能穿过脱敏（脱敏会把带 hash 的键当凭据丢掉）", () => {
  const hash = cuaScreenshotSha256("aGVsbG8=");
  assert.equal(hash, createHash("sha256").update(Buffer.from("aGVsbG8=", "base64")).digest("hex"));

  const event = buildCuaActionAuditEvent({
    isReadOnly: true,
    method: "screenshot",
    outcome: "succeeded",
    screenshotSha256: hash,
  });
  assert.equal(event.detail?.screenshotSha256, hash, "哈希必须真的落在审计行里");
});

test("从能力层返回里取哈希：有图才取，没图不编", () => {
  const result = { base64: "aGVsbG8=", byteLength: 5, format: "png" };
  assert.equal(cuaResultScreenshotSha256(result), cuaScreenshotSha256("aGVsbG8="));

  assert.equal(cuaResultScreenshotSha256({ windows: [] }), undefined);
  assert.equal(cuaResultScreenshotSha256({ base64: "" }), undefined);
  assert.equal(cuaResultScreenshotSha256(null), undefined);
  assert.equal(cuaResultScreenshotSha256({ base64: 42 }), undefined);
});

test("记录：没注入 sink 是 no-op；写入失败只留痕，不把异常抛给调用方", async () => {
  await recordCuaActionAudit(undefined, {
    isReadOnly: false,
    method: "click",
    outcome: "succeeded",
  });

  const failures: unknown[] = [];
  await recordCuaActionAudit(
    async () => {
      throw new Error("磁盘满");
    },
    { isReadOnly: false, method: "click", outcome: "succeeded" },
    (error) => {
      failures.push(error);
    },
  );
  assert.equal(failures.length, 1);

  const written: { class: string; method: unknown }[] = [];
  await recordCuaActionAudit(
    async (event) => {
      written.push({ class: event.class, method: event.detail?.method });
    },
    { isReadOnly: false, method: "click", outcome: "succeeded" },
  );
  assert.deepEqual(written, [{ class: AuditEventClass.DestructiveTool, method: "click" }]);
});

test("屏蔽数（FR-7.8）：浅层与 get_app_state 的嵌套形状都认，老结果不编 0", () => {
  assert.equal(cuaResultMaskedRegions({ maskedRegions: 0 }), 0);
  assert.equal(cuaResultMaskedRegions({ screenshot: { maskedRegions: 3 } }), 3);
  assert.equal(cuaResultMaskedRegions({ base64: "AAAA", format: "png" }), undefined);
  assert.equal(cuaResultMaskedRegions({ maskedRegions: -1 }), undefined);
  assert.equal(cuaResultMaskedRegions({ maskedRegions: "2" }), undefined);
  assert.equal(cuaResultMaskedRegions(null), undefined);
});

test("屏蔽数落进审计行（admin 复核时能看见这一屏挡掉了几处密码框）", () => {
  const event = buildCuaActionAuditEvent({
    isReadOnly: true,
    maskedRegions: 2,
    method: "screenshot",
    outcome: "succeeded",
    screenshotSha256: "abc",
  });
  assert.equal(event.detail?.maskedRegions, 2);
  assert.equal(event.detail?.screenshotSha256, "abc");
});

test("规则号落进审计行（admin 复核时能按规则筛出「被沙箱档位拦下」的那些动作）", () => {
  const event = buildCuaActionAuditEvent({
    isReadOnly: false,
    method: "click",
    outcome: "denied",
    ruleId: "rule.sandbox.computer-use-read-only",
  });
  assert.equal(event.detail?.ruleId, "rule.sandbox.computer-use-read-only");
});

test("元素名落进审计行（FR-7.5）：坐标点击没有这一项就不写，不编一个名字", () => {
  const byElement = buildCuaActionAuditEvent({
    element: "autoId=save",
    elementName: "保存",
    isReadOnly: false,
    method: "click_element",
    outcome: "succeeded",
  });
  assert.equal(byElement.detail?.element, "autoId=save");
  assert.equal(byElement.detail?.elementName, "保存");

  assert.equal(cuaResultElementName({ element: { name: "保存" } }), "保存");
  assert.equal(cuaResultElementName({ element: { autoId: "save", name: "" } }), "save");
  assert.equal(cuaResultElementName({ ok: true }), undefined);
  assert.equal(cuaResultElementName(null), undefined);
});
