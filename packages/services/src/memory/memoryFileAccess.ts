import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { lstat, mkdir, open, readdir, realpath, rename, unlink } from "node:fs/promises";
import { basename, isAbsolute, join, relative, sep } from "node:path";
import {
  PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE,
  PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE,
  PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE,
  PROJECT_MEMORY_WRITE_FAILED_ERROR_CODE,
} from "./memory.js";
import { getQuinDataRootDir } from "#src/paths.js";

/**
 * Project Memory 的**带守卫的磁盘访问**（FR-18.M4 写入侧）。
 *
 * 读侧原来的守卫全在这里，写侧新增的三条都必须复用同一套判断，否则"读被限制在记忆目录内、
 * 写却能跟出去"这种不对称会立刻变成任意文件覆盖：
 *
 * 1. **路径段白名单**：`workspaceId` / `fileName` 必须是单个路径段，且文件名必须匹配记忆文件形态；
 * 2. **不用 `stat`，只用 `lstat`**：symlink 一律拒绝（`requireExactProjectMemoryFile` 还会顺带
 *    拆掉大小写不敏感文件系统上的"别名命中"）；
 * 3. **realpath 包含性**：写完 / 删前再确认目标的真实路径仍在本地数据目录内，
 *    这是防"检查后、操作前被换成链接"的最后一道。
 */

export const PROJECT_MEMORY_INDEX_FILE_NAME = "MEMORY.md";
export const PROJECT_MEMORY_DIRECTORY_NAME = "memory";

const PROJECT_KEY_SUFFIX_PATTERN = /^(.*)-[a-f0-9]{16}$/i;
/** frontmatter 一定在文件开头；16 KiB 足够放下它，也避免把整篇正文读进目录列表。 */
const PROJECT_MEMORY_HEAD_MAX_BYTES = 16 * 1024;

export interface ProjectMemoryTarget {
  projectsRoot: string;
  workspaceRoot: string;
  memoryRoot: string;
  filePath: string;
}

function isNotFoundError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

function isAlreadyExistsError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "EEXIST";
}

export function getProjectMemoriesRoot(): string {
  return join(getQuinDataRootDir(), "cli", "memories", "projects");
}

export function isValidPathSegment(value: string): boolean {
  return (
    value.length > 0 &&
    value !== "." &&
    value !== ".." &&
    basename(value) === value &&
    !value.includes("/") &&
    !value.includes("\\")
  );
}

export function isProjectMemoryFileName(fileName: string): boolean {
  return (
    fileName === PROJECT_MEMORY_INDEX_FILE_NAME ||
    (fileName.endsWith(".md") && fileName !== PROJECT_MEMORY_INDEX_FILE_NAME)
  );
}

export function isProjectMemoryIndexFileName(fileName: string): boolean {
  return fileName === PROJECT_MEMORY_INDEX_FILE_NAME;
}

export function resolveWorkspaceLabel(workspaceId: string): string {
  const slug = PROJECT_KEY_SUFFIX_PATTERN.exec(workspaceId)?.[1];
  return slug?.trim() || workspaceId;
}

export async function isPlainDirectory(path: string): Promise<boolean> {
  try {
    const metadata = await lstat(path);
    return metadata.isDirectory() && !metadata.isSymbolicLink();
  } catch (error) {
    if (isNotFoundError(error)) {
      return false;
    }
    throw error;
  }
}

export async function requirePlainDirectory(path: string): Promise<void> {
  const metadata = await lstat(path);
  if (!metadata.isDirectory() || metadata.isSymbolicLink()) {
    throw new Error(`Project Memory directory is not a regular directory: ${path}`);
  }
}

export async function requireProjectMemoriesRoot(): Promise<string> {
  const projectsRoot = getProjectMemoriesRoot();
  // 只校验 workspace 子目录时，projectsRoot symlink 会让 list/read 跟随到本地数据目录外。
  await requirePlainDirectory(projectsRoot);
  return projectsRoot;
}

export async function requireExactProjectMemoryFile(
  memoryRoot: string,
  fileName: string,
): Promise<string> {
  const memoryEntries = await readdir(memoryRoot, { withFileTypes: true });
  const fileEntry = memoryEntries.find((entry) => entry.name === fileName);
  const requestedFilePath = join(memoryRoot, fileName);
  if (!fileEntry) {
    // 文件确实不存在时继续透传原始 ENOENT；只有大小写别名能命中时才拒绝读取。
    await lstat(requestedFilePath);
    throw new Error(`Project Memory file name does not match exactly: ${fileName}`);
  }
  if (!fileEntry.isFile() || fileEntry.isSymbolicLink()) {
    throw new Error(`Project Memory file is not a regular file: ${fileName}`);
  }
  return requestedFilePath;
}

export async function assertContainedProjectMemoryPath(
  projectsRoot: string,
  targetPath: string,
): Promise<void> {
  const projectsRootRealPath = await realpath(projectsRoot);
  const targetRealPath = await realpath(targetPath);
  const relativePath = relative(projectsRootRealPath, targetRealPath);
  if (relativePath === ".." || relativePath.startsWith(`..${sep}`) || isAbsolute(relativePath)) {
    throw new Error(`Project Memory path is outside the local profile: ${targetPath}`);
  }
}

/**
 * 解析一个记忆文件的可写目标路径：所有守卫都跑过之后才返回。
 *
 * 与读取路径共用同一套判断，差别只在"文件必须已存在"这件事由调用方决定。
 */
export async function resolveProjectMemoryTarget(params: {
  workspaceId: string;
  fileName: string;
}): Promise<ProjectMemoryTarget> {
  if (
    !isValidPathSegment(params.workspaceId) ||
    !isValidPathSegment(params.fileName) ||
    !isProjectMemoryFileName(params.fileName)
  ) {
    throw new Error("Invalid Project Memory path");
  }

  const projectsRoot = await requireProjectMemoriesRoot();
  const workspaceRoot = join(projectsRoot, params.workspaceId);
  const memoryRoot = join(workspaceRoot, PROJECT_MEMORY_DIRECTORY_NAME);
  await requirePlainDirectory(workspaceRoot);
  await requirePlainDirectory(memoryRoot);

  const filePath = await requireExactProjectMemoryFile(memoryRoot, params.fileName);
  return { projectsRoot, workspaceRoot, memoryRoot, filePath };
}

/**
 * 只要**目录**（不要具体文件）时的解析入口：导出与清空要遍历整个 memory 目录。
 *
 * 与 {@link resolveProjectMemoryTarget} 共用同一套校验（路径片段白名单 + 拒绝 symlink），
 * 保证"目录级操作"不会成为绕过路径安全的第二条路。
 */
export async function resolveProjectMemoryRoot(workspaceId: string): Promise<{
  projectsRoot: string;
  workspaceRoot: string;
  memoryRoot: string;
}> {
  if (!isValidPathSegment(workspaceId)) {
    throw new Error("Invalid Project Memory path");
  }
  const projectsRoot = await requireProjectMemoriesRoot();
  const workspaceRoot = join(projectsRoot, workspaceId);
  const memoryRoot = join(workspaceRoot, PROJECT_MEMORY_DIRECTORY_NAME);
  await requirePlainDirectory(workspaceRoot);
  await requirePlainDirectory(memoryRoot);
  return { projectsRoot, workspaceRoot, memoryRoot };
}

/** 确保一个目录存在且是「普通目录」（不是符号链接）：不存在才创建，已存在则只校验。 */
async function ensurePlainProjectMemoryDirectory(path: string): Promise<void> {
  try {
    await requirePlainDirectory(path);
    return;
  } catch (error) {
    if (!isNotFoundError(error)) throw error;
  }
  try {
    await mkdir(path);
  } catch (error) {
    // 并发创建同名目录不算失败：随后统一走 lstat 校验它是不是普通目录。
    if (!isAlreadyExistsError(error)) throw error;
  }
  await requirePlainDirectory(path);
}

/**
 * 解析「导入新建记忆文件」的目标路径（数据导入页用）。
 *
 * 与 {@link resolveProjectMemoryTarget} 同一套路径白名单，唯一差别是允许
 * `<projects>/<workspaceId>/memory` 各级目录**不存在时自动创建**——外部导入
 * 常常碰到一个还没有任何记忆的工作区。创建之后立即逐级 `lstat` 拒绝符号链接，
 * 并用 `realpath` 再确认真实落点仍在本 profile 内（`mkdir` 会跟随既有链接，必须补这一刀）。
 * 索引文件 `MEMORY.md` 不属于导入条目，单独拒绝。
 */
export async function prepareProjectMemoryImportTarget(params: {
  workspaceId: string;
  fileName: string;
}): Promise<ProjectMemoryTarget> {
  if (
    !isValidPathSegment(params.workspaceId) ||
    !isValidPathSegment(params.fileName) ||
    !isProjectMemoryFileName(params.fileName)
  ) {
    throw new Error("Invalid Project Memory path");
  }
  if (isProjectMemoryIndexFileName(params.fileName)) {
    throw Object.assign(
      new Error("MEMORY.md is maintained by the memory extractor and cannot be imported here"),
      { code: PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE },
    );
  }

  const dataRoot = getQuinDataRootDir();
  const projectsRoot = getProjectMemoriesRoot();
  await mkdir(projectsRoot, { recursive: true });
  await requirePlainDirectory(projectsRoot);
  await assertContainedProjectMemoryPath(dataRoot, projectsRoot);

  const workspaceRoot = join(projectsRoot, params.workspaceId);
  await ensurePlainProjectMemoryDirectory(workspaceRoot);
  await assertContainedProjectMemoryPath(projectsRoot, workspaceRoot);

  const memoryRoot = join(workspaceRoot, PROJECT_MEMORY_DIRECTORY_NAME);
  await ensurePlainProjectMemoryDirectory(memoryRoot);
  await assertContainedProjectMemoryPath(workspaceRoot, memoryRoot);

  return {
    projectsRoot,
    workspaceRoot,
    memoryRoot,
    filePath: join(memoryRoot, params.fileName),
  };
}

/**
 * 独占新建项目记忆文件（`O_CREAT | O_EXCL`，等同 `wx`）：文件已存在则拒绝，绝不覆盖。
 *
 * 返回 `created: true` 与 lstat 得到的毫秒时间戳；既有文件的 EEXIST 统一转成
 * {@link PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE}，供调用方区分「已存在跳过」与真正失败。
 */
export async function createProjectMemoryFileExclusive(params: {
  target: ProjectMemoryTarget;
  fileName: string;
  content: string;
}): Promise<{ created: true; updatedAt: number }> {
  const { target } = params;
  // 打开前再核一次目录链：准备目标与真正创建之间目录可能被并发替换成符号链接。
  await requirePlainDirectory(target.projectsRoot);
  await requirePlainDirectory(target.workspaceRoot);
  await requirePlainDirectory(target.memoryRoot);
  await assertContainedProjectMemoryPath(target.projectsRoot, target.memoryRoot);

  const noFollowFlag = typeof constants.O_NOFOLLOW === "number" ? constants.O_NOFOLLOW : 0;
  let handle;
  try {
    handle = await open(
      target.filePath,
      constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | noFollowFlag,
      0o600,
    );
  } catch (error) {
    if (isAlreadyExistsError(error)) {
      throw Object.assign(
        new Error(`Project Memory file already exists: ${params.fileName}`),
        { code: PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE, cause: error },
      );
    }
    throw error;
  }
  try {
    await handle.writeFile(params.content, "utf-8");
    await handle.sync();
  } finally {
    await handle.close();
  }

  const postStat = await lstat(target.filePath, { bigint: true });
  if (!postStat.isFile() || postStat.isSymbolicLink()) {
    throw writeFailure(`Project Memory file is not a regular file after import: ${target.filePath}`);
  }
  return { created: true, updatedAt: Number(postStat.mtimeNs) / 1_000_000 };
}

/** 导入时「目标文件已存在」的错误判定：服务错误码与底层 EEXIST 都算。 */
export function isProjectMemoryFileExistsError(error: unknown): boolean {
  return (
    hasErrorCode(error, PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE) ||
    hasErrorCode(error, "EEXIST")
  );
}

/** 目录列表只需要 frontmatter：只读文件开头一段，不把整篇正文读进来。 */
export async function readProjectMemoryHead(
  filePath: string,
): Promise<{ content: string; truncated: boolean }> {
  const noFollowFlag = typeof constants.O_NOFOLLOW === "number" ? constants.O_NOFOLLOW : 0;
  const handle = await open(filePath, constants.O_RDONLY | noFollowFlag);
  try {
    const buffer = Buffer.alloc(PROJECT_MEMORY_HEAD_MAX_BYTES + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const { bytesRead } = await handle.read(buffer, offset, buffer.length - offset, offset);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    const truncated = offset > PROJECT_MEMORY_HEAD_MAX_BYTES;
    return {
      content: buffer
        .subarray(0, Math.min(offset, PROJECT_MEMORY_HEAD_MAX_BYTES))
        .toString("utf-8"),
      truncated,
    };
  } finally {
    await handle.close();
  }
}

export async function readProjectMemoryUpdatedAt(filePath: string): Promise<number> {
  const metadata = await lstat(filePath, { bigint: true });
  return Number(metadata.mtimeNs) / 1_000_000;
}

/**
 * 原子覆盖写入：同目录临时文件 + `rename`。
 *
 * 为什么必须原子：抽取子代理与 UI 可能同时在写同一个文件。直接在原文件上截断写入时，
 * 任何一次读都可能读到"写了一半"的内容，而记忆文件的读者（检索、上下文注入）不会校验完整性。
 */
export async function writeProjectMemoryContentAtomic(params: {
  target: ProjectMemoryTarget;
  content: string;
  expectedUpdatedAt?: number;
}): Promise<{ updatedAt: number }> {
  const { target } = params;
  const preStat = await lstat(target.filePath, { bigint: true });
  if (!preStat.isFile() || preStat.isSymbolicLink()) {
    throw writeFailure(`Project Memory file is not a regular file: ${target.filePath}`);
  }

  const currentUpdatedAt = Number(preStat.mtimeNs) / 1_000_000;
  if (
    params.expectedUpdatedAt !== undefined &&
    Math.abs(currentUpdatedAt - params.expectedUpdatedAt) > 0.001
  ) {
    throw Object.assign(
      new Error(`Project Memory file changed on disk, refusing to overwrite: ${target.filePath}`),
      { code: PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE },
    );
  }

  const tempPath = join(
    target.memoryRoot,
    `.${basename(target.filePath)}.${randomUUID().replace(/-/gu, "")}.tmp`,
  );
  let tempCreated = false;
  try {
    const handle = await open(
      tempPath,
      constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL,
      0o600,
    );
    tempCreated = true;
    try {
      await handle.writeFile(params.content, "utf-8");
      await handle.sync();
    } finally {
      await handle.close();
    }

    // rename 之前再走一遍守卫：检查之后路径可能已被换掉，这里是把窗口关掉的地方。
    await requireExactProjectMemoryFile(target.memoryRoot, basename(target.filePath));
    await assertContainedProjectMemoryPath(target.projectsRoot, target.filePath);
    await rename(tempPath, target.filePath);
    tempCreated = false;
  } finally {
    if (tempCreated) {
      await unlink(tempPath).catch(() => undefined);
    }
  }

  const postStat = await lstat(target.filePath, { bigint: true });
  if (!postStat.isFile() || postStat.isSymbolicLink()) {
    throw writeFailure(`Project Memory file is not a regular file after write: ${target.filePath}`);
  }
  return { updatedAt: Number(postStat.mtimeNs) / 1_000_000 };
}

export async function deleteProjectMemoryFileGuarded(params: {
  target: ProjectMemoryTarget;
  fileName: string;
}): Promise<void> {
  if (isProjectMemoryIndexFileName(params.fileName)) {
    throw Object.assign(
      new Error("MEMORY.md is maintained by the memory extractor and cannot be deleted here"),
      { code: PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE },
    );
  }

  const preStat = await lstat(params.target.filePath, { bigint: true });
  if (!preStat.isFile() || preStat.isSymbolicLink()) {
    throw writeFailure(`Project Memory file is not a regular file: ${params.target.filePath}`);
  }

  await requireExactProjectMemoryFile(params.target.memoryRoot, params.fileName);
  await assertContainedProjectMemoryPath(params.target.projectsRoot, params.target.filePath);
  await unlink(params.target.filePath);
}

export function isProjectMemoryIndexProtectedError(error: unknown): boolean {
  return hasErrorCode(error, PROJECT_MEMORY_INDEX_PROTECTED_ERROR_CODE);
}

export function isProjectMemoryFileChangedError(error: unknown): boolean {
  return hasErrorCode(error, PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE);
}

function hasErrorCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

function writeFailure(message: string): Error {
  return Object.assign(new Error(message), { code: PROJECT_MEMORY_WRITE_FAILED_ERROR_CODE });
}
