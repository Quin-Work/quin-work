import type { MemoryRecallType } from "./types.js";

/**
 * 记忆检索的打分（PRD-Quin-Work.md FR-18.M2 的关键词侧）。
 *
 * 要解决的问题很具体：现在把 `MEMORY.md` **全文**（截断 200 行 / 25k 字符）塞进上下文，
 * 与当前问题无关的记忆也一起进去，随着记忆变多只会越来越糟。检索的第一版不需要向量：
 * **按关键词打分取 top-k** 就能把绝大部分噪音挡掉，而它可测、无依赖、离线可用
 * （本地 embedding 属于 FR-3.11，还没做）。
 *
 * 三个刻意的设计：
 * 1. **中文要切双字**：中文没有词边界，按空白切词会让"提交前先跑测试"这类查询一个词都切不出来，
 *    于是检索永远为空。这里对 CJK 连续片段切**相邻双字**（bigram），是无需词典的通用做法。
 * 2. **字段权重不同**：命中 `name` 比命中正文更有意义（名字是这条记忆的主旨），
 *    所以 name 权重最高、description 次之、正文最低。
 * 3. **短记忆不吃亏也不占便宜**：用命中词数 / √(长度) 做长度归一，否则一条长记忆靠"什么都提一句"
 *    就能压过精确匹配的短记忆。
 */

export interface MemoryCandidate {
  /** 记忆文件名（`name` 字段或文件名）。 */
  name: string;
  description?: string;
  filePath: string;
  /** 正文（不含 frontmatter）。 */
  text: string;
  type?: MemoryRecallType;
  mtimeMs?: number;
}

export interface RankedMemory {
  memory: MemoryCandidate;
  score: number;
  /** 命中的查询词（去重、保序）——用于向用户解释"为什么这条被选中"。 */
  matchedTerms: readonly string[];
}

export interface RankMemoryOptions {
  /** 取前几条；缺省 5。 */
  topK?: number;
  /** 分数下限；低于它的候选直接丢弃（避免"全都有一点点像"时把噪音塞进上下文）。 */
  minScore?: number;
}

const DEFAULT_TOP_K = 5;
const DEFAULT_MIN_SCORE = 1;
const WEIGHT_NAME = 3;
const WEIGHT_DESCRIPTION = 2;
const WEIGHT_BODY = 1;
/** 正文里同一个词重复出现时，收益递减——重复不等于更相关。 */
const BODY_REPEAT_CAP = 3;

/** 停用词：查询里出现它们不构成"相关"。中英各一小撮，足够挡掉最常见的噪音。 */
const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "you",
  "are",
  "was",
  "not",
  "但是",
  "然后",
  "如果",
  "这个",
  "那个",
  "我们",
  "你们",
  "他们",
  "可以",
  "需要",
  "应该",
]);

/**
 * 查询/文本 → 词条（去重、保序）。
 *
 * CJK 连续片段切相邻双字，ASCII 按非字母数字切；单字 CJK 不入索引（噪音太大），
 * 这样"提交前先跑测试"会得到「提交/交前/前先/先跑/跑测/测试」这类 bigram。
 */
export function tokenize(input: string): string[] {
  const tokens: string[] = [];
  const seen = new Set<string>();
  const push = (token: string) => {
    if (token.length === 0 || STOP_WORDS.has(token) || seen.has(token)) return;
    seen.add(token);
    tokens.push(token);
  };

  for (const segment of input.toLowerCase().split(/[^\p{Script=Han}\p{L}\p{N}_]+/u)) {
    if (!segment) continue;
    const hasCjk = /\p{Script=Han}/u.test(segment);
    if (!hasCjk) {
      // 纯 ASCII 片段：整段作为词（长度 ≥2 才有意义）
      if (segment.length >= 2) push(segment);
      continue;
    }
    // 混合片段：按 CJK / 非 CJK 交替切，再分别处理
    for (const part of segment.matchAll(/[\p{Script=Han}]+|[^\p{Script=Han}]+/gu)) {
      const chunk = part[0];
      if (!/\p{Script=Han}/u.test(chunk)) {
        if (chunk.length >= 2) push(chunk);
        continue;
      }
      if (chunk.length === 1) continue;
      for (let index = 0; index < chunk.length - 1; index += 1) {
        push(chunk.slice(index, index + 2));
      }
    }
  }
  return tokens;
}

function countOccurrences(haystack: string, needle: string): number {
  if (!haystack || !needle) return 0;
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}

/** 单条候选的打分（导出以便单独测试权重规则）。 */
export function scoreMemory(
  memory: MemoryCandidate,
  terms: readonly string[],
): {
  matchedTerms: string[];
  score: number;
} {
  const name = memory.name.toLowerCase();
  const description = (memory.description ?? "").toLowerCase();
  const body = memory.text.toLowerCase();
  let raw = 0;
  const matched: string[] = [];

  for (const term of terms) {
    let termScore = 0;
    if (name.includes(term)) {
      termScore += WEIGHT_NAME;
    }
    if (description.includes(term)) {
      termScore += WEIGHT_DESCRIPTION;
    }
    const bodyHits = Math.min(countOccurrences(body, term), BODY_REPEAT_CAP);
    termScore += bodyHits * WEIGHT_BODY;
    if (termScore > 0) {
      matched.push(term);
      raw += termScore;
    }
  }

  if (raw === 0) return { matchedTerms: [], score: 0 };
  // 长度归一：只按**正文长度**做温和惩罚（log 级），因为"靠什么都说一句取胜"的只有正文。
  // 不把 name/description 长度算进来——那会惩罚描述性的文件名，并把"名字短"当成更相关。
  const lengthPenalty = 1 + Math.log2(1 + body.length / 200);
  const normalized = raw / lengthPenalty;
  // 多词命中额外加权：同时提到两三个查询词比同一个词重复出现更能说明相关。
  const coverage = 1 + Math.min(matched.length - 1, 3) * 0.25;
  return { matchedTerms: matched, score: normalized * coverage };
}

/**
 * 检索主入口：按查询取最相关的若干条。
 *
 * 查询为空（或全是停用词）时返回**空数组**：没有查询就没有"相关"这回事，
 * 这时注入任何记忆都是赌博，交给调用方决定是否退回别的策略。
 */
export function rankMemoryCandidates(
  candidates: readonly MemoryCandidate[],
  query: string,
  options: RankMemoryOptions = {},
): RankedMemory[] {
  const terms = tokenize(query);
  if (terms.length === 0) return [];
  const topK = options.topK ?? DEFAULT_TOP_K;
  const minScore = options.minScore ?? DEFAULT_MIN_SCORE;
  if (topK <= 0) return [];

  return candidates
    .map((memory) => {
      const { matchedTerms, score } = scoreMemory(memory, terms);
      return { matchedTerms, memory, score };
    })
    .filter((entry) => entry.score >= minScore)
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      // 平手时新记忆优先：刚写下的往往更贴近当前工作。
      return (right.memory.mtimeMs ?? 0) - (left.memory.mtimeMs ?? 0);
    })
    .slice(0, topK)
    .map((entry) => ({
      matchedTerms: entry.matchedTerms,
      memory: entry.memory,
      score: Math.round(entry.score * 100) / 100,
    }));
}
