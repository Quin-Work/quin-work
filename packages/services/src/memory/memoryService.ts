/* oxlint-disable eslint(max-lines) -- 记忆服务门面：用户/项目记忆、生命周期与合并导出同处一个契约实现，合并上游 v3.15.1 记忆接口后超过 400 行。 */
import type { Memory, MemoryConfig } from "@quin/shared";
import { lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  type IMemoryService,
  type ProjectMemoryFileSummary,
  type ProjectMemoryMetadata,
  type ProjectMemoryWorkspaceSummary,
  PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE,
} from "./memory.js";
import {
  createProjectMemoryFileExclusive,
  deleteProjectMemoryFileGuarded,
  isPlainDirectory,
  isProjectMemoryFileName,
  isProjectMemoryIndexFileName,
  prepareProjectMemoryImportTarget,
  PROJECT_MEMORY_DIRECTORY_NAME,
  readProjectMemoryHead,
  requireExactProjectMemoryFile,
  requirePlainDirectory,
  requireProjectMemoriesRoot,
  resolveProjectMemoryRoot,
  resolveProjectMemoryTarget,
  resolveWorkspaceLabel,
  writeProjectMemoryContentAtomic,
} from "./memoryFileAccess.js";
import {
  applyProjectMemoryFlags,
  applyProjectMemoryLifecycle,
  readProjectMemoryBody,
  readProjectMemoryMetadata,
} from "./memoryFrontmatter.js";
import { readProjectMemoryFileFromStableHandle } from "#src/memory/projectMemoryStableRead.js";

const NO_METADATA: ProjectMemoryMetadata = { pinned: false, ignored: false };

function isNotFoundError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function compareProjectMemoryFiles(
  left: ProjectMemoryFileSummary,
  right: ProjectMemoryFileSummary,
): number {
  if (left.kind !== right.kind) {
    return left.kind === "index" ? -1 : 1;
  }
  return left.name.localeCompare(right.name, "en");
}

function resolveUserHomeDir(): string {
  const envHome = process.env.HOME?.trim() || process.env.USERPROFILE?.trim();
  return envHome && envHome.length > 0 ? envHome : homedir();
}

function getUserMemoryDir(): string {
  return join(resolveUserHomeDir(), ".claude", "memory");
}

/**
 * 获取 agent 对应的 memory 文件名
 */
function getMemoryFileName(_agentId: string): string {
  // 目前只支持 MEMORY.md，后续可以根据 agent 类型扩展
  return "MEMORY.md";
}

/**
 * 创建 Memory 服务实例
 */
export function createMemoryService(): IMemoryService {
  async function loadMemory(params: {
    workspacePath: string;
    agentId: string;
  }): Promise<{ memory: Memory | null }> {
    const { agentId } = params;

    try {
      const fileName = getMemoryFileName(agentId);
      const memoryDir = getUserMemoryDir();

      // 直接从用户级 ~/.claude/memory 目录读取
      const filePath = join(memoryDir, fileName);
      try {
        const content = await readFile(filePath, "utf-8");
        return {
          memory: {
            content: content || "",
            enabled: true,
          },
        };
      } catch {
        // 文件不存在，返回 null
        return { memory: null };
      }
    } catch (error) {
      console.error("Failed to load memory:", error);
      return { memory: null };
    }
  }

  async function saveMemory(params: {
    workspacePath: string;
    agentId: string;
    config: MemoryConfig;
  }): Promise<void> {
    const { agentId, config } = params;

    try {
      // 直接保存到用户级 ~/.claude/memory 目录
      const memoryDir = getUserMemoryDir();
      await mkdir(memoryDir, { recursive: true });

      const fileName = getMemoryFileName(agentId);
      const filePath = join(memoryDir, fileName);
      await writeFile(filePath, config.content, "utf-8");
    } catch (error) {
      console.error("Failed to save memory:", error);
      throw error;
    }
  }

  async function clearMemory(params: {
    workspacePath: string;
    agentId: string;
  }): Promise<void> {
    const { agentId } = params;

    try {
      const fileName = getMemoryFileName(agentId);
      const memoryDir = getUserMemoryDir();
      const filePath = join(memoryDir, fileName);

      try {
        await writeFile(filePath, "", "utf-8");
      } catch {
        // 文件不存在，忽略错误
      }
    } catch (error) {
      console.error("Failed to clear memory:", error);
      throw error;
    }
  }

  async function getUserMemoryDirectory(): Promise<{ path: string }> {
    const memoryDir = getUserMemoryDir();
    try {
      await mkdir(memoryDir, { recursive: true });
    } catch {
      // 目录已存在
    }
    return { path: memoryDir };
  }

  async function listProjectMemories(): Promise<
    ProjectMemoryWorkspaceSummary[]
  > {
    let projectsRoot: string;
    let projectEntries;
    try {
      projectsRoot = await requireProjectMemoriesRoot();
      projectEntries = await readdir(projectsRoot, { withFileTypes: true });
    } catch (error) {
      if (isNotFoundError(error)) {
        return [];
      }
      throw error;
    }

    const workspaces: ProjectMemoryWorkspaceSummary[] = [];
    for (const projectEntry of projectEntries) {
      if (!projectEntry.isDirectory() || projectEntry.isSymbolicLink()) {
        continue;
      }

      const workspaceId = projectEntry.name;
      const workspaceRoot = join(projectsRoot, workspaceId);
      const memoryRoot = join(workspaceRoot, PROJECT_MEMORY_DIRECTORY_NAME);
      if (
        !(await isPlainDirectory(workspaceRoot)) ||
        !(await isPlainDirectory(memoryRoot))
      ) {
        continue;
      }

      let memoryEntries;
      try {
        memoryEntries = await readdir(memoryRoot, { withFileTypes: true });
      } catch (error) {
        // 目录检查后 Memory Agent 仍可能删除目录；catalog 快照只跳过已消失的 workspace。
        if (isNotFoundError(error)) {
          continue;
        }
        throw error;
      }
      const files: ProjectMemoryFileSummary[] = [];
      for (const memoryEntry of memoryEntries) {
        if (
          !memoryEntry.isFile() ||
          memoryEntry.isSymbolicLink() ||
          !isProjectMemoryFileName(memoryEntry.name)
        ) {
          continue;
        }

        const filePath = join(memoryRoot, memoryEntry.name);
        let fileMetadata;
        try {
          fileMetadata = await lstat(filePath);
        } catch (error) {
          // readdir 后事实文件可能被并发删除；它不再属于本次只读快照。
          if (isNotFoundError(error)) {
            continue;
          }
          throw error;
        }
        if (!fileMetadata.isFile() || fileMetadata.isSymbolicLink()) {
          continue;
        }
        files.push({
          ...(await readSummaryMetadata(filePath, memoryEntry.name)),
          name: memoryEntry.name,
          path: filePath,
          kind: isProjectMemoryIndexFileName(memoryEntry.name) ? "index" : "item",
          size: fileMetadata.size,
          updatedAt: fileMetadata.mtimeMs,
        });
      }

      if (files.length === 0) {
        continue;
      }

      files.sort(compareProjectMemoryFiles);
      workspaces.push({
        id: workspaceId,
        label: resolveWorkspaceLabel(workspaceId),
        updatedAt: Math.max(...files.map((file) => file.updatedAt)),
        files,
      });
    }

    workspaces.sort(
      (left, right) =>
        right.updatedAt - left.updatedAt ||
        left.id.localeCompare(right.id, "en"),
    );
    return workspaces;
  }

  async function readProjectMemoryFile(params: {
    workspaceId: string;
    fileName: string;
  }): Promise<{ content: string; updatedAt: number; metadata: ProjectMemoryMetadata }> {
    const target = await resolveProjectMemoryTarget(params);
    const file = await readProjectMemoryFileFromStableHandle({
      fileName: params.fileName,
      filePath: target.filePath,
      validatePath: async () => {
        await requireProjectMemoriesRoot();
        await requirePlainDirectory(target.workspaceRoot);
        await requirePlainDirectory(target.memoryRoot);
        await requireExactProjectMemoryFile(target.memoryRoot, params.fileName);
      },
    });
    return { ...file, metadata: readProjectMemoryMetadata(file.content) };
  }

  async function writeProjectMemoryFile(params: {
    workspaceId: string;
    fileName: string;
    content: string;
    expectedUpdatedAt?: number;
  }): Promise<{ updatedAt: number }> {
    const target = await resolveProjectMemoryTarget(params);
    assertWritableMemoryFileName(params.fileName);
    return writeProjectMemoryContentAtomic({
      target,
      content: params.content,
      ...(params.expectedUpdatedAt === undefined
        ? {}
        : { expectedUpdatedAt: params.expectedUpdatedAt }),
    });
  }

  /**
   * 导入新建记忆条目：允许自动创建记忆目录，但文件必须不存在（`wx` 独占创建）。
   * 目标已存在时抛出 `PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE`，绝不覆盖既有内容。
   */
  async function importProjectMemoryFile(params: {
    workspaceId: string;
    fileName: string;
    content: string;
  }): Promise<{ created: true; updatedAt: number }> {
    const target = await prepareProjectMemoryImportTarget({
      workspaceId: params.workspaceId,
      fileName: params.fileName,
    });
    return createProjectMemoryFileExclusive({
      target,
      fileName: params.fileName,
      content: params.content,
    });
  }

  async function deleteProjectMemoryFile(params: {
    workspaceId: string;
    fileName: string;
  }): Promise<void> {
    // 索引保护在 access 层判断（删除是唯一需要它的入口）；写入侧另有同名判断。
    const target = await resolveProjectMemoryTarget(params);
    await deleteProjectMemoryFileGuarded({ target, fileName: params.fileName });
  }

  async function setProjectMemoryFlags(params: {
    workspaceId: string;
    fileName: string;
    pinned?: boolean;
    ignored?: boolean;
  }): Promise<{ updatedAt: number }> {
    const target = await resolveProjectMemoryTarget(params);
    assertWritableMemoryFileName(params.fileName);
    const current = await readProjectMemoryFileFromStableHandle({
      fileName: params.fileName,
      filePath: target.filePath,
      validatePath: async () => {
        await requireExactProjectMemoryFile(target.memoryRoot, params.fileName);
      },
    });
    const nextContent = applyProjectMemoryFlags(current.content, {
      ...(params.pinned === undefined ? {} : { pinned: params.pinned }),
      ...(params.ignored === undefined ? {} : { ignored: params.ignored }),
    });
    if (nextContent === current.content) {
      // 标记没变化就不写：无谓的 mtime 变化会让"这条记忆刚被改过"的排序与溯源失真。
      return { updatedAt: current.updatedAt };
    }
    return writeProjectMemoryContentAtomic({
      target,
      content: nextContent,
      expectedUpdatedAt: current.updatedAt,
    });
  }

  /**
   * 与 {@link setProjectMemoryFlags} 同一套读写路径（稳定句柄读 + 原子写 + mtime 乐观并发），
   * 差别只在写入的字段类型。刻意不做成同一个方法：flags 是布尔开关，生命周期是数字/时间，
   * 混在一起会让"传 null 是清空还是没改"变得含糊。
   */
  async function setProjectMemoryLifecycle(params: {
    workspaceId: string;
    fileName: string;
    confidence?: number | null;
    expiresAt?: string | null;
    invalidated?: boolean;
  }): Promise<{ updatedAt: number }> {
    const target = await resolveProjectMemoryTarget(params);
    assertWritableMemoryFileName(params.fileName);
    const current = await readProjectMemoryFileFromStableHandle({
      fileName: params.fileName,
      filePath: target.filePath,
      validatePath: async () => {
        await requireExactProjectMemoryFile(target.memoryRoot, params.fileName);
      },
    });
    const nextContent = applyProjectMemoryLifecycle(current.content, {
      ...(params.confidence === undefined ? {} : { confidence: params.confidence }),
      ...(params.expiresAt === undefined ? {} : { expiresAt: params.expiresAt }),
      ...(params.invalidated === undefined ? {} : { invalidated: params.invalidated }),
    });
    if (nextContent === current.content) {
      // 没有任何变化就不写：无谓的 mtime 变化会让排序与溯源失真（与 flags 同理）。
      return { updatedAt: current.updatedAt };
    }
    return writeProjectMemoryContentAtomic({
      target,
      content: nextContent,
      expectedUpdatedAt: current.updatedAt,
    });
  }

  async function exportProjectMemories(params: {
    workspaceId: string;
  }): Promise<{ fileName: string; content: string; entryCount: number }> {
    const memoryRoot = (await resolveProjectMemoryRoot(params.workspaceId)).memoryRoot;
    const entries = await listMemoryEntryFiles(memoryRoot);
    const sections: string[] = [];
    for (const fileName of entries) {
      const filePath = join(memoryRoot, fileName);
      try {
        const content = await readFile(filePath, "utf8");
        sections.push(`## ${fileName}\n\n${content.trim()}`);
      } catch (error) {
        // 单个文件读不到不该让整份导出失败：用户要的是"能带走的尽量多"，
        // 而不是"有一个读不到就什么都没有"。位置在正文里如实留白。
        if (isNotFoundError(error)) continue;
        sections.push(`## ${fileName}\n\n（读取失败：${String(error)}）`);
      }
    }

    const header = [
      "# Quin Work project memory export",
      "",
      `- workspace: ${params.workspaceId}`,
      `- entries: ${sections.length}`,
      `- exportedAt: ${new Date().toISOString()}`,
      "",
      "---",
      "",
    ].join("\n");

    return {
      content: sections.length === 0 ? header : `${header}${sections.join("\n\n---\n\n")}\n`,
      entryCount: sections.length,
      // 文件名带上工作区标签，避免用户把两个工作区的导出覆盖成同一份。
      fileName: `quin-memory-${resolveWorkspaceLabel(params.workspaceId)}-${new Date()
        .toISOString()
        .slice(0, 10)}.md`,
    };
  }

  async function clearProjectMemories(params: {
    workspaceId: string;
  }): Promise<{ deletedCount: number }> {
    const memoryRoot = (await resolveProjectMemoryRoot(params.workspaceId)).memoryRoot;
    const entries = await listMemoryEntryFiles(memoryRoot);
    let deletedCount = 0;
    for (const fileName of entries) {
      try {
        // 逐个走带守卫的删除：它在删之前重新解析并校验一次目标文件，
        // 所以目录列举与真正删除之间被人塞进来的东西不会被顺手删掉。
        const target = await resolveProjectMemoryTarget({
          fileName,
          workspaceId: params.workspaceId,
        });
        await deleteProjectMemoryFileGuarded({ target, fileName });
        deletedCount += 1;
      } catch (error) {
        // 已经不在（并发删除）就跳过；其它错误必须冒泡——"清空"是破坏性操作，
        // 静默跳过会让用户以为清干净了，而实际还留着。
        if (isNotFoundError(error)) continue;
        throw error;
      }
    }
    return { deletedCount };
  }

  async function mergeProjectMemories(params: {
    workspaceId: string;
    targetFileName: string;
    sourceFileName: string;
    expectedTargetUpdatedAt?: number;
  }): Promise<{ updatedAt: number; mergedChars: number }> {
    // 自己并到自己会先追加再删除，把自己删掉；索引不是条目。两条都在门口挡住。
    if (params.targetFileName === params.sourceFileName) {
      throw new Error("Cannot merge a Project Memory file into itself");
    }
    assertWritableMemoryFileName(params.targetFileName);
    assertWritableMemoryFileName(params.sourceFileName);

    const sourceTarget = await resolveProjectMemoryTarget({
      fileName: params.sourceFileName,
      workspaceId: params.workspaceId,
    });
    const source = await readProjectMemoryFileFromStableHandle({
      fileName: params.sourceFileName,
      filePath: sourceTarget.filePath,
      validatePath: async () => {
        await requireExactProjectMemoryFile(sourceTarget.memoryRoot, params.sourceFileName);
      },
    });

    const targetTarget = await resolveProjectMemoryTarget({
      fileName: params.targetFileName,
      workspaceId: params.workspaceId,
    });
    const target = await readProjectMemoryFileFromStableHandle({
      fileName: params.targetFileName,
      filePath: targetTarget.filePath,
      validatePath: async () => {
        await requireExactProjectMemoryFile(targetTarget.memoryRoot, params.targetFileName);
      },
    });

    const mergedBody = [
      target.content.trimEnd(),
      "",
      // 来源标注用 HTML 注释：记忆是长期留存物，正文里要能看出这段是谁带来的，
      // 但注释不该出现在 Markdown 渲染结果里。
      `<!-- merged from ${params.sourceFileName} -->`,
      "",
      // 只取正文：来源的 frontmatter 不能进目标（否则文件中间会多出第二个 --- 块）。
      readProjectMemoryBody(source.content).trim(),
      "",
    ].join("\n");

    // 先写目标：写成功才删来源。反序会让"写失败"变成一次单向的数据丢失。
    const written = await writeProjectMemoryContentAtomic({
      target: targetTarget,
      content: mergedBody,
      ...(params.expectedTargetUpdatedAt === undefined
        ? {}
        : { expectedUpdatedAt: params.expectedTargetUpdatedAt }),
    });

    await deleteProjectMemoryFileGuarded({
      target: sourceTarget,
      fileName: params.sourceFileName,
    });

    return { mergedChars: source.content.length, updatedAt: written.updatedAt };
  }

  return {
    loadMemory,
    saveMemory,
    clearMemory,
    getUserMemoryDirectory,
    listProjectMemories,
    readProjectMemoryFile,
    writeProjectMemoryFile,
    importProjectMemoryFile,
    deleteProjectMemoryFile,
    setProjectMemoryFlags,
    setProjectMemoryLifecycle,
    exportProjectMemories,
    clearProjectMemories,
    mergeProjectMemories,
  };
}

/** 目录里真正算"记忆条目"的文件名（排除索引与写保护外的杂项）。 */
async function listMemoryEntryFiles(memoryRoot: string): Promise<string[]> {
  let dirents;
  try {
    dirents = await readdir(memoryRoot, { withFileTypes: true });
  } catch (error) {
    // 目录不存在 = 还没有任何记忆：空结果是对的，不是错误。
    if (isNotFoundError(error)) return [];
    throw error;
  }
  return (
    dirents
      .filter((dirent) => dirent.isFile() && !dirent.isSymbolicLink())
      .map((dirent) => dirent.name)
      // `isProjectMemoryFileName` 把索引也算"记忆文件"（它确实是，只是不是条目），
      // 所以这里必须再排一次索引，否则导出包会混进派生索引、清空还会去删它。
      .filter(
        (fileName) => isProjectMemoryFileName(fileName) && !isProjectMemoryIndexFileName(fileName),
      )
      .sort()
  );
}

/** 目录列表按需读文件开头：索引是派生文件，没有 metadata，不值得为它多读一次磁盘。 */
async function readSummaryMetadata(
  filePath: string,
  fileName: string,
): Promise<ProjectMemoryMetadata> {
  if (isProjectMemoryIndexFileName(fileName)) {
    return NO_METADATA;
  }
  try {
    return readProjectMemoryMetadata((await readProjectMemoryHead(filePath)).content);
  } catch {
    // 单个文件读失败（并发删除、权限）不该让整份目录列表失败；它这次只是没有标记。
    return NO_METADATA;
  }
}

function assertWritableMemoryFileName(fileName: string): void {
  if (isProjectMemoryIndexFileName(fileName)) {
    throw Object.assign(
      new Error("MEMORY.md is maintained by the memory extractor and cannot be edited here"),
      { code: PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE },
    );
  }
}
