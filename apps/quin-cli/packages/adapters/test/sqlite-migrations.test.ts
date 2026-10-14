import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runSqliteSessionMigrations, runSqliteSessionMigrationsAsync } from "../src/storage/session-store/migration-runner.js";
import { SqliteSessionMigrationError } from "../src/storage/session-store/errors.js";

/**
 * SQLite 迁移账本的契约测试（PRD-Quin-Work.md FR-13.2 ⑦）。
 *
 * 为什么这一层最该测：**迁移的后果不可逆**。写错的两种表现都很严重且不易察觉——
 *   ① 已应用的迁移被改写在原地：老库和新库结构不一致，且不会报错直到某次查询失败；
 *   ② 失败的迁移被记进账本：重试时它会被跳过，库永久停在半迁移状态。
 *
 * 迁移清单是**硬编码的 22 条**，没有注入点。所以这里断言的是**账本行为**而不是
 * 「某个特定迁移做了什么」——账本错一次，之后所有迁移都不可信。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
type DatabaseSyncInstance = InstanceType<typeof DatabaseSync>;

async function withDatabase<T>(
  run: (paths: { dbPath: string }) => Promise<T> | T,
): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "quin-migrations-"));
  try {
    return await run({ dbPath: join(directory, "sessions.db") });
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
}

const ledger = (db: DatabaseSyncInstance) =>
  db.prepare("SELECT id, checksum, app_version, time_applied FROM schema_migration ORDER BY id").all() as
    unknown as { app_version: string; checksum: string; id: string; time_applied: number }[];

// -----------------------------------------------
// 首次迁移
// -----------------------------------------------

test("全新库：全部迁移被应用并记账，且账本按 id 升序", async () => {
  await withDatabase(({ dbPath }) => {
    const db = new DatabaseSync(dbPath);
    try {
      runSqliteSessionMigrations(db, dbPath);
      const rows = ledger(db);

      assert.ok(rows.length >= 20, `账本条目过少：${rows.length}`);
      // 顺序是契约：每一步都可能依赖前一步建的表或列。
      const ids = rows.map((row) => row.id);
      assert.deepEqual(ids, [...ids].sort(), "账本必须按 id 升序");
      assert.equal(rows[0]?.id, "0001_base_session_store");

      // 每一条都必须带校验和与时间戳，否则后续无法检测改写。
      for (const row of rows) {
        assert.match(row.checksum, /^[0-9a-f]{64}$/, `${row.id} 的校验和形态不对`);
        assert.ok(row.time_applied > 0, `${row.id} 缺少应用时间`);
      }
    } finally {
      db.close();
    }
  });
});

test("重复迁移是幂等的：第二次不新增任何条目，校验和不变", async () => {
  await withDatabase(({ dbPath }) => {
    const first = new DatabaseSync(dbPath);
    let before: unknown;
    try {
      runSqliteSessionMigrations(first, dbPath);
      before = ledger(first);
    } finally {
      first.close();
    }

    // 用另一个连接再跑一次——模拟「重启后再启动」。
    const second = new DatabaseSync(dbPath);
    try {
      runSqliteSessionMigrations(second, dbPath);
      assert.deepEqual(ledger(second), before, "第二次运行不得改变账本");
    } finally {
      second.close();
    }
  });
});

test("账本表本身被创建，且不进入用户表集合之外——迁移只碰账本与自己声明的结构", async () => {
  await withDatabase(({ dbPath }) => {
    const db = new DatabaseSync(dbPath);
    try {
      runSqliteSessionMigrations(db, dbPath);
      const table = db
        .prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='schema_migration'")
        .get() as { sql: string } | undefined;
      assert.ok(table, "必须创建 schema_migration 账本表");
      for (const column of ["id", "checksum", "app_version", "time_applied"]) {
        assert.match(table.sql, new RegExp(column), `账本缺少列 ${column}`);
      }
    } finally {
      db.close();
    }
  });
});

// -----------------------------------------------
// 改写检测
// -----------------------------------------------

test("已应用的迁移被改写时必须报 checksum_mismatch，并点名是哪一条", async () => {
  await withDatabase(({ dbPath }) => {
    const db = new DatabaseSync(dbPath);
    try {
      runSqliteSessionMigrations(db, dbPath);
      // 直接改账本里的校验和，等价于「迁移 SQL 被改写了」这一事实。
      db.prepare("UPDATE schema_migration SET checksum = ? WHERE id = ?").run(
        "0".repeat(64),
        "0003_backfill_permission_local_setting",
      );

      assert.throws(
        () => runSqliteSessionMigrations(db, dbPath),
        (error: SqliteSessionMigrationError) => {
          assert.equal(error.kind, "checksum_mismatch");
          assert.equal(error.migrationId, "0003_backfill_permission_local_setting");
          // 错误信息必须给出正确的下一步，而不是只说「不一致」。
          assert.match(error.message, /immutable|add a new migration/i);
          assert.equal(error.dbPath, dbPath);
          return true;
        },
      );
    } finally {
      db.close();
    }
  });
});

test("异步入口与同步入口共享同一份校验和判据", async () => {
  await withDatabase(async ({ dbPath }) => {
    const db = new DatabaseSync(dbPath);
    try {
      await runSqliteSessionMigrationsAsync(db, dbPath);
      db.prepare("UPDATE schema_migration SET checksum = ? WHERE id = ?").run("f".repeat(64), "0002_local_setting");

      await assert.rejects(
        () => runSqliteSessionMigrationsAsync(db, dbPath),
        (error: SqliteSessionMigrationError) => {
          assert.equal(error.kind, "checksum_mismatch");
          assert.equal(error.migrationId, "0002_local_setting");
          return true;
        },
      );
    } finally {
      db.close();
    }
  });
});

// -----------------------------------------------
// 失败不记账
// -----------------------------------------------

test("迁移失败时不得把该条记进账本——否则重试会跳过它，库永久停在半迁移状态", async () => {
  await withDatabase(({ dbPath }) => {
    // 造一个**真实会失败**的结构冲突：`local_setting` 缺少后续迁移要建索引所需的列。
    // （第一次尝试用的是猜想的表名与形状，迁移照常通过——冲突必须真实存在于 DDL 里。）
    const sabotage = new DatabaseSync(dbPath);
    try {
      sabotage.exec("CREATE TABLE local_setting (key TEXT PRIMARY KEY, value TEXT)");
    } finally {
      sabotage.close();
    }

    const db = new DatabaseSync(dbPath);
    try {
      assert.throws(
        () => runSqliteSessionMigrations(db, dbPath),
        (error: SqliteSessionMigrationError) => {
          assert.equal(error.kind, "sql_failed");
          assert.equal(error.migrationId, "0002_local_setting");
          return true;
        },
      );

      // 失败发生在事务里，账本必须整体回滚：不能留下「0001 已记账、0002 没记」的中间态，
      // 否则下次启动会直接从 0002 开始，而 0001 建的表其实已经在同一次事务里回滚掉了。
      const hasLedger = db
        .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='schema_migration'")
        .get();
      if (hasLedger) {
        assert.deepEqual(ledger(db), [], "失败的迁移必须整体回滚，账本不得留下任何条目");
      }
    } finally {
      db.close();
    }
  });
});

// -----------------------------------------------
// 库形态分类
// -----------------------------------------------

test("空文件库被识别为新库：从头应用全部迁移", async () => {
  await withDatabase(({ dbPath }) => {
    const db = new DatabaseSync(dbPath);
    try {
      runSqliteSessionMigrations(db, dbPath);
      assert.equal(ledger(db)[0]?.id, "0001_base_session_store");
    } finally {
      db.close();
    }
  });
});

/**
 * 「账本丢失」**不是**一条恢复路径——这是刻意记录下来的边界，不是遗漏。
 *
 * 模拟方式：先正常迁移，再删掉账本（此时业务表已是**最新**结构）。
 * 结果是迁移 0006（`alter table input_history add column attachments text`，
 * 一条没有幂等守卫的裸 ALTER）报 duplicate column，整批回滚。
 *
 * 为什么这可以接受：真实的「表在、账本丢」历史库是**旧版本**建的，那时 0006 还没被应用过，
 * 所以能正常升级——`inspectMigrationKind` 支持的正是这种情形。
 * 「把最新库的账本删掉」不是产品会产生或应当恢复的状态。
 *
 * 但**必须保证它失败得响亮**：整批回滚、报出具体迁移 id，而不是半应用之后留下一个
 * 结构不一致、账本又对不上的库。这条断言守的就是后者。
 */
test("账本丢失时会整体回滚并点名失败的迁移，而不是半应用", async () => {
  await withDatabase(({ dbPath }) => {
    const setup = new DatabaseSync(dbPath);
    try {
      runSqliteSessionMigrations(setup, dbPath);
      setup.exec("DROP TABLE schema_migration");
    } finally {
      setup.close();
    }

    const db = new DatabaseSync(dbPath);
    try {
      assert.throws(
        () => runSqliteSessionMigrations(db, dbPath),
        (error: SqliteSessionMigrationError) => {
          assert.equal(error.kind, "sql_failed");
          // 点名到具体迁移，运维才能判断该修哪一步。
          assert.equal(error.migrationId, "0006_input_history_attachments");
          return true;
        },
      );
      // 整体回滚：不能留下一个部分记账的账本（那会让下次启动从错误的起点继续）。
      const hasLedger = db
        .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='schema_migration'")
        .get();
      if (hasLedger) assert.deepEqual(ledger(db), [], "失败必须整体回滚");
      // 已有业务表不受影响。
      assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE name='session'").get());
    } finally {
      db.close();
    }
  });
});

test("迁移可在 :memory: 库上运行（不写盘、也不因 journal mode 失败）", () => {
  const db = new DatabaseSync(":memory:");
  try {
    runSqliteSessionMigrations(db, ":memory:");
    assert.ok(ledger(db).length > 0);
  } finally {
    db.close();
  }
});

test("异步入口报告进度阶段，且最终落在 ready", async () => {
  await withDatabase(async ({ dbPath }) => {
    const db = new DatabaseSync(dbPath);
    const phases: string[] = [];
    try {
      await runSqliteSessionMigrationsAsync(db, dbPath, {
        onProgress: (progress) => void phases.push(progress.phase),
      });
      assert.ok(phases.length > 0, "应至少报告一次进度");
      assert.equal(phases.at(-1), "ready");
      assert.equal(phases.includes("failed"), false, "成功路径不应出现 failed");
    } finally {
      db.close();
    }
  });
});
