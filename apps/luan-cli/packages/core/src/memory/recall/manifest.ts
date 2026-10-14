import { basename, relative, sep } from "node:path";
import type { FileSystemPort } from "@luan/contracts";
import { parse as parseYaml } from "yaml";

import {
  MEMORY_RECALL_TYPES,
  type MemoryManifestEntry,
  type MemoryRecallState,
  type MemoryRecallType,
} from "./types.js";

const MANIFEST_FILE_LIMIT = 200;
const MANIFEST_PREVIEW_LINE_LIMIT = 30;

export async function scanMemoryManifest(input: {
  fileSystem: FileSystemPort;
  rootDir: string;
  signal?: AbortSignal;
}): Promise<MemoryManifestEntry[]> {
  try {
    const paths = await collectMemoryPaths(input.fileSystem, input.rootDir, input.signal);
    const settled = await Promise.allSettled(
      paths.map((filePath) =>
        readManifestEntry(input.fileSystem, input.rootDir, filePath, input.signal),
      ),
    );
    return settled
      .filter(
        (result): result is PromiseFulfilledResult<MemoryManifestEntry> =>
          result.status === "fulfilled",
      )
      .map((result) => result.value)
      .sort((left, right) => right.mtimeMs - left.mtimeMs)
      .slice(0, MANIFEST_FILE_LIMIT);
  } catch {
    return [];
  }
}

export async function getMemoryRecallManifest(input: {
  fileSystem: FileSystemPort;
  rootDir: string;
  signal?: AbortSignal;
  state: MemoryRecallState;
}): Promise<MemoryManifestEntry[]> {
  if (input.state.manifest && input.state.manifest.length > 0) {
    return input.state.manifest;
  }

  const manifest = await scanMemoryManifest(input);
  if (input.signal?.aborted) return [];
  if (manifest.length > 0) {
    input.state.manifest = manifest;
    input.state.selectorMessages = [createManifestMessage(manifest)];
  }
  return manifest;
}

export function formatMemoryManifest(manifest: readonly MemoryManifestEntry[]): string {
  return manifest
    .map((entry) => {
      const type = entry.type ? `[${entry.type}] ` : "";
      const timestamp = new Date(entry.mtimeMs).toISOString();
      const base = `- ${type}${entry.filename} (${timestamp})`;
      return entry.description ? `${base}: ${entry.description}` : base;
    })
    .join("\n");
}

function createManifestMessage(manifest: readonly MemoryManifestEntry[]) {
  return {
    role: "user" as const,
    content: `Available memories:\n${formatMemoryManifest(manifest)}`,
    cacheControl: { type: "ephemeral" as const },
  };
}

async function collectMemoryPaths(
  fileSystem: FileSystemPort,
  directory: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const listed = await fileSystem.listDirectory({ path: directory }, { signal });
  const paths: string[] = [];

  for (const entry of listed.entries) {
    if (entry.kind === "directory") {
      paths.push(...(await collectMemoryPaths(fileSystem, entry.path, signal)));
      continue;
    }
    if (entry.kind === "file") {
      if (isMemoryCandidate(entry.path)) paths.push(entry.path);
      continue;
    }
    if (entry.kind !== "symlink" || !isMemoryCandidate(entry.path)) continue;

    try {
      const target = await fileSystem.stat({ path: entry.path }, { signal });
      if (target.kind === "file") paths.push(entry.path);
    } catch {
      // 单个失效的文件 symlink 与单个无法读取的事实文件一样，不影响其他 manifest 项。
    }
  }

  return paths;
}

function isMemoryCandidate(filePath: string): boolean {
  return filePath.endsWith(".md") && basename(filePath) !== "MEMORY.md";
}

async function readManifestEntry(
  fileSystem: FileSystemPort,
  rootDir: string,
  filePath: string,
  signal?: AbortSignal,
): Promise<MemoryManifestEntry> {
  const [stat, preview] = await Promise.all([
    fileSystem.stat({ path: filePath }, { signal }),
    fileSystem.readTextFileRange(
      { path: filePath, offsetLine: 0, limitLines: MANIFEST_PREVIEW_LINE_LIMIT },
      { signal },
    ),
  ]);
  const frontmatter = parseMemoryFrontmatter(preview.content);
  return {
    ...(frontmatter.description ? { description: frontmatter.description } : {}),
    ...(frontmatter.name ? { name: frontmatter.name } : {}),
    filePath,
    filename: relative(rootDir, filePath).split(sep).join("/"),
    mtimeMs: stat.mtimeMs ?? 0,
    ...(frontmatter.type ? { type: frontmatter.type } : {}),
    pinned: frontmatter.pinned,
    ignored: frontmatter.ignored,
    ...(frontmatter.confidence !== undefined ? { confidence: frontmatter.confidence } : {}),
    ...(frontmatter.expiresAtMs !== undefined ? { expiresAtMs: frontmatter.expiresAtMs } : {}),
    ...(frontmatter.invalidated ? { invalidated: true } : {}),
  };
}

function parseMemoryFrontmatter(content: string): {
  description?: string;
  name?: string;
  type?: MemoryRecallType;
  pinned: boolean;
  ignored: boolean;
  /** 生命周期字段（FR-18.M3）：没评过 / 无到期 / 未失效时缺省。 */
  confidence?: number;
  expiresAtMs?: number;
  invalidated: boolean;
} {
  const normalized = content.replace(/^\uFEFF/u, "").replace(/\r\n/gu, "\n");
  const lines = normalized.split("\n");
  if (lines[0] !== "---") return { ignored: false, invalidated: false, pinned: false };

  const end = lines.indexOf("---", 1);
  if (end < 0) return { ignored: false, invalidated: false, pinned: false };
  let parsed: unknown;
  try {
    parsed = parseYaml(lines.slice(1, end).join("\n"));
  } catch {
    return { ignored: false, invalidated: false, pinned: false };
  }
  if (!isRecord(parsed)) return { ignored: false, invalidated: false, pinned: false };

  const description = typeof parsed.description === "string" ? parsed.description : undefined;
  const name =
    typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : undefined;
  const metadata = isRecord(parsed.metadata) ? parsed.metadata : undefined;
  const typeCandidate = metadata?.type ?? parsed.type;
  const type = isMemoryRecallType(typeCandidate) ? typeCandidate : undefined;
  return {
    ...(description ? { description } : {}),
    ...(name ? { name } : {}),
    ...(type ? { type } : {}),
    // 标记写在 `metadata` 下（与 `type` 同处），顶层同名键也认——历史文件两种都出现过。
    pinned: readFrontmatterBoolean(metadata?.pinned ?? parsed.pinned),
    ignored: readFrontmatterBoolean(metadata?.ignored ?? parsed.ignored),
    ...(readConfidence(metadata?.confidence ?? parsed.confidence) !== undefined
      ? { confidence: readConfidence(metadata?.confidence ?? parsed.confidence)! }
      : {}),
    ...(readExpiresAtMs(metadata?.expiresAt ?? parsed.expiresAt) !== undefined
      ? { expiresAtMs: readExpiresAtMs(metadata?.expiresAt ?? parsed.expiresAt)! }
      : {}),
    invalidated: readFrontmatterBoolean(metadata?.invalidated ?? parsed.invalidated),
  };
}

/** 与 services 侧同一套判据：0–1 之外、不可解析都按"没评过"，不制造会误导的默认值。 */
function readConfidence(value: unknown): number | undefined {
  const numeric =
    typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(numeric) || numeric < 0 || numeric > 1) return undefined;
  return numeric;
}

function readExpiresAtMs(value: unknown): number | undefined {
  if (typeof value !== "string" || value.trim().length === 0) return undefined;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function readFrontmatterBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
  }
  return false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMemoryRecallType(value: unknown): value is MemoryRecallType {
  return typeof value === "string" && (MEMORY_RECALL_TYPES as readonly string[]).includes(value);
}

/**
 * 只读地解析一份记忆文件的生命周期元数据（FR-18.M3 的淘汰任务用）。
 *
 * 与召回走**同一个解析器**：两处各写一份的话，"检索看到的"和"淘汰看到的"迟早不一致，
 * 那类分叉会表现为"明明注入了却被淘汰"或反之，很难排查。
 */
export function readMemoryLifecycleMetadata(content: string): {
  confidence?: number;
  expiresAtMs?: number;
  invalidated?: boolean;
  pinned: boolean;
} {
  const frontmatter = parseMemoryFrontmatter(content);
  return {
    ...(frontmatter.confidence !== undefined ? { confidence: frontmatter.confidence } : {}),
    ...(frontmatter.expiresAtMs !== undefined ? { expiresAtMs: frontmatter.expiresAtMs } : {}),
    invalidated: frontmatter.invalidated,
    pinned: frontmatter.pinned,
  };
}
