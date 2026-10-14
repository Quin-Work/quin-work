import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  clearMemory,
  deleteMemoryFiles,
  exportMemory,
  listMemoryFiles,
  readMemoryFile,
  resolveMemoryPathInsideRoot,
  writeMemoryExport,
} from "../src/memory-export.js";

/**
 * 记忆导出与清空（PRD-Luan-Work.md FR-18 / M6）。
 *
 * 断言的重点在**破坏性动作的边界**：没确认就不删、删的只限记忆目录内部、
 * 路径逃逸必须被拒。读/导出部分则要求"原样拿到全部"，不做摘要。
 */

async function createMemoryRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "luan-memory-"));
  await mkdir(join(root, "notes"), { recursive: true });
  await writeFile(join(root, "MEMORY.md"), "# 记忆\n\n- 用户偏好中文\n", "utf8");
  await writeFile(join(root, "notes", "session.md"), "一条会话记忆\n", "utf8");
  return root;
}

test("list：递归列出文件，相对路径统一用 / 分隔", async () => {
  const root = await createMemoryRoot();
  try {
    const files = await listMemoryFiles(root);
    assert.deepEqual(
      files.map((file) => file.relativePath),
      ["MEMORY.md", "notes/session.md"],
    );
    for (const file of files) {
      assert.ok(file.bytes > 0);
      assert.ok(file.updatedAtMs > 0);
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("list：目录不存在时当作空记忆，不抛错", async () => {
  const files = await listMemoryFiles(join(tmpdir(), "luan-memory-does-not-exist"));
  assert.deepEqual(files, []);
});

test("export：json 带元数据且内容原样；markdown 每份文件一个小节", async () => {
  const root = await createMemoryRoot();
  try {
    const json = await exportMemory({ format: "json", root });
    assert.equal(json.files, 2);
    const parsed = JSON.parse(json.content) as {
      documents: { content: string; relativePath: string }[];
      exportedAtMs: number;
    };
    assert.ok(parsed.exportedAtMs > 0);
    assert.equal(parsed.documents.length, 2);
    const memory = parsed.documents.find((document) => document.relativePath === "MEMORY.md");
    assert.equal(memory?.content, "# 记忆\n\n- 用户偏好中文\n", "导出必须原样，不做摘要");

    const markdown = await exportMemory({ format: "markdown", root });
    assert.match(markdown.content, /## MEMORY\.md/u);
    assert.match(markdown.content, /## notes\/session\.md/u);
    assert.match(markdown.content, /一条会话记忆/u);

    const emptyRoot = await mkdtemp(join(tmpdir(), "luan-memory-empty-"));
    const emptyExport = await exportMemory({ format: "markdown", root: emptyRoot });
    assert.match(emptyExport.content, /还是空的/u, "空记忆要有可读提示，而不是空文件");
    await rm(emptyRoot, { force: true, recursive: true });
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("clear：没确认什么都不做；确认后删除并计数", async () => {
  const root = await createMemoryRoot();
  try {
    const refused = await clearMemory({ confirm: false, root });
    assert.deepEqual(refused, { confirmed: false });
    assert.equal((await listMemoryFiles(root)).length, 2, "未确认不得删除任何文件");

    const cleared = await clearMemory({ confirm: true, root });
    assert.deepEqual(cleared, { confirmed: true, removedFiles: 2 });
    assert.deepEqual(await listMemoryFiles(root), []);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("路径边界：越界路径被拒（读与写都不得逃出记忆根）", async () => {
  const root = await createMemoryRoot();
  try {
    assert.throws(() => resolveMemoryPathInsideRoot(root, "../outside.md"), /越界/u);
    assert.throws(() => resolveMemoryPathInsideRoot(root, join(root, "..", "outside.md")), /越界/u);
    await assert.rejects(() => readMemoryFile(root, "../outside.md"), /越界/u);

    // 正常路径仍可用（拒绝不能连正常用法一起拒了）。
    const content = await readMemoryFile(root, "MEMORY.md");
    assert.match(content, /用户偏好中文/u);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("writeMemoryExport：`-` 表示写到 stdout（不落盘），普通路径会建父目录", async () => {
  const root = await mkdtemp(join(tmpdir(), "luan-memory-out-"));
  try {
    await writeMemoryExport("-", "content");
    const target = join(root, "nested", "export.md");
    await writeMemoryExport(target, "hello");
    assert.equal(await readFile(target, "utf8"), "hello");
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("deleteMemoryFiles：只删指定条目，且拒绝越界路径", async () => {
  const root = await createMemoryRoot();
  try {
    const removed = await deleteMemoryFiles(root, ["notes/session.md"]);
    assert.equal(removed, 1);
    assert.deepEqual(
      (await listMemoryFiles(root)).map((file) => file.relativePath),
      ["MEMORY.md"],
      "未被点名的条目必须保留",
    );
    await assert.rejects(() => deleteMemoryFiles(root, ["../outside.md"]), /越界/u);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
