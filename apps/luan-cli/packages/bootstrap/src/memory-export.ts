import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";

/**
 * 项目记忆的**导出与清空**（PRD-Luan-Work.md FR-18 / M6）。
 *
 * 为什么这件事必须由代码保证，而不是让用户自己去删目录：
 * - 记忆是**跨会话累积**的私有内容，用户有权一次看清、一次拿走、一次清干净（可携带性与最小惊讶）；
 * - 清空是破坏性动作，必须**显式确认**（少一个 `--yes` 之类的确认就等于给了一条一键抹除的路径）；
 * - 清空只能动记忆目录**内部**的文件：路径解析与校验都在这里做，绝不接受 `..` 或绝对路径逃逸。
 *
 * 只做"读/删/导出"，不做提炼与检索（那是其它模块的事）——单一职责也让这一段可被完整测试。
 */

export interface MemoryFileEntry {
  /** 相对记忆根的路径（用 `/` 分隔，跨平台一致，便于进 JSON 与展示）。 */
  relativePath: string;
  bytes: number;
  updatedAtMs: number;
}

export interface MemoryExportResult {
  content: string;
  files: number;
}

export async function listMemoryFiles(root: string): Promise<MemoryFileEntry[]> {
  const entries = await walk(root);
  const result: MemoryFileEntry[] = [];
  for (const absolutePath of entries) {
    const info = await stat(absolutePath);
    result.push({
      bytes: info.size,
      relativePath: relative(root, absolutePath).split(sep).join("/"),
      updatedAtMs: Math.round(info.mtimeMs),
    });
  }
  return result.sort((left, right) => left.relativePath.localeCompare(right.relativePath));
}

/**
 * 导出：`json` 给程序用（结构稳定、带元数据），`markdown` 给人看（每份文件一个小节）。
 * 两种格式都**原样包含文件内容**，不做摘要或裁剪——导出必须是"拿到全部"。
 */
export async function exportMemory(input: {
  format: "json" | "markdown";
  root: string;
}): Promise<MemoryExportResult> {
  const files = await listMemoryFiles(input.root);
  if (input.format === "json") {
    const documents: { content: string; relativePath: string; updatedAtMs: number }[] = [];
    for (const file of files) {
      documents.push({
        content: await readMemoryFile(input.root, file.relativePath),
        relativePath: file.relativePath,
        updatedAtMs: file.updatedAtMs,
      });
    }
    return {
      content: `${JSON.stringify({ documents, exportedAtMs: Date.now() }, null, 2)}\n`,
      files: files.length,
    };
  }

  const sections: string[] = [];
  for (const file of files) {
    sections.push(
      `## ${file.relativePath}\n\n<!-- updated: ${new Date(file.updatedAtMs).toISOString()} -->\n\n${await readMemoryFile(input.root, file.relativePath)}`,
    );
  }
  const header = files.length === 0 ? "（这份项目记忆还是空的）\n" : "";
  return { content: `${header}${sections.join("\n\n")}\n`, files: files.length };
}

/** 写到 `outPath`（`-` 表示由调用方直接输出到 stdout）。 */
export async function writeMemoryExport(outPath: string, content: string): Promise<void> {
  if (outPath === "-") return;
  await mkdir(dirname(resolve(outPath)), { recursive: true });
  await writeFile(outPath, content, "utf8");
}

/**
 * 清空。`confirm` 为 false 时**什么都不做**并返回 `confirmed: false`——
 * 调用方据此提示用户加确认参数，而不是"从参数缺失里猜意图"。
 */
export async function clearMemory(input: {
  confirm: boolean;
  root: string;
}): Promise<{ confirmed: false } | { confirmed: true; removedFiles: number }> {
  if (!input.confirm) return { confirmed: false };
  const files = await listMemoryFiles(input.root);
  for (const file of files) {
    // 逐个删除而不是 `rm -rf`：路径都来自 walk() 的结果，不会越界，且能精确统计删了什么。
    await rm(join(input.root, ...file.relativePath.split("/")), { force: true });
  }
  return { confirmed: true, removedFiles: files.length };
}

/**
 * 按相对路径删除（生命周期淘汰用）。
 *
 * 与 {@link clearMemory} 的区别是"只删指定的这些"：淘汰是**逐条判定**的结果，
 * 整体清空是另一件事（M6），两者不能混用同一条路径。
 */
export async function deleteMemoryFiles(
  root: string,
  relativePaths: readonly string[],
): Promise<number> {
  let removed = 0;
  for (const relativePath of relativePaths) {
    const absolute = resolveMemoryPathInsideRoot(root, relativePath);
    await rm(absolute, { force: true });
    removed += 1;
  }
  return removed;
}

export async function readMemoryFile(root: string, relativePath: string): Promise<string> {
  const absolute = resolveMemoryPathInsideRoot(root, relativePath);
  return readFile(absolute, "utf8");
}

/**
 * 路径必须落在记忆根内部。
 * 这是**安全边界**而不是风格问题：导出/清空的入口会拿到外部传入的相对路径，
 * 不校验就等于允许 `../../` 读或删到别处。
 */
export function resolveMemoryPathInsideRoot(root: string, relativePath: string): string {
  const absoluteRoot = resolve(root);
  const absolute = resolve(absoluteRoot, relativePath);
  if (absolute !== absoluteRoot && !absolute.startsWith(`${absoluteRoot}${sep}`)) {
    throw new Error(`记忆文件路径越界：${relativePath}`);
  }
  return absolute;
}

async function walk(root: string): Promise<string[]> {
  const absoluteRoot = resolve(root);
  const found: string[] = [];
  const visit = async (directory: string): Promise<void> => {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      // 目录不存在就是"没有记忆"，不是错误。
      return;
    }
    for (const entry of entries) {
      const absolute = join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(absolute);
        continue;
      }
      if (entry.isFile()) found.push(absolute);
    }
  };
  await visit(absoluteRoot);
  return found;
}
