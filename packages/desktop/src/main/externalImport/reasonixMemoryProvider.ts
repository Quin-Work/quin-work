/**
 * Reasonix 记忆扫描：
 * - 全局：`<state>/memory/global/*.md`（忽略 `MEMORY.md` 派生索引）
 * - 项目：`<state>/projects/<slug>/memory/*.md`（slug 需要由会话 meta 的 workspace_root 反查；
 *   反查不到就跳过并计数——slug 有损，不能瞎猜项目）。
 * 每个文件是「YAML frontmatter + Markdown 正文」，content 原样保留（含 frontmatter），
 * 让 Quin 的项目记忆解析器能读到 metadata.type。
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import type { ExternalImportMemoryItem, ExternalImportMemoryType } from "@quin/shared";
import { resolveProjectMemoryWorkspaceId } from "@quin/services/node";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { resolveReasonixRoots } from "./reasonixPaths.js";
import { isObjectRecord, readJsonFile, readTrimmedString } from "./sessionImportUtils.js";

const MEMORY_TYPES = new Set(["user", "feedback", "project", "reference", "constraint"]);

/** 解析单个 Reasonix 记忆文件（YAML frontmatter + Markdown 正文）；无 frontmatter 返回 null。 */
export function parseReasonixMemoryFile(
  content: string,
  _fileName: string,
): { title: string; description?: string; memoryType?: ExternalImportMemoryType; body: string; raw: string } | null {
  const normalized = content.replace(/\r\n/gu, "\n");
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(normalized);
  if (!match) return null;
  let parsed: unknown;
  try {
    parsed = parseYaml(match[1] ?? "");
  } catch {
    return null;
  }
  if (!isObjectRecord(parsed)) return null;
  const name = readTrimmedString(parsed.name);
  const title = readTrimmedString(parsed.title) ?? name ?? readTrimmedString(parsed.description) ?? "memory";
  const description = readTrimmedString(parsed.description);
  const meta = isObjectRecord(parsed.metadata) ? parsed.metadata : undefined;
  const rawType = readTrimmedString(meta?.type) ?? readTrimmedString(parsed.type) ?? readTrimmedString(parsed.fact_type);
  const memoryType = rawType && MEMORY_TYPES.has(rawType) ? (rawType as ExternalImportMemoryType) : undefined;
  const body = normalized.slice(match[0].length).trim();
  return {
    title,
    ...(description ? { description } : {}),
    ...(memoryType ? { memoryType } : {}),
    body,
    raw: content,
  };
}

/** 列出目录内的 Markdown 记忆文件（排除派生索引 MEMORY.md），读取失败视为空。 */
async function listMarkdownFiles(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".md") && entry.name !== "MEMORY.md")
      .map((entry) => entry.name)
      .sort((left, right) => left.localeCompare(right));
  } catch {
    return [];
  }
}

/** 用会话 meta 的 workspace_root 建立 Reasonix slug → 工作区路径映射（与 Go 侧 WorkspaceSlug 同规则）。 */
export async function buildReasonixSlugWorkspaceMap(state: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const metaDirs = [join(state, "sessions")];
  try {
    const projects = await readdir(join(state, "projects"), { withFileTypes: true });
    for (const entry of projects) {
      if (entry.isDirectory()) metaDirs.push(join(state, "projects", entry.name, "sessions"));
    }
  } catch {
    // 无 projects 目录
  }
  for (const dir of metaDirs) {
    let files: string[];
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      files = entries.filter((e) => e.isFile() && e.name.endsWith(".jsonl.meta")).map((e) => join(dir, e.name));
    } catch {
      continue;
    }
    for (const file of files) {
      const meta = await readJsonFile(file);
      const root = meta ? readTrimmedString(meta.workspace_root) : undefined;
      if (root) map.set(reasonixWorkspaceSlug(root), root);
    }
  }
  return map;
}

/**
 * Reasonix 工作区路径到项目 slug 的换算（与 Go 侧 WorkspaceSlug 一致）。
 * 真实目录 slug 原样保留大小写（如 `D--projects-PaiClaw-...` 对应 `D:\projects\PaiClaw\...`），
 * 只将 `:`、`\`、`/` 逐字符替换为 `-`，不依赖平台。
 */
export function reasonixWorkspaceSlug(absPath: string): string {
  return absPath.replace(/[\\/:]/gu, "-");
}

/** 扫描全局与项目记忆，返回可导入条目与跳过计数。 */
export async function scanReasonixMemory(input: {
  state: string;
  resolveSlugWorkspacePath?: (slug: string) => string | undefined;
  resolveWorkspaceId?: (workspacePath: string) => string;
}): Promise<{ items: ExternalImportMemoryItem[]; skipped: number }> {
  const items: ExternalImportMemoryItem[] = [];
  let skipped = 0;
  const resolveWorkspaceId = input.resolveWorkspaceId ?? ((workspacePath: string) =>
    resolveProjectMemoryWorkspaceId({ workspacePath }));
  for (const fileName of await listMarkdownFiles(join(input.state, "memory", "global"))) {
    const content = await readFile(join(input.state, "memory", "global", fileName), "utf-8").catch(() => null);
    if (content === null) { skipped += 1; continue; }
    const parsed = parseReasonixMemoryFile(content, fileName);
    if (!parsed) { skipped += 1; continue; }
    items.push({
      kind: "memory",
      key: `memory:global:${fileName}`,
      title: parsed.title,
      ...(parsed.description ? { description: parsed.description } : {}),
      ...(parsed.memoryType ? { memoryType: parsed.memoryType } : {}),
      scope: "global",
      fileName,
      content: parsed.raw,
    });
  }

  let slugMap: Map<string, string> | null = null;
  let slugDirs: string[] = [];
  try {
    const projects = await readdir(join(input.state, "projects"), { withFileTypes: true });
    slugDirs = projects.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch {
    slugDirs = [];
  }
  for (const slug of slugDirs.sort((a, b) => a.localeCompare(b))) {
    const names = await listMarkdownFiles(join(input.state, "projects", slug, "memory"));
    if (names.length === 0) continue;
    let workspacePath = input.resolveSlugWorkspacePath?.(slug);
    if (!workspacePath) {
      slugMap ??= await buildReasonixSlugWorkspaceMap(input.state);
      workspacePath = slugMap.get(slug);
    }
    if (!workspacePath) {
      skipped += names.length;
      continue;
    }
    const workspaceId = resolveWorkspaceId(workspacePath);
    for (const fileName of names) {
      const content = await readFile(join(input.state, "projects", slug, "memory", fileName), "utf-8").catch(() => null);
      if (content === null) { skipped += 1; continue; }
      const parsed = parseReasonixMemoryFile(content, fileName);
      if (!parsed) { skipped += 1; continue; }
      items.push({
        kind: "memory",
        key: `memory:project:${slug}:${fileName}`,
        title: parsed.title,
        ...(parsed.description ? { description: parsed.description } : {}),
        ...(parsed.memoryType ? { memoryType: parsed.memoryType } : {}),
        scope: "project",
        workspacePath,
        workspaceId,
        fileName,
        content: parsed.raw,
      });
    }
  }
  return { items, skipped };
}

/** Reasonix 记忆类目 provider：解析 state 根后委托给纯扫描函数。 */
export const reasonixMemoryProvider: ExternalImportCategoryProvider = {
  sourceId: "reasonix",
  category: "memory",
  async scan() {
    const { state } = await resolveReasonixRoots();
    return scanReasonixMemory({ state });
  },
};
