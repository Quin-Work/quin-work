import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runSqliteSessionMigrations } from "../../adapters/src/storage/session-store/migration-runner.js";
import { runEvolutionCommand } from "../src/evolution-command.js";

/**
 * `quin evolution signals`（PRD-Quin-Work.md FR-18.E1 的可执行出口）。
 *
 * 命令层要守的不是 SQL（那在 adapters 的用例里），而是**边界条件**：
 *   ① 只读——数据库不存在时必须给出可操作提示，而不是抛 SQL 错；
 *   ② 参数校验在打开数据库之前完成；
 *   ③ `--json` 与人类输出同源：JSON 里有的失败模式，人类输出里也要看得见。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");

const FIXED_NOW = new Date("2026-03-04T05:06:07.000Z");

/** 资产管线用例的原文与提案文本放在一处，避免字符串里再出现真实换行。 */
const ORIGINAL_AGENTS = ["# AGENTS.md", "", "原有规则。", ""].join("\n");

function captureContext() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    ctx: {
      stdout: { write: (chunk: string) => out.push(chunk) },
      stderr: { write: (chunk: string) => err.push(chunk) },
    } as never,
    out,
    err,
    stdout: () => out.join(""),
    stderr: () => err.join(""),
  };
}

const options = { locale: "en-US" } as never;

/**
 * 每次调用都开一个**新的只读句柄**：命令在 `finally` 里关闭传给它的那个，
 * 复用同一个句柄会让第二次调用读到"数据库已关闭"。
 */
function openReadOnly(path: string) {
  return new DatabaseSync(path, { readOnly: true });
}

test("子命令缺失或拼错：给出用法并以 1 退出（不打开数据库）", async () => {
  const capture = captureContext();

  const code = await runEvolutionCommand(capture.ctx, options, {}, [], {});

  assert.equal(code, 1);
  assert.match(capture.stderr(), /Usage: quin evolution <subcommand>/u);
});

test("--days 非法：先报参数错误，不触碰磁盘", async () => {
  for (const days of ["0", "-3", "abc", "1000"]) {
    const capture = captureContext();
    let opened = false;
    const code = await runEvolutionCommand(
      capture.ctx,
      options,
      { openDatabase: () => ((opened = true), fakeDatabase()) },
      ["signals"],
      { days },
    );

    assert.equal(code, 1, `--days ${days} 应当被拒绝`);
    assert.match(capture.stderr(), /--days/u);
    assert.equal(opened, false, "参数不合法时不该打开数据库");
  }
});

test("找不到数据库：明说路径与下一步，而不是抛 SQL 错误", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-evolution-cli-empty-"));
  try {
    const capture = captureContext();
    const code = await runEvolutionCommand(
      capture.ctx,
      options,
      { env: { QUIN_DATA_BASE_DIR: directory }, now: () => FIXED_NOW },
      ["signals"],
      {},
    );

    assert.equal(code, 1);
    assert.match(capture.stderr(), /db\.sqlite/u);
    assert.match(capture.stderr(), /先运行一次会话/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("--json 与人类输出同源：库里的失败模式两边都看得见", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "quin-evolution-cli-"));
  const dbPath = join(dataDir, "cli", "db", "db.sqlite");
  await mkdir(join(dataDir, "cli", "db"), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    insertFailedTurn(db, "turn-1", FIXED_NOW.getTime() - 60_000, "rate_limit");

    const json = captureContext();
    assert.equal(
      await runEvolutionCommand(
        json.ctx,
        options,
        { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
        ["signals"],
        { json: true },
      ),
      0,
    );
    const parsed = JSON.parse(json.stdout()) as {
      turns: { total: number; failed: number };
      failurePatterns: Array<{ errorType: string | null; errorCode: string | null; count: number }>;
      window: { days: number };
    };
    assert.equal(parsed.turns.total, 1);
    assert.equal(parsed.turns.failed, 1);
    assert.deepEqual(parsed.failurePatterns, [
      { errorCode: "rate_limit", count: 1, errorType: "provider", sampleTurnIds: ["turn-1"] },
    ]);
    assert.equal(parsed.window.days, 7, "默认窗口是 7 天");

    const human = captureContext();
    assert.equal(
      await runEvolutionCommand(
        human.ctx,
        options,
        { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
        ["signals"],
        { days: "30" },
      ),
      0,
    );
    assert.match(human.stdout(), /Evolution signals \(last 30 day\(s\)\)/u);
    assert.match(human.stdout(), /provider\/rate_limit ×1/u);
    assert.match(human.stdout(), /samples: turn-1/u);
  } finally {
    db.close();
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("窗口外的失败不进结论：命令把窗口原样交给采集层", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "quin-evolution-cli-window-"));
  const dbPath = join(dataDir, "cli", "db", "db.sqlite");
  await mkdir(join(dataDir, "cli", "db"), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    insertFailedTurn(db, "turn-old", FIXED_NOW.getTime() - 40 * 86_400_000, "old_failure");

    const capture = captureContext();
    await runEvolutionCommand(
      capture.ctx,
      options,
      { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
      ["signals"],
      { days: "7", json: true },
    );

    const parsed = JSON.parse(capture.stdout()) as { turns: { failed: number } };
    assert.equal(parsed.turns.failed, 0, "40 天前的失败不属于最近 7 天");
  } finally {
    db.close();
    await rm(dataDir, { recursive: true, force: true });
  }
});

/**
 * 直接写一行失败 turn：只为命令层用例造事实。
 * 不去扩大 adapters 的公开导出面（`upsertTurnUsage` 属于内部仓储），
 * 也不让这里依赖它的字段重命名。
 */
function insertFailedTurn(
  db: InstanceType<typeof DatabaseSync>,
  turnId: string,
  startedAt: number,
  errorCode: string,
): void {
  db.prepare(
    `insert into turn_usage (session_id, turn_id, status, started_at, error_type, error_code)
     values ('session-1', ?, 'error', ?, 'provider', ?)`,
  ).run(turnId, startedAt, errorCode);
}

test("资产管线：proposals → apply → journal → revert 全链路（走真实命令）", async () => {
  const rootDir = await mkdtemp(join(tmpdir(), "quin-evolution-assets-"));
  try {
    // 1) 先放一份提案（生成器的产物形态）与一份原有资产。
    const proposalsDir = join(rootDir, ".evolution", "proposals");
    await mkdir(proposalsDir, { recursive: true });
    await writeFile(join(rootDir, "AGENTS.md"), ORIGINAL_AGENTS, "utf-8");
    await writeFile(
      join(proposalsDir, "prop-agents.json"),
      JSON.stringify({
        after: `${ORIGINAL_AGENTS}\n- 提交前先跑测试。\n`,
        evidence: ["bash/permission_denied×3"],
        id: "prop-agents",
        kind: "agents-rule",
        rationale: "同一类工具失败在 7 天窗口内重复出现",
        risk: "low",
        summary: "追加一条提交前检查规则",
        targetPath: "AGENTS.md",
      }),
      "utf-8",
    );

    const list = captureContext();
    assert.equal(
      await runEvolutionCommand(list.ctx, options, { cwd: () => rootDir }, ["proposals"], {}),
      0,
    );
    assert.match(list.stdout(), /prop-agents \[agents-rule\/low\] → AGENTS\.md/u);

    // 2) 应用（用 id 而不是路径），拿到 applicationId。
    const apply = captureContext();
    assert.equal(
      await runEvolutionCommand(
        apply.ctx,
        options,
        { cwd: () => rootDir, now: () => FIXED_NOW },
        ["apply", "prop-agents"],
        { json: true },
      ),
      0,
    );
    const application = JSON.parse(apply.stdout()) as { applicationId: string; status: string };
    assert.equal(application.status, "applied");
    assert.match(await readFile(join(rootDir, "AGENTS.md"), "utf-8"), /提交前先跑测试/u);

    // 3) journal 能看到这次应用。
    const journal = captureContext();
    await runEvolutionCommand(journal.ctx, options, { cwd: () => rootDir }, ["journal"], {});
    assert.match(journal.stdout(), new RegExp(application.applicationId, "u"));
    assert.match(journal.stdout(), /\[applied\]/u);

    // 4) 回滚恢复原文，journal 变成 reverted。
    const revert = captureContext();
    assert.equal(
      await runEvolutionCommand(
        revert.ctx,
        options,
        { cwd: () => rootDir, now: () => FIXED_NOW },
        ["revert", application.applicationId],
        {},
      ),
      0,
    );
    assert.equal(await readFile(join(rootDir, "AGENTS.md"), "utf-8"), ORIGINAL_AGENTS);

    const afterRevert = captureContext();
    await runEvolutionCommand(afterRevert.ctx, options, { cwd: () => rootDir }, ["journal"], {
      json: true,
    });
    assert.equal(
      (JSON.parse(afterRevert.stdout()) as Array<{ status: string }>)[0]?.status,
      "reverted",
    );
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
});

test("资产管线：越界提案被拒绝，命令以 1 退出且不写盘", async () => {
  const rootDir = await mkdtemp(join(tmpdir(), "quin-evolution-deny-"));
  try {
    const proposalPath = join(rootDir, "evil.json");
    await writeFile(
      proposalPath,
      JSON.stringify({
        after: "x",
        evidence: [],
        id: "prop-evil",
        kind: "agents-rule",
        rationale: "越界测试",
        risk: "low",
        summary: "改写源码",
        targetPath: "src/index.ts",
      }),
      "utf-8",
    );

    const capture = captureContext();
    const code = await runEvolutionCommand(
      capture.ctx,
      options,
      { cwd: () => rootDir, now: () => FIXED_NOW },
      ["apply", proposalPath],
      {},
    );

    assert.equal(code, 1);
    assert.match(capture.stderr(), /拒绝|白名单/u);
    await assert.rejects(
      readFile(join(rootDir, "src", "index.ts"), "utf-8"),
      (error: unknown) => (error as { code?: string }).code === "ENOENT",
    );
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
});

test("propose：没达到门槛时如实说没有候选；达到门槛时给出提示词（不落盘任何东西）", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "quin-evolution-propose-"));
  const dbPath = join(dataDir, "cli", "db", "db.sqlite");
  await mkdir(join(dataDir, "cli", "db"), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    // 两条同类失败：不到"反复出现"的门槛。
    insertFailedTurn(db, "turn-a", FIXED_NOW.getTime() - 60_000, "rate_limit");
    insertFailedTurn(db, "turn-b", FIXED_NOW.getTime() - 60_000, "rate_limit");

    const empty = captureContext();
    assert.equal(
      await runEvolutionCommand(
        empty.ctx,
        options,
        { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
        ["propose"],
        {},
      ),
      0,
    );
    assert.match(empty.stdout(), /没有达到门槛的信号/u);

    // 第三条同类失败：到门槛，应当给出候选与提示词。
    insertFailedTurn(db, "turn-c", FIXED_NOW.getTime() - 60_000, "rate_limit");
    const ready = captureContext();
    assert.equal(
      await runEvolutionCommand(
        ready.ctx,
        options,
        { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
        ["propose"],
        { json: true, root: dataDir },
      ),
      0,
    );
    const payload = JSON.parse(ready.stdout()) as {
      candidates: Array<{ id: string }>;
      prompt: string;
    };
    assert.deepEqual(
      payload.candidates.map((candidate) => candidate.id),
      ["turn-failure:provider/rate_limit"],
    );
    assert.match(payload.prompt, /绝不改程序代码与配置/u);
    // propose 只产出提示词：不落盘任何提案。
    const proposalsDir = join(dataDir, ".evolution", "proposals");
    await assert.rejects(readdir(proposalsDir), (error: unknown) => {
      return (error as { code?: string }).code === "ENOENT";
    });
  } finally {
    db.close();
    await rm(dataDir, { force: true, recursive: true });
  }
});

test("propose --response：验货后落盘；越界条目被拒并逐条说明原因", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "quin-evolution-response-"));
  const dbPath = join(dataDir, "cli", "db", "db.sqlite");
  await mkdir(join(dataDir, "cli", "db"), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    for (const id of ["turn-1", "turn-2", "turn-3"]) {
      insertFailedTurn(db, id, FIXED_NOW.getTime() - 60_000, "rate_limit");
    }

    const responsePath = join(dataDir, "model-response.json");
    await writeFile(
      responsePath,
      JSON.stringify({
        proposals: [
          {
            after: `${ORIGINAL_AGENTS}\n- 限流时先退避再重试。\n`,
            evidence: ["turn-1", "turn-2"],
            id: "turn-failure:provider/rate_limit",
            kind: "agents-rule",
            rationale: "provider/rate_limit 在窗口内出现 3 次",
            risk: "low",
            summary: "追加一条限流退避规则",
            targetPath: "AGENTS.md",
          },
          {
            after: "x",
            evidence: [],
            id: "evil",
            kind: "agents-rule",
            rationale: "改写源码",
            risk: "low",
            summary: "改源码",
            targetPath: "src/index.ts",
          },
        ],
      }),
      "utf-8",
    );

    const capture = captureContext();
    const code = await runEvolutionCommand(
      capture.ctx,
      options,
      { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
      ["propose", "--response", responsePath],
      { response: responsePath, root: dataDir },
    );

    assert.equal(code, 1, "有被拒条目时退出码为 1，提醒用户去看原因");
    assert.equal(
      await readFile(
        join(dataDir, ".evolution", "proposals", "turn-failure_provider_rate_limit.json"),
        "utf-8",
      ).then((content) => (JSON.parse(content) as { id: string }).id),
      "turn-failure:provider/rate_limit",
    );
    await assert.rejects(
      readFile(join(dataDir, ".evolution", "proposals", "evil.json"), "utf-8"),
      (error: unknown) => (error as { code?: string }).code === "ENOENT",
    );

    // 再送一次同样的回应：合法提案已存在，应当被去重而不是重复写一遍。
    const repeat = captureContext();
    const repeatCode = await runEvolutionCommand(
      repeat.ctx,
      options,
      { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
      ["propose"],
      { json: true, response: responsePath, root: dataDir },
    );
    const summary = JSON.parse(repeat.stdout()) as { duplicates: string[]; written: string[] };
    assert.deepEqual(summary.written, []);
    assert.deepEqual(summary.duplicates, ["turn-failure:provider/rate_limit"]);
    assert.equal(repeatCode, 1, "同一条回应仍然带着那条越界条目");
  } finally {
    db.close();
    await rm(dataDir, { force: true, recursive: true });
  }
});

test("回放门槛：会把 skill 改坏的提案被拒绝；--force 才放行并留痕", async () => {
  const rootDir = await mkdtemp(join(tmpdir(), "quin-evolution-gate-"));
  try {
    const skillDir = join(rootDir, "skills", "release");
    await mkdir(skillDir, { recursive: true });
    const healthy = [
      "---",
      "name: release-checklist",
      "description: 发布检查清单",
      "---",
      "",
      "正文。",
      "",
    ].join("\n");
    await writeFile(join(skillDir, "SKILL.md"), healthy, "utf-8");
    const proposalsDir = join(rootDir, ".evolution", "proposals");
    await mkdir(proposalsDir, { recursive: true });
    await writeFile(
      join(proposalsDir, "prop-broken-skill.json"),
      JSON.stringify({
        after: ["---", "description: 丢了 name", "---", "", "正文。", ""].join("\n"),
        evidence: [],
        id: "prop-broken-skill",
        kind: "skill",
        rationale: "测试回放门槛",
        risk: "low",
        summary: "改坏 frontmatter",
        targetPath: "skills/release/SKILL.md",
      }),
      "utf-8",
    );

    // 1) 回放判定 degraded → 应用被拒绝，磁盘保持原样。
    const denied = captureContext();
    const deniedCode = await runEvolutionCommand(
      denied.ctx,
      options,
      { cwd: () => rootDir, now: () => FIXED_NOW },
      ["apply", "prop-broken-skill"],
      { root: rootDir },
    );
    assert.equal(deniedCode, 1);
    assert.match(denied.stderr(), /degraded/u);
    assert.equal(await readFile(join(skillDir, "SKILL.md"), "utf-8"), healthy);

    // 2) 单独跑 replay 也能看到判定与检查明细。
    const replay = captureContext();
    assert.equal(
      await runEvolutionCommand(
        replay.ctx,
        options,
        { cwd: () => rootDir, now: () => FIXED_NOW },
        ["replay", "prop-broken-skill"],
        { root: rootDir },
      ),
      1,
      "degraded 时 replay 命令退出码为 1",
    );
    assert.match(replay.stdout(), /replay degraded/u);
    assert.match(replay.stdout(), /frontmatter/u);

    // 3) --force 才放行；日志里要留下强制痕迹。
    const forced = captureContext();
    assert.equal(
      await runEvolutionCommand(
        forced.ctx,
        options,
        { cwd: () => rootDir, now: () => FIXED_NOW },
        ["apply", "prop-broken-skill"],
        { force: true, root: rootDir },
      ),
      0,
    );
    assert.match(forced.stdout(), /\[forced\]/u);
    assert.match(await readFile(join(skillDir, "SKILL.md"), "utf-8"), /丢了 name/u);
    const journal = captureContext();
    await runEvolutionCommand(journal.ctx, options, { cwd: () => rootDir }, ["journal"], {
      json: true,
      root: rootDir,
    });
    const applications = JSON.parse(journal.stdout()) as Array<{ replay?: { forced?: boolean } }>;
    assert.equal(applications[0]?.replay?.forced, true);
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
});

test("cycle：五步跑完并落盘；没有模型回应时 generation 如实记 skipped", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "quin-evolution-cycle-"));
  const dbPath = join(dataDir, "cli", "db", "db.sqlite");
  await mkdir(join(dataDir, "cli", "db"), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    for (const id of ["turn-1", "turn-2", "turn-3"]) {
      insertFailedTurn(db, id, FIXED_NOW.getTime() - 60_000, "rate_limit");
    }

    const capture = captureContext();
    assert.equal(
      await runEvolutionCommand(
        capture.ctx,
        options,
        { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
        ["cycle"],
        { root: dataDir },
      ),
      0,
    );
    assert.match(capture.stdout(), /\[completed\] signals/u);
    assert.match(capture.stdout(), /\[completed\] candidates: turn-failure:provider\/rate_limit/u);
    assert.match(capture.stdout(), /\[skipped\] generation: 没有模型回应/u);
    assert.match(capture.stdout(), /\[skipped\] replay: 没有提案要验证/u);

    // 周期记录落盘：可以按 runId 读回（续跑与审计的依据）。
    const runsDir = join(dataDir, ".evolution", "runs");
    const files = await readdir(runsDir);
    assert.equal(files.length, 1);
    const run = JSON.parse(await readFile(join(runsDir, files[0]!), "utf-8")) as {
      runId: string;
      steps: Array<{ status: string; step: string }>;
    };
    assert.equal(run.steps.length, 5);
  } finally {
    db.close();
    await rm(dataDir, { force: true, recursive: true });
  }
});

test("cycle --resume：续跑时跳过已完成的步骤，只补 generation → replay → queue", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "quin-evolution-cycle-resume-"));
  const dbPath = join(dataDir, "cli", "db", "db.sqlite");
  await mkdir(join(dataDir, "cli", "db"), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    for (const id of ["turn-1", "turn-2", "turn-3"]) {
      insertFailedTurn(db, id, FIXED_NOW.getTime() - 60_000, "rate_limit");
    }
    await writeFile(join(dataDir, "AGENTS.md"), ORIGINAL_AGENTS, "utf-8");

    // 第一次：没有模型回应，generation/replay/queue 都没做完。
    const first = captureContext();
    await runEvolutionCommand(
      first.ctx,
      options,
      { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
      ["cycle"],
      { root: dataDir },
    );
    const runsDir = join(dataDir, ".evolution", "runs");
    const runId = (
      JSON.parse(await readFile(join(runsDir, (await readdir(runsDir))[0]!), "utf-8")) as {
        runId: string;
      }
    ).runId;

    // 第二次：带上模型回应续跑。
    const responsePath = join(dataDir, "response.json");
    await writeFile(
      responsePath,
      JSON.stringify({
        proposals: [
          {
            after: `${ORIGINAL_AGENTS}\n- 限流时先退避再重试。\n`,
            evidence: ["turn-1"],
            id: "turn-failure:provider/rate_limit",
            kind: "agents-rule",
            rationale: "provider/rate_limit 反复出现",
            risk: "low",
            summary: "追加一条限流退避规则",
            targetPath: "AGENTS.md",
          },
        ],
      }),
      "utf-8",
    );

    const second = captureContext();
    assert.equal(
      await runEvolutionCommand(
        second.ctx,
        options,
        { env: { QUIN_DATA_BASE_DIR: dataDir }, now: () => FIXED_NOW, openDatabase: openReadOnly },
        ["cycle", "--resume", runId, "--response", responsePath],
        { resume: runId, response: responsePath, root: dataDir },
      ),
      0,
    );

    const resumed = JSON.parse(
      await readFile(join(runsDir, (await readdir(runsDir))[0]!), "utf-8"),
    ) as {
      steps: Array<{ detail: string; status: string; step: string }>;
      proposalIds: string[];
    };
    assert.equal(resumed.steps.length, 5, "续跑不会追加步骤，仍然是一轮五步");
    assert.deepEqual(
      resumed.steps.map((step) => step.step),
      ["signals", "candidates", "generation", "replay", "queue"],
    );
    assert.match(resumed.steps[2]?.detail ?? "", /写入 1 条/u);
    assert.match(resumed.steps[3]?.detail ?? "", /unchanged/u, "回放步骤给出判定");
    assert.match(resumed.steps[4]?.detail ?? "", /quin evolution apply/u, "排队给出下一步命令");
    assert.deepEqual(resumed.proposalIds, ["turn-failure:provider/rate_limit"]);
  } finally {
    db.close();
    await rm(dataDir, { force: true, recursive: true });
  }
});

test("自动应用：默认关闭时只排队；policy --enable 后低风险提案被自动应用并留痕", async () => {
  const rootDir = await mkdtemp(join(tmpdir(), "quin-evolution-auto-"));
  try {
    await writeFile(join(rootDir, "AGENTS.md"), ORIGINAL_AGENTS, "utf-8");
    await mkdir(join(rootDir, ".evolution", "proposals"), { recursive: true });
    await writeFile(
      join(rootDir, ".evolution", "proposals", "prop-auto.json"),
      JSON.stringify({
        after: `${ORIGINAL_AGENTS}- 自动应用一条低风险规则。\n`,
        evidence: [],
        id: "prop-auto",
        kind: "agents-rule",
        rationale: "验证 N3 的可选自动应用",
        risk: "low",
        summary: "追加一条规则",
        targetPath: "AGENTS.md",
      }),
      "utf-8",
    );

    // 1) 默认：策略是关的 → 目标文件不变，只出现"待人工审批"。
    const off = captureContext();
    await runEvolutionCommand(off.ctx, options, { cwd: () => rootDir }, ["cycle"], {
      root: rootDir,
    });
    assert.match(off.stdout(), /待人工审批/u);
    assert.equal(await readFile(join(rootDir, "AGENTS.md"), "utf-8"), ORIGINAL_AGENTS);

    // 2) 打开策略。
    const enabled = captureContext();
    assert.equal(
      await runEvolutionCommand(enabled.ctx, options, { cwd: () => rootDir }, ["policy"], {
        enable: true,
        root: rootDir,
      }),
      0,
    );
    assert.match(enabled.stdout(), /auto-apply: on/u);

    // 3) 再跑一轮（新的 runId）：低风险 + 回放 unchanged → 自动应用。
    const on = captureContext();
    await runEvolutionCommand(on.ctx, options, { cwd: () => rootDir }, ["cycle"], {
      root: rootDir,
    });
    assert.match(on.stdout(), /自动应用 1 条（prop-auto）/u);
    assert.match(await readFile(join(rootDir, "AGENTS.md"), "utf-8"), /自动应用一条低风险规则/u);

    // 4) 日志里能分清"这是策略做的"：trigger=auto。
    const journal = captureContext();
    await runEvolutionCommand(journal.ctx, options, { cwd: () => rootDir }, ["journal"], {
      json: true,
      root: rootDir,
    });
    const applications = JSON.parse(journal.stdout()) as Array<{ trigger?: string }>;
    assert.equal(applications[0]?.trigger, "auto");
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
});

test("propose --via-agent：把提示词交给注入的 Agent 跑一轮，回应仍走同一套验货", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "quin-evolution-via-agent-"));
  const dbPath = join(dataDir, "cli", "db", "db.sqlite");
  await mkdir(join(dataDir, "cli", "db"), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    for (const id of ["turn-1", "turn-2", "turn-3"]) {
      insertFailedTurn(db, id, FIXED_NOW.getTime() - 60_000, "rate_limit");
    }

    // 注入的"Agent"：只回一段 JSON（含一条越界条目），验证命令侧的收文本→验货→落盘。
    const seen: string[] = [];
    const promptRunner = async (input: { prompt: string }) => {
      seen.push(input.prompt);
      return [
        "```json",
        JSON.stringify({
          proposals: [
            {
              after: `${ORIGINAL_AGENTS}- 限流时先退避再重试。
`,
              evidence: ["turn-1"],
              id: "turn-failure:provider/rate_limit",
              kind: "agents-rule",
              rationale: "provider/rate_limit 反复出现",
              risk: "low",
              summary: "追加一条限流退避规则",
              targetPath: "AGENTS.md",
            },
            {
              after: "x",
              evidence: [],
              id: "evil",
              kind: "agents-rule",
              rationale: "改写源码",
              risk: "low",
              summary: "改源码",
              targetPath: "src/index.ts",
            },
          ],
        }),
        "```",
      ].join("\n");
    };

    const capture = captureContext();
    const code = await runEvolutionCommand(
      capture.ctx,
      options,
      {
        env: { QUIN_DATA_BASE_DIR: dataDir },
        now: () => FIXED_NOW,
        openDatabase: openReadOnly,
        promptRunner,
      },
      ["propose", "--via-agent"],
      { root: dataDir, viaAgent: true },
    );

    assert.equal(code, 1, "有被拒条目 → 退出码 1，提醒去看原因");
    assert.equal(seen.length, 1, "应当只调用一次 Agent");
    assert.match(seen[0] ?? "", /绝不改程序代码与配置/u, "交给 Agent 的是同一份提示词");
    assert.match(capture.stdout(), /written: 1/u);
    assert.match(capture.stdout(), /rejected: 1/u);
    const proposalsDir = join(dataDir, ".evolution", "proposals");
    assert.deepEqual(await readdir(proposalsDir), ["turn-failure_provider_rate_limit.json"]);
  } finally {
    db.close();
    await rm(dataDir, { force: true, recursive: true });
  }
});

test("propose --via-agent：Agent 失败时报错并退出 1（不留半截提案）", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "quin-evolution-via-agent-fail-"));
  const dbPath = join(dataDir, "cli", "db", "db.sqlite");
  await mkdir(join(dataDir, "cli", "db"), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    insertFailedTurn(db, "turn-1", FIXED_NOW.getTime() - 60_000, "rate_limit");

    const capture = captureContext();
    const code = await runEvolutionCommand(
      capture.ctx,
      options,
      {
        env: { QUIN_DATA_BASE_DIR: dataDir },
        now: () => FIXED_NOW,
        openDatabase: openReadOnly,
        promptRunner: async () => {
          throw new Error("没有可用模型");
        },
      },
      ["propose", "--via-agent"],
      { root: dataDir, viaAgent: true },
    );

    assert.equal(code, 1);
    assert.match(capture.stderr(), /Agent 生成失败：没有可用模型/u);
    await assert.rejects(
      readdir(join(dataDir, ".evolution", "proposals")),
      (error: unknown) => (error as { code?: string }).code === "ENOENT",
    );
  } finally {
    db.close();
    await rm(dataDir, { force: true, recursive: true });
  }
});

test("行为回放：同一批提示词在沙箱里报错 → degraded，并逐条写清是哪条崩的", async () => {
  const rootDir = await mkdtemp(join(tmpdir(), "quin-evolution-behavior-"));
  try {
    await writeFile(join(rootDir, "AGENTS.md"), ORIGINAL_AGENTS, "utf-8");
    await mkdir(join(rootDir, ".evolution", "proposals"), { recursive: true });
    await writeFile(
      join(rootDir, ".evolution", "proposals", "prop-behavior.json"),
      JSON.stringify({
        after: `${ORIGINAL_AGENTS}- 新规则。\n`,
        evidence: [],
        id: "prop-behavior",
        kind: "agents-rule",
        rationale: "行为回放验收",
        risk: "low",
        summary: "追加一条规则",
        targetPath: "AGENTS.md",
      }),
      "utf-8",
    );
    const promptsPath = join(rootDir, "prompts.txt");
    await writeFile(promptsPath, "# 注释行会被跳过\n解释一下部署流程\n", "utf-8");

    // 注入的行为 runner：基线正常、沙箱报错 —— 这正是"改变把回答弄没了"的形态。
    const seen: Array<{ dir: string; prompt: string }> = [];
    const behaviorRunner = async ({
      prompt,
      workspaceDir,
    }: {
      prompt: string;
      workspaceDir: string;
    }) => {
      seen.push({ dir: workspaceDir, prompt });
      if (workspaceDir.includes("quin-evolution-replay-")) throw new Error("沙箱里模型报错");
      return "这是一段足够长的基线回答。".repeat(8);
    };

    const capture = captureContext();
    const code = await runEvolutionCommand(
      capture.ctx,
      options,
      { cwd: () => rootDir, behaviorRunner, now: () => FIXED_NOW },
      ["replay", "prop-behavior", "--behavior", "--prompts", promptsPath],
      { behavior: true, prompts: promptsPath, root: rootDir },
    );

    assert.equal(code, 1, "degraded 时退出码 1");
    assert.match(capture.stdout(), /replay degraded/u);
    assert.match(capture.stdout(), /沙箱里模型报错/u);
    assert.match(capture.stdout(), /解释一下部署流程/u);
    assert.equal(seen.length, 2, "一条提示词要跑基线 + 沙箱两遍");
    assert.ok(
      seen.some((item) => item.dir === rootDir) &&
        seen.some((item) => item.dir.includes("quin-evolution-replay-")),
      "两次运行必须分别落在基线目录与沙箱目录",
    );
    // 回放证据落盘，且沙箱试跑没有污染工作区。
    assert.equal(await readFile(join(rootDir, "AGENTS.md"), "utf-8"), ORIGINAL_AGENTS);
    const replaysDir = join(rootDir, ".evolution", "replays");
    assert.deepEqual(await readdir(replaysDir), ["prop-behavior.json"]);
  } finally {
    await rm(rootDir, { force: true, recursive: true });
  }
});

test("impact：按应用时刻前后各取一段信号对比，变差时给出回滚建议", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "quin-evolution-impact-"));
  const dbPath = join(dataDir, "cli", "db", "db.sqlite");
  await mkdir(join(dataDir, "cli", "db"), { recursive: true });
  const db = new DatabaseSync(dbPath);
  const rootDir = join(dataDir, "workspace");
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);

    const appliedAtMs = FIXED_NOW.getTime();
    // 应用前：3 个回合、1 个失败；应用后：3 个回合、3 个失败（多数指标变差）。
    insertFailedTurn(db, "before-1", appliedAtMs - 3_600_000, "rate_limit");
    insertCompletedTurn(db, "before-2", appliedAtMs - 3_500_000);
    insertCompletedTurn(db, "before-3", appliedAtMs - 3_400_000);
    for (const id of ["after-1", "after-2", "after-3"]) {
      insertFailedTurn(db, id, appliedAtMs + 600_000, "rate_limit");
    }

    // 一份"已应用"的 journal 记录（impact 以它为时间轴切点）。
    await mkdir(join(rootDir, ".evolution"), { recursive: true });
    const { applyEvolutionProposal } = await import("@quin/shared/evolution");
    await writeFile(join(rootDir, "AGENTS.md"), ORIGINAL_AGENTS, "utf-8");
    await applyEvolutionProposal({
      now: () => FIXED_NOW,
      proposal: {
        after: `${ORIGINAL_AGENTS}- 新规则。
`,
        evidence: [],
        id: "prop-impact",
        kind: "agents-rule",
        rationale: "效果度量验收",
        risk: "low",
        summary: "追加一条规则",
        targetPath: "AGENTS.md",
      },
      replay: { recordedAt: FIXED_NOW.toISOString(), runner: "test", verdict: "unchanged" },
      rootDir,
    });
    const applications = JSON.parse(
      await readFile(join(rootDir, ".evolution", "journal.jsonl"), "utf-8").then((content) =>
        JSON.stringify(
          content
            .trim()
            .split("\n")
            .map((line) => JSON.parse(line) as { applicationId: string; type: string })
            .filter((event) => event.type === "applied"),
        ),
      ),
    ) as Array<{ applicationId: string }>;
    const applicationId = applications[0]!.applicationId;

    const capture = captureContext();
    assert.equal(
      await runEvolutionCommand(
        capture.ctx,
        options,
        {
          env: { QUIN_DATA_BASE_DIR: dataDir },
          now: () => FIXED_NOW,
          openDatabase: openReadOnly,
        },
        ["impact", applicationId, "--days", "30"],
        { days: "30", json: true, root: rootDir },
      ),
      0,
    );
    const payload = JSON.parse(capture.stdout()) as {
      comparison: {
        verdict: string;
        metrics: Array<{ after: number; before: number; metric: string }>;
      };
      suggestion: { suggestRollback: boolean };
    };
    assert.equal(payload.comparison.verdict, "worsened");
    assert.equal(payload.suggestion.suggestRollback, true);
    const failed = payload.comparison.metrics.find((item) => item.metric === "turns.failed");
    assert.deepEqual([failed?.before, failed?.after], [1, 3]);
  } finally {
    db.close();
    await rm(dataDir, { force: true, recursive: true });
  }
});

/** 插一个成功回合：效果度量要"前后各一段"，成功回合让样本量够得着门槛。 */
function insertCompletedTurn(
  db: InstanceType<typeof DatabaseSync>,
  turnId: string,
  startedAt: number,
): void {
  db.prepare(
    `insert into turn_usage (session_id, turn_id, status, started_at)
     values ('session-1', ?, 'completed', ?)`,
  ).run(turnId, startedAt);
}

/** 只用于"参数校验发生在打开数据库之前"这条断言；这里不该被真正调用。 */
function fakeDatabase(): never {
  throw new Error("命令在参数非法时不应打开数据库");
}
