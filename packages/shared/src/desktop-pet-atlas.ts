/**
 * Codex v2 图集契约（TS 侧唯一真相）。
 *
 * 必须与 scripts/pet_atlas_spec.py 保持一致：
 * 前者供渲染层运行时使用，后者供构建期校验/生成使用。
 */

export const PET_ATLAS_CELL_WIDTH = 192;
export const PET_ATLAS_CELL_HEIGHT = 208;
export const PET_ATLAS_COLUMNS = 8;
/** Quin 主图集行数：契约 11 行 + 扩展 sleeping。 */
export const PET_ATLAS_QUIN_ROWS = 12;
/** Codex 派生包行数。 */
export const PET_ATLAS_CODEX_ROWS = 11;
export const PET_ATLAS_WIDTH = PET_ATLAS_CELL_WIDTH * PET_ATLAS_COLUMNS; // 1536
export const PET_ATLAS_HEIGHT = PET_ATLAS_CELL_HEIGHT * PET_ATLAS_QUIN_ROWS; // 2496
export const PET_ATLAS_CODEX_HEIGHT = PET_ATLAS_CELL_HEIGHT * PET_ATLAS_CODEX_ROWS; // 2288

/** 视线死区半径（单元格像素）：光标离宠物中心过近时回落到正面 idle。 */
export const PET_LOOK_DEADZONE_PX = 30;
/**
 * 视线最大跟随距离（单元格像素）：超出后回落到 idle。
 *
 * 视线行是静态帧、没有呼吸动画；光标停在屏幕另一头时若一直跟随，
 * 宠物会长时间保持同一帧，失去 idle 的呼吸感。800px 是「能感知到你但不会一直死盯」的折中。
 */
export const PET_LOOK_MAX_DISTANCE_PX = 800;
/** 注视最近的区域（窗口内）用的角度分档。 */
export const PET_LOOK_STEP_DEGREES = 22.5;

export type PetAtlasRowKey =
  | "idle"
  | "running-right"
  | "running-left"
  | "waving"
  | "jumping"
  | "failed"
  | "waiting"
  | "running"
  | "review"
  | "look-000"
  | "look-180"
  | "sleeping";

export interface PetAtlasRowSpec {
  readonly row: number;
  readonly key: PetAtlasRowKey;
  readonly frames: number;
  /** 每帧停留时长，长度等于 frames；static 行为空节奏（全 0）。 */
  readonly durationsMs: readonly number[];
  readonly loop: boolean;
  /** 静态行：列由视线角度决定，不自动播放。 */
  readonly static: boolean;
}

const repeat = (value: number, count: number): number[] => Array.from({ length: count }, () => value);

export const ATLAS_ROWS: readonly PetAtlasRowSpec[] = [
  { row: 0, key: "idle", frames: 6, durationsMs: [280, 110, 110, 140, 140, 320], loop: true, static: false },
  { row: 1, key: "running-right", frames: 8, durationsMs: [...repeat(120, 7), 220], loop: true, static: false },
  { row: 2, key: "running-left", frames: 8, durationsMs: [...repeat(120, 7), 220], loop: true, static: false },
  { row: 3, key: "waving", frames: 4, durationsMs: [140, 140, 140, 280], loop: false, static: false },
  { row: 4, key: "jumping", frames: 5, durationsMs: [140, 140, 140, 140, 280], loop: false, static: false },
  { row: 5, key: "failed", frames: 8, durationsMs: [...repeat(140, 7), 240], loop: false, static: false },
  { row: 6, key: "waiting", frames: 6, durationsMs: [...repeat(150, 5), 260], loop: true, static: false },
  { row: 7, key: "running", frames: 6, durationsMs: [...repeat(120, 5), 220], loop: true, static: false },
  { row: 8, key: "review", frames: 6, durationsMs: [...repeat(150, 5), 280], loop: true, static: false },
  { row: 9, key: "look-000", frames: 8, durationsMs: repeat(0, 8), loop: false, static: true },
  { row: 10, key: "look-180", frames: 8, durationsMs: repeat(0, 8), loop: false, static: true },
  { row: 11, key: "sleeping", frames: 8, durationsMs: [...repeat(300, 7), 420], loop: true, static: false },
];

const ROW_BY_KEY = new Map<PetAtlasRowKey, PetAtlasRowSpec>(
  ATLAS_ROWS.map((row) => [row.key, row]),
);

export function atlasRowForKey(key: PetAtlasRowKey): PetAtlasRowSpec {
  const row = ROW_BY_KEY.get(key);
  if (!row) throw new Error(`unknown atlas row: ${key}`);
  return row;
}

/**
 * 把「光标相对宠物单元格中心的偏移」换算为视线格。
 *
 * 屏幕坐标 y 向下为正；契约规定 000° 指向正上方，因此以 (dx, -dy) 求角。
 * 距离不大于 deadzonePx（含边界）视为没有方向向量，回落到正面 idle（返回 null）；
 * 距离超过 maxDistancePx（不含边界）视为「离得太远」，同样回落到 idle。
 */
export function resolveLookCell(
  dx: number,
  dy: number,
  deadzonePx = PET_LOOK_DEADZONE_PX,
  maxDistancePx = PET_LOOK_MAX_DISTANCE_PX,
): { row: number; col: number } | null {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  const distance = Math.hypot(dx, dy);
  if (distance <= deadzonePx) return null;
  if (distance > maxDistancePx) return null;
  const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const normalized = (angle + 360) % 360;
  const index = Math.round(normalized / PET_LOOK_STEP_DEGREES) % 16;
  return { row: index < 8 ? 9 : 10, col: index % 8 };
}

export type PetLifecycle =
  | "idle"
  | "waiting"
  | "running"
  | "review"
  | "failed"
  | "jumping"
  | "waving"
  | "walking"
  | "sleeping";

export interface PetLifecycleFacts {
  /** 需要用户处理的会话数（权限/提问）。 */
  attentionCount: number;
  /** 正在运行的会话数。 */
  runningCount: number;
  /** 完成边沿（completionToken 递增）。 */
  justCompleted: boolean;
  /** 错误边沿（本帧内出现 error 会话）。 */
  justFailed: boolean;
  /** 用户刚刚点了宠物。 */
  userInteracted: boolean;
  /** 任务刚起步，先播一轮 review。 */
  taskJustStarted: boolean;
  /** 走动方向；null 表示不处于走动状态。 */
  walkingDirection: "left" | "right" | null;
  /** 是否处于入睡状态。 */
  sleeping: boolean;
}

/** 高优先级状态覆盖低优先级状态，顺序不可调整（有单测守护）。 */
export function resolvePetLifecycle(facts: PetLifecycleFacts): PetLifecycle {
  if (facts.attentionCount > 0) return "waiting";
  if (facts.runningCount > 0) return facts.taskJustStarted ? "review" : "running";
  if (facts.justFailed) return "failed";
  if (facts.justCompleted) return "jumping";
  if (facts.userInteracted) return "waving";
  if (facts.walkingDirection) return "walking";
  if (facts.sleeping) return "sleeping";
  return "idle";
}
