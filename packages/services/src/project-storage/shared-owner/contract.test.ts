import { expect, it } from "vitest";
import { fixture, port } from "#src/project-storage/test-fixture.js";

// 同一台机器上多个持库进程（本机 + 远端）共用 tasks-index；0005 只由首个打开者执行。
const owner = "remote:server:shared-mac";

async function sharedFixture() {
  const state = await fixture(["/a"]);
  // 公共 fixture 未开外键；生产连接开启，需在此复现 projects.host_id 外键约束。
  state.db.exec("PRAGMA foreign_keys = ON");
  state.add("local-old", "/a");
  state.add("ssh-old", "/a", "remote:ssh:shared-mac:22:user:/a");
  return state;
}

const owners = (db: Awaited<ReturnType<typeof sharedFixture>>["db"]) =>
  db.prepare("SELECT task_id,host_id,project_id FROM tasks ORDER BY task_id").all();

it("本机先迁移，远端持库进程后打开同一库仍可新建项目，且不改旧任务归属", async () => {
  const { db, context } = await sharedFixture();
  await port.migrate(db, context);
  const before = owners(db);
  await port.migrate(db, { ...context, hostId: owner });
  expect(port.repository(db, owner).saveProject({ roots: ["/a"] })).toMatchObject({
    hostId: owner,
    roots: [{ rootPath: "/a", isPrimary: true }],
  });
  expect(owners(db)).toEqual(before);
});

it("远端持库进程先迁移，本机后打开同一库仍可新建项目，且不改旧任务归属", async () => {
  const { db, context } = await sharedFixture();
  await port.migrate(db, { ...context, hostId: owner });
  const before = owners(db);
  await port.migrate(db, context);
  expect(port.repository(db, undefined).saveProject({ roots: ["/b"] })).toMatchObject({
    hostId: "local",
    roots: [{ rootPath: "/b", isPrimary: true }],
  });
  expect(owners(db)).toEqual(before);
});
