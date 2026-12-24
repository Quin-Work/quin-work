import { mkdir, mkdtemp, readFile, readdir, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE,
  PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE,
} from "../src/memory/memory.js";
import { createMemoryService } from "../src/memory/memoryService.js";
import { getQuinDataRootDir, setDataBaseDir } from "../src/paths.js";

/**
 * 外部导入「独占新建项目记忆」的服务入口（Task 6 复核 Critical 修复）。
 *
 * 守三条性质：
 * 1. 目标 workspace 还没有记忆目录时能自动创建并落盘原样内容（导入需要能**新建**文件）；
 * 2. 同名已存在时必须拒绝且不覆盖既有内容（`wx` 独占语义）；
 * 3. 索引 `MEMORY.md`、非法路径段与符号链接目录都必须被拒绝。
 */

const WORKSPACE_ID = "demo-0123456789abcdef";

const IMPORT_CONTENT = [
  "---",
  "name: imported-fact",
  "metadata:",
  "  type: project",
  "---",
  "",
  "导入的项目记忆正文。",
  "",
].join("\n");

let tempDir: string;

beforeEach(async () => {
  tempDir = await mkdtemp(join(tmpdir(), "quin-memory-import-"));
  setDataBaseDir(tempDir);
});

afterEach(async () => {
  setDataBaseDir(null);
  await rm(tempDir, { recursive: true, force: true });
});

function memoryRootPath(workspaceId: string = WORKSPACE_ID): string {
  return join(getQuinDataRootDir(), "cli", "memories", "projects", workspaceId, "memory");
}

describe("importProjectMemoryFile 独占新建项目记忆", () => {
  it("首次导入：自动创建 workspace 记忆目录，写入原样内容并可读回", async () => {
    const service = createMemoryService();

    const result = await service.importProjectMemoryFile({
      workspaceId: WORKSPACE_ID,
      fileName: "imported-fact.md",
      content: IMPORT_CONTENT,
    });

    expect(result.created).toBe(true);
    expect(result.updatedAt).toBeGreaterThan(0);
    expect(await readFile(join(memoryRootPath(), "imported-fact.md"), "utf-8")).toBe(
      IMPORT_CONTENT,
    );
    const readBack = await service.readProjectMemoryFile({
      workspaceId: WORKSPACE_ID,
      fileName: "imported-fact.md",
    });
    expect(readBack.content).toBe(IMPORT_CONTENT);
  });

  it("重复导入同名文件：抛出已存在错误且不覆盖原内容", async () => {
    const service = createMemoryService();
    await service.importProjectMemoryFile({
      workspaceId: WORKSPACE_ID,
      fileName: "imported-fact.md",
      content: IMPORT_CONTENT,
    });

    await expect(
      service.importProjectMemoryFile({
        workspaceId: WORKSPACE_ID,
        fileName: "imported-fact.md",
        content: "覆盖写的新内容",
      }),
    ).rejects.toMatchObject({ code: PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE });
    expect(await readFile(join(memoryRootPath(), "imported-fact.md"), "utf-8")).toBe(
      IMPORT_CONTENT,
    );
  });

  it("拒绝导入 MEMORY.md、非法路径段，且不为被拒请求创建目录", async () => {
    const service = createMemoryService();

    await expect(
      service.importProjectMemoryFile({
        workspaceId: WORKSPACE_ID,
        fileName: "MEMORY.md",
        content: "# rewritten\n",
      }),
    ).rejects.toMatchObject({ code: PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE });

    for (const fileName of ["../escape.md", "notes.txt", "sub/dir.md", "RELEASE.MD"]) {
      await expect(
        service.importProjectMemoryFile({ workspaceId: WORKSPACE_ID, fileName, content: "x" }),
        `应拒绝 ${fileName}`,
      ).rejects.toThrow(/Invalid Project Memory path/u);
    }
    await expect(
      service.importProjectMemoryFile({
        workspaceId: "../outside",
        fileName: "note.md",
        content: "x",
      }),
    ).rejects.toThrow(/Invalid Project Memory path/u);

    const projectsRoot = join(getQuinDataRootDir(), "cli", "memories", "projects");
    await expect(readdir(projectsRoot)).rejects.toThrow();
  });

  it("workspace 目录是符号链接时拒绝导入，且不往链接外写文件", async () => {
    const outside = await mkdtemp(join(tmpdir(), "quin-memory-outside-"));
    try {
      const projectsRoot = join(getQuinDataRootDir(), "cli", "memories", "projects");
      await mkdir(projectsRoot, { recursive: true });
      try {
        await symlink(outside, join(projectsRoot, WORKSPACE_ID), "dir");
      } catch {
        // 当前环境不允许创建符号链接（Windows 需要开发者模式）：这条守卫交给支持的平台验证。
        return;
      }

      const service = createMemoryService();
      await expect(
        service.importProjectMemoryFile({
          workspaceId: WORKSPACE_ID,
          fileName: "linked.md",
          content: "x",
        }),
      ).rejects.toThrow(/not a regular directory/u);
      expect(await readdir(outside)).toEqual([]);
    } finally {
      await rm(outside, { recursive: true, force: true });
    }
  });
});
