// 会话永久删除的预检/进入/完成（D1 编排层）。
//
// 关键不变量：
// 1. 只沿附属会话展开，fork 出来的子会话必须留在 forks 而不是被删；
// 2. revision 与实际状态不符时拒绝（预检之后数据变了）；
// 3. 别的进程在场、或还有待处理输入时拒绝删除；
// 4. 完成后正文真的没了，且删除凭据保留（同名不能复活）。
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { SQLITE_MIGRATIONS } from "../src/storage/session-store/migrations.js";
import {
  beginSessionDeletion,
  completeSessionDeletion,
  inspectSessionDeletion,
} from "../src/storage/session-store/repositories/session-deletion.js";

const OWNER = "test-owner";
const APPLIED_AT = 1_000;

function migratedDatabase(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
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

function insertSession(
  db: DatabaseSync,
  id: string,
  options: { parentId?: string; taskType?: string } = {},
) {
  db.prepare(
    `INSERT INTO session(id,project_id,parent_id,task_type,slug,directory,title,version,time_created,time_updated)
     VALUES(?,?,?,?,?,?,?,?,?,?)`,
  ).run(
    id,
    "project-1",
    options.parentId ?? null,
    options.taskType ?? "interactive",
    id,
    "/work",
    `title ${id}`,
    "1.0.0",
    1,
    1,
  );
}

function insertMessage(db: DatabaseSync, id: string, sessionId: string) {
  db.prepare(
    "INSERT INTO message(id,session_id,time_created,time_updated,data,sequence) VALUES(?,?,?,?,?,?)",
  ).run(id, sessionId, 1, 1, "{}", 1);
}

describe("会话永久删除编排", () => {
  it("只展开附属会话：fork 子会话留在 forks，不进入删除集合", () => {
    const db = migratedDatabase();
    insertSession(db, "root");
    insertSession(db, "sub", { parentId: "root", taskType: "subagent_child" });
    insertSession(db, "forked", { parentId: "root", taskType: "fork" });

    const snapshot = inspectSessionDeletion(db, "root" as never, OWNER);

    expect(snapshot.sessionIds.sort()).toEqual(["root", "sub"]);
    expect(snapshot.forks).toEqual([{ sessionId: "forked", title: "title forked" }]);
    expect(snapshot.deleting).toBe(false);
    expect(snapshot.completed).toBe(false);
  });

  it("revision 不符时拒绝进入删除（预检之后数据变了）", () => {
    const db = migratedDatabase();
    insertSession(db, "root");
    const snapshot = inspectSessionDeletion(db, "root" as never, OWNER);

    // 预检后会话被更新（facts 参与 revision）→ 预检结论已过期。
    db.prepare("UPDATE session SET time_updated=99 WHERE id='root'").run();
    expect(() =>
      beginSessionDeletion(db, "root" as never, OWNER, snapshot.revision, "op-1", []),
    ).toThrow(/session-data\.changed/);
    expect(db.prepare("select count(*) as n from session_purge").get()).toEqual({ n: 0 });
  });

  it("有别的进程在场时拒绝删除", () => {
    const db = migratedDatabase();
    insertSession(db, "root");
    // 用一个确定存活的 pid（当前进程）伪装成"别的进程"。
    db.prepare(
      "insert into session_runtime_presence(session_id,owner_id,process_id) values(?,?,?)",
    ).run("root", "another-owner", process.pid);

    const snapshot = inspectSessionDeletion(db, "root" as never, OWNER);
    expect(snapshot.foreignRuntime).toBe(true);
    expect(() =>
      beginSessionDeletion(db, "root" as never, OWNER, snapshot.revision, "op-1", []),
    ).toThrow(/session-data\.running/);
  });

  it("正常路径：进入 deleting 后同一 ID 不能复活，完成后正文被删除但凭据保留", () => {
    const db = migratedDatabase();
    insertSession(db, "root");
    insertMessage(db, "m1", "root");
    const snapshot = inspectSessionDeletion(db, "root" as never, OWNER);

    beginSessionDeletion(db, "root" as never, OWNER, snapshot.revision, "op-1", []);
    expect(inspectSessionDeletion(db, "root" as never, OWNER).deleting).toBe(true);
    expect(() => insertSession(db, "root")).toThrow(/session-data\.deleting/);

    completeSessionDeletion(db, "root" as never);

    expect(db.prepare("select count(*) as n from message where session_id='root'").get()).toEqual({
      n: 0,
    });
    expect(db.prepare("select count(*) as n from session where id='root'").get()).toEqual({ n: 0 });
    // 凭据仍在：重启/旧 create 都不能复活同一 ID。
    expect(db.prepare("select state from session_purge where root_id='root'").get()).toEqual({
      state: "deleted",
    });
    expect(inspectSessionDeletion(db, "root" as never, OWNER).completed).toBe(true);
    expect(() => insertSession(db, "root")).toThrow(/session-data\.deleting/);
  });

  it("本进程登记的运行时进入 localRuntimeIds，由调用方先卸载再删", () => {
    const db = migratedDatabase();
    insertSession(db, "root");
    db.prepare(
      "insert into session_runtime_presence(session_id,owner_id,process_id) values(?,?,?)",
    ).run("root", OWNER, process.pid);

    const snapshot = inspectSessionDeletion(db, "root" as never, OWNER);
    expect(snapshot.localRuntimeIds).toEqual(["root"]);
    expect(snapshot.foreignRuntime).toBe(false);
  });
});
