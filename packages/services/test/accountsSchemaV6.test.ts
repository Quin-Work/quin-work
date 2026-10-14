import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  ACCOUNTS_SCHEMA_V1,
  ACCOUNTS_SCHEMA_V2,
  ACCOUNTS_SCHEMA_V4,
  ACCOUNTS_SCHEMA_VERSION,
} from "../src/accounts/schema.js";
import { createAccountsStore } from "../src/accounts/userRepo.js";

/**
 * 0006 迁移（团队的归档时间）必须能在**已存在的 v5 库**上升级。
 *
 * 与 `accountsSchemaV5.test.ts` 同一个理由：`ALTER TABLE ... ADD COLUMN` 不幂等，
 * 而本仓库的迁移策略是**每次打开库都逐版本重放**（判定方式见 `userRepo.ts` 的 `hasColumn`），
 * 所以每条 ALTER 都必须自带存在性检查。这里同时钉住三件事：
 *   ① 老库（没有 `archived_at`）能升上来；
 *   ② 重复打开不报 "duplicate column name"；
 *   ③ 升级**不改变读路径行为**——补列之前已存在的团队必须仍然是「在用」
 *      （判据写成 `archived_at IS NULL` 而不是 `= 0`，就是为了这一点）。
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

test("v5 库升到 v6：补出 teams.archived_at，老团队仍是「在用」，重复打开不报错", async () => {
  const directory = await mkdtemp(join(tmpdir(), "luan-accounts-v6-"));
  const path = join(directory, "accounts.db");
  try {
    // 手工造一个「v5 之前」的库：V1+V2 建出 users/teams/team_members/projects，
    // V4 建出邀请表。V3/V5 是 ALTER，重放时会被存在性检查补上（与本测试无关）。
    const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
    const raw = new DatabaseSync(path);
    try {
      raw.exec(ACCOUNTS_SCHEMA_V1);
      raw.exec(ACCOUNTS_SCHEMA_V2);
      raw.exec(ACCOUNTS_SCHEMA_V4);
    } finally {
      raw.close();
    }
    assert.equal(columnNames(path, "teams").includes("archived_at"), false, "前提：v5 没有归档列");

    // 第一次打开：v6 的 ALTER 生效，并且能在补列之后正常使用团队。
    const upgraded = createAccountsStore({ path });
    let teamId: string;
    try {
      assert.equal(columnNames(path, "teams").includes("archived_at"), true);
      const owner = await upgraded.createUser({
        password: "correct horse battery staple",
        username: "owner",
      });
      const team = upgraded.teams.createTeam({ createdBy: owner.userId, name: "Legacy" });
      teamId = team.teamId;
      // 补列之后新建的团队必须**不是**已归档：ALTER 加的是 NULL，而判据是 IS NULL。
      assert.equal(team.archivedAt, undefined);
      assert.equal(upgraded.teams.listAllTeams().length, 1);
    } finally {
      upgraded.close();
    }

    // 第二次打开：重放同一个 ALTER 不得抛错（这是守卫存在的理由），且归档状态留在库里。
    const reopened = createAccountsStore({ path });
    try {
      assert.equal(reopened.teams.archiveTeam({ teamId }).archivedAt !== undefined, true);
      assert.deepEqual(reopened.teams.listAllTeams(), [], "默认列表不含已归档");
      assert.equal(reopened.teams.listAllTeams({ includeArchived: true }).length, 1);
    } finally {
      reopened.close();
    }

    // 第三次打开：归档状态本身也是持久的（不是内存里的标记）。
    const third = createAccountsStore({ path });
    try {
      assert.equal(third.teams.listAllTeams({ includeArchived: true })[0]?.teamId, teamId);
      assert.equal(
        typeof third.teams.listAllTeams({ includeArchived: true })[0]?.archivedAt,
        "number",
      );
    } finally {
      third.close();
    }
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test("版本号已经推进到 6（迁移清单与常量不能脱节）", () => {
  assert.equal(ACCOUNTS_SCHEMA_VERSION, 6);
});
