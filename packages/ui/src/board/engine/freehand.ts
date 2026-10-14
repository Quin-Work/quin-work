/**
 * 铅笔的墨：把原始指针轨迹变成一条填充轮廓——宽度随压感呼吸（鼠标则随速度），
 * 笔尖起收出锋。这是 perfect-freehand 思路的一个紧凑实现：
 * 先平滑输入，再给每个点一个半径，沿脊线向两侧偏移，最后封口。
 *
 * 出处：移植自 Quickdraw v0.2.0（MIT）`packages/core/src/freehand.js`，
 * 见本目录 `LICENSE-quickdraw.md`；参数与算法保持一致。
 */

/** 输入：扁平 `[x, y, 压力, …]` 三元组（压力 0..1，0.5 = 没有读数）。 */
export interface StrokeOutlineOptions {
  size?: number;
  thinning?: number;
  streamline?: number;
  simulate?: boolean;
  taper?: boolean;
}

/** 输出：扁平 `[x, y, …]` 闭合轮廓多边形。 */
export function strokeOutline(
  pts: readonly number[],
  { size = 4, thinning = 0.55, streamline = 0.32, simulate = true, taper = true }: StrokeOutlineOptions = {},
): number[] {
  const count = Math.floor(pts.length / 3);
  if (count === 0) return [];
  if (count === 1) {
    // 单击留下一个点。
    return dotOutline(pts[0] as number, pts[1] as number, size / 2);
  }

  // 1. streamline：指数跟随，平滑抖动又不滞后转角。
  const smooth: number[] = Array.from({ length: count * 2 }, () => 0);
  smooth[0] = pts[0] as number;
  smooth[1] = pts[1] as number;
  for (let index = 1; index < count; index += 1) {
    smooth[index * 2] =
      (smooth[(index - 1) * 2] as number) +
      ((pts[index * 3] as number) - (smooth[(index - 1) * 2] as number)) * (1 - streamline);
    smooth[index * 2 + 1] =
      (smooth[(index - 1) * 2 + 1] as number) +
      ((pts[index * 3 + 1] as number) - (smooth[(index - 1) * 2 + 1] as number)) * (1 - streamline);
  }

  // 2. 每个点的半径来自压力——设备真实上报时用真实值，否则按速度模拟（快 = 细，像真笔）。
  const radii: number[] = Array.from({ length: count }, () => 0);
  let velocity = 0;
  for (let index = 0; index < count; index += 1) {
    let pressure = pts[index * 3 + 2] as number;
    const hasReading = pressure > 0 && pressure !== 0.5;
    if (!hasReading && simulate) {
      const distance =
        index === 0
          ? 0
          : Math.hypot(
              (smooth[index * 2] as number) - (smooth[(index - 1) * 2] as number),
              (smooth[index * 2 + 1] as number) - (smooth[(index - 1) * 2 + 1] as number),
            );
      velocity += (Math.min(1, distance / (size * 1.8)) - velocity) * 0.35;
      pressure = 1 - velocity * 0.75;
    } else if (!hasReading) {
      pressure = 0.6;
    }
    radii[index] = Math.max(0.35, (size / 2) * (1 - thinning + thinning * pressure));
  }
  // 两端出锋：笔画起收都收成尖。
  if (taper) {
    const tip = Math.min(count, 6);
    for (let index = 0; index < tip; index += 1) {
      const k = (index + 1) / (tip + 1);
      radii[index] = (radii[index] as number) * (0.4 + 0.6 * k);
      radii[count - 1 - index] = (radii[count - 1 - index] as number) * (0.4 + 0.6 * k);
    }
  }

  // 3. 沿脊线向两侧偏移。
  const left: number[] = [];
  const right: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const x = smooth[index * 2] as number;
    const y = smooth[index * 2 + 1] as number;
    const previousX = smooth[Math.max(0, index - 1) * 2] as number;
    const previousY = smooth[Math.max(0, index - 1) * 2 + 1] as number;
    const nextX = smooth[Math.min(count - 1, index + 1) * 2] as number;
    const nextY = smooth[Math.min(count - 1, index + 1) * 2 + 1] as number;
    let dx = nextX - previousX;
    let dy = nextY - previousY;
    const length = Math.hypot(dx, dy);
    if (length < 0.001) {
      // 原点重复（原地停顿）：第一段给一个默认法向，后续点沿用已有的偏移。
      if (left.length > 0) continue;
      dx = 1;
      dy = 0;
    } else {
      dx /= length;
      dy /= length;
    }
    const radius = radii[index] as number;
    left.push(x - dy * radius, y + dx * radius);
    right.push(x + dy * radius, y - dx * radius);
  }
  if (left.length === 0) {
    return dotOutline(smooth[0] as number, smooth[1] as number, radii[0] as number);
  }

  // 4. 缝合：左侧出去、圆头封口、右侧回来。
  const out: number[] = left.slice();
  capInto(
    out,
    smooth[(count - 1) * 2] as number,
    smooth[(count - 1) * 2 + 1] as number,
    right[right.length - 2] as number,
    right[right.length - 1] as number,
    left[left.length - 2] as number,
    left[left.length - 1] as number,
  );
  for (let index = right.length - 2; index >= 0; index -= 2) {
    out.push(right[index] as number, right[index + 1] as number);
  }
  capInto(
    out,
    smooth[0] as number,
    smooth[1] as number,
    left[0] as number,
    left[1] as number,
    right[0] as number,
    right[1] as number,
  );
  return out;
}

/** 圆头：绕中心 c 从点 a 到点 b 的短弧。 */
function capInto(
  out: number[],
  cx: number,
  cy: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): void {
  const start = Math.atan2(ay - cy, ax - cx);
  let end = Math.atan2(by - cy, bx - cx);
  while (end < start) end += Math.PI * 2;
  const radius = Math.hypot(ax - cx, ay - cy);
  const steps = Math.max(2, Math.ceil((end - start) / 0.5));
  for (let index = 1; index < steps; index += 1) {
    const angle = start + ((end - start) * index) / steps;
    out.push(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
  }
  out.push(bx, by);
}

function dotOutline(x: number, y: number, r: number): number[] {
  const out: number[] = [];
  const radius = Math.max(r, 0.75);
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    out.push(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  return out;
}
