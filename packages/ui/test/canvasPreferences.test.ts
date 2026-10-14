import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_CANVAS_PREFERENCES,
  canvasPreferencesKey,
  readCanvasPreferences,
  writeCanvasPreferences,
  type CanvasPreferenceStorage,
} from "../src/app-shell/canvas/canvasPreferences.js";

/**
 * 画布本地偏好（PRD-Quin-Work.md FR-20.20 的"可开关"）。
 *
 * 三条要钉住的：
 * 1. **默认吸附开、网格关**：网格关是因为画布现在没有画网格——看不见的网格吸附只会让人以为拖不准；
 * 2. **坏数据回默认**：读不出来不能让画布出问题；
 * 3. **写进去的与下次读出来的一致**：写之前先过一遍读的清洗规则，否则会出现
 *    "存了 0.4 这种值，下次读出来变成别的"这种只在重启后暴露的差异。
 */

function fakeStorage(initial: Record<string, string> = {}): CanvasPreferenceStorage & {
  readonly value: () => string | undefined;
} {
  const data: Record<string, string> = { ...initial };
  return {
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    value: () => data[canvasPreferencesKey()],
  };
}

test("默认值：吸附开、网格关；没有存储时也照常给默认值", () => {
  assert.deepEqual(readCanvasPreferences(fakeStorage()), DEFAULT_CANVAS_PREFERENCES);
  assert.deepEqual(readCanvasPreferences(undefined), DEFAULT_CANVAS_PREFERENCES);
  assert.equal(DEFAULT_CANVAS_PREFERENCES.snapEnabled, true);
  assert.equal(DEFAULT_CANVAS_PREFERENCES.gridSize, 0, "网格默认关：画布还没画网格");
});

test("往返：开关存得回来；写进去的与读出来的一致（先清洗再写）", () => {
  const storage = fakeStorage();
  writeCanvasPreferences(storage, { gridSize: 8, snapEnabled: false });
  assert.deepEqual(readCanvasPreferences(storage), { gridSize: 8, snapEnabled: false });

  // 写之前先清洗：负数网格、非布尔开关都会被换回默认，而不是原样存进去。
  writeCanvasPreferences(storage, { gridSize: -5, snapEnabled: "yes" as never });
  assert.deepEqual(readCanvasPreferences(storage), DEFAULT_CANVAS_PREFERENCES);
  assert.deepEqual(JSON.parse(storage.value() ?? "{}"), DEFAULT_CANVAS_PREFERENCES);
});

test("坏数据与边界：非法 JSON、非对象、超大网格都按规则处理", () => {
  assert.deepEqual(
    readCanvasPreferences(fakeStorage({ [canvasPreferencesKey()]: "{ 不是 JSON" })),
    DEFAULT_CANVAS_PREFERENCES,
  );
  assert.deepEqual(
    readCanvasPreferences(fakeStorage({ [canvasPreferencesKey()]: '"字符串"' })),
    DEFAULT_CANVAS_PREFERENCES,
  );
  assert.deepEqual(
    readCanvasPreferences(fakeStorage({ [canvasPreferencesKey()]: JSON.stringify({ gridSize: 9999 }) })),
    { gridSize: 256, snapEnabled: true },
    "超大网格夹到上界",
  );
  assert.deepEqual(
    readCanvasPreferences(
      fakeStorage({ [canvasPreferencesKey()]: JSON.stringify({ gridSize: 8.7, snapEnabled: true }) }),
    ),
    { gridSize: 8, snapEnabled: true },
    "小数网格向下取整",
  );
});
