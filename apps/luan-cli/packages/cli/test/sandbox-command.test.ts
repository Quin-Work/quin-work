import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { sandboxWorkspaceDirName } from "@luan/adapters";
import { runSandboxCommand } from "../src/sandbox-command.js";

/**
 * `luan sandbox copies`（PRD-Luan-Work.md FR-6.2 的命令层）。
 *
 * 命令层要守的不是清点与删除（那在 adapters 的用例里），而是三件边界：
 *   ① 默认**只清点不删除**——`list` 与 `prune --dry-run` 都不能动盘；
 *   ② 参数错误在读盘之前失败（`--max-age-days abc` 不该先扫一遍几 GB 的目录）；
 *   ③ 删除失败必须让命令**非零退出**（"以为腾出空间了"比命令报错糟得多）。
 */

const DAY = 24 * 60 * 60 * 1000;

function captureContext() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    ctx: {
      stderr: { write: (chunk: string) => err.push(chunk) },
      stdout: { write: (chunk: string) => out.push(chunk) },
    } as never,
    stderr: () => err.join(""),
    stdout: () => out.join(""),
  };
}

/** 造副本根目录，并放入一份"90 天没用过"的副本。 */
function makeFixture(): { readonly rootDir: string; readonly dirName: string } {
  const rootDir = mkdtempSync(join(tmpdir(), "luan-sandbox-cli-"));
  const dirName = sandboxWorkspaceDirName("/tmp/luan-cli-fixture");
  mkdirSync(join(rootDir, dirName, "src"), { recursive: true });
  writeFileSync(join(rootDir, dirName, "src", "index.ts"), "x".repeat(128), "utf8");
  const old = new Date(Date.now() - 90 * DAY);
  utimesSync(join(rootDir, dirName), old, old);
  return { dirName, rootDir };
}

const deps = (rootDir: string, now = Date.now()): never => ({ sandboxCopiesNow: () => now, sandboxCopiesRootDir: rootDir }) as never;

test("用法：没有子命令时打印用法并以 0 退出；未知子命令以非零退出", async () => {
  const { ctx, stdout, stderr } = captureContext();
  assert.equal(await runSandboxCommand(ctx, deps("/nonexistent"), []), 0);
  assert.match(stdout(), /luan sandbox copies/u);

  const unknown = captureContext();
  assert.equal(await runSandboxCommand(unknown.ctx, deps("/nonexistent"), ["nope"]), 1);
  assert.match(unknown.stderr(), /sandbox/u);
  assert.equal(stderr(), "");
});

test("list：默认只清点（不删任何东西），并如实说出「过期」与「已钉住」", async () => {
  const { dirName, rootDir } = makeFixture();
  try {
    const { ctx, stdout } = captureContext();
    assert.equal(await runSandboxCommand(ctx, deps(rootDir), ["copies"]), 0);
    assert.match(stdout(), new RegExp(dirName, "u"));
    assert.match(stdout(), /过期/u);
    assert.equal(existsSync(join(rootDir, dirName)), true, "list 绝不能删东西");
    assert.equal(existsSync(join(rootDir, "keep.json")), false, "list 也不该写保留名单");
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
});

test("list --json：机器可读，字段与 doctor/设置页一致（含 pinned 与 stale）", async () => {
  const { dirName, rootDir } = makeFixture();
  try {
    const { ctx, stdout } = captureContext();
    assert.equal(await runSandboxCommand(ctx, deps(rootDir), ["copies", "--json"]), 0);
    const parsed = JSON.parse(stdout()) as {
      entries: { bytes: number; dirName: string; pinned: boolean; stale: boolean }[];
      rootDir: string;
      staleCount: number;
      totalBytes: number;
    };
    assert.equal(parsed.rootDir, rootDir);
    assert.equal(parsed.staleCount, 1);
    assert.equal(parsed.entries.length, 1);
    assert.equal(parsed.entries[0]?.dirName, dirName);
    assert.equal(parsed.entries[0]?.pinned, false);
    assert.equal(parsed.entries[0]?.stale, true);
    assert.equal(parsed.entries[0]?.bytes, 128);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
});

test("prune --dry-run：说清将释放多少，但一个字节都不动", async () => {
  const { dirName, rootDir } = makeFixture();
  try {
    const { ctx, stdout } = captureContext();
    assert.equal(await runSandboxCommand(ctx, deps(rootDir), ["copies", "prune", "--dry-run"]), 0);
    assert.match(stdout(), /未真正删除/u);
    assert.match(stdout(), new RegExp(dirName, "u"));
    assert.equal(existsSync(join(rootDir, dirName)), true);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
});

test("pin / unpin：钉住后 prune 不动它，取消钉住后可以释放", async () => {
  const { dirName, rootDir } = makeFixture();
  try {
    const pin = captureContext();
    assert.equal(await runSandboxCommand(pin.ctx, deps(rootDir), ["copies", "pin", dirName]), 0);
    assert.match(pin.stdout(), /已钉住/u);

    const kept = captureContext();
    assert.equal(await runSandboxCommand(kept.ctx, deps(rootDir), ["copies", "prune"]), 0);
    assert.match(kept.stdout(), /没有需要释放的副本/u);
    assert.equal(existsSync(join(rootDir, dirName)), true);

    const unpin = captureContext();
    assert.equal(await runSandboxCommand(unpin.ctx, deps(rootDir), ["copies", "unpin", dirName]), 0);

    const pruned = captureContext();
    assert.equal(await runSandboxCommand(pruned.ctx, deps(rootDir), ["copies", "prune"]), 0);
    assert.equal(existsSync(join(rootDir, dirName)), false, "取消钉住后应能释放");

    // 再取消一次：名字已不在名单里，如实报错而不是回一个"成功"。
    const again = captureContext();
    assert.equal(await runSandboxCommand(again.ctx, deps(rootDir), ["copies", "unpin", dirName]), 1);
    assert.match(again.stderr(), /不在保留名单/u);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
});

test("pin 拒绝不合法的目录名（命令层不做任何路径拼接与猜测）", async () => {
  const { rootDir } = makeFixture();
  try {
    const { ctx, stderr } = captureContext();
    assert.equal(await runSandboxCommand(ctx, deps(rootDir), ["copies", "pin", "../../etc"]), 1);
    assert.match(stderr(), /不是合法的副本目录名/u);
    assert.equal(existsSync(join(rootDir, "..", "etc")), false);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
});

test("参数校验在动手之前：非法天数/容量直接失败，不猜成默认值", async () => {
  const { dirName, rootDir } = makeFixture();
  try {
    for (const flag of ["--max-age-days", "--max-total-mb"]) {
      const { ctx, stderr } = captureContext();
      assert.equal(await runSandboxCommand(ctx, deps(rootDir), ["copies", "prune", flag, "abc"]), 1);
      assert.match(stderr(), new RegExp(flag, "u"));
    }
    assert.equal(existsSync(join(rootDir, dirName)), true, "参数错误不该发生任何删除");
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
});

test("--max-age-days 0：明确要求「全部按过期处理」时才真的清空（策略是显式的）", async () => {
  const { dirName, rootDir } = makeFixture();
  try {
    const { ctx, stdout } = captureContext();
    assert.equal(await runSandboxCommand(ctx, deps(rootDir), ["copies", "prune", "--max-age-days", "0"]), 0);
    assert.match(stdout(), /已释放/u);
    assert.equal(existsSync(join(rootDir, dirName)), false);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
});
