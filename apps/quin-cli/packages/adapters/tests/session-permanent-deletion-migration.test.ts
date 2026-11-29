// 0026 会话永久删除的迁移与复活屏障。
//
// 关键不变量：
// 1. 迁移能在空库上跑通（触发器引用的表与列必须都真实存在）；
// 2. 进入 deleting 之后，同名 session 不能再被插入（新建/合并都不能把已删会话带回来）；
// 3. 父会话在删除中时，子会话与任务关联也不能写入。
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { SQLITE_MIGRATIONS } from "../src/storage/session-store/migrations.js";

const APPLIED_AT = 1_000;

function migratedDatabase(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  // 账本由 runner 建，不属于任何一条迁移。
  db.exec(`create table if not exists schema_migration (
    id text primary key, checksum text not null, app_version text, time_applied integer not null
  )`);
  for (const migration of SQLITE_MIGRATIONS) {
    if (migration.apply) migration.apply(db);
    else db.exec(migration.sql);
    db.prepare(
      "insert into schema_migration (id, checksum, app_version, time_applied) values (?, ?, ?, ?)",
    ).run(
      migration.id,
      createHash("sha256").update(migration.sql.trim()).digest("hex"),
      migration.appVersion,
      APPLIED_AT,
    );
  }
  return db;
}

function insertSession(db: DatabaseSync, id: string, parentId: string | null = null) {
  db.prepare(
    `INSERT INTO session(id,project_id,parent_id,slug,directory,title,version,time_created,time_updated)
     VALUES(?,?,?,?,?,?,?,?,?)`,
  ).run(id, "project-1", parentId, id, "/work", id, "1.0.0", 1, 1);
}

function markDeleting(db: DatabaseSync, sessionId: string) {
  db.prepare(
    `INSERT INTO session_purge(session_id,root_id,operation_id,retained_artifacts,workspace_path,state)
     VALUES(?,?,?,?,?,'deleting')`,
  ).run(sessionId, sessionId, "op-1", "[]", "/work");
}

describe("0026 session permanent deletion", () => {
  it("在完整库上建立删除凭据表与运行时在场表", () => {
    const db = migratedDatabase();
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('session_purge','session_runtime_presence') ORDER BY name",
      )
      .all()
      .map((row) => row.name);
    expect(tables).toEqual(["session_purge", "session_runtime_presence"]);
  });

  it("触发器引用的表与列都存在（迁移本身不报错即为证）", () => {
    const db = migratedDatabase();
    const triggerCount = db
      .prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='trigger' AND name LIKE 'session_purge_%'")
      .get();
    // 会话/关联/运行时/正文表/工作流/产物引用各一档，数量级几十条。
    expect(Number(triggerCount?.n)).toBeGreaterThan(30);
  });

  it("删除中的会话 id 不能被重新插入", () => {
    const db = migratedDatabase();
    insertSession(db, "session-a");
    markDeleting(db, "session-a");
    expect(() => insertSession(db, "session-a")).toThrow(/session-data\.deleting/);
  });

  it("删除中的父会话不能再挂子会话", () => {
    const db = migratedDatabase();
    insertSession(db, "parent");
    markDeleting(db, "parent");
    expect(() => insertSession(db, "child", "parent")).toThrow(/session-data\.deleting/);
  });

  it("删除中的会话不能再写正文", () => {
    const db = migratedDatabase();
    insertSession(db, "session-b");
    markDeleting(db, "session-b");
    expect(() =>
      db
        .prepare(
          "INSERT INTO message(id,session_id,time_created,time_updated,data,sequence) VALUES(?,?,?,?,?,?)",
        )
        .run("m1", "session-b", 1, 1, "{}", 1),
    ).toThrow(/session-data\.deleting/);
  });

  it("迁移可重复执行：已记账时只补缺失对象，不清删除凭据", () => {
    const db = migratedDatabase();
    insertSession(db, "session-c");
    markDeleting(db, "session-c");
    const migration = SQLITE_MIGRATIONS.find(
      (item) => item.id === "0026_session_permanent_deletion",
    );
    expect(migration?.apply).toBeTypeOf("function");
    migration!.apply!(db);
    expect(
      db.prepare("SELECT session_id FROM session_purge WHERE session_id='session-c'").get(),
    ).toEqual({ session_id: "session-c" });
  });
});
