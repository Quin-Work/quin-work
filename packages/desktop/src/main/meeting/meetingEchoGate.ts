/**
 * 麦克风路回声去重（文本级，对齐 huiyi 的 LCS 思路）。
 *
 * 外放时麦克风也会收到远端声音，同一句会出现 remote + local 两条。规则：
 * 字符级 LCS 相似度 `2*LCS/(|a|+|b|) ≥ 0.6`，且两句开始时间相差 ≤ 15 秒，视为回声，
 * 丢弃较晚到达的 local 句（保留 remote）。只比较去标点空白后的文本；过短句（< 4 字）不判重，
 * 避免把「嗯」「好的」这种应答误杀。
 */

export const ECHO_SIMILARITY_THRESHOLD = 0.6;
export const ECHO_TIME_WINDOW_MS = 15_000;
export const ECHO_MIN_CHARS = 4;
/** 单侧比较文本的最大字符数，限制 LCS 的 O(m*n) 开销。 */
const MAX_COMPARE_CHARS = 240;

/** 去除空白、标点与符号并转小写，便于跨标点比较同一句话。 */
function normalizeForCompare(text: string): string {
  return text.replace(/[\s\p{P}\p{S}]+/gu, "").toLowerCase();
}

/** 字符级最长公共子序列长度（滚动数组实现）。 */
function lcsLength(a: string, b: string): number {
  const rows = a.length;
  const cols = b.length;
  let previous = new Uint16Array(cols + 1);
  let current = new Uint16Array(cols + 1);
  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      current[j + 1] = a[i] === b[j] ? previous[j]! + 1 : Math.max(previous[j + 1]!, current[j]!);
    }
    [previous, current] = [current, previous];
    current.fill(0);
  }
  return previous[cols]!;
}

/** 判断两段文本是否为同一句的回声重复（忽略标点空白、大小写与过短句）。 */
export function isEchoDuplicate(a: string, b: string): boolean {
  const left = normalizeForCompare(a).slice(0, MAX_COMPARE_CHARS);
  const right = normalizeForCompare(b).slice(0, MAX_COMPARE_CHARS);
  if (left.length < ECHO_MIN_CHARS || right.length < ECHO_MIN_CHARS) return false;
  const lcs = lcsLength(left, right);
  return (2 * lcs) / (left.length + right.length) >= ECHO_SIMILARITY_THRESHOLD;
}

/** 在近期句子列表中查找是否存在时间窗内的回声重复。 */
export function findRecentEcho(
  text: string,
  recent: readonly { text: string; startMs: number }[],
  startMs: number,
): boolean {
  return recent.some(
    (entry) =>
      Math.abs(entry.startMs - startMs) <= ECHO_TIME_WINDOW_MS && isEchoDuplicate(text, entry.text),
  );
}
