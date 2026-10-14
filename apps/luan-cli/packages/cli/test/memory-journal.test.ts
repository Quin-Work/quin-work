import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";

import { createConfig, resolvePath } from "@luan/adapters/config";
import { getCliStorageRoot } from "@luan/bootstrap/app/paths";

import { runMemoryCommand, type MemoryCommandFlags } from "../src/memory-command.js";

/**
 * `luan memory journal`（PRD-Luan-Work.md FR-18.M3 的定时巡检留痕）。
 *
 * 巡检本体由桌面端的常驻调度器按设置间隔跑、**只写报告不删除**；
 * 这个命令是它的可观测出口——否则后台任务等于不存在。
 * 这里钉住：没有记录时给可操作提示、有记录时按新的在前列出、`--limit` 校验、
 * 以及"删不掉也读不到"的路径约定（留痕在记忆根**同级**）。
 */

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

function reportOf(atMs: number, decisionCount: number) {
  return {
    atIso: new Date(atMs).toISOString(),
    atMs,
    decisionCount,
    trigger: "scheduled",
    workspaces: [
      {
        decisions:
          decisionCount === 0
            ? []
            : [{ detail: "没有消息条目", id: "old.md", reason: "stale" }],
        keep: [],
        label: "工作区一",
        workspaceId: "ws-1",
      },
    ],
  };
}

/**
 * 每个用例一个临时**存储根**（`LUAN_STORAGE_DIR`），而不是只给一个临时工作目录。
 *
 * 这条是踩过才加的：存储根默认指向用户的 `~/.luan`，只隔离工作目录的话，
 * 测试会把留痕写进**用户真实的数据目录**（我第一次跑就污染了自己的 `~/.luan/cli/memories/`）。
 */
async function withWorkspace<T>(run: (workspace: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "luan-memory-journal-"));
  const previous = process.env.LUAN_STORAGE_DIR;
  process.env.LUAN_STORAGE_DIR = join(dir, "storage");
  try {
    return await run(dir);
  } finally {
    if (previous === undefined) delete process.env.LUAN_STORAGE_DIR;
    else process.env.LUAN_STORAGE_DIR = previous;
    await rm(dir, { force: true, recursive: true });
  }
}

/**
 * 留痕的落点：`<cliStorageRoot>/memories/sweep-journal.jsonl`。
 * 用**与被测代码同一套解析**算出来，避免测试自己硬写一个猜的路径（踩过一次）。
 */
function journalPathFor(workspace: string): string {
  const config = createConfig({ skipManagedPolicy: true, workingDirectory: workspace });
  const storageRoot = resolvePath(config.config.storage.dir);
  return join(getCliStorageRoot(storageRoot), "memories", "sweep-journal.jsonl");
}

function flags(overrides: Partial<MemoryCommandFlags> = {}): MemoryCommandFlags {
  return { json: false, yes: false, ...overrides };
}

test("没有留痕时给可操作提示（而不是一片空白）", async () => {
  await withWorkspace(async (workspace) => {
    const capture = captureContext();
    // 记忆根 = <storage>/cli/memories/projects；留痕在它同级的那一层
    const code = await runMemoryCommand(capture.ctx, flags({ cwd: () => workspace }), ["journal"]);

    assert.equal(code, 0);
    assert.match(capture.stdout(), /还没有巡检记录/u);
    assert.match(capture.stdout(), /默认每 24 小时/u, "要告诉用户它会自己跑，以及能关掉");
  });
});

test("有留痕时按新的在前列出，并带上理由与工作区名", async () => {
  await withWorkspace(async (workspace) => {
    const journalPath = journalPathFor(workspace);
    await mkdir(dirname(journalPath), { recursive: true });
    await writeFile(
      journalPath,
      `${JSON.stringify(reportOf(Date.parse("2026-09-20T00:00:00.000Z"), 1))}\n${JSON.stringify(reportOf(Date.parse("2026-09-21T00:00:00.000Z"), 2))}\n`,
      "utf-8",
    );

    const capture = captureContext();
    const code = await runMemoryCommand(capture.ctx, flags({ cwd: () => workspace }), ["journal"]);

    assert.equal(code, 0);
    const lines = capture.stdout().trim().split("\n");
    assert.match(lines[0] ?? "", /最近 2 次巡检/u);
    assert.match(lines[1] ?? "", /2026-09-21/u, "新的在前");
    assert.match(lines[2] ?? "", /old\.md\s+\[stale\]/u);
    assert.match(capture.stdout(), /工作区一/u);
  });
});

test("--json 输出原始报告数组（便于脚本消费）", async () => {
  await withWorkspace(async (workspace) => {
    const journalPath = journalPathFor(workspace);
    await mkdir(dirname(journalPath), { recursive: true });
    await writeFile(journalPath, `${JSON.stringify(reportOf(1_758_000_000_000, 2))}\n`, "utf-8");

    const capture = captureContext();
    await runMemoryCommand(capture.ctx, flags({ cwd: () => workspace, json: true }), ["journal"]);

    const parsed = JSON.parse(capture.stdout()) as { decisionCount: number }[];
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0]?.decisionCount, 2);
  });
});

test("--limit 必须是正整数，否则说清怎么改", async () => {
  await withWorkspace(async (workspace) => {
    for (const value of ["0", "-2", "abc"]) {
      const capture = captureContext();
      const code = await runMemoryCommand(
        capture.ctx,
        flags({ cwd: () => workspace, limit: value }),
        ["journal"],
      );
      assert.equal(code, 1, `limit=${value} 应当被拒`);
      assert.match(capture.stderr(), /--limit 必须是正整数/u);
    }
  });
});
