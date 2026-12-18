/**
 * 滚动截图重叠匹配（纯函数，不依赖 Electron/DOM）。
 *
 * 每帧图像是选区矩形按设备像素截出来的 RGBA/BGRA 字节（等宽等高）。
 * 向下滚动 d 行后，新帧满足 `next[y] === prev[y + d]`（y ∈ [0, height - d)），
 * 新的内容是新帧末尾的 d 行。函数在 d ∈ [1, height - minOverlapRows] 里找平均
 * 通道差最小的候选，超过阈值判为未匹配（页面没滚动或滚动过快/有动画）。
 */

/** 两个 RGB(A) 行之间平均每通道允许的最大绝对差（0–255）。 */
export const SCROLL_MATCH_MAX_CHANNEL_DIFF_DEFAULT = 8;
/** 参与匹配的行至少占截取高度的比例。 */
export const SCROLL_MATCH_MIN_OVERLAP_RATIO_DEFAULT = 0.2;
/** 采样行列上限：控制单次匹配的运算量。 */
const MAX_SAMPLE_ROWS = 24;
const MAX_SAMPLE_COLUMNS = 96;

export interface ScrollAdvanceOptions {
  minOverlapRatio?: number;
  maxChannelDiff?: number;
}

export interface ScrollAdvanceResult {
  /** 新内容行数（向下滚动的行数）；0 表示画面未变化。 */
  advance: number;
  /** 是否找到可靠的重叠匹配；false 时调用方应停止滚动并给出提示。 */
  matched: boolean;
  /** 最佳候选的平均每通道差异（调试/测试用）。 */
  diff?: number;
}

function channelAt(bytes: Uint8Array, offset: number): number {
  return bytes[offset] ?? 0;
}

/** 计算同一像素采样点在不同行偏移下的平均绝对差。 */
function averageDiff(
  prev: Uint8Array,
  next: Uint8Array,
  stride: number,
  rowOffset: number,
  overlapRows: number,
  columns: number[],
): number {
  const rowCount = Math.min(MAX_SAMPLE_ROWS, overlapRows);
  let total = 0;
  let samples = 0;
  for (let r = 0; r < rowCount; r += 1) {
    const row = rowCount === 1 ? 0 : Math.floor((r * (overlapRows - 1)) / (rowCount - 1));
    const prevRowStart = (rowOffset + row) * stride;
    const nextRowStart = row * stride;
    for (const col of columns) {
      const prevOffset = prevRowStart + col * 4;
      const nextOffset = nextRowStart + col * 4;
      // 比较 BGR 三通道即可，alpha 在桌面截屏里恒为不透明。
      total += Math.abs(channelAt(prev, prevOffset) - channelAt(next, nextOffset));
      total += Math.abs(channelAt(prev, prevOffset + 1) - channelAt(next, nextOffset + 1));
      total += Math.abs(channelAt(prev, prevOffset + 2) - channelAt(next, nextOffset + 2));
      samples += 3;
    }
  }
  return samples === 0 ? Number.POSITIVE_INFINITY : total / samples;
}

function buildColumnSamples(width: number): number[] {
  const count = Math.max(1, Math.min(width, MAX_SAMPLE_COLUMNS));
  const columns: number[] = [];
  for (let i = 0; i < count; i += 1) {
    columns.push(count === 1 ? 0 : Math.floor((i * (width - 1)) / (count - 1)));
  }
  return columns;
}

export function computeScrollAdvance(
  prev: Uint8Array,
  next: Uint8Array,
  width: number,
  height: number,
  options: ScrollAdvanceOptions = {},
): ScrollAdvanceResult {
  const safeWidth = Math.floor(width);
  const safeHeight = Math.floor(height);
  if (safeWidth <= 0 || safeHeight <= 0) return { advance: 0, matched: false };
  const stride = safeWidth * 4;
  const requiredBytes = stride * safeHeight;
  if (prev.byteLength < requiredBytes || next.byteLength < requiredBytes) {
    return { advance: 0, matched: false };
  }
  const maxDiff = options.maxChannelDiff ?? SCROLL_MATCH_MAX_CHANNEL_DIFF_DEFAULT;
  const minOverlapRatio =
    options.minOverlapRatio ?? SCROLL_MATCH_MIN_OVERLAP_RATIO_DEFAULT;
  const minOverlapRows = Math.max(1, Math.floor(safeHeight * minOverlapRatio));
  const columns = buildColumnSamples(safeWidth);

  // 先看是否完全没滚动（画面一致）。
  const unchangedDiff = averageDiff(prev, next, stride, 0, safeHeight, columns);
  if (unchangedDiff <= maxDiff) return { advance: 0, matched: true, diff: unchangedDiff };

  let bestDiff = Number.POSITIVE_INFINITY;
  let bestAdvance = 0;
  const maxAdvance = safeHeight - minOverlapRows;
  for (let d = 1; d <= maxAdvance; d += 1) {
    const diff = averageDiff(prev, next, stride, d, safeHeight - d, columns);
    // 严格更小才替换：并列时保留更大的重叠（更小的 d），避免漏掉内容。
    if (diff < bestDiff - 0.01) {
      bestDiff = diff;
      bestAdvance = d;
      if (bestDiff <= 0.5) break;
    }
  }
  if (bestAdvance > 0 && bestDiff <= maxDiff) {
    return { advance: bestAdvance, matched: true, diff: bestDiff };
  }
  return { advance: 0, matched: false, diff: bestDiff };
}
