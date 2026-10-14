/**
 * 画布的本地偏好（PRD-Luan-Work.md FR-20.20 的"可开关"）。
 *
 * 与"上次看哪张画布"（`canvasActiveDocument.ts`）同类，但**不按 scope 分区**：
 * "要不要吸附"是这台机器上这个人的习惯，不该因为这个会话那个会话而变。
 *
 * 两条刻意的取舍：
 * - **只存真正有意义的键**：吸附开关（默认开）。网格步长留着字段但默认 0（关）——
 *   画布现在**没有画网格**，一个看不见的网格吸附只会让人以为"拖不准"，所以先不做；
 * - **坏数据一律回默认**：读不出来就按默认值走，不让画布因为这个打不开。
 */

const CANVAS_PREFERENCES_KEY = "luan-canvas-preferences";

/** 网格步长（内容单位）的上界：再大就已经不是"网格"而是"分格"了。 */
const MAX_GRID_SIZE = 256;

export interface CanvasPreferences {
  /** 拖动时是否吸附到其他条目（默认开）。 */
  readonly snapEnabled: boolean;
  /** 网格步长；0 表示不吸网格（默认，见文件头）。 */
  readonly gridSize: number;
}

export const DEFAULT_CANVAS_PREFERENCES: CanvasPreferences = {
  gridSize: 0,
  snapEnabled: true,
};

export interface CanvasPreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function canvasPreferencesKey(): string {
  return CANVAS_PREFERENCES_KEY;
}

export function readCanvasPreferences(
  storage: CanvasPreferenceStorage | undefined,
): CanvasPreferences {
  if (!storage) return DEFAULT_CANVAS_PREFERENCES;
  try {
    const raw = storage.getItem(CANVAS_PREFERENCES_KEY);
    if (!raw) return DEFAULT_CANVAS_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<CanvasPreferences> | null;
    if (!parsed || typeof parsed !== "object") return DEFAULT_CANVAS_PREFERENCES;
    const gridSize = Number(parsed.gridSize);
    return {
      gridSize:
        Number.isFinite(gridSize) && gridSize > 0
          ? Math.min(MAX_GRID_SIZE, Math.floor(gridSize))
          : DEFAULT_CANVAS_PREFERENCES.gridSize,
      snapEnabled:
        typeof parsed.snapEnabled === "boolean"
          ? parsed.snapEnabled
          : DEFAULT_CANVAS_PREFERENCES.snapEnabled,
    };
  } catch {
    return DEFAULT_CANVAS_PREFERENCES;
  }
}

export function writeCanvasPreferences(
  storage: CanvasPreferenceStorage | undefined,
  preferences: CanvasPreferences,
): void {
  if (!storage) return;
  try {
    // 写之前先过一遍读的规则：这样"存进去的"与"下次读出来的"永远一致。
    const sanitized = readCanvasPreferences({
      getItem: () => JSON.stringify(preferences),
      setItem: () => undefined,
    });
    storage.setItem(CANVAS_PREFERENCES_KEY, JSON.stringify(sanitized));
  } catch {
    // 写不进去不是致命错误（隐私模式、配额满）：本次会话内的开关照样生效。
  }
}
