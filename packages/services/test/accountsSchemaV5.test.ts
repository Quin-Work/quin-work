import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ACCOUNTS_SCHEMA_V4, ACCOUNTS_SCHEMA_VERSION } from "../src/accounts/schema.js";
import { createAccountsStore } from "../src/accounts/userRepo.js";

/**
 * 0005 迁移（邀请的收件人邮箱）必须能在**已存在的 v4 库**上升级。
 *
 * 这一条单独测的理由：`ALTER TABLE ... ADD COLUMN` 不像 `CREATE TABLE IF NOT EXISTS` 那样幂等，
 * 而本仓库的迁移策略是**每次打开库都逐版本重放**。所以新加的 ALTER 类迁移自带存在性检查，
 * 这个测试同时钉住两件事——老库能升上来、新库重复打开不会报 "duplicate column name"。
 */

const require = createRequire(import.meta.url);

function columnNames(path: string, table: string): string[] {
  const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
  const db = new DatabaseSync(path);
  try {
    return (db.prepare(`PRAGMA table_info(${table})`).all() as unknown as { name: string }[]).map(
      (row) => row.name,
    );
  } finally {
    db.close();
  }
}

test("v4 库升到 v5：补出 email 列，且重复打开不报错", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-accounts-v5-"));
  const path = join(directory, "accounts.db");
  try {
    // 手工造一个「只有 v4 邀请表」的库：v1..v4 的重放会用 IF NOT EXISTS 补齐其余表。
    const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
    const raw = new DatabaseSync(path);
    try {
      raw.exec(ACCOUNTS_SCHEMA_V4);
    } finally {
      raw.close();
    }
    assert.equal(
      columnNames(path, "team_invites").includes("email"),
      false,
      "前提：v4 没有 email 列",
    );

    // 第一次打开：v5 的 ALTER 生效。
    const upgraded = createAccountsStore({ path });
    try {
      assert.equal(columnNames(path, "team_invites").includes("email"), true);
    } finally {
      upgraded.close();
    }

    // 第二次打开：重放同一个 ALTER 不得抛错（这是守卫存在的理由）。
    const reopened = createAccountsStore({ path });
    try {
      const user = await reopened.createUser({
        password: "correct horse battery staple",
        username: "owner",
      });
      const team = reopened.teams.createTeam({ createdBy: user.userId, name: "Alpha" });

      // 升级后的库真的能用邮箱绑定：写进去、读出来、并据此判绑定。
      const created = reopened.teams.invites.createInvite({
        createdBy: user.userId,
        email: "invitee@example.com",
        role: "member",
        teamId: team.teamId,
      });
      assert.equal(created.invite.email, "invitee@example.com");
      assert.equal(
        reopened.teams.invites.listInvites(team.teamId)[0]?.email,
        "invitee@example.com",
      );

      const invitee = await reopened.createUser({
        email: "INVITEE@example.com",
        password: "correct horse battery staple",
        username: "invitee",
      });
      // 大小写不敏感：绑定的是邮箱，不是它的拼写。
      assert.equal(
        reopened.teams.invites.redeemInvite({
          code: created.code,
          userEmail: invitee.email,
          userId: invitee.userId,
        }).kind,
        "ok",
      );
    } finally {
      reopened.close();
    }
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test("版本号与迁移清单的末尾一致（常量推进到 6 之后不能再落后）", () => {
  // 0006 是**归档时间**（`accountsSchemaV6.test.ts` 覆盖它的升级路径）。
  // 这一条只钉「常量没有落后于清单」：加了迁移却忘了提版本号，
  // 表现是 `PRAGMA user_version` 与实际 schema 不符，而没有任何一处会报错。
  assert.equal(ACCOUNTS_SCHEMA_VERSION, 6);
});
