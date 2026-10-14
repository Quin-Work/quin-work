import { useRef, useState } from "react";
import {
  readBoardPreferences,
  writeBoardPreference,
  BOARD_BACKGROUND_STORAGE_KEY,
  BOARD_SNAP_STORAGE_KEY,
  BOARD_THEME_STORAGE_KEY,
  type BoardPreferences,
} from "@/board/boardPreferences.js";
import { resolveBoardTheme, type BoardThemeMode } from "@/board/boardToolbarModel.js";
import type { BoardGridId } from "@/board/engine/index.js";
import { boardStorage } from "@/board/useBoardSnapshotSave.js";

/**
 * 画板外观偏好（背景 / 主题模式 / 吸附）的唯一所有者：
 * 偏好持久化、明暗解析、"引擎只在挂载时读一次外观"的初始值都在这里。
 * 引擎创建后的增量同步（setTheme / setGrid / setSnap）也归这个 hook 管。
 */
export function useBoardAppearance(input: {
  readonly appTheme: "light" | "dark";
}): {
  readonly appearance: { readonly background: BoardGridId; readonly theme: "light" | "dark" };
  readonly changeBackground: (background: BoardGridId) => void;
  readonly changeThemeMode: (mode: BoardThemeMode) => void;
  readonly preferences: BoardPreferences;
  readonly theme: "light" | "dark";
  readonly toggleSnap: () => void;
} {
  const { appTheme } = input;
  const [preferences, setPreferences] = useState<BoardPreferences>(() =>
    readBoardPreferences(boardStorage()),
  );
  const theme = resolveBoardTheme(preferences.themeMode, appTheme);
  const initialAppearance = useRef<{ background: BoardGridId; theme: "light" | "dark" } | null>(
    null,
  );
  if (initialAppearance.current === null) {
    initialAppearance.current = { background: preferences.background, theme };
  }
  const appearance = initialAppearance.current;

  const changeBackground = (background: BoardGridId): void => {
    writeBoardPreference(boardStorage(), BOARD_BACKGROUND_STORAGE_KEY, background);
    setPreferences((current) => ({ ...current, background }));
  };

  const changeThemeMode = (themeMode: BoardThemeMode): void => {
    writeBoardPreference(boardStorage(), BOARD_THEME_STORAGE_KEY, themeMode);
    setPreferences((current) => ({ ...current, themeMode }));
  };

  const toggleSnap = (): void => {
    const snap = !preferences.snap;
    writeBoardPreference(boardStorage(), BOARD_SNAP_STORAGE_KEY, snap ? "1" : "0");
    setPreferences((current) => ({ ...current, snap }));
  };

  return {
    appearance,
    changeBackground,
    changeThemeMode,
    preferences,
    theme,
    toggleSnap,
  };
}
