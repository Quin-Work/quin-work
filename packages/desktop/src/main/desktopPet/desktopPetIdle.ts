/**
 * 系统级空闲判定：主进程只维护「最近一次系统级活动时间」，
 * 达到阈值后向渲染层发出走动/睡眠请求。
 *
 * 这里全部是纯函数，便于在 Node 中直接测试时间与基线推进逻辑；
 * 计时来源（16ms 光标轮询、窗口 focus、宠物页点击）由运行时接线。
 */

/** 空闲 10 分钟请求走动。 */
export const IDLE_WALK_AFTER_MS = 10 * 60_000;
/** 空闲 60 分钟请求睡眠。 */
export const IDLE_SLEEP_AFTER_MS = 60 * 60_000;
/** 光标位移超过该像素视为一次系统级活动（与轮询频率无关）。 */
export const CURSOR_ACTIVITY_DISTANCE_PX = 2;

/** 系统级空闲触发的动作类型；与 shared 的 DesktopPetIdleAction 保持一致。 */
export type IdleAction = "walk" | "sleep";

export interface IdleTrackerState {
  /** 最近一次系统级活动时间（光标移动 / 窗口聚焦 / 点击宠物）。 */
  lastActivityAt: number;
  /** 走动计时基线：触发走动后推进，避免同一段空闲里每轮询都重复请求。 */
  walkBaselineAt: number;
  /** 睡眠计时基线：按「距上次活动 60 分钟」触发，触发后推进。 */
  sleepBaselineAt: number;
  /** 已触发过睡眠：出现新的系统活动前不再请求走动。 */
  asleep: boolean;
}

/** 创建空闲跟踪器；启动时刻视为一次活动，避免刚启动就立即走动。 */
export function createIdleTracker(nowMs: number): IdleTrackerState {
  return {
    lastActivityAt: nowMs,
    walkBaselineAt: nowMs,
    sleepBaselineAt: nowMs,
    asleep: false,
  };
}

/** 记录一次系统级活动：三个基线全部回到当前时刻，并退出睡眠标记。 */
export function markIdleActivity(state: IdleTrackerState, nowMs: number): IdleTrackerState {
  return {
    lastActivityAt: nowMs,
    walkBaselineAt: nowMs,
    sleepBaselineAt: nowMs,
    asleep: false,
  };
}

/**
 * 判断光标是否发生了系统级活动。
 * 位移按欧氏距离计算，严格超过 2px 才算活动；首次采样（prev 为 null）不算。
 */
export function isCursorActivity(
  previous: { x: number; y: number } | null,
  next: { x: number; y: number },
): boolean {
  if (!previous) return false;
  const dx = next.x - previous.x;
  const dy = next.y - previous.y;
  return dx * dx + dy * dy > CURSOR_ACTIVITY_DISTANCE_PX * CURSOR_ACTIVITY_DISTANCE_PX;
}

export interface IdleEvaluation {
  /** 推进后的跟踪器（触发动作时基线已重置）。 */
  state: IdleTrackerState;
  /** 本轮要请求的动作；null 表示尚未达到阈值或已被睡眠标记抑制。 */
  action: IdleAction | null;
}

/**
 * 维护光标活动锚点：返回本轮是否发生活动，以及下一次比较用的锚点。
 *
 * 锚点只在「累计位移超过 2px」时前移，因此慢速移动（每帧不足 2px）也会在
 * 累积超过阈值后被识别成活动；若每帧都覆盖锚点，慢速移动将永远检测不到。
 * 首次采样（previous 为 null）只建立锚点，不算活动。
 */
export function trackCursorActivity(
  previous: { x: number; y: number } | null,
  next: { x: number; y: number },
): { active: boolean; anchor: { x: number; y: number } } {
  if (!previous) return { active: false, anchor: { x: next.x, y: next.y } };
  if (isCursorActivity(previous, next)) {
    return { active: true, anchor: { x: next.x, y: next.y } };
  }
  return { active: false, anchor: previous };
}

/**
 * 按当前时刻评估空闲状态。
 *
 * - 距上次活动不足 10 分钟：无动作；
 * - 距上次活动满 60 分钟：请求睡眠（优先于走动），并把两个基线都推进到当前时刻；
 * - 距走动基线满 10 分钟且尚未入睡：请求走动，并只推进走动基线。
 *
 * 走动用「触发即重置」的独立基线，保证走动结束后重新开始计 10 分钟；
 * 睡眠仍按距上次活动的总时长计算，不受走动触发影响。
 */
export function evaluateIdle(state: IdleTrackerState, nowMs: number): IdleEvaluation {
  // 已触发睡眠后保持沉睡，直到出现新的系统级活动（markIdleActivity 清除标记），
  // 避免同一段长时间空闲里反复请求睡眠或再次走动。
  if (state.asleep) return { state, action: null };
  if (nowMs - state.lastActivityAt < IDLE_WALK_AFTER_MS) {
    return { state, action: null };
  }
  if (nowMs - state.sleepBaselineAt >= IDLE_SLEEP_AFTER_MS) {
    return {
      state: {
        ...state,
        walkBaselineAt: nowMs,
        sleepBaselineAt: nowMs,
        asleep: true,
      },
      action: "sleep",
    };
  }
  if (!state.asleep && nowMs - state.walkBaselineAt >= IDLE_WALK_AFTER_MS) {
    return {
      state: { ...state, walkBaselineAt: nowMs },
      action: "walk",
    };
  }
  return { state, action: null };
}
