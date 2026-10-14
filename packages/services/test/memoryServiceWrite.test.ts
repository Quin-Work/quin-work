import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createMemoryService } from "../src/memory/memoryService.js";
import {
  PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE,
  PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE,
  type ProjectMemoryMetadata,
} from "../src/memory/memory.js";
import { getLuanDataRootDir, setDataBaseDir } from "../src/paths.js";

/**
 * 记忆条目的**写入侧**（PRD-Luan-Work.md FR-18.M4：编辑 / 删除 / 固定 / 忽略）。
 *
 * 这里守的是一组"能不能被绕过"的性质，而不是功能有没有按钮：
 *
 * 1. **写不进索引**：`MEMORY.md` 是抽取流程的派生产物，UI 的手工编辑只作用于条目；
 * 2. **乐观并发不是装饰**：带着过期时间戳写入必须**真的不落盘**（否则并发抽取的新内容会被无声覆盖）；
 * 3. **标记只改 frontmatter**：正文、`name`、`node_type` 等键一字不动；
 * 4. **写路径与读路径同守卫**：目录穿越、大小写别名、symlink 在写侧同样被拒。
 */

const WORKSPACE_ID = "demo-0123456789abcdef";

async function withMemoryDir(
  run: (paths: { memoryRoot: string; workspaceId: string }) => Promise<void>,
): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "luan-memory-write-"));
  setDataBaseDir(dir);
  try {
    const memoryRoot = join(
      getLuanDataRootDir(),
      "cli",
      "memories",
      "projects",
      WORKSPACE_ID,
      "memory",
    );
    await mkdir(memoryRoot, { recursive: true });
    await writeFile(join(memoryRoot, "MEMORY.md"), "# Project memory\n", "utf-8");
    await run({ memoryRoot, workspaceId: WORKSPACE_ID });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const ITEM_MARKDOWN = [
  "---",
  "name: release-checklist",
  "description: 发布检查清单",
  "metadata:",
  "  node_type: memory",
  "  type: project",
  "  originSessionId: session-abc",
  "---",
  "",
  "发布前先跑测试。",
  "",
].join("\n");

async function readItem(memoryRoot: string, fileName = "release-checklist.md"): Promise<string> {
  return readFile(join(memoryRoot, fileName), "utf-8");
}

test("目录列表带出 frontmatter 元数据：类型、描述、固定、忽略、原会话", async () => {
  await withMemoryDir(async ({ memoryRoot }) => {
    await writeFile(join(memoryRoot, "release-checklist.md"), ITEM_MARKDOWN, "utf-8");
    const service = createMemoryService();

    const catalog = await service.listProjectMemories();
    const files = catalog[0]?.files ?? [];
    const index = files.find((file) => file.name === "MEMORY.md");
    const item = files.find((file) => file.name === "release-checklist.md");

    assert.equal(index?.kind, "index");
    assert.equal(item?.description, "发布检查清单");
    assert.equal(item?.type, "project");
    assert.equal(item?.originSessionId, "session-abc");
    // 索引是派生文件：它没有、也不该有标记。
    assert.equal(index?.pinned, false);
    assert.equal(index?.ignored, false);
    assert.equal(item?.pinned, false);
    assert.equal(item?.ignored, false);
  });
});

test("编辑：覆盖内容后 updatedAt 前进，且目录里不残留临时文件", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "release-checklist.md"), ITEM_MARKDOWN, "utf-8");
    const service = createMemoryService();
    const before = await service.readProjectMemoryFile({
      workspaceId,
      fileName: "release-checklist.md",
    });

    const nextContent = ITEM_MARKDOWN.replace("发布前先跑测试。", "发布前先跑测试与类型检查。");
    const written = await service.writeProjectMemoryFile({
      workspaceId,
      fileName: "release-checklist.md",
      content: nextContent,
      expectedUpdatedAt: before.metadata ? before.updatedAt : undefined,
    });

    assert.equal(await readItem(memoryRoot), nextContent);
    assert.ok(written.updatedAt >= before.updatedAt, "写入后的 mtime 不应倒退");
    const entries = await readdir(memoryRoot);
    assert.deepEqual(
      entries.filter((entry) => entry.endsWith(".tmp")),
      [],
      "原子写入的临时文件必须被清理",
    );
  });
});

test("乐观并发：过期时间戳的写入必须真的不落盘", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "release-checklist.md"), ITEM_MARKDOWN, "utf-8");
    const service = createMemoryService();
    const stale = await service.readProjectMemoryFile({
      workspaceId,
      fileName: "release-checklist.md",
    });

    // 模拟抽取子代理在这之后写了同一个文件。
    const concurrent = ITEM_MARKDOWN.replace("发布前先跑测试。", "抽取子代理刚写的内容。");
    await writeFile(join(memoryRoot, "release-checklist.md"), concurrent, "utf-8");

    await assert.rejects(
      service.writeProjectMemoryFile({
        workspaceId,
        fileName: "release-checklist.md",
        content: ITEM_MARKDOWN,
        expectedUpdatedAt: stale.updatedAt,
      }),
      (error: unknown) =>
        (error as { code?: string }).code === PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE,
    );
    assert.equal(await readItem(memoryRoot), concurrent, "被拒绝的写入不能覆盖磁盘上的新内容");
  });
});

test("索引保护：写入、删除、标记都不能作用于 MEMORY.md", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    const service = createMemoryService();
    const indexContent = await readFile(join(memoryRoot, "MEMORY.md"), "utf-8");

    for (const attempt of [
      () =>
        service.writeProjectMemoryFile({
          workspaceId,
          fileName: "MEMORY.md",
          content: "# rewritten\n",
        }),
      () => service.deleteProjectMemoryFile({ workspaceId, fileName: "MEMORY.md" }),
      () => service.setProjectMemoryFlags({ workspaceId, fileName: "MEMORY.md", pinned: true }),
    ]) {
      await assert.rejects(
        attempt(),
        (error: unknown) =>
          (error as { code?: string }).code === PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE,
      );
    }
    assert.equal(await readFile(join(memoryRoot, "MEMORY.md"), "utf-8"), indexContent);
  });
});

test("删除：条目消失，目录列表随之更新", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "release-checklist.md"), ITEM_MARKDOWN, "utf-8");
    const service = createMemoryService();

    await service.deleteProjectMemoryFile({ workspaceId, fileName: "release-checklist.md" });

    const catalog = await service.listProjectMemories();
    assert.deepEqual(
      catalog[0]?.files.map((file) => file.name),
      ["MEMORY.md"],
    );
    await assert.rejects(readItem(memoryRoot), (error: unknown) =>
      Boolean((error as { code?: string }).code === "ENOENT"),
    );
  });
});

test("写侧同样拒绝路径穿越、非记忆文件名与大小写别名", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    const service = createMemoryService();
    for (const fileName of ["../escape.md", "notes.txt", "sub/dir.md", "RELEASE-CHECKLIST.MD"]) {
      await assert.rejects(
        service.writeProjectMemoryFile({ workspaceId, fileName, content: "x" }),
        /Invalid Project Memory path|does not match exactly/u,
        `应拒绝 ${fileName}`,
      );
    }
    await assert.rejects(
      service.writeProjectMemoryFile({
        workspaceId: "../outside",
        fileName: "note.md",
        content: "x",
      }),
      /Invalid Project Memory path/u,
    );
    const entries = await readdir(memoryRoot);
    assert.deepEqual(
      entries.filter((entry) => entry !== "MEMORY.md"),
      [],
    );
  });
});

test("固定与忽略：只改 frontmatter，正文与既有键一字不动；取消标记就删键", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "release-checklist.md"), ITEM_MARKDOWN, "utf-8");
    const service = createMemoryService();

    await service.setProjectMemoryFlags({
      workspaceId,
      fileName: "release-checklist.md",
      pinned: true,
    });
    const pinnedContent = await readItem(memoryRoot);
    assert.match(pinnedContent, /^\s*pinned: true$/mu);
    assert.match(pinnedContent, /name: release-checklist/u);
    assert.match(pinnedContent, /node_type: memory/u);
    assert.ok(pinnedContent.endsWith("发布前先跑测试。\n"), "正文必须原样保留");

    const afterPin = await service.listProjectMemories();
    assert.equal(
      afterPin[0]?.files.find((file) => file.name === "release-checklist.md")?.pinned,
      true,
    );

    await service.setProjectMemoryFlags({
      workspaceId,
      fileName: "release-checklist.md",
      ignored: true,
      pinned: false,
    });
    const ignoredContent = await readItem(memoryRoot);
    assert.doesNotMatch(ignoredContent, /pinned:/u, "取消固定应删掉键，而不是写 false");
    assert.match(ignoredContent, /^\s*ignored: true$/mu);

    const summary = (await service.listProjectMemories())[0]?.files.find(
      (file) => file.name === "release-checklist.md",
    );
    assert.equal(summary?.ignored, true);
    assert.equal(summary?.pinned, false);
  });
});

test("没有 frontmatter 的文件：补一个最小块，正文仍在", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    const body = "这是一条没有 frontmatter 的历史记忆。\n";
    await writeFile(join(memoryRoot, "legacy.md"), body, "utf-8");
    const service = createMemoryService();

    await service.setProjectMemoryFlags({ workspaceId, fileName: "legacy.md", ignored: true });

    const content = await readItem(memoryRoot, "legacy.md");
    assert.match(content, /^---\nmetadata:\n {2}ignored: true\n---\n\n/u);
    assert.ok(content.endsWith(body), "正文必须还在原位");
  });
});

test("标记没有变化时不写入：updatedAt 保持不变（避免无谓的溯源失真）", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "release-checklist.md"), ITEM_MARKDOWN, "utf-8");
    const service = createMemoryService();
    const before = await service.readProjectMemoryFile({
      workspaceId,
      fileName: "release-checklist.md",
    });

    const result = await service.setProjectMemoryFlags({
      workspaceId,
      fileName: "release-checklist.md",
      pinned: false,
    });

    assert.equal(result.updatedAt, before.updatedAt);
    assert.equal(await readItem(memoryRoot), ITEM_MARKDOWN);
  });
});

test("symlink 目标被拒绝（能建链接的平台才跑这条）", async (t) => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    const outside = join(memoryRoot, "..", "outside.md");
    await writeFile(outside, "外部内容\n", "utf-8");
    try {
      await symlink(outside, join(memoryRoot, "linked.md"));
    } catch {
      t.skip("当前环境不允许创建 symlink（Windows 需要开发者模式）");
      return;
    }

    const service = createMemoryService();
    await assert.rejects(
      service.writeProjectMemoryFile({ workspaceId, fileName: "linked.md", content: "x" }),
      /not a regular file/u,
    );
    assert.equal(await readFile(outside, "utf-8"), "外部内容\n", "外部文件不能被改写");
  });
});

test("编辑后元数据仍可读：写入内容里的标记会立刻反映在列表上", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "release-checklist.md"), ITEM_MARKDOWN, "utf-8");
    const service = createMemoryService();

    await service.writeProjectMemoryFile({
      workspaceId,
      fileName: "release-checklist.md",
      content: ITEM_MARKDOWN.replace("  type: project", "  type: feedback\n  pinned: true").replace(
        "发布前先跑测试。",
        "改成：提交前先跑测试。",
      ),
    });

    const summary = (await service.listProjectMemories())[0]?.files.find(
      (file) => file.name === "release-checklist.md",
    );
    const metadata: ProjectMemoryMetadata | undefined = summary;
    assert.equal(metadata?.type, "feedback");
    assert.equal(metadata?.pinned, true);
    assert.equal(metadata?.description, "发布检查清单");
  });
});
