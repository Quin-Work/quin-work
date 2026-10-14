import assert from "node:assert/strict";
import test from "node:test";
import {
  QUIN_PROCESS_DIAGNOSTIC_MAX_LINE_CHARS,
  QUIN_PROCESS_DIAGNOSTIC_MESSAGE_MAX_CHARS,
  QUIN_PROCESS_DIAGNOSTIC_NAME_MAX_CHARS,
  QUIN_PROCESS_DIAGNOSTIC_PREFIX,
  QUIN_PROCESS_DIAGNOSTIC_STACK_MAX_CHARS,
  parseQuinProcessDiagnostic,
} from "../src/process-diagnostic.js";

/**
 * 进程诊断的**单行 stderr 契约**。
 *
 * 它跑在"业务协议还没建立或已经坏了"的时刻（stdout 不可用），所以取值规则必须极简且自证：
 * 前缀不对、整行超长、JSON 坏了、schema 不过 —— 一律返回 `undefined`，**绝不抛错**。
 * 解析器如果会抛，就是在异常处理路径上再制造一次异常。
 */

const UUID = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

function diagnostic(overrides: Record<string, unknown> = {}): string {
  return `${QUIN_PROCESS_DIAGNOSTIC_PREFIX}${JSON.stringify({
    errorId: UUID,
    kind: "uncaughtException",
    message: "boom",
    name: "Error",
    occurredAt: 1_700_000_000_000,
    origin: "uncaughtException",
    version: 1,
    ...overrides,
  })}`;
}

test("主路径：合法单行解析出完整对象", () => {
  const parsed = parseQuinProcessDiagnostic(diagnostic());
  assert.notEqual(parsed, undefined);
  assert.equal(parsed?.version, 1);
  assert.equal(parsed?.errorId, UUID);
  assert.equal(parsed?.kind, "uncaughtException");
  assert.equal(parsed?.name, "Error");
  assert.equal(parsed?.occurredAt, 1_700_000_000_000);
  // stack 可选：缺席时结果里就没有这个键。
  assert.equal(parsed !== undefined && "stack" in parsed, false);
});

test("主路径：可选 stack 存在时被保留", () => {
  const parsed = parseQuinProcessDiagnostic(diagnostic({ stack: "at foo (a.ts:1)" }));
  assert.equal(parsed?.stack, "at foo (a.ts:1)");
});

test("前缀不对一律不认（第一道也是最廉价的一道闸）", () => {
  // 前面多一个空格、少一个尾空格、方括号只写一半 —— 都不算。
  assert.equal(parseQuinProcessDiagnostic(` ${diagnostic()}`), undefined);
  assert.equal(
    parseQuinProcessDiagnostic(
      diagnostic().replace(QUIN_PROCESS_DIAGNOSTIC_PREFIX, "[quin-process"),
    ),
    undefined,
  );
  assert.equal(parseQuinProcessDiagnostic(`{"version":1}`), undefined);
  // 正文里出现前缀但不在开头也不算（`startsWith` 而不是 `includes`）。
  assert.equal(parseQuinProcessDiagnostic(`stderr: ${diagnostic()}`), undefined);
});

test("坏输入一律返回 undefined 而不是抛错（不得在异常路径上再抛）", () => {
  for (const line of [
    "",
    QUIN_PROCESS_DIAGNOSTIC_PREFIX,
    `${QUIN_PROCESS_DIAGNOSTIC_PREFIX}{ not json`,
    `${QUIN_PROCESS_DIAGNOSTIC_PREFIX}null`,
    `${QUIN_PROCESS_DIAGNOSTIC_PREFIX}[]`,
    `${QUIN_PROCESS_DIAGNOSTIC_PREFIX}"just a string"`,
  ]) {
    assert.equal(parseQuinProcessDiagnostic(line), undefined, JSON.stringify(line.slice(0, 40)));
  }
});

test("整行超长直接放弃解析（避免被一条畸形行拖住）", () => {
  const huge = `${QUIN_PROCESS_DIAGNOSTIC_PREFIX}${"x".repeat(QUIN_PROCESS_DIAGNOSTIC_MAX_LINE_CHARS)}`;
  assert.equal(huge.length > QUIN_PROCESS_DIAGNOSTIC_MAX_LINE_CHARS, true);
  assert.equal(parseQuinProcessDiagnostic(huge), undefined);
});

test("schema 边界：各字段上限与枚举都生效", () => {
  // name 上限 128：到顶可以，超一就非法。
  assert.notEqual(
    parseQuinProcessDiagnostic(
      diagnostic({ name: "n".repeat(QUIN_PROCESS_DIAGNOSTIC_NAME_MAX_CHARS) }),
    ),
    undefined,
  );
  assert.equal(
    parseQuinProcessDiagnostic(
      diagnostic({ name: "n".repeat(QUIN_PROCESS_DIAGNOSTIC_NAME_MAX_CHARS + 1) }),
    ),
    undefined,
  );
  assert.equal(parseQuinProcessDiagnostic(diagnostic({ name: "" })), undefined);

  // message 允许空串（错误对象可能没有 message），但超上限非法。
  assert.notEqual(parseQuinProcessDiagnostic(diagnostic({ message: "" })), undefined);
  assert.equal(
    parseQuinProcessDiagnostic(
      diagnostic({ message: "m".repeat(QUIN_PROCESS_DIAGNOSTIC_MESSAGE_MAX_CHARS + 1) }),
    ),
    undefined,
  );

  // stack 上限更大，但同样有界。
  assert.equal(
    parseQuinProcessDiagnostic(
      diagnostic({ stack: "s".repeat(QUIN_PROCESS_DIAGNOSTIC_STACK_MAX_CHARS + 1) }),
    ),
    undefined,
  );

  // kind / origin 只认两种进程级错误。
  for (const bad of ["error", "UncaughtException", ""]) {
    assert.equal(parseQuinProcessDiagnostic(diagnostic({ kind: bad })), undefined, bad);
  }
});

test("schema 边界：version 是字面量 1，occurredAt 必须是非负整数", () => {
  assert.equal(parseQuinProcessDiagnostic(diagnostic({ version: 2 })), undefined);
  assert.equal(parseQuinProcessDiagnostic(diagnostic({ occurredAt: -1 })), undefined);
  assert.equal(parseQuinProcessDiagnostic(diagnostic({ occurredAt: 1.5 })), undefined);
  // 0 是合法的（进程刚起来就崩）。
  assert.notEqual(parseQuinProcessDiagnostic(diagnostic({ occurredAt: 0 })), undefined);
});

test("errorId 必须是 uuid：随手写的 id 会被拒", () => {
  assert.equal(parseQuinProcessDiagnostic(diagnostic({ errorId: "not-a-uuid" })), undefined);
  assert.equal(parseQuinProcessDiagnostic(diagnostic({ errorId: "" })), undefined);
});

test("strict：多一个字段即整条不认（避免契约悄悄扩张）", () => {
  assert.equal(parseQuinProcessDiagnostic(diagnostic({ extra: 1 })), undefined);
});

test("常量之间的关系是自洽的（前缀只占整行预算的一小部分）", () => {
  assert.equal(QUIN_PROCESS_DIAGNOSTIC_PREFIX.startsWith("["), true);
  assert.equal(QUIN_PROCESS_DIAGNOSTIC_PREFIX.endsWith(" "), true);
  assert.equal(
    QUIN_PROCESS_DIAGNOSTIC_MAX_LINE_CHARS > QUIN_PROCESS_DIAGNOSTIC_STACK_MAX_CHARS,
    true,
  );
  assert.equal(
    QUIN_PROCESS_DIAGNOSTIC_STACK_MAX_CHARS > QUIN_PROCESS_DIAGNOSTIC_MESSAGE_MAX_CHARS,
    true,
  );
  assert.equal(
    QUIN_PROCESS_DIAGNOSTIC_MESSAGE_MAX_CHARS > QUIN_PROCESS_DIAGNOSTIC_NAME_MAX_CHARS,
    true,
  );
});
