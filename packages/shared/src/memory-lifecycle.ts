/**
 * 记忆条目的**生命周期判定**（PRD-Luan-Work.md FR-18.M3）。
 *
 * 这一层只做"该留还是该淘汰"的**判定**，不删文件：判定是纯函数，删除是另一个显式动作
 * （`applyMemorySweepPlan` 之外的调用方负责）。这样"淘汰任务"在真正动手之前永远可以被审阅一遍——
 * 记忆一旦删错是无法恢复的用户私有内容，静默删除是最不该出现的行为。
 *
 * 五类淘汰理由，各自的判据都很保守：
 * - `expired`：`expiresAtMs` 已过（TTL 到期）；
 * - `invalidated`：已被新事实推翻（`invalidated: true`）；
 * - `low-confidence`：`confidence` **明确低于**阈值——缺省（没评过）**不算**低置信度；
 * - `duplicate`：与另一条语义高度重合，保留"更好的那条"；
 * - `stale`：长期未更新且没有任何标记（未固定、未引用），落入阈值窗口。
 *
 * 三条不可破的规则：
 * 1. **固定的条目不淘汰**（用户显式固定 = 明确意图，永远优先于启发式）；
 * 2. **淘汰必须有替代或依据**：重复项只有在"另一条更好"时才被标记淘汰，且每次只淘汰较差的一方；
 * 3. **同分时保守**：无法判断谁更好时**都不淘汰**，把选择交给人（宁多留，不误删）。
 */

/**
 * 生命周期判定需要的元数据子集。
 *
 * 刻意用**结构类型**而不是 import services 里的 `ProjectMemoryMetadata`：
 * 判定是纯算法，CLI（apps/luan-cli）与 UI（packages/services）都要用，
 * 而两边不能互相依赖。服务层的元数据对象天然满足这个形状。
 */
export interface MemoryLifecycleMetadata {
  pinned?: boolean;
  ignored?: boolean;
  /** 0–1；缺省 = 没评过（**不等于低分**）。 */
  confidence?: number;
  /** 到期时间戳；过了即视为过期。 */
  expiresAtMs?: number;
  /** 已被新事实推翻。 */
  invalidated?: boolean;
}

export interface MemoryLifecycleEntry {
  /** 文件标识（相对路径或文件名；调用方决定粒度）。 */
  id: string;
  metadata: MemoryLifecycleMetadata;
  /** 用于重复判定的正文（调用方传已抽取的文本）。 */
  text: string;
  /** 最后更新时间（毫秒）；缺省表示未知，不参与"陈旧"判定。 */
  updatedAtMs?: number;
}

export type MemorySweepReason =
  | "expired"
  | "invalidated"
  | "low-confidence"
  | "duplicate"
  | "stale";

export interface MemorySweepDecision {
  id: string;
  reason: MemorySweepReason;
  /** 给人看的判据（进日志与审计；不要让它成为程序判断的输入）。 */
  detail: string;
  /** 重复项：被判定"更好"的那条（保留），用于解释为什么淘汰的是这一条。 */
  supersededBy?: string;
}

export interface MemorySweepPlan {
  decisions: MemorySweepDecision[];
  /** 明确保留的条目（含固定项、重复组里更好的一方）。 */
  keep: string[];
}

export interface MemorySweepOptions {
  nowMs: number;
  /** 低置信度阈值：只有**明确给出且低于**它才淘汰。 */
  minConfidence?: number;
  /** 重复判定的相似度阈值（0–1），默认 0.85。 */
  duplicateSimilarity?: number;
  /** 陈旧窗口：超过这段时间未更新且无标记的条目进入淘汰候选，默认 180 天。 */
  staleAfterMs?: number;
}

const DEFAULT_MIN_CONFIDENCE = 0.3;
const DEFAULT_DUPLICATE_SIMILARITY = 0.85;
const DEFAULT_STALE_AFTER_MS = 180 * 24 * 60 * 60 * 1000;

export function planMemorySweep(
  entries: readonly MemoryLifecycleEntry[],
  options: MemorySweepOptions,
): MemorySweepPlan {
  const minConfidence = options.minConfidence ?? DEFAULT_MIN_CONFIDENCE;
  const similarityThreshold = options.duplicateSimilarity ?? DEFAULT_DUPLICATE_SIMILARITY;
  const staleAfterMs = options.staleAfterMs ?? DEFAULT_STALE_AFTER_MS;

  const decisions: MemorySweepDecision[] = [];
  const decided = new Set<string>();
  const keep = new Set<string>();

  // 1) 固定项先豁免：后面的判定都不再考虑它们，避免"固定了却被去重淘汰"这种反直觉结果。
  for (const entry of entries) {
    if (entry.metadata.pinned === true) keep.add(entry.id);
  }

  // 2) 逐条硬判据。
  for (const entry of entries) {
    if (keep.has(entry.id)) continue;
    if (entry.metadata.invalidated === true) {
      decisions.push({
        detail: "已被新事实推翻（invalidated）",
        id: entry.id,
        reason: "invalidated",
      });
      decided.add(entry.id);
      continue;
    }
    if (entry.metadata.expiresAtMs !== undefined && entry.metadata.expiresAtMs <= options.nowMs) {
      decisions.push({
        detail: `已过期（expiresAt=${new Date(entry.metadata.expiresAtMs).toISOString()}）`,
        id: entry.id,
        reason: "expired",
      });
      decided.add(entry.id);
      continue;
    }
    if (entry.metadata.confidence !== undefined && entry.metadata.confidence < minConfidence) {
      decisions.push({
        detail: `置信度 ${entry.metadata.confidence} 低于阈值 ${minConfidence}`,
        id: entry.id,
        reason: "low-confidence",
      });
      decided.add(entry.id);
      continue;
    }
    if (
      entry.updatedAtMs !== undefined &&
      options.nowMs - entry.updatedAtMs > staleAfterMs &&
      entry.metadata.confidence === undefined
    ) {
      // 只对"从未评过分"的条目用时间淘汰：评过分但置信度达标的条目，时间旧不代表没用。
      decisions.push({
        detail: `超过 ${Math.round(staleAfterMs / (24 * 60 * 60 * 1000))} 天未更新且无置信度评分`,
        id: entry.id,
        reason: "stale",
      });
      decided.add(entry.id);
    }
  }

  // 3) 去重：只看还没被判淘汰的条目，两两比较，淘汰较差的一方。
  //    固定项**参与比较**（它是最该保留的一方），但永远不会是被淘汰的一方——
  //    否则"固定了一条，再冒出一条重复的"就没人能压住重复项了。
  const candidates = entries.filter((entry) => !decided.has(entry.id));
  for (let left = 0; left < candidates.length; left += 1) {
    const first = candidates[left]!;
    if (decided.has(first.id)) continue;
    for (let right = left + 1; right < candidates.length; right += 1) {
      const second = candidates[right]!;
      if (decided.has(second.id)) continue;
      if (textSimilarity(first.text, second.text) < similarityThreshold) continue;
      const worse = pickWorse(first, second);
      if (!worse) continue;
      const better = worse === first ? second : first;
      decisions.push({
        detail: `与 ${better.id} 内容高度重合`,
        id: worse.id,
        reason: "duplicate",
        supersededBy: better.id,
      });
      decided.add(worse.id);
      keep.add(better.id);
    }
  }

  for (const entry of entries) {
    if (!decided.has(entry.id)) keep.add(entry.id);
  }

  return { decisions, keep: [...keep].sort() };
}

/**
 * 谁更"差"（应被淘汰）。判断顺序刻意是**显式信号优先**：
 * 置信度 → 更新时间 → 无法判断时返回 null（都不淘汰）。
 */
function pickWorse(
  first: MemoryLifecycleEntry,
  second: MemoryLifecycleEntry,
): MemoryLifecycleEntry | null {
  // 固定项优先保留：用户显式固定过的一方不该因为"置信度更低"被淘汰。
  if (first.metadata.pinned !== second.metadata.pinned) {
    return first.metadata.pinned ? second : first;
  }
  const firstConfidence = first.metadata.confidence;
  const secondConfidence = second.metadata.confidence;
  if (firstConfidence !== undefined && secondConfidence !== undefined) {
    if (firstConfidence !== secondConfidence) {
      return firstConfidence < secondConfidence ? first : second;
    }
  } else if (firstConfidence !== undefined) {
    return second;
  } else if (secondConfidence !== undefined) {
    return first;
  }

  if (first.updatedAtMs !== undefined && second.updatedAtMs !== undefined) {
    if (first.updatedAtMs !== second.updatedAtMs) {
      return first.updatedAtMs < second.updatedAtMs ? first : second;
    }
  }
  // 既没有置信度也没有更新时间可比：保守——都不淘汰。
  return null;
}

/** 词袋 Jaccard 相似度：中文按字、英文/数字按词，去标点与空白。 */
export function textSimilarity(left: string, right: string): number {
  const leftTokens = tokenize(left);
  const rightTokens = tokenize(right);
  if (leftTokens.size === 0 || rightTokens.size === 0) {
    return left === right ? 1 : 0;
  }
  let intersection = 0;
  for (const token of leftTokens) {
    if (rightTokens.has(token)) intersection += 1;
  }
  const union = leftTokens.size + rightTokens.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function tokenize(text: string): Set<string> {
  const normalized = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  if (normalized.length === 0) return new Set();
  const tokens = new Set<string>();
  for (const word of normalized.split(/\s+/u)) {
    if (/^[\p{Script=Han}]+$/u.test(word)) {
      // 中文没有词边界：用双字滑窗（与记忆检索的切词方式一致，避免整句当一个 token）。
      for (let index = 0; index + 2 <= word.length; index += 1) {
        tokens.add(word.slice(index, index + 2));
      }
      if (word.length === 1) tokens.add(word);
      continue;
    }
    tokens.add(word);
  }
  return tokens;
}
