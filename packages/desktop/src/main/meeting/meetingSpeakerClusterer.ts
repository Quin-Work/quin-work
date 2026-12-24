/**
 * 远端说话人在线聚类（对齐 huiyi VoiceClusterer 的阈值与规则）。
 *
 * 规则：
 * - 与最近簇（按「和向量」余弦）≥ 0.55 → 归入该簇并累加；
 * - 否则只有「够长」（≥ 2 秒）的句子才开新簇，短句不建簇也不标注；
 * - 散簇（≤ 3 句且已静默 ≥ 10 句）若与某个主簇（> 3 句）相似 ≥ 0.55 → 折叠进主簇。
 * 主簇之间不会自动合并（两个真人簇中心也有 0.5–0.6 相似，合并必须由用户决定）。
 */

export const SPEAKER_JOIN_THRESHOLD = 0.55;
export const SPEAKER_NEW_MIN_SECONDS = 2.0;
export const SPEAKER_STRAY_MAX_LINES = 3;
export const SPEAKER_STRAY_QUIET_LINES = 10;
export const SPEAKER_STRAY_MERGE_THRESHOLD = 0.55;
/** 同一簇累计到这么多「实质句」后才在字幕里显示编号（对齐 huiyi SpeakerLabels.ShownAfter）。 */
export const SPEAKER_SHOWN_AFTER = 2;

/** 计算两个向量的余弦相似度；空向量、维度不一致或零向量返回 0。 */
export function cosineSimilarity(a: ArrayLike<number>, b: ArrayLike<number>): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let index = 0; index < a.length; index += 1) {
    const x = a[index]!;
    const y = b[index]!;
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator <= 1e-12 ? 0 : dot / denominator;
}

/** 将向量归一化为单位向量；全零（或长度为零）返回 null。 */
export function normalizeEmbedding(values: ArrayLike<number>): Float32Array | null {
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) sum += values[index]! * values[index]!;
  if (sum <= 0) return null;
  const scale = 1 / Math.sqrt(sum);
  const out = new Float32Array(values.length);
  for (let index = 0; index < values.length; index += 1) out[index] = values[index]! * scale;
  return out;
}

/** 求向量欧氏长度（模长）。 */
function lengthOf(values: ArrayLike<number>): number {
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) sum += values[index]! * values[index]!;
  return Math.sqrt(sum);
}

/** 求两向量点积（调用方自行除模长）。 */
function dotOf(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0;
  for (let index = 0; index < a.length; index += 1) dot += a[index]! * b[index]!;
  return dot;
}

/** 散簇折叠记录：源簇折叠进目标簇。 */
export interface SpeakerFold {
  from: number;
  into: number;
}

/** 单句标注结果：所属簇（短句不建簇时为 null）与本次触发的折叠记录。 */
export interface SpeakerClusterLabel {
  cluster: number | null;
  folded: SpeakerFold[];
}

export class SpeakerClusterer {
  /** 每簇的向量和（用累加代替均值，便于增量更新）。 */
  private readonly sums: Float32Array[] = [];
  /** 每簇累计句数。 */
  private readonly counts: number[] = [];
  /** 每簇最后一次命中时的行号（用于判断是否静默）。 */
  private readonly lastLine: number[] = [];
  /** 已处理的句子总数（行号计数器）。 */
  private lineNo = 0;
  /** 归入已有簇的相似度阈值。 */
  private readonly joinAt: number;
  /** 散簇折叠进主簇的相似度阈值。 */
  private readonly strayMergeAt: number;

  constructor(options: { joinAt?: number; strayMergeAt?: number } = {}) {
    this.joinAt = options.joinAt ?? SPEAKER_JOIN_THRESHOLD;
    this.strayMergeAt = options.strayMergeAt ?? SPEAKER_STRAY_MERGE_THRESHOLD;
  }

  /** 当前已建立的簇数量（含已被清空的簇占位）。 */
  get clusterCount(): number {
    return this.sums.length;
  }

  /** 返回某簇的单位质心；簇不存在或已清空返回 null。 */
  centroid(cluster: number): Float32Array | null {
    const sum = this.sums[cluster];
    if (!sum || (this.counts[cluster] ?? 0) === 0) return null;
    return normalizeEmbedding(sum);
  }

  /**
   * 为一句语音（embedding 需已 L2 归一化，seconds 为句时长秒数）打簇标。
   * 命中已有簇则累加；否则仅长句（≥ SPEAKER_NEW_MIN_SECONDS）才开新簇；短句返回 null。
   */
  label(embedding: Float32Array, seconds: number): SpeakerClusterLabel {
    this.lineNo += 1;
    let best = -1;
    let bestSim = -Infinity;
    for (let index = 0; index < this.sums.length; index += 1) {
      const sum = this.sums[index]!;
      if (sum.length !== embedding.length) continue;
      const length = lengthOf(sum);
      if (length <= 1e-12) continue;
      // embedding 已 L2 归一化，点积除以和向量模长即为余弦
      const sim = dotOf(embedding, sum) / length;
      if (sim > bestSim) {
        bestSim = sim;
        best = index;
      }
    }
    if (best >= 0 && bestSim >= this.joinAt) {
      const sum = this.sums[best]!;
      for (let index = 0; index < embedding.length; index += 1) {
        sum[index] = sum[index]! + embedding[index]!;
      }
      this.counts[best] = (this.counts[best] ?? 0) + 1;
      this.lastLine[best] = this.lineNo;
      return { cluster: best, folded: this.foldStrays() };
    }
    if (seconds >= SPEAKER_NEW_MIN_SECONDS) {
      this.sums.push(Float32Array.from(embedding));
      this.counts.push(1);
      this.lastLine.push(this.lineNo);
      return { cluster: this.sums.length - 1, folded: this.foldStrays() };
    }
    return { cluster: null, folded: this.foldStrays() };
  }

  /** 两簇直接合并（用户「改同名即合并」/折叠共用语义；这里只改聚类状态）。 */
  merge(from: number, into: number): void {
    if (from === into || from < 0 || into < 0 || from >= this.sums.length || into >= this.sums.length) {
      return;
    }
    const target = this.sums[into]!;
    const source = this.sums[from]!;
    if (target.length === source.length) {
      for (let index = 0; index < target.length; index += 1) {
        target[index] = target[index]! + source[index]!;
      }
    }
    // 清空源簇向量，使其后续永不参与匹配
    this.sums[from] = new Float32Array(source.length);
    this.counts[into] = (this.counts[into] ?? 0) + (this.counts[from] ?? 0);
    this.counts[from] = 0;
  }

  /** 扫描散簇：满足「≤ 3 句且静默 ≥ 10 句」且与主簇相似 ≥ 阈值则折叠。 */
  private foldStrays(): SpeakerFold[] {
    const folded: SpeakerFold[] = [];
    for (let stray = 0; stray < this.sums.length; stray += 1) {
      const count = this.counts[stray] ?? 0;
      if (count === 0 || count > SPEAKER_STRAY_MAX_LINES) continue;
      if (this.lineNo - (this.lastLine[stray] ?? 0) < SPEAKER_STRAY_QUIET_LINES) continue;
      let best = -1;
      let bestSim = -1;
      for (let main = 0; main < this.sums.length; main += 1) {
        if (main === stray || (this.counts[main] ?? 0) <= SPEAKER_STRAY_MAX_LINES) continue;
        const sim = cosineSimilarity(this.sums[stray]!, this.sums[main]!);
        if (sim > bestSim) {
          bestSim = sim;
          best = main;
        }
      }
      if (best < 0 || bestSim < this.strayMergeAt) continue;
      const from = stray;
      const into = best;
      this.merge(from, into);
      folded.push({ from, into });
    }
    return folded;
  }
}
