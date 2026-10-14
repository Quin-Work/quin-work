import type { ModelInputMessage } from "@luan/contracts";

export const MEMORY_RECALL_TYPES = ["user", "feedback", "project", "reference"] as const;

export type MemoryRecallType = (typeof MEMORY_RECALL_TYPES)[number];

export interface MemoryManifestEntry {
  description?: string;
  /**
   * frontmatter 里的 `name`（记忆的短标识）。
   *
   * 必须带上它：检索打分里"命中名字"是最强的信号，而这个字段此前没进清单，
   * 于是名字与描述不一致时（`name: release-checklist` / `description: 发布检查清单`）
   * 打分只能看到描述，等于丢掉最准的那一列。
   */
  name?: string;
  filePath: string;
  filename: string;
  mtimeMs: number;
  type?: MemoryRecallType;
  /**
   * 用户固定的记忆（frontmatter `metadata.pinned`）：**每轮都注入**，不参与打分竞争。
   *
   * 这是用户对检索结果的人工修正——"我知道这条重要，别让关键词把它漏掉"。
   * 与 `ignored` 一起构成"检索调不准时的两条退路"（比删除可逆）。
   */
  pinned: boolean;
  /** 用户忽略的记忆（frontmatter `metadata.ignored`）：文件还在，但不进检索。 */
  ignored: boolean;
  /**
   * 生命周期字段（FR-18.M3）：
   * - `confidence`：抽取时对"以后还有用"的把握（0–1）；缺省 = 没评过（**不等于低分**）；
   * - `expiresAtMs`：TTL 到期时间；过了就不再注入；
   * - `invalidated`：已被新事实推翻，保留文件但不再注入。
   */
  confidence?: number;
  expiresAtMs?: number;
  invalidated?: boolean;
}

export interface MemorySelectorResult {
  selectedKnowledgeIds: string[];
  selectedMemories: string[];
}

export interface RecalledMemory {
  content: string;
  filePath: string;
  header: string;
  limit?: number;
  mtimeMs: number;
  revisionId?: string;
  sizeBytes: number;
}

export interface MemoryRecallState {
  manifest?: MemoryManifestEntry[];
  recalledContentCharacters: number;
  recalledPaths: Set<string>;
  selectorMessages?: ModelInputMessage[];
}

export interface MemorySelectorResult {
  selectedKnowledgeIds: string[];
  selectedMemories: string[];
}

export interface RecalledMemory {
  content: string;
  filePath: string;
  header: string;
  limit?: number;
  mtimeMs: number;
  revisionId?: string;
  sizeBytes: number;
}

export interface MemoryRecallState {
  manifest?: MemoryManifestEntry[];
  recalledContentCharacters: number;
  recalledPaths: Set<string>;
  selectorMessages?: ModelInputMessage[];
}
