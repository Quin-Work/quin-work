/**
 * Radix 下拉（`components/ui/select`）不接受空字符串作为选项值，
 * 而设置页里「跟随默认 / 无」恰好就用空串表示（持久化格式如此，不改）。
 *
 * 于是在控件边界做一次双向映射：进控件时空串 → 哨兵值，出控件时哨兵值 → 空串。
 * 只影响界面，落盘的 JSON 里仍然是 `""`（或字段缺席）。
 */

/** 空串在控件里的替身：取一个业务 id / 枚举值不可能撞上的形状。 */
export const SETTINGS_SELECT_NONE = "__none__";

export function toSettingsSelectValue(value: string): string {
  return value === "" ? SETTINGS_SELECT_NONE : value;
}

export function fromSettingsSelectValue(value: string): string {
  return value === SETTINGS_SELECT_NONE ? "" : value;
}
