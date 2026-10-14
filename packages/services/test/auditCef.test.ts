import assert from "node:assert/strict";
import test from "node:test";
import {
  AuditEventClass,
  AuditOutcome,
  buildAuditEvent,
  auditEventToCef,
  toCefLines,
} from "@luan/services";

/**
 * CEF 序列化（PRD-Luan-Work.md FR-9.10）。
 *
 * 断言的重点是**转义**：CEF 一行一个事件、用 `|` 分头部、用 `k=v` 分扩展，转义错了
 * 不是「显示难看」，而是 SIEM 把一条事件解析成两条、或把后面所有键值对推歪。
 */

function event(overrides: Parameters<typeof buildAuditEvent>[0]) {
  return buildAuditEvent(overrides);
}

/**
 * 按 CEF 规范切分：**转义过的 `\|` 不是分隔符**，前 7 段是头，余下整块是扩展。
 *
 * 自己写这个而不是 `line.split("|")`：朴素切分会被转义符骗到，从而把「测试写错了」
 * 误报成「序列化器坏了」。
 */
function splitCefLine(line: string): { extension: string; header: string[] } {
  const header: string[] = [];
  let current = "";
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index] as string;
    if (char === "\\" && index + 1 < line.length) {
      current += char + (line[index + 1] as string);
      index += 1;
      continue;
    }
    if (char === "|" && header.length < 7) {
      header.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  // 末尾这一块是扩展（不是第 8 个字段），所以返回时把 header 截到 7 段。
  return { extension: current, header: header.slice(0, 7) };
}

test("头部形状：CEF:0|厂商|产品|版本|签名ID|名称|严重度|扩展", () => {
  const line = auditEventToCef(
    event({
      actor: "user-1",
      at: new Date("2026-09-21T12:00:00.000Z"),
      class: AuditEventClass.Share,
      detail: { reason: "created" },
      outcome: AuditOutcome.Succeeded,
      target: "share-code-1",
    }),
  );

  assert.equal(line.split("|").length, 8, "头字段必须是固定的 8 段");
  assert.match(line, /^CEF:0\|Luan\|Luan Work\|1\|share\|created\|4\|/u);
  assert.match(line, /rt=1789992000000/u);
  assert.match(line, /suser=user-1/u);
  assert.match(line, /externalId=share-code-1/u);
  assert.match(line, /outcome=succeeded/u);
  assert.match(line, /reason=created/u);
});

test("严重度口径：被拒最高，成功只是流水", () => {
  const severityOf = (outcome: (typeof AuditOutcome)[keyof typeof AuditOutcome]) => {
    const line = auditEventToCef(
      event({ class: AuditEventClass.Credential, outcome, at: new Date(0) }),
    );
    return line.split("|")[6];
  };
  assert.equal(severityOf(AuditOutcome.Denied), "7");
  assert.equal(severityOf(AuditOutcome.Failed), "6");
  assert.equal(severityOf(AuditOutcome.Succeeded), "4");
  assert.equal(severityOf(AuditOutcome.Allowed), "3");
});

test("转义：头里的 | 与扩展里的 = 都不能破坏解析", () => {
  const line = auditEventToCef(
    event({
      // 名称来自 reason；这里故意塞一个竖线，头字段必须转义。
      class: AuditEventClass.PermissionGrant,
      detail: { reason: "grant|with|pipes", url: "https://example.test/?a=1&b=2" },
      outcome: AuditOutcome.Allowed,
      target: "tool=write",
      at: new Date(0),
    }),
  );

  const { extension, header } = splitCefLine(line);
  assert.equal(header.length, 7, "头字段恰好 7 段（含 CEF:0），扩展是剩下的那一整块");
  assert.equal(header[0], "CEF:0");
  assert.equal(header[4], "permission_grant");
  assert.equal(header[5], "grant\\|with\\|pipes", "头里的竖线被转义");
  assert.equal(header[6], "3");
  // 扩展里的 = 必须转义，否则 `url` 的值会把后面的键值对切断。
  assert.match(extension, /url=https:\/\/example\.test\/\?a\\=1&b\\=2/u);
  assert.match(extension, /externalId=tool\\=write/u);
});

test("换行在头里被压平、在扩展里变成字面 \\n：一行永远是一个事件", () => {
  const line = auditEventToCef(
    event({
      class: AuditEventClass.DestructiveTool,
      detail: { reason: "line1\nline2", text: "a\nb" },
      outcome: AuditOutcome.Failed,
      at: new Date(0),
    }),
  );

  assert.equal(line.includes("\n"), false, "单条事件的行内绝不能有真换行");
  assert.match(line, /reason=line1\\nline2/u);
  assert.match(line, /text=a\\nb/u);
});

test("非法 detail 键名被规范成 CEF 键字符集（非字母数字下划线一律替换）", () => {
  const line = auditEventToCef(
    event({
      class: AuditEventClass.Login,
      // 注意这里不用 `ok_key` 这类名字：`sanitizeAuditDetail` 会把含 "key" 的字段整体丢掉
      // （凭据类字段名黑名单），那样断言测的就不是键名规范化了。
      detail: { alpha: 1, "带空格 的键": "值" },
      outcome: AuditOutcome.Succeeded,
      at: new Date(0),
    }),
  );
  const extension = line.split("|")[7] ?? "";
  // 6 个非 ASCII/空格字符全部被替换成 `_`：这样一个键在 SIEM 里不会被当成新事件的开始。
  assert.match(extension, /_+=值/u);
  assert.equal(extension.includes("带空格"), false);
  assert.match(extension, /alpha=1/u);
});

test("多行导出：空列表是空串，非空列表每条一行且以换行结尾", () => {
  assert.equal(toCefLines([]), "");
  const lines = toCefLines([
    event({ class: AuditEventClass.Login, outcome: AuditOutcome.Succeeded, at: new Date(0) }),
    event({ class: AuditEventClass.Credential, outcome: AuditOutcome.Denied, at: new Date(1) }),
  ]);
  assert.equal(lines.endsWith("\n"), true);
  const rows = lines.trimEnd().split("\n");
  assert.equal(rows.length, 2);
  for (const row of rows) assert.match(row, /^CEF:0\|/u);
});

test("签名 ID 只取闭集里的类别取值：每个已知类别都能原样落进第 5 段", () => {
  for (const eventClass of Object.values(AuditEventClass)) {
    const line = auditEventToCef(
      event({ class: eventClass, outcome: AuditOutcome.Succeeded, at: new Date(0) }),
    );
    assert.equal(line.split("|")[4], eventClass);
    // 没有 reason 时名称回落到类别本身，不会出现空段。
    assert.equal(line.split("|")[5], eventClass);
  }
});
