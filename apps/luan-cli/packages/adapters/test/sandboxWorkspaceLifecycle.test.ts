import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  SANDBOX_WORKSPACE_DEFAULT_TTL_MS,
  isSandboxWorkspaceDirName,
  listSandboxWorkspaces,
  pinSandboxWorkspace,
  planSandboxWorkspaceGc,
  pruneSandboxWorkspaces,
  readSandboxWorkspaceKeepList,
  sandboxWorkspaceDirName,
  summarizeSandboxWorkspaces,
  unpinSandboxWorkspace,
} from "../src/sandbox/index.js";

/**
 * 沙箱副本的生命周期（PRD-Luan-Work.md FR-6.2）。
 *
 * 这组用例的重心是**删除的安全性**与**决策的可解释性**，不是"能不能删掉"：
 *   - 计划是纯函数，所以"哪些副本会被删"能被逐条断言，而不是靠跑一遍真机删除才看得出来；
 *   - 执行侧有三道闸（命名规则 / 必须是根目录直接子项 / 不是符号链接），每道都要有反向用例——
 *     删除不可逆，漏一道就能删掉别的东西。
 */

const DAY = 24 * 60 * 60 * 1000;

/** 造一个"副本根目录"，并放入若干份形状正确的副本（名字由真实命名函数生成）。 */
function makeRoot(copies: readonly { bytes?: number; daysAgo?: number; name?: string }[]): string {
  const root = mkdtempSync(join(tmpdir(), "luan-sandbox-gc-"));
  for (const copy of copies) {
    const dirName = copy.name ?? sandboxWorkspaceDirName(`/tmp/workspace-${Math.random().toString(16).slice(2)}`);
    const path = join(root, dirName);
    mkdirSync(join(path, "src"), { recursive: true });
    writeFileSync(join(path, "src", "index.ts"), "x".repeat(copy.bytes ?? 16), "utf8");
    if (copy.daysAgo !== undefined) {
      const at = new Date(Date.now() - copy.daysAgo * DAY);
      utimesSync(path, at, at);
    }
  }
  return root;
}

test("命名规则：只认 `<工作区名>-<8 位十六进制>`，别的一律不算副本", () => {
  assert.equal(isSandboxWorkspaceDirName(sandboxWorkspaceDirName("/tmp/some-repo")), true);
  for (const name of ["keep.json", ".hidden-12345678", "repo", "repo-1234567", "repo-123456789", "../escape-12345678"]) {
    assert.equal(isSandboxWorkspaceDirName(name), false, `${name} 不该被当成副本`);
  }
});

test("清点：只统计副本目录的递归体积，忽略无关文件与符号链接", () => {
  const root = makeRoot([{ bytes: 100 }, { bytes: 50 }]);
  writeFileSync(join(root, "keep.json"), "[]\n", "utf8");
  writeFileSync(join(root, "not-a-copy.txt"), "x".repeat(999), "utf8");
  // 指向根之外的符号链接：跟随它会把别人的体积算进来，甚至走出根目录。
  symlinkSync(tmpdir(), join(root, sandboxWorkspaceDirName("/tmp/other")), process.platform === "win32" ? "junction" : "dir");

  const entries = listSandboxWorkspaces({ rootDir: root });
  assert.equal(entries.length, 2);
  assert.deepEqual(
    entries.map((entry) => entry.bytes).sort((a, b) => a - b),
    [50, 100],
  );
  rmSync(root, { force: true, recursive: true });
});

test("计划：过期就丢、保留期内就留、名单里的一律留（纯函数，逐条可解释）", () => {
  const now = 1_700_000_000_000;
  const plan = planSandboxWorkspaceGc({
    entries: [
      { bytes: 10, dirName: "old-aaaaaaaa", lastUsedAt: now - 30 * DAY },
      { bytes: 20, dirName: "fresh-bbbbbbbb", lastUsedAt: now - 1 * DAY },
      { bytes: 30, dirName: "pinned-cccccccc", lastUsedAt: now - 300 * DAY },
    ],
    keep: ["pinned-cccccccc"],
    now,
  });

  assert.deepEqual(
    plan.discard.map((entry) => [entry.dirName, entry.reason]),
    [["old-aaaaaaaa", "stale"]],
  );
  assert.deepEqual(
    plan.keep.map((entry) => [entry.dirName, entry.reason]),
    [
      ["fresh-bbbbbbbb", "recent"],
      ["pinned-cccccccc", "pinned"],
    ],
  );
  assert.equal(plan.reclaimableBytes, 10);
  assert.equal(plan.totalBytes, 60);
});

test("计划：容量超限时从最旧的开始丢，但保留名单是硬边界", () => {
  const now = 1_700_000_000_000;
  const plan = planSandboxWorkspaceGc({
    entries: [
      { bytes: 600, dirName: "oldest-aaaaaaaa", lastUsedAt: now - 3 * DAY },
      { bytes: 600, dirName: "middle-bbbbbbbb", lastUsedAt: now - 2 * DAY },
      { bytes: 600, dirName: "newest-cccccccc", lastUsedAt: now - 1 * DAY },
      { bytes: 600, dirName: "kept-dddddddd", lastUsedAt: now - 400 * DAY },
    ],
    keep: ["kept-dddddddd"],
    maxTotalBytes: 2_400,
    now,
  });

  // 保留期内的三份 + 被钉住的一份 = 2400 字节，恰好等于上限 → 不该因为"刚好等于"就丢。
  assert.deepEqual(plan.discard, []);
  assert.equal(plan.keep.length, 4);

  const tight = planSandboxWorkspaceGc({
    entries: [
      { bytes: 600, dirName: "oldest-aaaaaaaa", lastUsedAt: now - 3 * DAY },
      { bytes: 600, dirName: "middle-bbbbbbbb", lastUsedAt: now - 2 * DAY },
      { bytes: 600, dirName: "newest-cccccccc", lastUsedAt: now - 1 * DAY },
      { bytes: 600, dirName: "kept-dddddddd", lastUsedAt: now - 400 * DAY },
    ],
    keep: ["kept-dddddddd"],
    maxTotalBytes: 1_700,
    now,
  });
  // 保留名单占 600，剩下的预算装不下 1200 → 从最旧的开始丢，直到装得下；
  // 但**永远不丢被钉住的那份**，也永远不丢比它更新、且仍在保留期内的那份。
  assert.deepEqual(
    tight.discard.map((entry) => [entry.dirName, entry.reason]),
    [
      ["oldest-aaaaaaaa", "over_budget"],
      ["middle-bbbbbbbb", "over_budget"],
    ],
  );
  assert.equal(tight.keep.some((entry) => entry.dirName === "kept-dddddddd" && entry.reason === "pinned"), true);
  assert.equal(tight.keep.some((entry) => entry.dirName === "newest-cccccccc"), true);
});

test("执行：dry-run 不动盘，真删只删计划里的那些", () => {
  const root = makeRoot([{ daysAgo: 40 }, { daysAgo: 1 }]);
  const entries = listSandboxWorkspaces({ rootDir: root });
  const stale = [...entries].sort((a, b) => a.lastUsedAt - b.lastUsedAt)[0];
  assert.ok(stale);
  assert.ok(Date.now() - stale.lastUsedAt > 30 * DAY);

  const dry = pruneSandboxWorkspaces({ dryRun: true, now: Date.now(), rootDir: root });
  assert.deepEqual(dry.deleted, []);
  assert.equal(dry.discard.length, 1);
  assert.equal(listSandboxWorkspaces({ rootDir: root }).length, 2, "dry-run 不该删任何东西");

  const applied = pruneSandboxWorkspaces({ now: Date.now(), rootDir: root });
  assert.deepEqual(applied.deleted, [stale.dirName]);
  assert.deepEqual(applied.failed, []);
  const remaining = listSandboxWorkspaces({ rootDir: root });
  assert.equal(remaining.length, 1);
  assert.notEqual(remaining[0]?.dirName, stale.dirName);
  rmSync(root, { force: true, recursive: true });
});

test("执行：命中保留名单的副本不会被删（显式『别删』是硬边界）", () => {
  const root = makeRoot([{ daysAgo: 90 }]);
  const [entry] = listSandboxWorkspaces({ rootDir: root });
  assert.ok(entry);

  assert.equal(pinSandboxWorkspace({ dirName: entry.dirName, rootDir: root }), true);
  assert.deepEqual(readSandboxWorkspaceKeepList({ rootDir: root }), [entry.dirName]);

  const result = pruneSandboxWorkspaces({ now: Date.now(), rootDir: root });
  assert.deepEqual(result.deleted, []);
  assert.equal(result.keep[0]?.reason, "pinned");
  assert.equal(listSandboxWorkspaces({ rootDir: root }).length, 1);

  // 取消钉住后就按普通规则处理。
  assert.equal(unpinSandboxWorkspace({ dirName: entry.dirName, rootDir: root }), true);
  assert.deepEqual(readSandboxWorkspaceKeepList({ rootDir: root }), []);
  assert.deepEqual(pruneSandboxWorkspaces({ now: Date.now(), rootDir: root }).deleted, [entry.dirName]);
  rmSync(root, { force: true, recursive: true });
});

test("执行的安全性：符号链接不算副本、也不会被删掉（删除不可逆，这道闸必须有反向用例）", () => {
  const root = makeRoot([]);
  const outside = mkdtempSync(join(tmpdir(), "luan-outside-"));
  writeFileSync(join(outside, "precious.txt"), "precious-marker", "utf8");

  // 名字完全符合副本规则，但它指向根之外（Windows 上目录符号链接需要特权，用 junction）。
  const linkName = `linked-${"a".repeat(8)}`;
  symlinkSync(outside, join(root, linkName), process.platform === "win32" ? "junction" : "dir");

  const linked = pruneSandboxWorkspaces({ maxAgeMs: 0, now: Date.now() + 1000, rootDir: root });
  assert.equal(linked.deleted.includes(linkName), false, "符号链接不得被删（跟随删除会删掉目标）");
  assert.equal(listSandboxWorkspaces({ rootDir: root }).length, 0, "符号链接也不算副本");
  // 目标必须原样还在：这是"不跟随符号链接"这条纪律真正的后果。
  assert.equal(readFileSync(join(outside, "precious.txt"), "utf8"), "precious-marker");

  rmSync(join(root, linkName), { force: true, recursive: true });
  rmSync(root, { force: true, recursive: true });
  rmSync(outside, { force: true, recursive: true });
});

test("摘要：doctor 要的数字（数量、总量、过期数、保留名单）", () => {
  const root = makeRoot([{ daysAgo: 40 }, { daysAgo: 1 }, { daysAgo: 200 }]);
  const entries = listSandboxWorkspaces({ rootDir: root });
  const oldest = [...entries].sort((a, b) => a.lastUsedAt - b.lastUsedAt)[0];
  assert.ok(oldest);
  pinSandboxWorkspace({ dirName: oldest.dirName, rootDir: root });

  const summary = summarizeSandboxWorkspaces({ now: Date.now(), rootDir: root });
  assert.equal(summary.count, 3);
  assert.equal(summary.staleCount, 1, "被钉住的那份不该计入『过期待清理』");
  assert.equal(summary.keepList.length, 1);
  assert.equal(summary.totalBytes > 0, true);
  assert.equal(SANDBOX_WORKSPACE_DEFAULT_TTL_MS, 14 * DAY);
  rmSync(root, { force: true, recursive: true });
});

test("损坏的保留名单当作空名单：宁可少删，不可多删", () => {
  const root = makeRoot([{ daysAgo: 90 }]);
  writeFileSync(join(root, "keep.json"), "{ 这不是 JSON", "utf8");
  assert.deepEqual(readSandboxWorkspaceKeepList({ rootDir: root }), []);
  rmSync(root, { force: true, recursive: true });
});
