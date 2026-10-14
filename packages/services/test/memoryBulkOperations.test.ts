import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createMemoryService } from "../src/memory/memoryService.js";
import { getLuanDataRootDir, setDataBaseDir } from "../src/paths.js";

/**
 * 记忆的**一键导出 / 一键清空**（FR-18 验收：「一键导出/清空可用」）。
 *
 * 两条边界最要紧：
 * 1. **导出物是给人读的**：正文进包、frontmatter 与文件名只作标题，索引 `MEMORY.md` 不进——
 *    它是抽取器生成的派生视图，不是记忆本身；
 * 2. **清空不碰索引**：删条目后索引留给抽取器重算，而**查看器本来就容忍"索引里列的文件已不在"**。
 *    若这里顺手重写索引，就多出第二个写者。
 */

const WORKSPACE_ID = "demo-0123456789abcdef";

async function withMemoryDir(
  run: (paths: { memoryRoot: string; workspaceId: string }) => Promise<void>,
): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "luan-memory-export-"));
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
    await writeFile(join(memoryRoot, "MEMORY.md"), "# Project memory index\n", "utf-8");
    await run({ memoryRoot, workspaceId: WORKSPACE_ID });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function entry(name: string, body: string): string {
  return ["---", `name: ${name}`, "metadata:", "  type: project", "---", "", body].join("\n");
}

test("导出：条目正文进包，且不含索引文件的内容", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "release.md"), entry("release", "发布时先跑 lint。"), "utf-8");
    await writeFile(join(memoryRoot, "deploy.md"), entry("deploy", "部署走灰度。"), "utf-8");

    const result = await createMemoryService().exportProjectMemories({ workspaceId });

    assert.equal(result.entryCount, 2);
    assert.equal(result.content.includes("发布时先跑 lint。"), true);
    assert.equal(result.content.includes("部署走灰度。"), true);
    // 索引是派生视图：它的内容不该混进"我的记忆"里。
    assert.equal(result.content.includes("Project memory index"), false);
    // 每个条目有自己的小标题（用文件名，便于对照磁盘）。
    assert.equal(result.content.includes("## release.md"), true);
    assert.equal(result.content.includes("## deploy.md"), true);
  });
});

test("导出：没有条目时也给一份可读的空包（不是空串）", async () => {
  await withMemoryDir(async ({ workspaceId }) => {
    const result = await createMemoryService().exportProjectMemories({ workspaceId });
    assert.equal(result.entryCount, 0);
    // 空包也要能看出"这是导出、导的是什么、什么时候导的"。
    assert.equal(result.content.includes("entries: 0"), true);
    assert.equal(result.content.length > 0, true);
  });
});

test("导出：文件名带工作区标签与日期（两个工作区的导出不会互相覆盖）", async () => {
  await withMemoryDir(async ({ workspaceId }) => {
    const result = await createMemoryService().exportProjectMemories({ workspaceId });
    assert.match(result.fileName, /^luan-memory-.+-\d{4}-\d{2}-\d{2}\.md$/u);
    // 标签取自 workspaceId 的 slug 部分（去掉 16 位哈希后缀）。
    assert.equal(result.fileName.startsWith("luan-memory-demo-"), true);
  });
});

test("清空：删掉全部条目并返回真实条数，索引原样保留", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "a.md"), entry("a", "甲"), "utf-8");
    await writeFile(join(memoryRoot, "b.md"), entry("b", "乙"), "utf-8");

    const result = await createMemoryService().clearProjectMemories({ workspaceId });
    assert.equal(result.deletedCount, 2);

    const remaining = await readdir(memoryRoot);
    assert.deepEqual(remaining.sort(), ["MEMORY.md"]);
    // 索引没被动过（第二个写者会与抽取器打架）。
    assert.equal(
      await readFile(join(memoryRoot, "MEMORY.md"), "utf-8"),
      "# Project memory index\n",
    );
  });
});

test("清空：本来就没有条目时返回 0（与「清空成功」要能分开）", async () => {
  await withMemoryDir(async ({ workspaceId }) => {
    const result = await createMemoryService().clearProjectMemories({ workspaceId });
    assert.equal(result.deletedCount, 0);
  });
});

test("导出→清空→再导出：第二次是空包（清空确实生效，不是只回了个数字）", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "only.md"), entry("only", "唯一一条"), "utf-8");
    const service = createMemoryService();

    assert.equal((await service.exportProjectMemories({ workspaceId })).entryCount, 1);
    await service.clearProjectMemories({ workspaceId });
    const after = await service.exportProjectMemories({ workspaceId });

    assert.equal(after.entryCount, 0);
    assert.equal(after.content.includes("唯一一条"), false);
  });
});

test("导出包可往返：二次导出内容稳定（同一份记忆不会每次导出都不一样）", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "x.md"), entry("x", "稳定"), "utf-8");
    const service = createMemoryService();
    const first = await service.exportProjectMemories({ workspaceId });
    const second = await service.exportProjectMemories({ workspaceId });
    // exportedAt 会变，所以只比较条目段落部分。
    const body = (content: string) => content.split("---\n\n").slice(1).join("---\n\n");
    assert.equal(body(first.content), body(second.content));
  });
});

test("非法工作区 id 被拒（目录级操作不能绕过路径白名单）", async () => {
  await withMemoryDir(async ({ workspaceId }) => {
    const service = createMemoryService();
    for (const bad of ["../escape", "a/b", ""]) {
      await assert.rejects(async () => service.exportProjectMemories({ workspaceId: bad }));
    }
    // 合法的那个仍然可用（证明上面的失败不是因为方法本身不可用）。
    await assert.doesNotReject(async () => service.exportProjectMemories({ workspaceId }));
  });
});

/**
 * 记忆的**合并**（FR-18.M4，语义见 `src/memory/SPEC.md`）。
 *
 * spec 里那五条不变量逐条对应一个用例——尤其是"先写后删"与"失败不得留下半合并状态"，
 * 它们不是实现细节，而是"数据会不会丢"的分界。
 */
test("合并：目标保留身份，来源正文与标注进目标，来源被删除", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "target.md"), entry("target", "目标是这条。"), "utf-8");
    await writeFile(join(memoryRoot, "source.md"), entry("source", "来源的正文。"), "utf-8");

    const result = await createMemoryService().mergeProjectMemories({
      sourceFileName: "source.md",
      targetFileName: "target.md",
      workspaceId,
    });

    const merged = await readFile(join(memoryRoot, "target.md"), "utf-8");
    assert.equal(merged.includes("目标是这条。"), true);
    assert.equal(merged.includes("来源的正文。"), true);
    assert.equal(merged.includes("<!-- merged from source.md -->"), true);
    // 目标的身份没被改（name 仍是 target）。
    assert.equal(merged.includes("name: target"), true);
    assert.equal(merged.includes("name: source"), false);
    // 来源没了。
    assert.deepEqual((await readdir(memoryRoot)).sort(), ["MEMORY.md", "target.md"]);
    assert.equal(result.mergedChars > 0, true);
  });
});

test("合并：来源不存在时报错，且目标一字未改（不得留下半合并状态）", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "target.md"), entry("target", "原文。"), "utf-8");
    const before = await readFile(join(memoryRoot, "target.md"), "utf-8");

    await assert.rejects(async () =>
      createMemoryService().mergeProjectMemories({
        sourceFileName: "missing.md",
        targetFileName: "target.md",
        workspaceId,
      }),
    );
    assert.equal(await readFile(join(memoryRoot, "target.md"), "utf-8"), before);
  });
});

test("合并：目标不存在时报错，且来源还在（先写后删的体现）", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "source.md"), entry("source", "来源。"), "utf-8");

    await assert.rejects(async () =>
      createMemoryService().mergeProjectMemories({
        sourceFileName: "source.md",
        targetFileName: "missing.md",
        workspaceId,
      }),
    );
    // 来源没被删掉——反序实现会在这里丢掉一条记忆。
    assert.deepEqual((await readdir(memoryRoot)).sort(), ["MEMORY.md", "source.md"]);
  });
});

test("合并：目标被外部改动时乐观并发拒绝，来源不被删除", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "target.md"), entry("target", "目标。"), "utf-8");
    await writeFile(join(memoryRoot, "source.md"), entry("source", "来源。"), "utf-8");

    await assert.rejects(async () =>
      createMemoryService().mergeProjectMemories({
        // 一个不可能匹配的时间戳：模拟"我读到之后别人又写了"。
        expectedTargetUpdatedAt: 1,
        sourceFileName: "source.md",
        targetFileName: "target.md",
        workspaceId,
      }),
    );
    assert.deepEqual((await readdir(memoryRoot)).sort(), ["MEMORY.md", "source.md", "target.md"]);
  });
});

test("合并：不允许并到自己，也不允许把索引当目标", async () => {
  await withMemoryDir(async ({ memoryRoot, workspaceId }) => {
    await writeFile(join(memoryRoot, "self.md"), entry("self", "自己。"), "utf-8");
    const service = createMemoryService();

    await assert.rejects(async () =>
      service.mergeProjectMemories({
        sourceFileName: "self.md",
        targetFileName: "self.md",
        workspaceId,
      }),
    );
    await assert.rejects(async () =>
      service.mergeProjectMemories({
        sourceFileName: "self.md",
        targetFileName: "MEMORY.md",
        workspaceId,
      }),
    );
    // 两次拒绝之后内容都还在（拒绝要是"什么都没发生"）。
    assert.deepEqual((await readdir(memoryRoot)).sort(), ["MEMORY.md", "self.md"]);
  });
});
