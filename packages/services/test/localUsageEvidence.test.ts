import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createHasExistingLocalTask,
  hasAnyAgentSessionRow,
  resolveAgentSessionDbPath,
} from "../src/onboarding/localUsageEvidence.js";

const tempDirs: string[] = [];

async function createTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-local-usage-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true });
  }
});

async function createSessionDb(dir: string, withRow: boolean): Promise<string> {
  const dbPath = join(dir, "db.sqlite");
  const db = new DatabaseSync(dbPath);
  db.exec("CREATE TABLE session (id TEXT PRIMARY KEY)");
  if (withRow) db.prepare("INSERT INTO session (id) VALUES (?)").run("s1");
  db.close();
  return dbPath;
}

describe("resolveAgentSessionDbPath", () => {
  it("env 双别名按键序取最后出现的值", async () => {
    const home = await createTempDir();
    const env = {
      QUIN_SESSION_DB_PATH: "/from/path-env.sqlite",
      QUIN_SESSION_DB: "/from/db-env.sqlite",
    } as NodeJS.ProcessEnv;

    expect(await resolveAgentSessionDbPath({ env, homedirPath: home })).toBe(
      "/from/db-env.sqlite",
    );
  });

  it("~/ 展开到 home，绝对路径原样，相对路径按未知跳过", async () => {
    const home = await createTempDir();

    expect(
      await resolveAgentSessionDbPath({
        env: { QUIN_SESSION_DB: "~/custom/db.sqlite" } as NodeJS.ProcessEnv,
        homedirPath: home,
      }),
    ).toBe(join(home, "custom", "db.sqlite"));
    expect(
      await resolveAgentSessionDbPath({
        env: { QUIN_SESSION_DB: "/abs/db.sqlite" } as NodeJS.ProcessEnv,
        homedirPath: home,
      }),
    ).toBe("/abs/db.sqlite");
    expect(
      await resolveAgentSessionDbPath({
        env: { QUIN_SESSION_DB: "relative/db.sqlite" } as NodeJS.ProcessEnv,
        homedirPath: home,
      }),
    ).toBeNull();
  });

  it("无 env 时读 config.json 的 storage.sessionDbPath", async () => {
    const home = await createTempDir();

    expect(
      await resolveAgentSessionDbPath({
        env: {} as NodeJS.ProcessEnv,
        homedirPath: home,
        readConfigFile: async () => JSON.stringify({ storage: { sessionDbPath: "~/cli/db.sqlite" } }),
      }),
    ).toBe(join(home, "cli", "db.sqlite"));
  });

  it("没有配置文件时回落到默认 ~/.quin/cli/db/db.sqlite", async () => {
    const home = await createTempDir();

    expect(
      await resolveAgentSessionDbPath({
        env: {} as NodeJS.ProcessEnv,
        homedirPath: home,
        readConfigFile: async () => {
          throw Object.assign(new Error("missing"), { code: "ENOENT" });
        },
      }),
    ).toBe(join(home, ".quin", "cli", "db", "db.sqlite"));
  });
});

describe("hasAnyAgentSessionRow", () => {
  it("库文件不存在时视为无证据", async () => {
    const dir = await createTempDir();
    expect(await hasAnyAgentSessionRow(join(dir, "missing.sqlite"))).toBe(false);
  });

  it("空库与没有 session 表都视为无证据", async () => {
    const emptyDir = await createTempDir();
    expect(await hasAnyAgentSessionRow(await createSessionDb(emptyDir, false))).toBe(false);

    const noTableDir = await createTempDir();
    const noTablePath = join(noTableDir, "db.sqlite");
    const db = new DatabaseSync(noTablePath);
    db.exec("CREATE TABLE other (id TEXT)");
    db.close();
    expect(await hasAnyAgentSessionRow(noTablePath)).toBe(false);
  });

  it("有会话行时视为存量用户", async () => {
    const dir = await createTempDir();
    expect(await hasAnyAgentSessionRow(await createSessionDb(dir, true))).toBe(true);
  });
});

describe("createHasExistingLocalTask", () => {
  it("索引有任务时直接成立，不再查会话库", async () => {
    const hasAgentSessionRow = vi.fn(async () => false);
    const hasExisting = createHasExistingLocalTask({
      listIndexTasks: async () => [{}],
      hasAgentSessionRow,
      resolveLegacyTaskSessionsDir: () => "/nonexistent",
    });

    expect(await hasExisting()).toBe(true);
    expect(hasAgentSessionRow).not.toHaveBeenCalled();
  });

  it("索引为空但会话库有行时仍视为存量用户", async () => {
    const hasExisting = createHasExistingLocalTask({
      listIndexTasks: async () => [],
      hasAgentSessionRow: async () => true,
      resolveLegacyTaskSessionsDir: () => "/nonexistent",
    });

    expect(await hasExisting()).toBe(true);
  });

  it("两个证据源都没有时看旧版快照目录", async () => {
    const dir = await createTempDir();
    await mkdir(join(dir, "sessions"), { recursive: true });
    await writeFile(join(dir, "sessions", "s1.json"), "{}", "utf8");

    const hasExisting = createHasExistingLocalTask({
      listIndexTasks: async () => [],
      hasAgentSessionRow: async () => false,
      resolveLegacyTaskSessionsDir: () => join(dir, "sessions"),
    });
    expect(await hasExisting()).toBe(true);

    const emptyDir = await createTempDir();
    const none = createHasExistingLocalTask({
      listIndexTasks: async () => [],
      hasAgentSessionRow: async () => false,
      resolveLegacyTaskSessionsDir: () => join(emptyDir, "sessions"),
    });
    expect(await none()).toBe(false);
  });
});
