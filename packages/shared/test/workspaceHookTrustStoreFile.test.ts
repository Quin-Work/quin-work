import assert from "node:assert/strict";
import test from "node:test";
import {
  WORKSPACE_HOOK_TRUST_STORE_SCHEMA_VERSION,
  parseWorkspaceHookTrustStoreContent,
  workspaceHookTrustRecordSchema,
  workspaceHookTrustStoreFileSchema,
} from "../src/workspace-hook-trust-store-file.js";

/**
 * 工作区 Hook 的**信任存储文件**解析（安全边界，fail-closed）。
 *
 * 这个文件是"用户信任过哪些 hook 声明"的唯一权威。它必须满足两条：
 *
 * 1. **不返回任何部分结果**：JSON 语法错误与 schema 不合法归为同一个 `invalid`——
 *    两者在消费语义上等价（文件不可信）。返回部分结果等于"非法的那条被跳过、其余的照信"，
 *    那正是需要避免的形态；
 * 2. **只存"已授予"**：`decision` 只允许 `trusted`。一个写坏的 `denied` 记录不该被解析成
 *    "这条被拒绝了"再被上层当成某种信号——信任存储不表达拒绝。
 */

const DIGEST = "a".repeat(64);

function record(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    decision: "trusted",
    digestAlgorithm: "sha256",
    displayCommandAtGrant: "npm run lint",
    eventAtGrant: "PreToolUse",
    grantedAt: "2026-01-02T03:04:05.000Z",
    hookDeclarationDigest: DIGEST,
    sourcePathAtGrant: ".quin/config.json",
    workspaceIdentity: "/ws/project",
    ...overrides,
  };
}

function store(records: unknown[]): string {
  return JSON.stringify({ records, schemaVersion: WORKSPACE_HOOK_TRUST_STORE_SCHEMA_VERSION });
}

test("合法文件解析为 ok，并原样带回记录", () => {
  const parsed = parseWorkspaceHookTrustStoreContent(store([record()]));
  assert.equal(parsed.status, "ok");
  assert.equal(parsed.status === "ok" ? parsed.file.records.length : -1, 1);
  assert.equal(
    parsed.status === "ok" ? parsed.file.records[0]?.workspaceIdentity : undefined,
    "/ws/project",
  );
});

test("空信任列表是合法的（还没信任过任何东西）", () => {
  const parsed = parseWorkspaceHookTrustStoreContent(store([]));
  assert.equal(parsed.status, "ok");
  assert.equal(parsed.status === "ok" ? parsed.file.records.length : -1, 0);
});

test("JSON 语法错误与 schema 不合法都归为 invalid（消费语义等价）", () => {
  assert.deepEqual(parseWorkspaceHookTrustStoreContent("{ not json"), { status: "invalid" });
  assert.deepEqual(parseWorkspaceHookTrustStoreContent("[]"), { status: "invalid" });
  assert.deepEqual(parseWorkspaceHookTrustStoreContent("null"), { status: "invalid" });
  assert.deepEqual(parseWorkspaceHookTrustStoreContent(""), { status: "invalid" });
});

test("schemaVersion 必须精确匹配：未来版本或缺失都不认（不能拿旧规则读新文件）", () => {
  assert.equal(
    parseWorkspaceHookTrustStoreContent(
      JSON.stringify({ records: [], schemaVersion: WORKSPACE_HOOK_TRUST_STORE_SCHEMA_VERSION + 1 }),
    ).status,
    "invalid",
  );
  assert.equal(
    parseWorkspaceHookTrustStoreContent(JSON.stringify({ records: [] })).status,
    "invalid",
  );
});

test("strict：顶层与记录里的未知字段都被拒（不静默忽略）", () => {
  assert.equal(
    parseWorkspaceHookTrustStoreContent(
      JSON.stringify({ records: [], schemaVersion: 1, unexpected: true }),
    ).status,
    "invalid",
  );
  assert.equal(
    parseWorkspaceHookTrustStoreContent(store([record({ unexpected: true })])).status,
    "invalid",
  );
});

test("一条非法记录即整份不可信（不返回部分结果）", () => {
  const parsed = parseWorkspaceHookTrustStoreContent(
    store([record(), record({ displayCommandAtGrant: "" })]),
  );
  assert.deepEqual(parsed, { status: "invalid" });
});

test("decision 只允许 trusted：写坏的 denied 记录不被解析成某种信号", () => {
  assert.equal(
    parseWorkspaceHookTrustStoreContent(store([record({ decision: "denied" })])).status,
    "invalid",
  );
});

test("摘要必须是 64 位小写十六进制（大写与短串都非法）", () => {
  for (const bad of ["A".repeat(64), "a".repeat(63), "a".repeat(65), "z".repeat(64)]) {
    assert.equal(
      parseWorkspaceHookTrustStoreContent(store([record({ hookDeclarationDigest: bad })])).status,
      "invalid",
      bad.slice(0, 8),
    );
  }
});

test("时间戳必须是 datetime：随手写的日期串不合法", () => {
  for (const bad of ["2026-01-02", "昨天", "", 12345]) {
    assert.equal(
      parseWorkspaceHookTrustStoreContent(store([record({ grantedAt: bad })])).status,
      "invalid",
      String(bad),
    );
  }
});

test("必填的非空字段不接受空白串（trim 后为空即非法）", () => {
  for (const key of ["workspaceIdentity", "displayCommandAtGrant", "sourcePathAtGrant"]) {
    assert.equal(
      parseWorkspaceHookTrustStoreContent(store([record({ [key]: "   " })])).status,
      "invalid",
      key,
    );
  }
});

test("同一 (工作区, 摘要) 只允许一条：重复即整份非法", () => {
  const parsed = parseWorkspaceHookTrustStoreContent(
    store([record(), record({ eventAtGrant: "PostToolUse" })]),
  );
  assert.deepEqual(parsed, { status: "invalid" });

  // 换工作区身份或换摘要就不再是重复。
  const distinct = parseWorkspaceHookTrustStoreContent(
    store([record(), record({ workspaceIdentity: "/ws/other" })]),
  );
  assert.equal(distinct.status, "ok");
});

test("事件名必须是七个之一（拼错的事件名会让信任永远匹配不上）", () => {
  assert.equal(
    parseWorkspaceHookTrustStoreContent(store([record({ eventAtGrant: "NotAnEvent" })])).status,
    "invalid",
  );
});

test("可选字段：matcher 可为 null；索引必须是非负整数（负数非法）", () => {
  const ok = workspaceHookTrustRecordSchema.safeParse(record({ matcherAtGrant: null }));
  assert.equal(ok.success, true);
  assert.equal(
    parseWorkspaceHookTrustStoreContent(store([record({ matcherIndexAtGrant: -1 })])).status,
    "invalid",
  );
  assert.equal(
    parseWorkspaceHookTrustStoreContent(store([record({ hookIndexAtGrant: 1.5 })])).status,
    "invalid",
  );
});

test("文件级 schema 与解析函数口径一致（不出现「函数更宽松」的裂缝）", () => {
  const file = { records: [record()], schemaVersion: WORKSPACE_HOOK_TRUST_STORE_SCHEMA_VERSION };
  assert.equal(workspaceHookTrustStoreFileSchema.safeParse(file).success, true);
  assert.equal(parseWorkspaceHookTrustStoreContent(JSON.stringify(file)).status, "ok");
});
