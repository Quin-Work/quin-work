/**
 * 桌宠平移的纯计算部分：速度、每帧步进与边界反向。
 * 不接触 Electron / DOM，便于在 Node 中直接单测。
 */
import {
  PET_VISIBLE_ENVELOPE,
  resolveEnvelopeOffsets,
  type Envelope,
  type PetLayout,
  type WindowRect,
  type WorkArea,
} from "./desktopPetGeometry.js";

export type WalkDirection = "left" | "right";

/** 平移定时器周期（约 30fps）。 */
export const PET_WALK_FRAME_MS = 33;
/** 速度系数：每秒移动 cellWidth × 0.9 像素，宠物越大走得越快。 */
export const PET_WALK_SPEED_CELL_RATIO = 0.9;

/** 每秒位移（像素 / 秒）。 */
export function resolveWalkSpeed(layout: PetLayout): number {
  return layout.cellWidth * PET_WALK_SPEED_CELL_RATIO;
}

/** 每帧位移（像素 / 帧）；主进程按 33ms 一拍调用。 */
export function resolveWalkStepPx(
  layout: PetLayout,
  frameMs: number = PET_WALK_FRAME_MS,
): number {
  return (resolveWalkSpeed(layout) * frameMs) / 1000;
}

export interface WalkStepInput {
  /** 当前窗口 bounds；x 允许是带小数累加值。 */
  bounds: WindowRect;
  workArea: WorkArea;
  layout: PetLayout;
  direction: WalkDirection;
  /** 本帧位移（像素）。 */
  stepPx: number;
  envelope?: Envelope;
}

export interface WalkStepResult {
  /** 下一帧窗口 x（未取整；调用方 setPosition 时再取整）。 */
  x: number;
  /** 下一帧方向；触边时已反向。 */
  direction: WalkDirection;
  /** 本帧是否触到左/右边界并反向。 */
  hitBoundary: boolean;
  /** 工作区可用水平空间不足（比宠物可见包络还窄），保持静止。 */
  blocked: boolean;
}

/**
 * 计算下一帧窗口位置。
 *
 * 钳制公式沿用 clampWindowPosition：窗口 x 的合法区间为
 *   [workArea.x - envelope.left, workArea.x + workArea.width - envelope.right]
 * 这样保证「可见包络」而不是整个透明窗口贴住工作区边缘。
 * 区间宽度 = 工作区宽 - 可见包络宽；不大于 0 时原地静止，避免抖动。
 */
export function computeWalkStep(input: WalkStepInput): WalkStepResult {
  const { bounds, workArea, layout, direction, stepPx } = input;
  const offsets = resolveEnvelopeOffsets(
    layout,
    input.envelope ?? PET_VISIBLE_ENVELOPE,
  );
  const minX = workArea.x - offsets.left;
  const maxX = workArea.x + workArea.width - offsets.right;
  // 可用行程不足：保持静止，方向也不翻转，等待下一次上报重新裁决。
  if (maxX - minX <= 0) {
    return {
      x: bounds.x,
      direction,
      hitBoundary: false,
      blocked: true,
    };
  }
  // 起点可能因外部移动越界：先收进合法区间，避免一帧跳跃。
  const startX = Math.min(Math.max(bounds.x, minX), maxX);
  const delta = direction === "right" ? stepPx : -stepPx;
  let nextX = startX + delta;
  let nextDirection = direction;
  let hitBoundary = false;
  if (delta > 0 && nextX >= maxX) {
    nextX = maxX;
    nextDirection = "left";
    hitBoundary = true;
  } else if (delta < 0 && nextX <= minX) {
    nextX = minX;
    nextDirection = "right";
    hitBoundary = true;
  }
  return { x: nextX, direction: nextDirection, hitBoundary, blocked: false };
}
