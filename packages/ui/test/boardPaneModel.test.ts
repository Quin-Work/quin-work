import assert from "node:assert/strict";
import test from "node:test";
import {
  BOARD_BACKGROUNDS,
  BOARD_THEME_MODES,
  BOARD_THEME_MODE_LABELS,
  BOARD_TOOLS,
  DEFAULT_BOARD_BACKGROUND,
  isBoardBackgroundId,
  isBoardThemeMode,
  resolveBoardTheme,
} from "../src/board/boardToolbarModel.js";
import {
  BOARD_BACKGROUND_STORAGE_KEY,
  BOARD_THEME_STORAGE_KEY,
  readBoardPreferences,
  writeBoardPreference,
} from "../src/board/boardPreferences.js";
import { resetZoomCamera, screenToPage } from "../src/board/engine/editor/camera.js";
import { GRID_IDS } from "../src/board/engine/palette.js";
import { TOOL_IDS, isToolId } from "../src/board/engine/editor/tools.js";

/**
 * 画板顶栏 / 工具条的模型测试：工具清单、背景清单、主题模式、本地偏好，
 * 外加"回到 100%"的相机公式。这些是界面背后的规则，钉在这里比钉在组件里可靠。
 */

test("工具清单：不重复；除 image（选图插入动作）外都是引擎认识的工具", () => {
  const ids = BOARD_TOOLS.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const entry of BOARD_TOOLS) {
    if (entry.id === "image") continue;
    assert.ok(isToolId(entry.id), `${entry.id} 不是引擎的工具`);
    assert.match(entry.labelId, /^canvas\.board\.tool\./);
  }
});

test("工具清单：官方 12 项全量露出（文字/便签点按即写，图片是选图插入动作）", () => {
  const exposed = new Set<string>(BOARD_TOOLS.map((entry) => entry.id));
  for (const id of TOOL_IDS) assert.ok(exposed.has(id), `${id} 未进 dock`);
  assert.ok(exposed.has("image"));
  assert.equal(exposed.size, TOOL_IDS.length + 1);
});

test("背景选项与引擎的 GRID_IDS 一一对应，默认值在清单里", () => {
  assert.deepEqual(
    BOARD_BACKGROUNDS.map((entry) => entry.id),
    [...GRID_IDS],
  );
  assert.ok(BOARD_BACKGROUNDS.some((entry) => entry.id === DEFAULT_BOARD_BACKGROUND));
  for (const entry of BOARD_BACKGROUNDS) {
    assert.match(entry.labelId, /^canvas\.board\.background\./);
  }
});

test("isBoardBackgroundId / isBoardThemeMode 只认已知值", () => {
  assert.equal(isBoardBackgroundId("dots"), true);
  assert.equal(isBoardBackgroundId("grid"), false);
  assert.equal(isBoardBackgroundId(null), false);
  assert.equal(isBoardThemeMode("follow"), true);
  assert.equal(isBoardThemeMode("dark"), true);
  assert.equal(isBoardThemeMode("zai-dark"), false);
  assert.equal(isBoardThemeMode(null), false);
});

test("主题模式：每个都有文案 key", () => {
  for (const mode of BOARD_THEME_MODES) {
    assert.match(BOARD_THEME_MODE_LABELS[mode], /^canvas\.board\.theme\./);
  }
});

test("resolveBoardTheme：follow 跟应用走，其余用显式选择", () => {
  assert.equal(resolveBoardTheme("follow", "light"), "light");
  assert.equal(resolveBoardTheme("follow", "dark"), "dark");
  assert.equal(resolveBoardTheme("light", "dark"), "light");
  assert.equal(resolveBoardTheme("dark", "light"), "dark");
});

function memoryStorage(seed: Record<string, string> = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (key: string): string | null => map.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      map.set(key, value);
    },
  };
}

test("本地偏好：没存过 → 默认背景 + 跟随应用", () => {
  const preferences = readBoardPreferences(memoryStorage());
  assert.equal(preferences.background, DEFAULT_BOARD_BACKGROUND);
  assert.equal(preferences.themeMode, "follow");
});

test("本地偏好：认识的值照读", () => {
  const preferences = readBoardPreferences(
    memoryStorage({ [BOARD_BACKGROUND_STORAGE_KEY]: "iso", [BOARD_THEME_STORAGE_KEY]: "dark" }),
  );
  assert.equal(preferences.background, "iso");
  assert.equal(preferences.themeMode, "dark");
});

test("本地偏好：不认识的值按默认，不抛错", () => {
  const preferences = readBoardPreferences(
    memoryStorage({ [BOARD_BACKGROUND_STORAGE_KEY]: "spiral", [BOARD_THEME_STORAGE_KEY]: "neon" }),
  );
  assert.equal(preferences.background, DEFAULT_BOARD_BACKGROUND);
  assert.equal(preferences.themeMode, "follow");
});

test("本地偏好：storage 抛错（隐私模式）也不炸，读按默认、写静默", () => {
  const broken = {
    getItem: (): string | null => {
      throw new Error("denied");
    },
    setItem: (): void => {
      throw new Error("denied");
    },
  };
  const preferences = readBoardPreferences(broken);
  assert.equal(preferences.background, DEFAULT_BOARD_BACKGROUND);
  assert.equal(preferences.themeMode, "follow");
  assert.doesNotThrow(() => writeBoardPreference(broken, BOARD_THEME_STORAGE_KEY, "light"));
});

test("写偏好：写进 storage；storage 缺失时静默", () => {
  const storage = memoryStorage();
  writeBoardPreference(storage, BOARD_BACKGROUND_STORAGE_KEY, "ruled");
  assert.equal(storage.getItem(BOARD_BACKGROUND_STORAGE_KEY), "ruled");
  assert.doesNotThrow(() => writeBoardPreference(undefined, BOARD_THEME_STORAGE_KEY, "light"));
});

test("resetZoomCamera：比例回到 1，视口中心看到的页面点不动", () => {
  const view = { w: 800, h: 600 };
  const camera = { x: -120, y: 40, z: 2.5 };
  const before = screenToPage(camera, view.w / 2, view.h / 2);
  const reset = resetZoomCamera(camera, view);
  assert.equal(reset.z, 1);
  const after = screenToPage(reset, view.w / 2, view.h / 2);
  assert.ok(Math.abs(after.x - before.x) < 1e-9);
  assert.ok(Math.abs(after.y - before.y) < 1e-9);
});
