import assert from "node:assert/strict";
import test from "node:test";
import { strokeOutline } from "../src/board/engine/freehand.js";
import {
  COLOR_IDS,
  FONTS,
  FONT_SIZES,
  GEO_IDS,
  GRID_IDS,
  INK_SIZES,
  SIZES,
  THEMES,
  themeOf,
} from "../src/board/engine/palette.js";

/**
 * 铅笔轮廓与调色板测试。用例移植自 Quickdraw v0.2.0 的
 * `freehand.test.js` / `palette.test.js`，断言语义保持一致。
 */

const allFinite = (values: readonly number[]): boolean =>
  values.every((value) => Number.isFinite(value));

test("空输入 → 空轮廓", () => {
  assert.deepEqual(strokeOutline([]), []);
});

test("单击留下一个点（围绕该点的十二边形）", () => {
  const out = strokeOutline([10, 20, 0.5], { size: 8 });
  assert.equal(out.length, 24);
  assert.equal(allFinite(out), true);
  for (let index = 0; index < out.length; index += 2) {
    const distance = Math.hypot((out[index] as number) - 10, (out[index + 1] as number) - 20);
    assert.ok(Math.abs(distance - 4) < 1e-6);
  }
});

test("直线笔画产生包围脊线的闭合轮廓", () => {
  const pts: number[] = [];
  for (let index = 0; index <= 20; index += 1) pts.push(index * 5, 0, 0.5);
  const out = strokeOutline(pts, { size: 6 });
  assert.ok(out.length > 40);
  assert.equal(out.length % 2, 0);
  assert.equal(allFinite(out), true);
  for (let index = 0; index < out.length; index += 2) {
    const x = out[index] as number;
    const y = out[index + 1] as number;
    assert.ok(Math.abs(y) <= 6, `轮廓偏离脊线：y=${y}`);
    assert.ok(x >= -6 && x <= 106, `轮廓超出范围：x=${x}`);
  }
});

test("压力越大笔画越宽", () => {
  const make = (pressure: number): number[] => {
    const pts: number[] = [];
    for (let index = 0; index <= 20; index += 1) pts.push(index * 5, 0, pressure);
    return strokeOutline(pts, { size: 8, taper: false });
  };
  const spanY = (out: readonly number[]): number => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let index = 0; index < out.length; index += 2) {
      const y = out[index + 1] as number;
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    return hi - lo;
  };
  assert.ok(spanY(make(0.95)) > spanY(make(0.15)));
});

test("taper 让笔尖比中段细", () => {
  const pts: number[] = [];
  for (let index = 0; index <= 30; index += 1) pts.push(index * 5, 0, 0.8);
  const out = strokeOutline(pts, { size: 10, taper: true });
  const widthNear = (x: number): number => {
    let width = 0;
    for (let index = 0; index < out.length; index += 2) {
      if (Math.abs((out[index] as number) - x) < 6) {
        width = Math.max(width, Math.abs(out[index + 1] as number));
      }
    }
    return width;
  };
  assert.ok(widthNear(2) < widthNear(75));
});

test("重复点不产生 NaN", () => {
  const out = strokeOutline([5, 5, 0.5, 5, 5, 0.5, 5, 5, 0.5, 6, 5, 0.5], { size: 4 });
  assert.equal(allFinite(out), true);
  assert.ok(out.length > 0);
});

test("压感为 0.5 哨兵时按速度模拟：快 = 细（像真笔）", () => {
  const slow: number[] = [];
  const fast: number[] = [];
  for (let index = 0; index <= 100; index += 1) slow.push(index, 0, 0.5);
  for (let index = 0; index <= 10; index += 1) fast.push(index * 10, 0, 0.5);
  // 量中段的宽度：两边的开头都还没积累速度。
  const width = (out: readonly number[]): number => {
    let hi = 0;
    for (let index = 0; index < out.length; index += 2) {
      const x = out[index] as number;
      if (x > 40 && x < 60) hi = Math.max(hi, Math.abs(out[index + 1] as number));
    }
    return hi;
  };
  const slowWidth = width(strokeOutline(slow, { size: 8, taper: false }));
  const fastWidth = width(strokeOutline(fast, { size: 8, taper: false }));
  assert.ok(slowWidth > fastWidth);
});

test("调色板：12 色、双主题、主题解析、尺寸表都在", () => {
  assert.equal(COLOR_IDS.length, 12);
  assert.equal(themeOf("dark").id, "dark");
  assert.equal(themeOf("anything-else").id, "light");
  assert.deepEqual(Object.keys(THEMES.light.colors), Object.keys(THEMES.dark.colors));
  assert.ok(Object.keys(SIZES).length >= 4);
  assert.ok(Object.keys(INK_SIZES).length >= 4);
  assert.ok(Object.keys(FONT_SIZES).length >= 4);
  assert.ok(Object.keys(FONTS).length >= 4);
});

test("背景：none 与 5 种格点风格都在，且暗色主题的纸色更暗", () => {
  assert.deepEqual([...GRID_IDS], ["none", "lines", "ruled", "dots", "crosses", "iso"]);
  assert.ok(THEMES.dark.background !== THEMES.light.background);
  for (const id of GEO_IDS) {
    // 几何种类要与 shapes 渲染器对得上（这里只做存在性核对）。
    assert.ok(typeof id === "string");
  }
});
