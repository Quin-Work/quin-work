import {
  DEFAULT_BOARD_BACKGROUND,
  isBoardBackgroundId,
  isBoardThemeMode,
  type BoardThemeMode,
} from "./boardToolbarModel.js";
import type { BoardGridId } from "./engine/index.js";

/**
 * 画板的本地偏好：背景样式、主题模式、拖动吸附。
 *
 * 与引擎开关（`luan:board-engine`）同一套做法：存在 localStorage，读失败或值不认识就按默认，
 * **不抛错、不留半截状态**——画布打不开比"背景回到圆点"严重得多。
 * 偏好属于"这台机器上的这个面板"，不进 Host 文档（那是别人共享的画布内容）。
 */

export const BOARD_BACKGROUND_STORAGE_KEY = "luan:board-background";
export const BOARD_SNAP_STORAGE_KEY = "luan:board-snap";
export const BOARD_THEME_STORAGE_KEY = "luan:board-theme";

export type BoardPreferenceKey =
  | typeof BOARD_BACKGROUND_STORAGE_KEY
  | typeof BOARD_SNAP_STORAGE_KEY
  | typeof BOARD_THEME_STORAGE_KEY;

export interface BoardPreferences {
  readonly background: BoardGridId;
  /** 拖动吸附（FR-20.20）：默认开——它是"手感"里最值钱的一条。 */
  readonly snap: boolean;
  readonly themeMode: BoardThemeMode;
}

type ReadableStorage = Pick<Storage, "getItem">;
type WritableStorage = Pick<Storage, "setItem">;

function readPreference(
  storage: ReadableStorage | undefined,
  key: BoardPreferenceKey,
): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch (error) {
    console.warn("[board] 读取本地偏好失败，按默认继续", error);
    return null;
  }
}

export function readBoardPreferences(storage: ReadableStorage | undefined): BoardPreferences {
  const background = readPreference(storage, BOARD_BACKGROUND_STORAGE_KEY);
  const snap = readPreference(storage, BOARD_SNAP_STORAGE_KEY);
  const themeMode = readPreference(storage, BOARD_THEME_STORAGE_KEY);
  return {
    background: isBoardBackgroundId(background) ? background : DEFAULT_BOARD_BACKGROUND,
    // 只在明确写了"关"时才关：没存过、存了看不懂的值，都当默认（开）。
    snap: snap !== "0" && snap !== "false",
    themeMode: isBoardThemeMode(themeMode) ? themeMode : "follow",
  };
}

export function writeBoardPreference(
  storage: WritableStorage | undefined,
  key: BoardPreferenceKey,
  value: string,
): void {
  try {
    storage?.setItem(key, value);
  } catch (error) {
    console.warn("[board] 保存本地偏好失败", error);
  }
}
