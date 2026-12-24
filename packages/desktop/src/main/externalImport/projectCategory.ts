/**
 * 「项目」类目：把外部来源记录过的工作目录聚合成项目候选。
 *
 * 语义（用户拍板 #1）：只做目录登记，不复制文件；renderer 再经 projectService.saveProject
 * 复用已存在项目或新建项目。候选只收**磁盘上确实存在的目录**，避免把已删除路径塞进项目库。
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import type {
  ExternalImportProjectItem,
  ExternalImportSourceId,
} from "@quin/shared";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { resolveReasonixRoots } from "./reasonixPaths.js";
import { resolveExternalSessionSourceAdapter } from "./sessionSourceRegistry.js";
import { isObjectRecord, readJsonFile, readTrimmedString } from "./sessionImportUtils.js";
import { readSqliteRows } from "./sqliteReadOnly.js";

/**
 * 归一化项目候选的键：折叠反斜杠、重复斜杠、`.` 段与尾斜杠；
 * Windows 形态路径（盘符或含反斜杠）与 win32 平台统一小写，避免同目录两种写法各占一条。
 */
export function normalizeProjectCandidateKey(
  path: string,
  platform: NodeJS.Platform = process.platform,
): string {
  const hasWindowsShape = /^[a-z]:/iu.test(path) || path.includes("\\");
  const collapsed = path
    .replace(/\\/gu, "/")
    .split("/")
    .filter((segment, index) => segment !== "" || index === 0)
    .filter((segment) => segment !== ".")
    .join("/")
    .replace(/\/+$/u, "");
  const nonEmpty = collapsed === "" ? "/" : collapsed;
  return hasWindowsShape || platform === "win32" ? nonEmpty.toLowerCase() : nonEmpty;
}

/** 候选去重前提：必须是磁盘上仍存在的目录。 */
async function isExistingDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

/** 给所有来源共用的会话工作区候选（会话里记的 cwd / workspacePath）。 */
async function sessionWorkspacePaths(sourceId: ExternalImportSourceId): Promise<string[]> {
  const adapter = resolveExternalSessionSourceAdapter(sourceId);
  if (!adapter) return [];
  try {
    const candidates = await adapter.scan();
    return candidates
      .map((candidate) => candidate.workspacePath)
      .filter((path): path is string => typeof path === "string" && path.trim().length > 0);
  } catch {
    return [];
  }
}

/** Claude Code：`~/.claude.json` 的 `projects` 对象键就是历史打开过的目录。 */
async function collectClaudeJsonProjects(home: string): Promise<string[]> {
  const parsed = await readJsonFile(join(home, ".claude.json"));
  const projects = parsed && isObjectRecord(parsed.projects) ? parsed.projects : null;
  return projects ? Object.keys(projects) : [];
}

/** Codex：`state_5.sqlite` 的 `threads.cwd` 记录了每条会话的工作目录。 */
async function collectCodexProjects(home: string): Promise<string[]> {
  const dbPath = join(home, ".codex", "state_5.sqlite");
  const rows = await readSqliteRows<{ cwd?: unknown }>(
    dbPath,
    "SELECT DISTINCT cwd FROM threads WHERE cwd IS NOT NULL AND cwd != ''",
  );
  return rows.map((row) => readTrimmedString(row.cwd)).filter((p): p is string => Boolean(p));
}

/** WorkBuddy：`workbuddy.db` 的 `workspaces.path`。 */
async function collectWorkBuddyProjects(home: string): Promise<string[]> {
  const rows = await readSqliteRows<{ path?: unknown }>(
    join(home, ".workbuddy", "workbuddy.db"),
    "SELECT path FROM workspaces WHERE path IS NOT NULL AND path != ''",
  );
  return rows.map((row) => readTrimmedString(row.path)).filter((p): p is string => Boolean(p));
}

/** 列出单个目录下会话的 `.jsonl.meta` 旁路元信息文件（目录不存在返回空数组）。 */
async function listMetaFiles(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".jsonl.meta"))
      .map((entry) => join(dir, entry.name));
  } catch {
    return [];
  }
}

/** 读取任意 JSON（对象或数组都可）：文件缺失或解析失败返回 undefined。 */
async function readAnyJsonFile(filePath: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(filePath, "utf8")) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Reasonix：`<state>/serve-workspaces.json` 的工作区清单（支持裸数组与 `{paths:[...]}` 两种形态）、
 * `<state>/desktop/workspace-state-v1.json` 的工作区根、`<home>/desktop-projects.json` 的项目清单，
 * 以及各会话 `.jsonl.meta` 的 `workspace_root`。
 */
async function collectReasonixProjects(input: { home: string; state: string }): Promise<string[]> {
  const paths: string[] = [];
  // 工作区清单：裸数组 string[] 或 { paths: string[] } 两种形态都接受。
  const workspacesParsed = await readAnyJsonFile(join(input.state, "serve-workspaces.json"));
  const rawWorkspaces = Array.isArray(workspacesParsed)
    ? workspacesParsed
    : isObjectRecord(workspacesParsed)
      ? workspacesParsed.paths
      : undefined;
  if (Array.isArray(rawWorkspaces)) {
    for (const item of rawWorkspaces) {
      const p = readTrimmedString(item);
      if (p) paths.push(p);
    }
  }
  // Reasonix 桌面端的工作区清单（Global / 项目工作区）：workspaces.{id}.root。
  const stateParsed = await readAnyJsonFile(
    join(input.state, "desktop", "workspace-state-v1.json"),
  );
  if (isObjectRecord(stateParsed) && isObjectRecord(stateParsed.workspaces)) {
    for (const workspace of Object.values(stateParsed.workspaces)) {
      if (isObjectRecord(workspace)) {
        const root = readTrimmedString(workspace.root);
        if (root) paths.push(root);
      }
    }
  }
  // 桌面项目清单在 home 根目录，不在 state 目录。
  const desktopParsed = await readJsonFile(join(input.home, "desktop-projects.json"));
  if (desktopParsed && Array.isArray(desktopParsed.projects)) {
    for (const project of desktopParsed.projects) {
      if (isObjectRecord(project)) {
        const root = readTrimmedString(project.root);
        if (root) paths.push(root);
      }
    }
  }
  // 会话 meta 的 workspace_root：直接枚举 sessions 与 projects/<slug>/sessions 下的 .meta 文件。
  const metaFiles = [...(await listMetaFiles(join(input.state, "sessions")))];
  const projectsDir = join(input.state, "projects");
  try {
    for (const entry of await readdir(projectsDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        metaFiles.push(...(await listMetaFiles(join(projectsDir, entry.name, "sessions"))));
      }
    }
  } catch {
    // 没有 projects 目录
  }
  for (const metaFile of metaFiles) {
    const parsed = await readJsonFile(metaFile);
    const root = parsed && readTrimmedString(parsed.workspace_root);
    if (root) paths.push(root);
  }
  return paths;
}

/** 各来源专属的项目路径清单（会话工作区之外的来源特有记录）。 */
async function sourceSpecificProjectPaths(params: {
  sourceId: ExternalImportSourceId;
  home: string;
  env: NodeJS.ProcessEnv;
  platform: NodeJS.Platform;
}): Promise<string[]> {
  switch (params.sourceId) {
    case "claude-code":
      return collectClaudeJsonProjects(params.home);
    case "codex":
      return collectCodexProjects(params.home);
    case "workbuddy":
      return collectWorkBuddyProjects(params.home);
    case "reasonix": {
      const { home, state } = await resolveReasonixRoots({
        home: params.home,
        env: params.env,
        platform: params.platform,
      });
      return collectReasonixProjects({ home, state });
    }
    default:
      return [];
  }
}

/** 扫描某来源的项目候选：会话工作区 + 来源专属路径，去重后只保留磁盘上存在的目录。 */
export async function scanProjectCandidates(params: {
  sourceId: ExternalImportSourceId;
  home?: string;
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
}): Promise<ExternalImportProjectItem[]> {
  const home = params.home ?? homedir();
  const env = params.env ?? process.env;
  const platform = params.platform ?? process.platform;
  const [sessionPaths, extraPaths] = await Promise.all([
    sessionWorkspacePaths(params.sourceId),
    sourceSpecificProjectPaths({ sourceId: params.sourceId, home, env, platform }),
  ]);
  const byKey = new Map<string, ExternalImportProjectItem>();
  for (const rawPath of [...sessionPaths, ...extraPaths]) {
    const path = rawPath.trim();
    if (!path) continue;
    const key = normalizeProjectCandidateKey(path, platform);
    if (byKey.has(key)) continue;
    if (!(await isExistingDirectory(path))) continue;
    byKey.set(key, { kind: "project", key, path, name: basename(path) || path, exists: true });
  }
  return [...byKey.values()].sort((left, right) => left.key.localeCompare(right.key));
}

/** 提供「项目」类目的 9 个来源（其余：minimax-code / trae 缺工作区路径信息）。 */
const PROJECT_SOURCES: ExternalImportSourceId[] = [
  "claude-code",
  "codex",
  "kimi-code",
  "zcode",
  "workbuddy",
  "qoder",
  "deepseek-harness",
  "pi",
  "reasonix",
];

export const projectCategoryProviders: ExternalImportCategoryProvider[] = PROJECT_SOURCES.map(
  (sourceId) => ({
    sourceId,
    category: "projects" as const,
    async scan() {
      return { items: await scanProjectCandidates({ sourceId }), skipped: 0 };
    },
  }),
);
