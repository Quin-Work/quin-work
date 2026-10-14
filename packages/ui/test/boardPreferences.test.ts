import assert from "node:assert/strict";
import test from "node:test";
import {
  BOARD_BACKGROUND_STORAGE_KEY,
  BOARD_SNAP_STORAGE_KEY,
  BOARD_THEME_STORAGE_KEY,
  readBoardPreferences,
  writeBoardPreference,
} from "../src/board/boardPreferences.js";
import { DEFAULT_BOARD_BACKGROUND } from "../src/board/boardToolbarModel.js";

/**
 * 画板本地偏好的用例（背景 / 吸附 / 主题模式）。
 *
 * 这一层的契约只有两条：**读不到就按默认**、**从不抛错**。所以这里把"没存过""存了看不懂的值"
 * "storage 直接抛错"三种情况都钉住——画布打不开比"偏好回到默认"严重得多。
 */

function memoryStorage(seed: Record<string, string> = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (key: string): string | null => map.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      map.set(key, value);
    },
  };
}

const brokenStorage = {
  getItem: (): string | null => {
    throw new Error("denied");
  },
  setItem: (): void => {
    throw new Error("denied");
  },
};

test("默认：圆点背景、吸附开着、主题跟随应用", () => {
  const preferences = readBoardPreferences(memoryStorage());
  assert.equal(preferences.background, DEFAULT_BOARD_BACKGROUND);
  assert.equal(preferences.snap, true);
  assert.equal(preferences.themeMode, "follow");
});

test("吸附：只有明确写了关才关（看不动懂的值仍按默认开）", () => {
  assert.equal(readBoardPreferences(memoryStorage({ [BOARD_SNAP_STORAGE_KEY]: "0" })).snap, false);
  assert.equal(
    readBoardPreferences(memoryStorage({ [BOARD_SNAP_STORAGE_KEY]: "false" })).snap,
    false,
  );
  assert.equal(readBoardPreferences(memoryStorage({ [BOARD_SNAP_STORAGE_KEY]: "1" })).snap, true);
  assert.equal(
    readBoardPreferences(memoryStorage({ [BOARD_SNAP_STORAGE_KEY]: "随便" })).snap,
    true,
  );
});

test("写进去读得回来（三个键各走一遍）", () => {
  const storage = memoryStorage();
  writeBoardPreference(storage, BOARD_SNAP_STORAGE_KEY, "0");
  writeBoardPreference(storage, BOARD_BACKGROUND_STORAGE_KEY, "iso");
  writeBoardPreference(storage, BOARD_THEME_STORAGE_KEY, "dark");
  const preferences = readBoardPreferences(storage);
  assert.equal(preferences.snap, false);
  assert.equal(preferences.background, "iso");
  assert.equal(preferences.themeMode, "dark");
});

test("storage 抛错：读按默认、写静默（不能让偏好挡住画布）", () => {
  const preferences = readBoardPreferences(brokenStorage);
  assert.equal(preferences.background, DEFAULT_BOARD_BACKGROUND);
  assert.equal(preferences.snap, true);
  assert.equal(preferences.themeMode, "follow");
  assert.doesNotThrow(() => writeBoardPreference(brokenStorage, BOARD_SNAP_STORAGE_KEY, "0"));
  assert.doesNotThrow(() => writeBoardPreference(undefined, BOARD_SNAP_STORAGE_KEY, "0"));
});
