/* @brand-check-exempt: 本文件测试「从 ZCode 导入会话」的 SQLite 读取：用例名与断言必须提到来源产品名 ZCode/zcode。 */
/**
 * ZCode SQLite 会话读取单测。
 *
 * 不往版本库塞二进制 fixture：每个用例用 `node:sqlite` 在临时目录里现建一个小库，
 * 表结构与列名照抄本机真实 `~/.zcode/cli/db/db.sqlite`（session / message / part），
 * 列集与真实库一致，含 time_created / time_updated。
 */
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";

// logger.js 在 import 时有副作用（建日志目录 + 清理过期日志）。这两条用例不需要真实日志，
// 挡掉它，让单测保持零文件系统副作用。
vi.mock("../src/main/logger.js", () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

const nodeRequire = createRequire(import.meta.url);
const { DatabaseSync } = nodeRequire("node:sqlite") as typeof import("node:sqlite");

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
});

/** 临时 home，内含 .zcode/cli/db/db.sqlite。 */
async function createTempHome(): Promise<string> {
  const home = await mkdtemp(join(tmpdir(), "zcode-sqlite-"));
  tempDirs.push(home);
  await mkdir(join(home, ".zcode", "cli", "db"), { recursive: true });
  return home;
}

function openFixtureDb(home: string) {
  const db = new DatabaseSync(join(home, ".zcode", "cli", "db", "db.sqlite"));
  db.exec(`
    CREATE TABLE session (
      id TEXT PRIMARY KEY, directory TEXT, title TEXT,
      time_created INTEGER, time_updated INTEGER, title_source TEXT
    );
    CREATE TABLE message (
      id TEXT PRIMARY KEY, session_id TEXT, time_created INTEGER,
      time_updated INTEGER, data TEXT, sequence INTEGER
    );
    CREATE TABLE part (
      id TEXT PRIMARY KEY, message_id TEXT, session_id TEXT,
      time_created INTEGER, time_updated INTEGER, data TEXT, sequence INTEGER
    );
  `);
  return db;
}

function insertMessage(
  db: ReturnType<typeof openFixtureDb>,
  sessionId: string,
  index: number,
  role: "user" | "assistant",
  parts: Array<Record<string, unknown>>,
  createdAt: number,
  extra: Record<string, unknown> = {},
): void {
  const messageId = `${sessionId}-m${index}`;
  db.prepare(
    "INSERT INTO message (id, session_id, time_created, time_updated, data, sequence) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(messageId, sessionId, createdAt, createdAt, JSON.stringify({ role, time: { created: createdAt }, ...extra }), index);
  parts.forEach((part, partIndex) => {
    db.prepare(
      "INSERT INTO part (id, message_id, session_id, time_created, time_updated, data, sequence) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(`${messageId}-p${partIndex}`, messageId, sessionId, createdAt, createdAt, JSON.stringify(part), partIndex);
  });
}

async function loadStore() {
  return import("../src/main/externalImport/zcodeSqliteStore.js");
}

describe("ZCode SQLite 会话读取", () => {
  it("只列没有 migrationSource 标记的会话", async () => {
    const home = await createTempHome();
    const db = openFixtureDb(home);
    db.prepare(
      "INSERT INTO session (id, directory, title, time_created, time_updated, title_source) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      "sess_own", "D:\\demo-proj", "本地会话", 1_767_323_045_000, 1_767_323_103_000, "generated",
    );
    db.prepare(
      "INSERT INTO session (id, directory, title, time_created, time_updated, title_source) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      "sess_imported", "D:\\demo-proj", "导入副本", 1_767_000_000_000, 1_767_000_100_000, "custom",
    );
    insertMessage(db, "sess_own", 0, "user", [{ type: "text", text: "本地第一句" }], 1_767_323_046_000);
    insertMessage(db, "sess_imported", 0, "user",
      [{ type: "text", text: "副本内容" }], 1_767_000_001_000,
      { metadata: { migrationSource: "claudeCode" } });
    db.close();

    const { listOwnZcodeSessions } = await loadStore();
    const sessions = listOwnZcodeSessions(home);

    expect(sessions.map((s) => s.sessionId)).toEqual(["sess_own"]);
    expect(sessions[0]?.directory).toBe("D:\\demo-proj");
    expect(sessions[0]?.title).toBe("本地会话");
  });

  it("按 message/part 顺序还原可见正文，reasoning 与 tool 不进正文", async () => {
    const home = await createTempHome();
    const db = openFixtureDb(home);
    db.prepare(
      "INSERT INTO session (id, directory, title, time_created, time_updated, title_source) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      "sess_own", "D:\\demo-proj", "标题", 1_767_323_045_000, 1_767_323_103_000, "generated",
    );
    insertMessage(db, "sess_own", 0, "user", [{ type: "text", text: "第一句用户输入" }], 1_767_323_046_000);
    insertMessage(db, "sess_own", 1, "assistant", [
      { type: "reasoning", text: "内心独白不应出现" },
      { type: "text", text: "第一条助手回复" },
    ], 1_767_323_047_000);
    insertMessage(db, "sess_own", 2, "assistant", [
      { type: "text", text: "第二条助手回复" },
      { type: "tool", name: "bash" },
    ], 1_767_323_048_000);
    insertMessage(db, "sess_own", 3, "user", [{ type: "text", text: "第二句用户输入" }], 1_767_323_100_000);
    db.close();

    const { readOwnZcodeSessionMessages } = await loadStore();
    const result = readOwnZcodeSessionMessages("sess_own", 0, home);

    expect(result?.messages.map((m) => m.content)).toEqual([
      "第一句用户输入",
      "第一条助手回复\n\n第二条助手回复",
      "第二句用户输入",
    ]);
  });

  it("只有 reasoning/tool、没有 text 的会话不产生可见消息", async () => {
    const home = await createTempHome();
    const db = openFixtureDb(home);
    db.prepare(
      "INSERT INTO session (id, directory, title, time_created, time_updated, title_source) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      "sess_empty", "D:\\demo-proj", "空壳", 1_767_323_045_000, 1_767_323_103_000, "generated",
    );
    insertMessage(db, "sess_empty", 0, "assistant", [{ type: "reasoning", text: "只有思考" }], 1_767_323_046_000);
    db.close();

    const { readOwnZcodeSessionMessages } = await loadStore();
    expect(readOwnZcodeSessionMessages("sess_empty", 0, home)?.messages).toEqual([]);
  });

  it("库文件不存在时返回空集，不抛", async () => {
    const home = await mkdtemp(join(tmpdir(), "zcode-nodb-"));
    tempDirs.push(home);

    const { listOwnZcodeSessions, readOwnZcodeSessionMessages } = await loadStore();
    expect(listOwnZcodeSessions(home)).toEqual([]);
    expect(readOwnZcodeSessionMessages("sess_x", 0, home)).toBeNull();
  });

  it("同一 message 有多个 text part 时用空行拼接", async () => {
    const home = await createTempHome();
    const db = openFixtureDb(home);
    db.prepare(
      "INSERT INTO session (id, directory, title, time_created, time_updated, title_source) VALUES (?, ?, ?, ?, ?, ?)",
    ).run("sess_multi", "D:\\demo-proj", "多段", 1_767_323_045_000, 1_767_323_103_000, "generated");
    insertMessage(db, "sess_multi", 0, "assistant", [
      { type: "text", text: "甲段" },
      { type: "text", text: "乙段" },
    ], 1_767_323_046_000);
    db.close();

    const { readOwnZcodeSessionMessages } = await loadStore();
    const result = readOwnZcodeSessionMessages("sess_multi", 0, home);
    expect(result?.messages.map((m) => m.content)).toEqual(["甲段\n\n乙段"]);
  });

  it("坏 JSON 的 part 按噪音跳过，同消息的其它 part 仍然保留", async () => {
    const home = await createTempHome();
    const db = openFixtureDb(home);
    db.prepare(
      "INSERT INTO session (id, directory, title, time_created, time_updated, title_source) VALUES (?, ?, ?, ?, ?, ?)",
    ).run("sess_bad", "D:\\demo-proj", "坏行", 1_767_323_045_000, 1_767_323_103_000, "generated");
    insertMessage(db, "sess_bad", 0, "user", [{ type: "text", text: "正常消息" }], 1_767_323_046_000);
    insertMessage(db, "sess_bad", 1, "user", [
      { type: "text", text: "这条 part 的 JSON 会坏掉" },
      { type: "text", text: "这条 part 要保留" },
    ], 1_767_323_047_000);
    // 只把 m1 的第一个 part 改成非法 JSON（第二个 part 保持合法）
    db.prepare("UPDATE part SET data = ? WHERE id = ?").run("{不是JSON", "sess_bad-m1-p0");
    db.close();

    const { readOwnZcodeSessionMessages } = await loadStore();
    const result = readOwnZcodeSessionMessages("sess_bad", 0, home);

    // part 级跳过：坏的那段消失，同一消息里好的那段仍在（不是把整条消息丢掉）。
    expect(result?.messages.map((m) => m.content)).toEqual(["正常消息", "这条 part 要保留"]);
  });

  it("库存在但缺表时返回空集，不抛", async () => {
    const home = await createTempHome();
    // 建一个空库：有文件、没有任何表
    const db = new DatabaseSync(join(home, ".zcode", "cli", "db", "db.sqlite"));
    db.exec("CREATE TABLE unrelated (x TEXT)");
    db.close();

    const { listOwnZcodeSessions, readOwnZcodeSessionMessages } = await loadStore();
    expect(listOwnZcodeSessions(home)).toEqual([]);
    expect(readOwnZcodeSessionMessages("sess_x", 0, home)).toBeNull();
  });
});
