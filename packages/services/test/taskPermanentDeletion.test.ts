// 任务永久删除的 Host 侧凭据与守护（迁移 0012）。
//
// 关键不变量：
// 1. 只有归档中的任务能被占住删除；
// 2. pending 期间取消归档被触发器拒绝（跨窗口操作不能越过已确认的删除）；
// 3. 完成后 task_id 留在 task_purge 里：迟到 ACK 不能把任务复活；
// 4. 任务行与组织记录必须随会话一起清掉，不能只剩幽灵。
import { describe, expect, it } from "vitest";
import { fixture, port } from "#src/project-storage/test-fixture.js";

const WS = "/work/a";
const REF = { workspacePath: WS, taskId: "task-1" };

describe("任务永久删除凭据", () => {
  it("未归档的任务不能占住删除", async () => {
    const { db, add, context } = await fixture([WS]);
    add(REF.taskId, WS);
    await port.migrate(db, context);
    const repo = port.repository(db);

    expect(repo.reservePermanentDeletion(REF)).toBe(false);
  });

  it("归档后可以占住；pending 期间取消归档被触发器拒绝", async () => {
    const { db, add, context } = await fixture([WS]);
    add(REF.taskId, WS);
    await port.migrate(db, context);
    db.exec("UPDATE tasks SET archived=1 WHERE task_id='task-1'");
    const repo = port.repository(db);

    expect(repo.reservePermanentDeletion(REF)).toBe(true);
    expect(() => db.exec("UPDATE tasks SET archived=0 WHERE task_id='task-1'")).toThrow(
      /task\.permanent-deletion-pending/,
    );

    // 取消（用户放弃删除）后可以重新归档/取消归档。
    repo.releasePermanentDeletion(REF);
    expect(() => db.exec("UPDATE tasks SET archived=0 WHERE task_id='task-1'")).not.toThrow();
  });

  it("完成后清掉任务行与组织记录，但凭据留下阻止复活", async () => {
    const { db, add, context } = await fixture([WS]);
    add(REF.taskId, WS);
    await port.migrate(db, context);
    db.exec(`UPDATE tasks SET archived=1 WHERE task_id='task-1';
      INSERT INTO task_group_members VALUES('g','/work/a','/work/a',NULL,'task-1',0);`);
    const repo = port.repository(db);
    repo.reservePermanentDeletion(REF);
    repo.completePermanentDeletion(REF, ["task-1"]);

    expect(db.prepare("SELECT count(*) AS n FROM tasks").get()).toEqual({ n: 0 });
    expect(db.prepare("SELECT count(*) AS n FROM task_group_members").get()).toEqual({ n: 0 });
    expect(repo.listPermanentlyDeletedTaskIds({ workspacePath: WS })).toEqual(["task-1"]);

    // 迟到同步带着同一个 task_id 回来：插入被触发器拒绝。
    expect(() =>
      db
        .prepare(
          "INSERT INTO tasks(workspace_key,workspace_path,workspace_identity,task_id,title) VALUES(?,?,?,?,?)",
        )
        .run(WS, WS, null, "task-1", "late ack"),
    ).toThrow(/task\.permanently-deleted/);
  });
});
