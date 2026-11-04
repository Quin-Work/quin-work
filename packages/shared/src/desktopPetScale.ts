/**
 * 桌宠悬浮大小倍率与设置页百分比刻度。
 *
 * 语义（相对当前基准大小；滑块 50%–100%，以 75% 为中点对称）：
 * - 百分比 `75%` = 倍率 `1.0` = 当前基准大小（默认值，位于滑块中点）；
 * - 百分比 `50%` = 倍率 `2/3`（基准大小的 2/3，下限）；
 * - 百分比 `100%` = 倍率 `4/3`（基准大小的 4/3，上限）；
 * - 两者映射关系为 `倍率 = 百分比 / 75`。
 *
 * 旧版本保存过 `1.0~1.5` 的倍率：schema 会把它们钳制到 `[2/3, 4/3]`，不会出现异常尺寸。
 */

/** 倍率下限：当前基准大小的 2/3（对应滑块 50%）。 */
export const DESKTOP_PET_SCALE_MIN = 2 / 3;
/** 倍率上限：当前基准大小的 4/3（对应滑块 100%）。 */
export const DESKTOP_PET_SCALE_MAX = 4 / 3;
/** 默认倍率：保持当前宠物大小（对应滑块中点 75%）。 */
export const DESKTOP_PET_SCALE_DEFAULT = 1;

/** 设置页滑块最小百分比。 */
export const DESKTOP_PET_PERCENT_MIN = 50;
/** 设置页滑块最大百分比。 */
export const DESKTOP_PET_PERCENT_MAX = 100;
/** 滑块中点百分比：倍率 1.0 对应的刻度，也是百分比↔倍率的换算基准。 */
export const DESKTOP_PET_PERCENT_DEFAULT = 75;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 百分比（50~100）→ 倍率（2/3~4/3）：`scale = percent / 75`，越界值钳制。
 * 非有限数字回落到默认倍率，避免脏输入进入布局计算。
 */
export function desktopPetPercentToScale(percent: number): number {
  if (!Number.isFinite(percent)) return DESKTOP_PET_SCALE_DEFAULT;
  const clamped = clamp(percent, DESKTOP_PET_PERCENT_MIN, DESKTOP_PET_PERCENT_MAX);
  return clamped / DESKTOP_PET_PERCENT_DEFAULT;
}

/**
 * 倍率（2/3~4/3）→ 百分比（50~100）：`percent = scale * 75`，
 * 越界值钳制到滑块范围并取整，保证刻度停在合法整数上。
 * 非有限数字回落到中点百分比（默认大小）。
 */
export function desktopPetScaleToPercent(scale: number): number {
  if (!Number.isFinite(scale)) return DESKTOP_PET_PERCENT_DEFAULT;
  const clamped = clamp(scale, DESKTOP_PET_SCALE_MIN, DESKTOP_PET_SCALE_MAX);
  return Math.round(
    clamp(
      clamped * DESKTOP_PET_PERCENT_DEFAULT,
      DESKTOP_PET_PERCENT_MIN,
      DESKTOP_PET_PERCENT_MAX,
    ),
  );
}
