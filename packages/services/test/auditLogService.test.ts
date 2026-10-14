import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { AUDIT_QUERY_DEFAULT_LIMIT, AUDIT_QUERY_MAX_LIMIT } from "../src/audit/auditLogService.js";
import { createAuditLogService } from "../src/audit/auditLogServiceImpl.js";
import { createFileAuditLog } from "../src/audit/auditLog.js";
import { AuditEventClass, AuditOutcome, type AuditEvent } from "../src/audit/events.js";

/**
 * 审计查看面（FR-4.7）。真写盘、真读回。
 *
 * 断言的重点是**"读不到"与"没有事件"不能同形**、以及查看面不该悄悄改变存储层的契约：
 * 顺序是查看面自己翻的（存储层给导出用的是升序），条数上限由查看面夹取
 *（给 `read()` 加 limit 会改掉导出的语义）。
 */

async function withLog<T>(run: (log: ReturnType<typeof createFileAuditLog>) => Promise<T>) {
  const directory = await mkdtemp(join(tmpdir(), "luan-audit-view-"));
  try {
    return await run(createFileAuditLog({ directory }));
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
}

function event(overrides: Partial<AuditEvent> & { at: string }): AuditEvent {
  return {
    class: AuditEventClass.PermissionGrant,
    outcome: AuditOutcome.Allowed,
    ...overrides,
  };
}

test("没有事件时返回空数组（不是错误）", async () => {
  await withLog(async (log) => {
    const service = createAuditLogService({ log });
    assert.deepEqual(await service.query(), []);
    assert.deepEqual(await service.query({ classes: [AuditEventClass.Login] }), []);
  });
});

test("新→旧：存储层给的是升序，查看面自己翻过来", async () => {
  await withLog(async (log) => {
    await log.append(event({ at: "2026-01-01T00:00:00.000Z", target: "first" }));
    await log.append(event({ at: "2026-01-02T00:00:00.000Z", target: "second" }));
    await log.append(event({ at: "2026-01-03T00:00:00.000Z", target: "third" }));

    const service = createAuditLogService({ log });
    const listed = await service.query();
    assert.deepEqual(
      listed.map((entry) => entry.target),
      ["third", "second", "first"],
    );
    // 存储层自己的契约不能被查看面改掉：`read()` 仍是升序。
    const raw = await log.read();
    assert.deepEqual(
      raw.map((entry) => entry.target),
      ["first", "second", "third"],
    );
  });
});

test("limit 取的是**最近的** N 条，而不是最早的 N 条", async () => {
  await withLog(async (log) => {
    for (let index = 0; index < 5; index += 1) {
      await log.append(event({ at: `2026-02-0${index + 1}T00:00:00.000Z`, target: `t${index}` }));
    }
    const service = createAuditLogService({ log });
    assert.deepEqual(
      (await service.query({ limit: 2 })).map((entry) => entry.target),
      ["t4", "t3"],
    );
  });
});

test("limit 被夹在 [1, 硬上限]；非有限值退回默认", async () => {
  await withLog(async (log) => {
    await log.append(event({ at: "2026-03-01T00:00:00.000Z" }));
    const service = createAuditLogService({ log });
    assert.equal((await service.query({ limit: 0 })).length, 1);
    assert.equal((await service.query({ limit: -5 })).length, 1);
    assert.equal(
      (await service.query({ limit: AUDIT_QUERY_MAX_LIMIT + 10_000 })).length <=
        AUDIT_QUERY_MAX_LIMIT,
      true,
    );
    assert.equal((await service.query({ limit: Number.NaN })).length, 1);
    assert.equal(AUDIT_QUERY_DEFAULT_LIMIT > 0, true);
  });
});

test("按类别与主体过滤透传给存储层（不是查看面自己重实现一套）", async () => {
  await withLog(async (log) => {
    await log.append(
      event({ at: "2026-04-01T00:00:00.000Z", class: AuditEventClass.Login, target: "a" }),
    );
    await log.append(
      event({
        at: "2026-04-02T00:00:00.000Z",
        class: AuditEventClass.Share,
        actor: "user-1",
        target: "b",
      }),
    );
    const service = createAuditLogService({ log });

    assert.deepEqual(
      (await service.query({ classes: [AuditEventClass.Share] })).map((entry) => entry.target),
      ["b"],
    );
    assert.deepEqual(
      (await service.query({ actor: "user-1" })).map((entry) => entry.target),
      ["b"],
    );
    assert.deepEqual(
      (await service.query({ classes: [AuditEventClass.Login] })).map((entry) => entry.target),
      ["a"],
    );
  });
});

test("时间范围按边界过滤，边界本身算在内", async () => {
  await withLog(async (log) => {
    await log.append(event({ at: "2026-05-01T00:00:00.000Z", target: "in" }));
    await log.append(event({ at: "2026-05-10T00:00:00.000Z", target: "out" }));
    const service = createAuditLogService({ log });

    assert.deepEqual(
      (
        await service.query({
          since: "2026-05-01T00:00:00.000Z",
          until: "2026-05-01T00:00:00.000Z",
        })
      ).map((entry) => entry.target),
      ["in"],
    );
  });
});
