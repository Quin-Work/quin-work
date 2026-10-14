import type { FileSystemPort } from "@luan/contracts";

import { rankMemoryCandidates, type MemoryCandidate } from "./rank.js";
import { scanMemoryManifest } from "./manifest.js";
import type { MemoryManifestEntry, MemoryRecallType } from "./types.js";

/**
 * 记忆检索（PRD-Luan-Work.md FR-18.M2）：把"全文塞进上下文"换成"按当前问题取 top-k"。
 *
 * 策略（与打分层配合，写在注释里以免以后误改成"每次都读全部正文"）：
 * 1. 先用 `scanMemoryManifest` 拿到清单（frontmatter 的 name / description / type / mtime）——
 *    这一步本来就在跑，不额外增加 I/O；
 * 2. 清单**小于正文扫描阈值**时，把正文一起读进来参与打分（此时成本可控，且能命中"名字没提、
 *    正文提到"的记忆）；清单很大时只按清单打分，避免一次检索读几百个文件；
 * 3. 取 top-k，只读这些文件的正文，截成片段注入。
 *
 * 用户的两处人工干预（FR-18.M4）在这一层生效：
 * - `ignored` 的条目**不进候选**（文件还在，随时可以取消忽略）；
 * - `pinned` 的条目**不参与打分竞争**，无条件出现在结果最前面——用户已经明确说过它重要。
 *
 * 生命周期（FR-18.M3）也在这里生效：`invalidated: true` 与已过 `expiresAt` 的条目不再注入。
 *
 * 已知取舍：条目多到超过阈值之后，"只有正文命中"的记忆会漏检。这是**没有索引时的固有限制**，
 * 出路是 FR-3.11 的本地 embedding（或离线构建倒排索引），而不是把阈值调大。
 */

/** 清单不超过这个量时，读正文参与打分。取 60 是"一轮检索最多读 60 个小文件"的预算。 */
export const MEMORY_BODY_SCAN_LIMIT = 60;
/** 注入片段每条最多这么多字符：够模型判断"要不要去读全文"，又不吃掉上下文。 */
export const MEMORY_SNIPPET_CHARS = 400;
/** 默认取前几条（不含固定条目）。 */
export const MEMORY_DEFAULT_TOP_K = 5;

export interface MemoryRecallEntry {
  filePath: string;
  name: string;
  type?: MemoryRecallType;
  description?: string;
  matchedTerms: readonly string[];
  score: number;
  snippet: string;
  /** 由用户固定而**无条件**注入（不参与打分，`matchedTerms` 因此为空）。 */
  pinned: boolean;
}

export interface RetrieveMemoryRecallInput {
  fileSystem: FileSystemPort;
  rootDir: string;
  /** 检索查询（通常是最新的用户消息）。 */
  query: string;
  topK?: number;
  signal?: AbortSignal;
}

export async function retrieveMemoryRecall(
  input: RetrieveMemoryRecallInput,
): Promise<MemoryRecallEntry[]> {
  const manifest = await scanMemoryManifest({
    fileSystem: input.fileSystem,
    rootDir: input.rootDir,
    ...(input.signal ? { signal: input.signal } : {}),
  });
  if (manifest.length === 0) return [];

  // 生命周期过滤（FR-18.M3）：被推翻的、已过期的条目不再注入。
  // 这里是**注入的最后一道闸**——判定可以慢慢做，但过期/失效的内容不该再进上下文。
  const nowMs = Date.now();
  const visible = manifest.filter(
    (entry) =>
      !entry.ignored &&
      entry.invalidated !== true &&
      (entry.expiresAtMs === undefined || entry.expiresAtMs > nowMs),
  );
  if (visible.length === 0) return [];

  const candidates =
    visible.length <= MEMORY_BODY_SCAN_LIMIT
      ? await readCandidatesWithBodies(input, visible)
      : visible.map(toManifestCandidate);

  const pinnedPaths = new Set(
    visible.filter((entry) => entry.pinned).map((entry) => entry.filePath),
  );
  const pinnedCandidates = candidates.filter((candidate) => pinnedPaths.has(candidate.filePath));
  const ranked = rankMemoryCandidates(
    candidates.filter((candidate) => !pinnedPaths.has(candidate.filePath)),
    input.query,
    { topK: input.topK ?? MEMORY_DEFAULT_TOP_K },
  );

  // 固定条目排在最前：它们的注入理由是用户的显式指令，而不是"这一轮更相关"。
  const selected = [...pinnedCandidates, ...ranked.map((entry) => entry.memory)];
  const bodies = new Map(
    await Promise.all(
      selected.map(async (candidate) => {
        return [candidate.filePath, await ensureBody(input, candidate)] as const;
      }),
    ),
  );

  return [
    ...pinnedCandidates.map((candidate) =>
      toEntry(candidate, bodies.get(candidate.filePath) ?? "", {
        matchedTerms: [],
        pinned: true,
        score: 0,
      }),
    ),
    ...ranked.map((entry) =>
      toEntry(entry.memory, bodies.get(entry.memory.filePath) ?? "", {
        matchedTerms: entry.matchedTerms,
        pinned: false,
        score: entry.score,
      }),
    ),
  ];
}

/**
 * 清单路径没读过正文时补一次读。
 *
 * 这一读**只作用于最终选中的条目**（固定条目 + top-k），不是整个清单：
 * 大目录下漏掉的正是"片段"，而注入块里空片段等于没有这条记忆。
 */
async function ensureBody(
  input: RetrieveMemoryRecallInput,
  candidate: MemoryCandidate,
): Promise<string> {
  if (candidate.text) return candidate.text;
  try {
    const read = await input.fileSystem.readTextFile({
      path: candidate.filePath,
      ...(input.signal ? { signal: input.signal } : {}),
    });
    return stripFrontmatter(read.content);
  } catch {
    // 单个文件读失败只影响这一条（它仍会出现，只是没有片段可给）。
    return "";
  }
}

function toEntry(
  candidate: MemoryCandidate,
  body: string,
  extra: { matchedTerms: readonly string[]; pinned: boolean; score: number },
): MemoryRecallEntry {
  return {
    description: candidate.description,
    filePath: candidate.filePath,
    matchedTerms: extra.matchedTerms,
    name: candidate.name,
    pinned: extra.pinned,
    score: extra.score,
    snippet: snippetOf(body),
    type: candidate.type,
  };
}

function toManifestCandidate(entry: MemoryManifestEntry): MemoryCandidate {
  return {
    description: entry.description,
    filePath: entry.filePath,
    mtimeMs: entry.mtimeMs,
    name: candidateName(entry),
    text: "",
    type: entry.type,
  };
}

/** 候选名：frontmatter 的 `name` → 描述 → 文件名（去掉 .md）。 */
function candidateName(entry: MemoryManifestEntry): string {
  return entry.name?.trim() || entry.description?.trim() || entry.filename.replace(/\.md$/u, "");
}

/** 并行读正文；单个文件读失败不影响其它条目（跳过即可）。 */
async function readCandidatesWithBodies(
  input: RetrieveMemoryRecallInput,
  manifest: readonly MemoryManifestEntry[],
): Promise<MemoryCandidate[]> {
  const settled = await Promise.allSettled(
    manifest.map(async (entry) => {
      const read = await input.fileSystem.readTextFile({
        path: entry.filePath,
        ...(input.signal ? { signal: input.signal } : {}),
      });
      return toCandidate(entry, stripFrontmatter(read.content));
    }),
  );
  return settled.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
}

function toCandidate(entry: MemoryManifestEntry, body: string): MemoryCandidate {
  return {
    description: entry.description,
    filePath: entry.filePath,
    mtimeMs: entry.mtimeMs,
    name: candidateName(entry),
    text: body,
    type: entry.type,
  };
}

/**
 * 去掉 YAML frontmatter：`name` / `description` 已经在清单里参与打分了，
 * 正文里再出现一遍只会让"命中次数"虚高（同一句话被数两遍）。
 */
export function stripFrontmatter(content: string): string {
  const normalized = content.replace(/^\uFEFF/u, "");
  if (!normalized.startsWith("---")) return normalized;
  const end = normalized.indexOf("\n---", 3);
  return end === -1 ? normalized : normalized.slice(end + 4).trimStart();
}

function snippetOf(body: string): string {
  const collapsed = body.replace(/\s+/gu, " ").trim();
  return collapsed.length <= MEMORY_SNIPPET_CHARS
    ? collapsed
    : `${collapsed.slice(0, MEMORY_SNIPPET_CHARS)}…`;
}

/**
 * 把检索结果拼成注入块。
 *
 * 刻意**只给片段与路径**，不整份塞进去：模型需要的是"有这条记忆、它在讲什么、要细节就去读文件"。
 * 路径必须给全——模型读它才能拿到完整内容，而这一步是它自己决定要不要付的代价。
 *
 * `[pinned]` 不是装饰：固定条目不是"这一轮更相关"，而是用户要求每次都带上；
 * 标出来模型才不会把它的存在理解成"当前话题与它有关"。
 */
export function formatMemoryRecall(entries: readonly MemoryRecallEntry[]): string | undefined {
  if (entries.length === 0) return undefined;
  const pinnedCount = entries.filter((entry) => entry.pinned).length;
  const lines = entries.map((entry) => {
    const tags = [entry.pinned ? "pinned" : undefined, entry.type].filter(Boolean).join(" ");
    const tag = tags ? `[${tags}] ` : "";
    const description = entry.description?.trim() ? ` — ${entry.description.trim()}` : "";
    return `- ${tag}${entry.name}${description}\n  ${entry.snippet}\n  file: ${entry.filePath}`;
  });
  return [
    "# Recalled memories",
    "",
    `The following ${entries.length} memory entr${entries.length === 1 ? "y" : "ies"} were selected as relevant to the current request.`,
    ...(pinnedCount > 0
      ? [
          `${pinnedCount} of them ${pinnedCount === 1 ? "is" : "are"} pinned by the user and included in every request.`,
        ]
      : []),
    "Read the file when you need the full text; do not assume the snippet is complete.",
    "",
    ...lines,
  ].join("\n");
}
