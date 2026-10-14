import assert from "node:assert/strict";
import test from "node:test";
import {
  canRetryDatabaseStartup,
  classifyDatabaseStartupError,
  databaseStartupControlSchema,
  databaseStartupErrorCodeSchema,
  databaseStartupErrorDetails,
  databaseStartupErrorDetailsSchema,
  databaseStartupPhaseSchema,
  databaseStartupPortPayloadSchema,
  databaseStartupStateSchema,
  databaseMigrationFactsSchema,
  databaseMigrationIdSchema,
  startupDiskSummarySchema,
} from "../src/database-startup.js";

/**
 * 数据库启动状态与错误分类（启动失败原因的唯一判定入口）。
 *
 * 这里守的是**跨进程可观测契约**：
 * 1. 失败原因只从结构化字段（sqlite errcode / errno code / kind）判定 —— 从错误文案猜「满盘」或「OOM」
 *    会让用户在磁盘没满时去清盘，或者在权限问题上反复重开。
 * 2. 上报给 Host 的详情只允许三个白名单字段，不携带 SQL、文件内容与凭据。
 * 3. 状态 schema 决定 IPC 上能传什么；漏掉一处 `.strict()` 就是一条未定义的跨进程输入。
 * 4. 能否重试决定用户看到的是「重试」还是「退出重开」——已部分装配服务、损坏或失联时必须退出重开。
 */

const diskEntry = (overrides: Record<string, unknown> = {}) => ({
  scopeId: "userData",
  observedAvailableDropPeakBytes: 4096,
  minAvailableBytes: 12_000_000,
  quality: "complete",
  sampledAt: 1_700_000_000_400,
  ...overrides,
});

const migrationFacts = (overrides: Record<string, unknown> = {}) => ({
  kind: "upgrade",
  executedCount: 2,
  committedCount: 1,
  lastAppliedMigrationId: "0007_add_column",
  ...overrides,
});

const validState = (overrides: Record<string, unknown> = {}) => ({
  schemaVersion: 1,
  startupId: "startup-1",
  attemptId: "attempt-1",
  sequence: 3,
  startedAt: 1_700_000_000_000,
  updatedAt: 1_700_000_000_500,
  phase: "failed",
  databasePhase: "migrating",
  migration: migrationFacts(),
  currentMigration: migrationFacts({ lastAppliedMigrationId: null }),
  migrationBaselines: [
    { databaseId: "tasks-index", databaseKind: "tasks-index", lastAppliedMigrationId: "0006_x" },
    { databaseId: "session", databaseKind: "session" },
  ],
  finalDatabase: true,
  failedPhase: "starting_services",
  errorCode: "storage_full",
  sqliteCode: 13,
  systemCode: "ENOSPC",
  migrationId: "0007_add_column",
  disk: [diskEntry(), diskEntry({ scopeId: "tmp", quality: "unknown", sampledAt: null })],
  ...overrides,
});

const parseState = (input: unknown) => {
  const result = databaseStartupStateSchema.safeParse(input);
  assert.equal(
    result.success,
    true,
    result.success ? "" : `状态应当合法，实际报错：${JSON.stringify(result.error.issues)}`,
  );
  assert.ok(result.success);
  return result.data;
};

const rejectState = (input: unknown) => {
  const result = databaseStartupStateSchema.safeParse(input);
  assert.equal(result.success, false, "该状态应当被拒绝");
  return result.success ? [] : result.error.issues;
};

test("分类：sqlite 主码与扩展码都按低字节命中同一分类", () => {
  assert.equal(classifyDatabaseStartupError({ errcode: 13 }), "storage_full");
  assert.equal(classifyDatabaseStartupError({ errcode: 3 }), "permission_denied");
  assert.equal(classifyDatabaseStartupError({ errcode: 8 }), "permission_denied");
  assert.equal(classifyDatabaseStartupError({ errcode: 10 }), "io_error");
  assert.equal(classifyDatabaseStartupError({ errcode: 7 }), "out_of_memory");
  assert.equal(classifyDatabaseStartupError({ errcode: 11 }), "corrupt");
  assert.equal(classifyDatabaseStartupError({ errcode: 26 }), "corrupt");
  // SQLite 扩展结果码是 主码 + (扩展码 << 8)：1293 = SQLITE_FULL + 5<<8，261 = SQLITE_BUSY + 1<<8。
  assert.equal(classifyDatabaseStartupError({ errcode: 1293 }), "storage_full");
  assert.equal(classifyDatabaseStartupError({ errcode: 261 }), "lock_timeout");
  assert.equal(classifyDatabaseStartupError({ errcode: 4294967309 }), "storage_full");
  // 低字节不命中任何入口码时落到默认的 sql_failed。
  assert.equal(classifyDatabaseStartupError({ errcode: 0 }), "sql_failed");
  assert.equal(classifyDatabaseStartupError({ errcode: 18 }), "sql_failed");
});

test("分类：主码只给出回退值，errno 与 kind 才给出直接命中", () => {
  // 14 = SQLITE_CANTOPEN、5 = SQLITE_BUSY 属于回退，可被同一层的 kind 覆盖。
  assert.equal(classifyDatabaseStartupError({ errcode: 14 }), "open_failed");
  assert.equal(classifyDatabaseStartupError({ errcode: 5 }), "lock_timeout");
  assert.equal(classifyDatabaseStartupError({ errcode: 0, kind: "lock_timeout" }), "lock_timeout");
  assert.equal(classifyDatabaseStartupError({ kind: "storage_full" }), "storage_full");
  assert.equal(classifyDatabaseStartupError({ kind: "transport_closed" }), "transport_closed");
  assert.equal(
    classifyDatabaseStartupError({ kind: "startup_status_timeout" }),
    "startup_status_timeout",
  );
  assert.equal(
    classifyDatabaseStartupError({ kind: "unsupported_runtime" }),
    "unsupported_runtime",
  );
  assert.equal(classifyDatabaseStartupError({ kind: "checksum_mismatch" }), "checksum_mismatch");
  // kind 值即使写得没问题，也不能把直接命中的 errcode 顶掉。
  assert.equal(classifyDatabaseStartupError({ errcode: 13, kind: "corrupt" }), "storage_full");
  assert.equal(classifyDatabaseStartupError({ errcode: 13, kind: "sql_failed" }), "storage_full");
  // 直接命中优先于回退：errcode 14 的 open_failed 被同层 kind 改写。
  assert.equal(classifyDatabaseStartupError({ errcode: 14, kind: "io_error" }), "io_error");
  assert.equal(classifyDatabaseStartupError({ errcode: 14, kind: "storage_full" }), "storage_full");
  // kind 不是已知分类时忽略，回到 errcode 的回退值。
  assert.equal(classifyDatabaseStartupError({ errcode: 14, kind: "nope" }), "open_failed");
});

test("分类：系统 errno 字符串", () => {
  assert.equal(classifyDatabaseStartupError({ code: "ENOSPC" }), "storage_full");
  assert.equal(classifyDatabaseStartupError({ code: "EDQUOT" }), "storage_full");
  assert.equal(classifyDatabaseStartupError({ code: "EACCES" }), "permission_denied");
  assert.equal(classifyDatabaseStartupError({ code: "EPERM" }), "permission_denied");
  assert.equal(classifyDatabaseStartupError({ code: "EIO" }), "io_error");
  assert.equal(classifyDatabaseStartupError({ code: "ENOMEM" }), "out_of_memory");
  assert.equal(classifyDatabaseStartupError({ code: "ERR_WORKER_OUT_OF_MEMORY" }), "out_of_memory");
  // 真实的 Node ErrnoException 形状同样命中。
  const errno = Object.assign(new Error("ENOSPC: no space left on device, write"), {
    code: "ENOSPC",
  });
  assert.equal(classifyDatabaseStartupError(errno), "storage_full");
  // 未登记的 errno 不猜测。
  assert.equal(classifyDatabaseStartupError({ code: "EBUSY" }), "sql_failed");
});

test("分类：只认结构化字段，绝不从错误文案推断满盘或 OOM", () => {
  // 同一结构合法输入确实能命中（先证明基准样本合法），再证明文案不参与判定。
  assert.equal(classifyDatabaseStartupError({ code: "ENOSPC" }), "storage_full");
  assert.equal(
    classifyDatabaseStartupError(new Error("ENOSPC: no space left on device")),
    "sql_failed",
  );
  assert.equal(classifyDatabaseStartupError(new Error("out of memory")), "sql_failed");
  assert.equal(classifyDatabaseStartupError("ENOSPC: no space left on device"), "sql_failed");
  assert.equal(classifyDatabaseStartupError("out of memory"), "sql_failed");
  // 字段类型不对也不做字符串解析。
  assert.equal(classifyDatabaseStartupError({ errcode: "13" }), "sql_failed");
  assert.equal(classifyDatabaseStartupError({ code: "enospc" }), "sql_failed");
  assert.equal(classifyDatabaseStartupError({ errcode: Number.NaN }), "sql_failed");
  assert.equal(classifyDatabaseStartupError({ errcode: 333.9 }), "sql_failed");
});

test("分类：沿 cause 链取最靠近根因的命中", () => {
  assert.equal(
    classifyDatabaseStartupError({ kind: "sql_failed", cause: { errcode: 13 } }),
    "storage_full",
  );
  assert.equal(
    classifyDatabaseStartupError({ kind: "open_failed", cause: { errcode: 13 } }),
    "storage_full",
  );
  assert.equal(classifyDatabaseStartupError({ errcode: 5, cause: { errcode: 14 } }), "open_failed");
  // 外层直接命中不会被更深层的 kind 覆盖。
  assert.equal(
    classifyDatabaseStartupError({ code: "ENOSPC", cause: { kind: "open_failed" } }),
    "storage_full",
  );
  // cause 不是对象时遍历自然结束，保留外层结论。
  assert.equal(classifyDatabaseStartupError({ kind: "open_failed", cause: "boom" }), "open_failed");
  assert.equal(
    classifyDatabaseStartupError({ kind: "open_failed", cause: undefined }),
    "open_failed",
  );
  // 自引用链不会死循环。
  const cyclic: Record<string, unknown> = { kind: "open_failed" };
  cyclic.cause = cyclic;
  assert.equal(classifyDatabaseStartupError(cyclic), "open_failed");
});

test("分类：cause 链遍历有深度上限，超出部分不参与判定", () => {
  const wrap = (depth: number) => {
    let node: Record<string, unknown> = { errcode: 13 };
    for (let i = 1; i < depth; i += 1) node = { cause: node };
    return node;
  };
  // 12 层仍能查到最内层；13 层起整条链被放弃，回到默认分类。
  assert.equal(classifyDatabaseStartupError(wrap(12)), "storage_full");
  assert.equal(classifyDatabaseStartupError(wrap(13)), "sql_failed");
  assert.equal(classifyDatabaseStartupError(wrap(15)), "sql_failed");
});

test("分类：非对象输入一律回落到 sql_failed", () => {
  assert.equal(classifyDatabaseStartupError(null), "sql_failed");
  assert.equal(classifyDatabaseStartupError(undefined), "sql_failed");
  assert.equal(classifyDatabaseStartupError(42), "sql_failed");
  assert.equal(classifyDatabaseStartupError(true), "sql_failed");
  assert.equal(classifyDatabaseStartupError({}), "sql_failed");
  assert.equal(classifyDatabaseStartupError({ kind: "nope", errcode: 999 }), "sql_failed");
});

test("详情：逐字段取链上最深的可用值", () => {
  assert.deepEqual(
    databaseStartupErrorDetails({ errcode: 13, code: "ENOSPC", migrationId: "0007_add" }),
    { sqliteCode: 13, systemCode: "ENOSPC", migrationId: "0007_add" },
  );
  // 深处只覆盖它自己提供的字段，外层已取到的字段保留。
  assert.deepEqual(
    databaseStartupErrorDetails({ errcode: 13, code: "ENOSPC", cause: { errcode: 5 } }),
    {
      sqliteCode: 5,
      systemCode: "ENOSPC",
    },
  );
  assert.deepEqual(
    databaseStartupErrorDetails({
      code: "EIO",
      migrationId: "0006_x",
      cause: { migrationId: "0007_add_column" },
    }),
    { systemCode: "EIO", migrationId: "0007_add_column" },
  );
  const errno = Object.assign(new Error("EACCES: permission denied"), { code: "EACCES" });
  assert.deepEqual(databaseStartupErrorDetails(errno), { systemCode: "EACCES" });
  // 自引用链不会死循环。
  const cyclic: Record<string, unknown> = { code: "ENOSPC" };
  cyclic.cause = cyclic;
  assert.deepEqual(databaseStartupErrorDetails(cyclic), { systemCode: "ENOSPC" });
  // 只有非整数 errcode 被忽略（这是它自己的白名单规则）。
  assert.deepEqual(databaseStartupErrorDetails({ errcode: 13.5 }), {});
  assert.deepEqual(databaseStartupErrorDetails({ errcode: Number.NaN }), {});
  assert.deepEqual(databaseStartupErrorDetails({ errcode: Number.MAX_SAFE_INTEGER + 2 }), {});
});

test("详情：只输出三个白名单字段，不携带 SQL 与凭据", () => {
  // 同一形状的合法输入确实能通过（先证明基准样本合法）。
  assert.deepEqual(databaseStartupErrorDetails({ errcode: 11, code: "SQLITE_CORRUPT" }), {
    sqliteCode: 11,
    systemCode: "SQLITE_CORRUPT",
  });
  // 字段名不叫 errcode 时不会被当成 sqlite 码。
  assert.deepEqual(
    databaseStartupErrorDetails({
      sqliteCode: 11,
      message: "SELECT * FROM sessions WHERE token = 'secret'",
      token: "secret",
    }),
    {},
  );
  // 捕获到的文案里带 SQL 或凭据时也被格式白名单挡在门外（不成立为 systemCode）。
  assert.deepEqual(databaseStartupErrorDetails({ code: "SELECT * FROM t" }), {});
  assert.deepEqual(databaseStartupErrorDetails({ code: "enospc" }), {});
  assert.deepEqual(databaseStartupErrorDetails({ code: "ENO-SPC" }), {});
  assert.deepEqual(databaseStartupErrorDetails({ code: "A".repeat(65) }), {});
  assert.deepEqual(databaseStartupErrorDetails({ migrationId: "a/b" }), {});
  assert.deepEqual(databaseStartupErrorDetails({ migrationId: "0007.add" }), {});
  assert.deepEqual(databaseStartupErrorDetails({ migrationId: "a".repeat(129) }), {});
  assert.deepEqual(databaseStartupErrorDetails({}), {});
  assert.deepEqual(databaseStartupErrorDetails("ENOSPC"), {});
  assert.deepEqual(databaseStartupErrorDetails(null), {});
});

test("详情白名单：migrationId 格式与状态 schema 用的同一个正则", () => {
  assert.equal(databaseMigrationIdSchema.safeParse("0007_add-column").success, true);
  assert.equal(databaseMigrationIdSchema.safeParse("a".repeat(128)).success, true);
  assert.equal(databaseMigrationIdSchema.safeParse("a".repeat(129)).success, false);
  assert.equal(databaseMigrationIdSchema.safeParse("0007/add").success, false);
  assert.equal(databaseMigrationIdSchema.safeParse("").success, false);
  // 详情函数与 schema 接受同一组字符，两边不会各说各话。
  assert.deepEqual(databaseStartupErrorDetails({ migrationId: "0007_add-column" }), {
    migrationId: "0007_add-column",
  });
  assert.deepEqual(databaseStartupErrorDetails({ migrationId: "0007/add" }), {});
});

test("详情 schema：越界取值被拒，未知字段被剥掉（此处不是 strict）", () => {
  assert.equal(databaseStartupErrorDetailsSchema.safeParse({}).success, true);
  assert.equal(
    databaseStartupErrorDetailsSchema.safeParse({
      sqliteCode: 13,
      systemCode: "ENOSPC",
      migrationId: "0007_x",
    }).success,
    true,
  );
  assert.equal(databaseStartupErrorDetailsSchema.safeParse({ sqliteCode: 13.5 }).success, false);
  assert.equal(
    databaseStartupErrorDetailsSchema.safeParse({ systemCode: "A".repeat(65) }).success,
    false,
  );
  assert.equal(
    databaseStartupErrorDetailsSchema.safeParse({ migrationId: "a".repeat(129) }).success,
    false,
  );
  const stripped = databaseStartupErrorDetailsSchema.safeParse({
    sqliteCode: 13,
    message: "SELECT 1",
  });
  assert.equal(stripped.success, true);
  assert.ok(stripped.success);
  // 未知字段不会进入结果对象（不落盘、不跨进程）。
  assert.deepEqual(Object.keys(stripped.data), ["sqliteCode"]);
});

test("磁盘摘要：可用字节必须是非负有限值或 null，且拒绝未知字段", () => {
  const minimal = {
    scopeId: "userData",
    observedAvailableDropPeakBytes: null,
    minAvailableBytes: null,
    quality: "complete",
    sampledAt: null,
  };
  assert.equal(startupDiskSummarySchema.safeParse(minimal).success, true);
  assert.equal(startupDiskSummarySchema.safeParse(diskEntry()).success, true);
  assert.equal(
    startupDiskSummarySchema.safeParse(
      diskEntry({ quality: "partial", minAvailableBytes: 0, sampledAt: 0 }),
    ).success,
    true,
  );
  assert.equal(
    startupDiskSummarySchema.safeParse(
      diskEntry({ observedAvailableDropPeakBytes: Number.POSITIVE_INFINITY }),
    ).success,
    false,
  );
  assert.equal(
    startupDiskSummarySchema.safeParse(diskEntry({ minAvailableBytes: -1 })).success,
    false,
  );
  assert.equal(startupDiskSummarySchema.safeParse(diskEntry({ sampledAt: -1 })).success, false);
  assert.equal(startupDiskSummarySchema.safeParse(diskEntry({ quality: "nope" })).success, false);
  assert.equal(
    startupDiskSummarySchema.safeParse(diskEntry({ scopeId: "a".repeat(129) })).success,
    false,
  );
  assert.equal(startupDiskSummarySchema.safeParse({ ...diskEntry(), extra: 1 }).success, false);
  const missingSampledAt = { ...diskEntry() } as Record<string, unknown>;
  delete missingSampledAt.sampledAt;
  assert.equal(startupDiskSummarySchema.safeParse(missingSampledAt).success, false);
});

test("迁移事实：committed 不得超过 executed，kind 为 none 时不得有执行", () => {
  // 合法基准：各种能成立的组合都要先通过。
  assert.equal(databaseMigrationFactsSchema.safeParse(migrationFacts()).success, true);
  assert.equal(
    databaseMigrationFactsSchema.safeParse({
      kind: "initialize",
      executedCount: 3,
      committedCount: 3,
    }).success,
    true,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse({ kind: "upgrade", executedCount: 0, committedCount: 0 })
      .success,
    true,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse({ kind: "none", executedCount: 0, committedCount: 0 })
      .success,
    true,
  );
  // 预检发现需求事实与真实提交是两件事：executed 多于 committed 必须合法。
  assert.equal(
    databaseMigrationFactsSchema.safeParse({
      kind: "initialize",
      executedCount: 3,
      committedCount: 2,
    }).success,
    true,
  );
  // 越过不变量才非法。
  assert.equal(
    databaseMigrationFactsSchema.safeParse({ kind: "upgrade", executedCount: 1, committedCount: 2 })
      .success,
    false,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse({ kind: "none", executedCount: 1, committedCount: 0 })
      .success,
    false,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse({ kind: "none", executedCount: 0, committedCount: 1 })
      .success,
    false,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse(migrationFacts({ executedCount: -1 })).success,
    false,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse(migrationFacts({ committedCount: 0.5 })).success,
    false,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse({ ...migrationFacts(), extra: 1 }).success,
    false,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse(migrationFacts({ kind: "nope" })).success,
    false,
  );
});

test("迁移事实：lastAppliedMigrationId 允许 null 与缺失，但必须符合 ID 格式", () => {
  assert.equal(
    databaseMigrationFactsSchema.safeParse(migrationFacts({ lastAppliedMigrationId: null }))
      .success,
    true,
    "null 表示锁内账本为空，是合法事实",
  );
  const withoutId = { kind: "upgrade", executedCount: 0, committedCount: 0 } as Record<
    string,
    unknown
  >;
  assert.equal(
    databaseMigrationFactsSchema.safeParse(withoutId).success,
    true,
    "缺失表示尚未取得可信起点，是合法事实",
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse(migrationFacts({ lastAppliedMigrationId: "a/b" }))
      .success,
    false,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse(migrationFacts({ lastAppliedMigrationId: "" })).success,
    false,
  );
  assert.equal(
    databaseMigrationFactsSchema.safeParse(
      migrationFacts({ lastAppliedMigrationId: "a".repeat(129) }),
    ).success,
    false,
  );
});

test("状态：完整合法状态通过，可选字段原样保留", () => {
  const parsed = parseState(validState());
  assert.deepEqual(Object.keys(parsed), [
    "schemaVersion",
    "startupId",
    "attemptId",
    "sequence",
    "startedAt",
    "updatedAt",
    "phase",
    "databasePhase",
    "migration",
    "currentMigration",
    "migrationBaselines",
    "finalDatabase",
    "failedPhase",
    "errorCode",
    "sqliteCode",
    "systemCode",
    "migrationId",
    "disk",
  ]);
  assert.equal(parsed.errorCode, "storage_full");
  // 极简状态：只留必填字段。
  const minimal = parseState({
    schemaVersion: 1,
    startupId: "s",
    attemptId: "a",
    sequence: 0,
    startedAt: 0,
    updatedAt: 0,
    phase: "starting",
    disk: [],
  });
  assert.equal(minimal.sequence, 0);
  assert.equal(minimal.databasePhase, undefined);
  assert.deepEqual(parsed.migrationBaselines, [
    { databaseId: "tasks-index", databaseKind: "tasks-index", lastAppliedMigrationId: "0006_x" },
    { databaseId: "session", databaseKind: "session" },
  ]);
});

test("状态：schemaVersion 只接受 1，未知字段与缺字段一律拒绝", () => {
  assert.equal(parseState(validState()).schemaVersion, 1);
  assert.equal(rejectState(validState({ schemaVersion: 2 })).length > 0, true);
  assert.equal(rejectState(validState({ schemaVersion: "1" })).length > 0, true);
  const issues = rejectState(validState({ unexpected: true }));
  assert.equal(
    issues.some((issue) => issue.code === "unrecognized_keys"),
    true,
    "状态必须严格，否则 IPC 上会出现未定义的输入",
  );
  assert.equal(rejectState(validState({ disk: undefined })).length > 0, true, "disk 是必填字段");
  assert.equal(rejectState(validState({ startupId: "" })).length > 0, true);
  assert.equal(rejectState(validState({ attemptId: "a".repeat(129) })).length > 0, true);
  assert.equal(parseState(validState({ attemptId: "a".repeat(128) })).attemptId.length, 128);
  assert.equal(rejectState(validState({ sequence: -1 })).length > 0, true);
  assert.equal(rejectState(validState({ sequence: 1.5 })).length > 0, true);
  assert.equal(rejectState(validState({ startedAt: Number.POSITIVE_INFINITY })).length > 0, true);
  assert.equal(rejectState(validState({ updatedAt: Number.NaN })).length > 0, true);
  assert.equal(rejectState(validState({ phase: "nope" })).length > 0, true);
  assert.equal(rejectState(validState({ databasePhase: "nope" })).length > 0, true);
  assert.equal(rejectState(validState({ errorCode: "nope" })).length > 0, true);
  assert.equal(rejectState(validState({ sqliteCode: 13.5 })).length > 0, true);
  assert.equal(rejectState(validState({ systemCode: "A".repeat(65) })).length > 0, true);
  assert.equal(rejectState(validState({ migrationId: "a".repeat(129) })).length > 0, true);
});

test("状态：disk 是必填数组，最多 8 条，空数组合法", () => {
  assert.equal(databaseStartupStateSchema.safeParse(validState({ disk: [] })).success, true);
  assert.equal(
    databaseStartupStateSchema.safeParse(
      validState({ disk: Array.from({ length: 8 }, () => diskEntry()) }),
    ).success,
    true,
  );
  const tooMany = databaseStartupStateSchema.safeParse(
    validState({ disk: Array.from({ length: 9 }, () => diskEntry()) }),
  );
  assert.equal(tooMany.success, false, "第 9 条摘要必须被拒绝");
  assert.equal(
    databaseStartupStateSchema.safeParse(validState({ disk: [diskEntry({ quality: "nope" })] }))
      .success,
    false,
  );
});

test("状态：phase 与 failedPhase 都取自启动阶段枚举，不能填数据库阶段取值", () => {
  assert.deepEqual(databaseStartupPhaseSchema.options, [
    "starting",
    "preparing_host_storage",
    "preparing_session_storage",
    "starting_services",
    "ready",
    "failed",
  ]);
  assert.equal(
    parseState(validState({ phase: "failed", failedPhase: "starting_services" })).failedPhase,
    "starting_services",
  );
  // databasePhase 的取值不是启动阶段，不能当 failedPhase 用。
  assert.equal(rejectState(validState({ failedPhase: "migrating" })).length > 0, true);
  assert.equal(parseState(validState({ phase: "ready", failedPhase: undefined })).phase, "ready");
  // 失败态可以完全不带 failedPhase。
  assert.equal(
    parseState(validState({ phase: "failed", failedPhase: undefined })).failedPhase,
    undefined,
  );
  const badBaseline = rejectState(
    validState({ migrationBaselines: [{ databaseId: "db", databaseKind: "tasks" }] }),
  );
  assert.equal(badBaseline.length > 0, true);
  assert.equal(
    rejectState(
      validState({ migrationBaselines: [{ databaseId: "db", databaseKind: "session", x: 1 }] }),
    ).length > 0,
    true,
  );
});

test("状态：错误分类枚举覆盖全部 12 种，未登记取值被拒", () => {
  assert.deepEqual(databaseStartupErrorCodeSchema.options, [
    "storage_full",
    "permission_denied",
    "io_error",
    "out_of_memory",
    "corrupt",
    "open_failed",
    "lock_timeout",
    "checksum_mismatch",
    "sql_failed",
    "startup_status_timeout",
    "transport_closed",
    "unsupported_runtime",
  ]);
  for (const code of databaseStartupErrorCodeSchema.options) {
    assert.equal(
      parseState(validState({ errorCode: code })).errorCode,
      code,
      `${code} 应当能作为失败分类上报`,
    );
  }
  assert.equal(rejectState(validState({ errorCode: "disk_full" })).length > 0, true);
});

test("端口载荷：只接受非空 databaseStartupId，且拒绝额外字段", () => {
  assert.equal(
    databaseStartupPortPayloadSchema.safeParse({ databaseStartupId: "s1" }).success,
    true,
  );
  assert.equal(
    databaseStartupPortPayloadSchema.safeParse({ databaseStartupId: "a".repeat(128) }).success,
    true,
  );
  assert.equal(
    databaseStartupPortPayloadSchema.safeParse({ databaseStartupId: "" }).success,
    false,
  );
  assert.equal(
    databaseStartupPortPayloadSchema.safeParse({ databaseStartupId: "a".repeat(129) }).success,
    false,
  );
  assert.equal(databaseStartupPortPayloadSchema.safeParse({}).success, false);
  // 这个 ID 不承担工作区或任务身份，所以任何额外身份字段都必须被拒。
  assert.equal(
    databaseStartupPortPayloadSchema.safeParse({ databaseStartupId: "s1", workspacePath: "/x" })
      .success,
    false,
  );
});

test("控制指令：三种 action 的严格判别联合", () => {
  assert.equal(databaseStartupControlSchema.safeParse({ action: "snapshot" }).success, true);
  assert.equal(databaseStartupControlSchema.safeParse({ action: "exit" }).success, true);
  assert.equal(
    databaseStartupControlSchema.safeParse({ action: "retry", attemptId: "a1" }).success,
    true,
  );
  assert.equal(
    databaseStartupControlSchema.safeParse({ action: "retry", attemptId: "a".repeat(128) }).success,
    true,
  );
  // snapshot / exit 不接受 attemptId。
  assert.equal(
    databaseStartupControlSchema.safeParse({ action: "snapshot", attemptId: "a1" }).success,
    false,
  );
  assert.equal(
    databaseStartupControlSchema.safeParse({ action: "exit", attemptId: "a1" }).success,
    false,
  );
  // retry 必须带一个非空且不超过 128 字符的 attemptId。
  assert.equal(databaseStartupControlSchema.safeParse({ action: "retry" }).success, false);
  assert.equal(
    databaseStartupControlSchema.safeParse({ action: "retry", attemptId: "" }).success,
    false,
  );
  assert.equal(
    databaseStartupControlSchema.safeParse({ action: "retry", attemptId: "a".repeat(129) }).success,
    false,
  );
  assert.equal(databaseStartupControlSchema.safeParse({ action: "snapshot", x: 1 }).success, false);
  assert.equal(databaseStartupControlSchema.safeParse({ action: "restart" }).success, false);
  assert.equal(databaseStartupControlSchema.safeParse({}).success, false);
});

test("重试判定：只有 failed 阶段可重试", () => {
  assert.equal(canRetryDatabaseStartup({ phase: "failed" }), true);
  assert.equal(canRetryDatabaseStartup({ phase: "ready" }), false);
  assert.equal(canRetryDatabaseStartup({ phase: "starting" }), false);
  assert.equal(canRetryDatabaseStartup({ phase: "starting_services" }), false);
  assert.equal(canRetryDatabaseStartup({ phase: "preparing_session_storage" }), false);
  assert.equal(
    canRetryDatabaseStartup({ phase: "failed", failedPhase: "preparing_session_storage" }),
    true,
  );
  assert.equal(
    canRetryDatabaseStartup({ phase: "failed", failedPhase: "starting_services" }),
    false,
  );
});

test("重试判定：损坏、失联与超时类必须退出重开，不提供重试", () => {
  for (const errorCode of [
    "corrupt",
    "checksum_mismatch",
    "transport_closed",
    "startup_status_timeout",
    "unsupported_runtime",
  ] as const) {
    assert.equal(
      canRetryDatabaseStartup({ phase: "failed", errorCode }),
      false,
      `${errorCode} 不可重试：重开才能恢复`,
    );
  }
  // 其余分类都可以就地重试。
  for (const errorCode of [
    "sql_failed",
    "storage_full",
    "permission_denied",
    "io_error",
    "out_of_memory",
    "open_failed",
    "lock_timeout",
  ] as const) {
    assert.equal(
      canRetryDatabaseStartup({ phase: "failed", errorCode }),
      true,
      `${errorCode} 应当可就地重试`,
    );
  }
  // 未记录分类时视同 sql_failed（属于可重试）。
  assert.equal(canRetryDatabaseStartup({ phase: "failed", errorCode: undefined }), true);
});

test("重试判定：真实失败状态走 schema 解析后仍能得出同一结论", () => {
  const failed = parseState(validState());
  // failedPhase = starting_services 已部分装配服务，重试会重复启动副作用。
  assert.equal(canRetryDatabaseStartup(failed), false);
  const migrationFailure = parseState(
    validState({ failedPhase: "preparing_session_storage", errorCode: "lock_timeout" }),
  );
  assert.equal(canRetryDatabaseStartup(migrationFailure), true);
  const corrupt = parseState(
    validState({ failedPhase: "preparing_host_storage", errorCode: "corrupt" }),
  );
  assert.equal(canRetryDatabaseStartup(corrupt), false);
  const ready = parseState(
    validState({ phase: "ready", failedPhase: undefined, errorCode: undefined }),
  );
  assert.equal(canRetryDatabaseStartup(ready), false);
});
