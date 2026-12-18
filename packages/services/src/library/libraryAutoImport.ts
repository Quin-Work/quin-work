import { readdir, stat } from "node:fs/promises";
import { extname, join, relative, sep } from "node:path";
import {
  LIBRARY_AUTO_IMPORT_EXTENSIONS,
  LIBRARY_AUTO_IMPORT_MAX_FILE_BYTES,
} from "./library.js";

/**
 * 自动收录任务产物：工作区扫描（只读）。
 *
 * 职责只有「找候选」：递归遍历工作区，按扩展名白名单、mtime 下界、体积上限与噪声目录
 * 过滤出可能由 Quin Work 生成的文件。是否已收录 / 是否需要更新由 LibraryStore 的
 * autoImports 映射判断；写入与稳定文本抽取都留在 store。
 */

const ALLOWED_EXTENSIONS = new Set<string>(LIBRARY_AUTO_IMPORT_EXTENSIONS);

/** 这些目录属于依赖 / 构建 / 缓存产物，里面不会出现用户要看的任务产物。 */
const IGNORED_DIRECTORY_NAMES = new Set([
  "node_modules",
  "dist",
  "build",
  "out",
  "target",
  "coverage",
  "__pycache__",
  "venv",
  "vendor",
]);

const MAX_WALK_DEPTH = 10;
const MAX_WALK_ENTRIES = 20_000;

export interface WorkspaceArtifactCandidate {
  readonly path: string;
  readonly relativePath: string;
  readonly mtimeMs: number;
  readonly size: number;
}

export function isAutoImportCandidateName(name: string): boolean {
  if (!name || name.startsWith(".") || name.startsWith("~$")) return false;
  const ext = extname(name).slice(1).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext);
}

export async function collectWorkspaceArtifactFiles(input: {
  workspacePath: string;
  sinceMs: number;
  maxFileBytes?: number;
}): Promise<WorkspaceArtifactCandidate[]> {
  const maxFileBytes = input.maxFileBytes ?? LIBRARY_AUTO_IMPORT_MAX_FILE_BYTES;
  let rootStat;
  try {
    rootStat = await stat(input.workspacePath);
  } catch {
    // 工作区不存在 / 不可读（例如远端路径）：按“没有可收录产物”返回，不报错。
    return [];
  }
  if (!rootStat.isDirectory()) return [];

  const candidates: WorkspaceArtifactCandidate[] = [];
  let visited = 0;
  let stopped = false;

  const walk = async (directory: string, depth: number): Promise<void> => {
    if (stopped || depth > MAX_WALK_DEPTH) return;
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (stopped) return;
      if (visited >= MAX_WALK_ENTRIES) {
        stopped = true;
        return;
      }
      visited += 1;
      const fullPath = join(directory, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        if (entry.name.startsWith(".") || IGNORED_DIRECTORY_NAMES.has(entry.name)) continue;
        await walk(fullPath, depth + 1);
        continue;
      }
      if (!entry.isFile() || !isAutoImportCandidateName(entry.name)) continue;
      let fileStat;
      try {
        fileStat = await stat(fullPath);
      } catch {
        continue;
      }
      if (!fileStat.isFile() || fileStat.size <= 0 || fileStat.size > maxFileBytes) continue;
      if (fileStat.mtimeMs < input.sinceMs) continue;
      candidates.push({
        path: fullPath,
        relativePath: relative(input.workspacePath, fullPath).split(sep).join("/"),
        mtimeMs: fileStat.mtimeMs,
        size: fileStat.size,
      });
    }
  };

  await walk(input.workspacePath, 0);
  candidates.sort(
    (left, right) =>
      right.mtimeMs - left.mtimeMs || left.relativePath.localeCompare(right.relativePath),
  );
  return candidates;
}
