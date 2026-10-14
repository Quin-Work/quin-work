// @brand-check-exempt: 被测对象是「从 ZCode 数据目录导入」，测试与夹具必须提到 ZCode（PRD 3.8）。
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runImport, __internal } from "../src/import-command.js";

/**
 * `quin import` 的 6 类覆盖（PRD-Quin-Work.md 3.8 验收要求）：
 * 空目录、部分数据、冲突、凭据勾选、重复执行、回滚。
 * 另覆盖两条数据安全约束：文本替换生效、二进制存储原样保留。
 */

const FIXED_NOW = () => new Date("2026-01-02T03:04:05.000Z");

async function makeSource(layout: Record<string, string | Uint8Array>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "quin-import-src-"));
  for (const [relativePath, content] of Object.entries(layout)) {
    const full = join(root, ...relativePath.split("/"));
    await mkdir(join(full, ".."), { recursive: true });
    if (typeof content === "string") {
      await writeFile(full, content, "utf8");
    } else {
      await writeFile(full, content);
    }
  }
  return root;
}

async function makeEmptyDir(): Promise<string> {
  return await mkdtemp(join(tmpdir(), "quin-import-dst-"));
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function cleanup(...dirs: string[]): Promise<void> {
  for (const dir of dirs) await rm(dir, { recursive: true, force: true });
}

const BASE_IMPORT = {
  conflictMode: "skip" as const,
  includeCredentials: false,
  dryRun: false,
  now: FIXED_NOW,
};

test("1) 空目录：源没有任何可导入条目时不报错、不产生文件", async () => {
  const source = await makeSource({ "unrelated/keep.txt": "x" });
  const target = await makeEmptyDir();
  try {
    const report = await runImport({ ...BASE_IMPORT, sourceDir: source, targetDir: target });
    assert.equal(report.copiedCount, 0);
    assert.equal(report.failedCount, 0);
    assert.equal(report.skippedCount, 0);
    // 白名单之外的内容不得被带进来
    assert.equal(await pathExists(join(target, "unrelated")), false);
  } finally {
    await cleanup(source, target);
  }
});

test("2) 部分数据：只导入白名单内且存在的条目", async () => {
  const source = await makeSource({
    "v2/sessions/s1.json": '{"id":"s1"}',
    "cli/config.json": '{"path":"/home/u/.zcode/cli"}',
    // 以下均不在白名单内，必须被忽略
    "cli/log/host.log": "noise",
    "cli/rollout/model.jsonl": '{"x":1}',
    "export-log/old/file.log": "noise",
  });
  const target = await makeEmptyDir();
  try {
    const report = await runImport({ ...BASE_IMPORT, sourceDir: source, targetDir: target });
    assert.equal(report.failedCount, 0);
    assert.ok(await pathExists(join(target, "v2/sessions/s1.json")), "v2 应被导入");
    assert.ok(await pathExists(join(target, "cli/config.json")), "cli/config.json 应被导入");
    assert.equal(await pathExists(join(target, "cli/log")), false, "cli/log 不应被导入");
    assert.equal(await pathExists(join(target, "cli/rollout")), false, "cli/rollout 不应被导入");
    assert.equal(await pathExists(join(target, "export-log")), false, "export-log 不应被导入");
  } finally {
    await cleanup(source, target);
  }
});

test("3) 冲突：默认跳过且报告；overwrite 才替换", async () => {
  const source = await makeSource({ "v2/marker.json": '{"from":"source"}' });
  const target = await makeEmptyDir();
  await mkdir(join(target, "v2"), { recursive: true });
  await writeFile(join(target, "v2/marker.json"), '{"from":"target"}', "utf8");
  try {
    const skipped = await runImport({ ...BASE_IMPORT, sourceDir: source, targetDir: target });
    assert.equal(skipped.copiedCount, 0);
    assert.equal(skipped.skippedCount, 1);
    assert.match(await readFile(join(target, "v2/marker.json"), "utf8"), /target/);

    const overwritten = await runImport({
      ...BASE_IMPORT,
      sourceDir: source,
      targetDir: target,
      conflictMode: "overwrite",
    });
    assert.equal(overwritten.copiedCount, 1);
    assert.match(await readFile(join(target, "v2/marker.json"), "utf8"), /source/);
  } finally {
    await cleanup(source, target);
  }
});

test("4) 凭据：默认不导入 security，显式开启才导入", async () => {
  const source = await makeSource({
    "v2/s.json": "{}",
    "security/credentials.enc": "SECRET",
    "cli/security/token.bin": "SECRET",
  });
  const target = await makeEmptyDir();
  try {
    const withoutCredentials = await runImport({
      ...BASE_IMPORT,
      sourceDir: source,
      targetDir: target,
    });
    assert.equal(withoutCredentials.credentialsIncluded, false);
    assert.equal(await pathExists(join(target, "security")), false, "默认不得导入 security");
    assert.equal(
      await pathExists(join(target, "cli/security")),
      false,
      "默认不得导入 cli/security",
    );

    const withCredentials = await runImport({
      ...BASE_IMPORT,
      sourceDir: source,
      targetDir: target,
      includeCredentials: true,
      conflictMode: "overwrite",
    });
    assert.equal(withCredentials.credentialsIncluded, true);
    assert.ok(
      await pathExists(join(target, "security/credentials.enc")),
      "显式开启后应导入 security",
    );
  } finally {
    await cleanup(source, target);
  }
});

test("5) 重复执行：第二次全部跳过（幂等）", async () => {
  const source = await makeSource({ "v2/a.json": "{}", "skills/s/SKILL.md": "# s" });
  const target = await makeEmptyDir();
  try {
    const first = await runImport({ ...BASE_IMPORT, sourceDir: source, targetDir: target });
    assert.ok(first.copiedCount > 0);
    const second = await runImport({ ...BASE_IMPORT, sourceDir: source, targetDir: target });
    assert.equal(second.copiedCount, 0, "第二次不应再复制");
    assert.equal(second.skippedCount, first.copiedCount, "第二次应全部计入跳过");
    assert.equal(second.failedCount, 0);
  } finally {
    await cleanup(source, target);
  }
});

test("6) 回滚：快照可恢复被覆盖的目标数据", async () => {
  const source = await makeSource({ "v2/marker.json": '{"from":"source"}' });
  const target = await makeEmptyDir();
  await mkdir(join(target, "v2"), { recursive: true });
  await writeFile(join(target, "v2/marker.json"), '{"from":"target"}', "utf8");
  try {
    const report = await runImport({
      ...BASE_IMPORT,
      sourceDir: source,
      targetDir: target,
      conflictMode: "overwrite",
    });
    assert.ok(report.snapshotDir, "非 dry-run 必须产生快照");
    assert.match(await readFile(join(target, "v2/marker.json"), "utf8"), /source/);

    // 模拟回滚：把快照内容拷回目标
    const snapshot = report.snapshotDir as string;
    await rm(join(target, "v2"), { recursive: true, force: true });
    const { cp } = await import("node:fs/promises");
    await cp(join(snapshot, "v2"), join(target, "v2"), { recursive: true, force: true });
    assert.match(
      await readFile(join(target, "v2/marker.json"), "utf8"),
      /target/,
      "回滚后应恢复原值",
    );
  } finally {
    await cleanup(source, target);
  }
});

test("6.1) merge：补齐目标缺失的文件，保留已存在的文件", async () => {
  const source = await makeSource({
    "v2/existing.json": '{"from":"source"}',
    "v2/missing.json": '{"from":"source"}',
  });
  const target = await makeEmptyDir();
  await mkdir(join(target, "v2"), { recursive: true });
  await writeFile(join(target, "v2/existing.json"), '{"from":"target"}', "utf8");
  try {
    const report = await runImport({
      ...BASE_IMPORT,
      sourceDir: source,
      targetDir: target,
      conflictMode: "merge",
    });
    assert.equal(report.failedCount, 0);
    assert.ok(await pathExists(join(target, "v2/missing.json")), "缺失文件应被补齐");
    assert.match(
      await readFile(join(target, "v2/existing.json"), "utf8"),
      /target/,
      "merge 不得覆盖目标已有文件",
    );
  } finally {
    await cleanup(source, target);
  }
});

test("7) 数据安全：文本做标识替换，二进制原样保留", async () => {
  // SQLite 头部魔数 + 内含 zcode 字样的字节序列（模拟真实 DB 里的历史字符串）
  const binary = Buffer.from("SQLite format 3\0...zcode...", "latin1");
  const source = await makeSource({
    "v2/tasks-index.sqlite": binary,
    "cli/config.json": JSON.stringify({ dir: "/home/u/.zcode/cli", key: "zcodejwttoken" }),
    "v2/session.json": JSON.stringify({
      plugin: ".zcode-plugin/plugin.json",
      env: "ZCODE_DATA_BASE_DIR",
    }),
  });
  const target = await makeEmptyDir();
  try {
    await runImport({ ...BASE_IMPORT, sourceDir: source, targetDir: target });

    const db = await readFile(join(target, "v2/tasks-index.sqlite"));
    assert.deepEqual(db, binary, "二进制存储必须原样保留（会话标识不重算）");

    const config = await readFile(join(target, "cli/config.json"), "utf8");
    assert.match(config, /\.quin\/cli/, "路径中的 zcode 应替换为 quin");
    assert.match(config, /quinjwttoken/, "凭据 key 应替换");

    const session = await readFile(join(target, "v2/session.json"), "utf8");
    assert.match(session, /\.quin-plugin\/plugin\.json/);
    assert.match(session, /QUIN_DATA_BASE_DIR/);
    assert.doesNotMatch(session, /zcode/i, "文本内不应残留 zcode 标识");
  } finally {
    await cleanup(source, target);
  }
});

test("8) dry-run：只出计划，不写盘、不建快照", async () => {
  const source = await makeSource({ "v2/a.json": "{}" });
  const target = await makeEmptyDir();
  try {
    const report = await runImport({
      ...BASE_IMPORT,
      sourceDir: source,
      targetDir: target,
      dryRun: true,
    });
    assert.equal(report.dryRun, true);
    assert.equal(report.snapshotDir, null);
    assert.equal(report.copiedCount, 1);
    assert.equal(await pathExists(join(target, "v2")), false, "dry-run 不得写盘");
  } finally {
    await cleanup(source, target);
  }
});

test("9) 判定工具：二进制/凭据路径识别符合预期", () => {
  assert.equal(__internal.isTextFile("/a/b/config.json"), true);
  assert.equal(__internal.isTextFile("/a/b/db.sqlite"), false);
  assert.equal(__internal.isTextFile("/a/b/tasks-index.sqlite-wal"), false);
  assert.equal(__internal.isTextFile("/a/b/SKILL.md"), true);
  assert.equal(__internal.isCredentialPath("security"), true);
  assert.equal(__internal.isCredentialPath("security/profiles/x.enc"), true);
  assert.equal(__internal.isCredentialPath("v2/sessions"), false);
});
