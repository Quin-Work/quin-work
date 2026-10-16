/* @brand-check-exempt: 本文件测试「从 ZCode 导入会话」的适配器 SQLite 分派接线：用例名、断言与定位符前缀 `zcode-sqlite:` 必须点名来源产品 ZCode/zcode，否则无法说明在测哪个来源。 */
/**
 * ZCode 适配器 SQLite 分派路径单测。
 *
 * 既有 `externalImportSessionParsers.test.ts` 用的是静态 fixture home，里面没有
 * `~/.zcode/cli/db/db.sqlite`，因此 `listOwnZcodeSessions()` 恒返回空集，
 * `decodeLocator` 永远走 json 分支——适配器层的 SQLite 接线（`encodeSqliteLocator`、
 * `readSqliteConversation`、`readConversationByLocator` 的 sqlite 分支）零覆盖。
 *
 * 本文件把 `homedir()` 指到 mkdtemp 建的临时 home，在里面**现建**一个小库
 * （表结构照抄真实 `~/.zcode/cli/db/db.sqlite`），从而真正驱动适配器走 SQLite 分派。
 * 不往版本库塞任何二进制 fixture。
 *
 * 适配器一律**动态导入**：`homedir` 是模块级绑定的具名导入，只有在
 * `vi.doMock("node:os")` 之后再 import 才能拿到假家目录。
 */
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ExternalImportedSessionCandidate } from "@quin/shared";
import type { ExternalSessionSourceAdapter } from "../src/main/externalImport/sessionSourceAdapter.js";

// logger.js 在 import 时有副作用（建日志目录 + 清理过期日志）。这两条用例不需要真实日志，
// 挡掉它，让单测保持零文件系统副作用。
vi.mock("../src/main/logger.js", () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

const nodeRequire = createRequire(import.meta.url);
const { DatabaseSync } = nodeRequire("node:sqlite") as typeof import("node:sqlite");

/** SQLite 定位符前缀：与 `zcodeSessionAdapter.ts` 的 `SQLITE_LOCATOR_PREFIX` 是同一契约。 */
const SQLITE_LOCATOR_PREFIX = "zcode-sqlite:";

/** 库里的干净会话（ZCode 自己产生，无 migrationSource）。 */
const CLEAN_SESSION_ID = "sess_own";
/** 库里的导入副本（某条 message 带 migrationSource，枚举必须跳过）。 */
const IMPORTED_SESSION_ID = "sess_imported";
/** JSON 侧会话 id（meta.taskId）。 */
const JSON_TASK_ID = "own-task";
/** 库里只有 reasoning part、没有任何 text part 的干净会话（零可见消息）。 */
const NO_VISIBLE_SESSION_ID = "sess_novisible";

const tempDirs: string[] = [];

afterEach(async () => {
  vi.doUnmock("node:os");
  vi.resetModules();
  await new Promise((resolve) => setTimeout(resolve, 50));
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
});

/**
 * 动态加载适配器，并把 `homedir()` 指到给定临时 home。
 * `zcodeSessionAdapter.ts` 与它依赖的 `zcodeSqliteStore.ts` 都在函数内调用 `homedir()`，
 * 但 mock 仍必须在 import 之前落地，才能保证两个模块拿到的是同一个假家目录。
 */
async function loadZcodeAdapter(home: string): Promise<ExternalSessionSourceAdapter> {
  vi.resetModules();
  vi.doMock("node:os", async () => {
    const actual = await vi.importActual<typeof import("node:os")>("node:os");
    return { ...actual, homedir: () => home };
  });
  return (await import("../src/main/externalImport/zcodeSessionAdapter.js")).zcodeSessionAdapter;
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

function insertSession(
  db: ReturnType<typeof openFixtureDb>,
  sessionId: string,
  directory: string,
  title: string,
  timeCreated: number,
  timeUpdated: number,
  titleSource: string,
): void {
  db.prepare(
    "INSERT INTO session (id, directory, title, time_created, time_updated, title_source) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(sessionId, directory, title, timeCreated, timeUpdated, titleSource);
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

interface Fixture {
  home: string;
  jsonPath: string;
}

/**
 * 造一个同时含 JSON 会话与 SQLite 会话的临时 home：
 * - `~/.zcode/v2/sessions/<hash>/own-task.json`（无 migrationSource → 应被收录）
 * - `~/.zcode/cli/db/db.sqlite`：1 条干净会话 + 1 条带 migrationSource 的副本
 *
 * 库里的 `directory` 故意取 `D:\source-proj`，与测试传的目标工作区 `D:\target-proj`
 * 不同，用来区分「采信调用方归属」与「自己拿来源目录」。
 */
async function buildFixtureHome(): Promise<Fixture> {
  const home = await mkdtemp(join(tmpdir(), "zcode-adapter-"));
  tempDirs.push(home);

  // JSON 会话
  const jsonDir = join(home, ".zcode", "v2", "sessions", "fedcba987654");
  await mkdir(jsonDir, { recursive: true });
  const jsonPath = join(jsonDir, "own-task.json");
  await writeFile(
    jsonPath,
    JSON.stringify(
      {
        meta: {
          taskId: JSON_TASK_ID,
          workspacePath: "D:\\source-proj",
          title: "本地自己产生的会话",
        },
        messages: [
          { role: "user", content: "json 用户输入" },
          { role: "assistant", content: "json 助手回复" },
        ],
      },
      null,
      2,
    ),
    "utf8",
  );

  // SQLite 库
  await mkdir(join(home, ".zcode", "cli", "db"), { recursive: true });
  const db = openFixtureDb(home);

  insertSession(db, CLEAN_SESSION_ID, "D:\\source-proj", "库里的标题",
    1_767_323_045_000, 1_767_323_103_000, "generated");
  insertMessage(db, CLEAN_SESSION_ID, 0, "user", [{ type: "text", text: "第一句用户输入" }], 1_767_323_046_000);
  insertMessage(db, CLEAN_SESSION_ID, 1, "assistant", [
    { type: "reasoning", text: "内心独白不应进正文" },
    { type: "text", text: "第一条助手回复" },
  ], 1_767_323_047_000);
  insertMessage(db, CLEAN_SESSION_ID, 2, "user", [{ type: "text", text: "第二句用户输入" }], 1_767_323_048_000);
  insertMessage(db, CLEAN_SESSION_ID, 3, "assistant", [
    { type: "text", text: "第二条助手回复" },
    { type: "tool", name: "bash" },
  ], 1_767_323_049_000);

  insertSession(db, IMPORTED_SESSION_ID, "D:\\source-proj", "导入副本",
    1_767_000_000_000, 1_767_000_100_000, "custom");
  insertMessage(db, IMPORTED_SESSION_ID, 0, "user",
    [{ type: "text", text: "副本内容" }], 1_767_000_001_000,
    { metadata: { migrationSource: "claudeCode" } });

  db.close();

  return { home, jsonPath };
}

/**
 * 只造一个「零可见消息」的 SQLite 会话：库里放一条 assistant message，唯一的 part 是
 * reasoning（没有 text），因此没有可见正文。复用同一套建库 helper，但**必须独立于
 * `buildFixtureHome`**：往公共 fixture 里加会话会打破既有用例对枚举结果条数与顺序的断言。
 */
async function buildNoVisibleFixtureHome(): Promise<string> {
  const home = await mkdtemp(join(tmpdir(), "zcode-adapter-"));
  tempDirs.push(home);

  await mkdir(join(home, ".zcode", "cli", "db"), { recursive: true });
  const db = openFixtureDb(home);
  insertSession(db, NO_VISIBLE_SESSION_ID, "D:\\source-proj", "只有思考的会话",
    1_767_323_045_000, 1_767_323_103_000, "generated");
  insertMessage(db, NO_VISIBLE_SESSION_ID, 0, "assistant",
    [{ type: "reasoning", text: "只有内心独白，没有正文" }], 1_767_323_046_000);
  db.close();

  return home;
}

function makeCandidate(sourcePath: string, sessionId: string): ExternalImportedSessionCandidate {
  return {
    sourceId: "zcode",
    sessionId,
    sourcePath,
    createdAt: 0,
    updatedAt: 0,
    messageCount: 0,
  };
}

describe("ZCode 适配器 SQLite 分派路径", () => {
  it("枚举同时列出 JSON 路径与 zcode-sqlite: 定位符，跳过带 migrationSource 的副本", async () => {
    const { home, jsonPath } = await buildFixtureHome();
    const adapter = await loadZcodeAdapter(home);

    const files = await adapter.listSessionFiles();

    // 两条：JSON 绝对路径在前（own 先），SQLite 定位符在后；顺序由实现 `[...own, ...locators]` 决定。
    expect(files).toEqual([jsonPath, `zcode-sqlite:${CLEAN_SESSION_ID}`]);

    // 显式锁定定位符字符串形状：一旦前缀改名，失败信息直指命名而非分派逻辑。
    const sqliteLocator = files[1];
    expect(sqliteLocator).toBeDefined();
    expect(sqliteLocator?.startsWith("zcode-sqlite:")).toBe(true);
    expect(sqliteLocator).toBe(`${SQLITE_LOCATOR_PREFIX}${CLEAN_SESSION_ID}`);

    // 带 migrationSource 的副本既不以文件路径出现，也不以定位符出现。
    expect(files.some((file) => file.includes(IMPORTED_SESSION_ID))).toBe(false);
  });

  it("scan() 把 SQLite 会话变成候选，messageCount 等于可见消息数（不是 0）", async () => {
    const { home } = await buildFixtureHome();
    const adapter = await loadZcodeAdapter(home);

    const candidates = await adapter.scan();
    const sqliteCandidate = candidates.find((candidate) => candidate.sessionId === CLEAN_SESSION_ID);

    expect(sqliteCandidate).toBeDefined();
    // 4 条可见消息（user/assistant 交替），reasoning 与 tool 不计入。
    expect(sqliteCandidate?.messageCount).toBe(4);
    expect(sqliteCandidate?.messageCount).toBeGreaterThan(0);
    expect(sqliteCandidate?.sourcePath).toBe(`zcode-sqlite:${CLEAN_SESSION_ID}`);
    expect(sqliteCandidate?.title).toBe("库里的标题");

    // 副本不产生候选。
    expect(candidates.map((candidate) => candidate.sessionId)).not.toContain(IMPORTED_SESSION_ID);
  });

  it("parse() 按 zcode-sqlite: 定位符取回正文，归属采信调用方给的目标工作区", async () => {
    const { home } = await buildFixtureHome();
    const adapter = await loadZcodeAdapter(home);

    const session = await adapter.parse(
      makeCandidate(`zcode-sqlite:${CLEAN_SESSION_ID}`, CLEAN_SESSION_ID),
      "D:\\target-proj",
    );

    // 顺序与内容：user/assistant 交替，reasoning 与 tool 不进正文。
    expect(session.messages.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
      "assistant",
    ]);
    expect(session.messages.map((message) => message.content)).toEqual([
      "第一句用户输入",
      "第一条助手回复",
      "第二句用户输入",
      "第二条助手回复",
    ]);
    expect(session.messages.map((message) => message.content).join("\n")).not.toContain("内心独白");

    // 目标是调用方给的工作区，不是库里 directory 的 D:\source-proj。
    expect(session.workspacePath).toBe("D:\\target-proj");
    // 标题取库里的 session.title。
    expect(session.title).toBe("库里的标题");
    expect(session.sessionId).toBe(CLEAN_SESSION_ID);
  });

  it("listSessionFiles() 产出的 SQLite 定位符能被 parse() 原样接受（前缀一致性）", async () => {
    const { home } = await buildFixtureHome();
    const adapter = await loadZcodeAdapter(home);

    // 从枚举结果里取定位符，原样喂给 parse——encode 与 decode 用的是同一个前缀。
    const files = await adapter.listSessionFiles();
    const sqliteLocator = files.find((file) => file.startsWith("zcode-sqlite:"));
    expect(sqliteLocator).toBeDefined();

    const session = await adapter.parse(
      makeCandidate(sqliteLocator as string, CLEAN_SESSION_ID),
      "D:\\target-proj",
    );

    expect(session.messages).toHaveLength(4);
    expect(session.workspacePath).toBe("D:\\target-proj");
    expect(session.sourcePath).toBe(sqliteLocator);
  });

  it("同一 fixture 下 JSON 会话路径未被 SQLite 改造破坏", async () => {
    const { home, jsonPath } = await buildFixtureHome();
    const adapter = await loadZcodeAdapter(home);

    const session = await adapter.parse(
      makeCandidate(jsonPath, JSON_TASK_ID),
      "D:\\target-proj",
    );

    expect(session.messages.map((message) => message.content)).toEqual([
      "json 用户输入",
      "json 助手回复",
    ]);
    expect(session.title).toBe("本地自己产生的会话");
    expect(session.workspacePath).toBe("D:\\target-proj");
    expect(session.sessionId).toBe(JSON_TASK_ID);
  });

  it("parse 遇到库里不存在的 sessionId 时抛错，而不是静默返回空会话", async () => {
    const { home } = await buildFixtureHome();
    const adapter = await loadZcodeAdapter(home);

    await expect(
      adapter.parse(
        makeCandidate("zcode-sqlite:sess_missing", "sess_missing"),
        "D:\\target-proj",
      ),
    ).rejects.toThrow();
  });

  it("零可见消息的会话会出现在 listSessionFiles()，但不产生 scan() 候选", async () => {
    const home = await buildNoVisibleFixtureHome();
    const adapter = await loadZcodeAdapter(home);

    // 已知偏差：计数口径（listSessionFiles().length）≥ 可导入条数（scan() 候选）。
    // sqlite 侧枚举不做"导得出正文"的前置校验，所以零可见消息的会话会被数进去、
    // 却不产生候选。这里把它固化下来，避免日后被误判成回归。
    expect(await adapter.listSessionFiles()).toContain(`zcode-sqlite:${NO_VISIBLE_SESSION_ID}`);
    expect((await adapter.scan()).map((candidate) => candidate.sessionId)).not.toContain(
      NO_VISIBLE_SESSION_ID,
    );
  });
});
