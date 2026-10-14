import assert from "node:assert/strict";
import test from "node:test";
import {
  computeGridPlan,
  gridFadeAlpha,
  gridRampFor,
  resolveGridStep,
} from "../src/board/engine/editor/grid.js";
import { THEMES } from "../src/board/engine/palette.js";

/**
 * 背景格点计划测试。公式移植自 Quickdraw v0.2.0 `_drawGrid`（canvas 绘制留在渲染器，
 * 这里钉住的是纯数学：步长自适应、淡入、主次刻度、点/十字/等距的图元）。
 */

const camera = { x: 0, y: 0, z: 1 };
const theme = THEMES.light;

test("步长自适应：缩小时加倍、放大时减半，步长×缩放始终落在 [18, 72] 带内", () => {
  assert.equal(resolveGridStep(1), 40);
  for (const zoom of [0.05, 0.1, 0.2, 0.5, 1, 2, 4, 8]) {
    const step = resolveGridStep(zoom);
    const devicePx = step * zoom;
    assert.ok(
      devicePx >= 18 && devicePx <= 72,
      `zoom=${zoom} 时 step=${step}，步长×缩放=${devicePx} 越界`,
    );
  }
});

test("淡入：步长×缩放低于 16 不画，落在 [16,30] 淡入，30 以上全显", () => {
  assert.equal(gridFadeAlpha(0.1, 40), 0, "4 设备像素：淡出为 0");
  assert.ok(gridFadeAlpha(0.5, 40) > 0 && gridFadeAlpha(0.5, 40) < 1, "20 设备像素：淡入中");
  assert.equal(gridFadeAlpha(1, 40), 1, "40 设备像素：全显");
});

test("none 不出计划", () => {
  assert.equal(computeGridPlan({ camera, width: 400, height: 300, grid: "none", theme, dpr: 1 }), null);
  // 步长自适应保证"格点太密"的状态不会出现（步长加倍 → 淡入从不落到 0），
  // 这正是上游"新一级淡入而非跳变"设计的前提。
});

test("lines：竖线横线成对出现，每 5 条一个主刻度，半像素对齐", () => {
  const plan = computeGridPlan({ camera, width: 400, height: 300, grid: "lines", theme, dpr: 1 });
  assert.ok(plan && plan.kind === "lines");
  const lines = plan.lines ?? [];
  assert.ok(lines.length > 0);
  const vertical = lines.filter((line) => line.x1 === line.x2);
  const horizontal = lines.filter((line) => line.y1 === line.y2);
  assert.ok(vertical.length >= 9 && horizontal.length >= 6);
  for (const line of lines) {
    if (line.x1 === line.x2) {
      // 半像素 = 整数 + 0.5（x 本身已是整数格位；用 floor 校验不受 0.5 自身四舍五入影响）。
      assert.equal(line.x1, Math.floor(line.x1) + 0.5, "半像素偏移保持发丝级");
    }
  }
  // 主刻度 = 每 5 格一个：lines 先收 minor 再收 major，因此用位置反推列号来断言。
  vertical.forEach((line) => {
    const column = Math.round((line.x1 - 0.5 - camera.x) / 40);
    assert.equal(line.major, column % 5 === 0, `第 ${column} 列的主刻度标记不对`);
  });
});

test("相机平移后，格线随页面坐标平移（第一格从负侧起）", () => {
  const plan = computeGridPlan({ camera: { x: -30, y: -30, z: 1 }, width: 400, height: 300, grid: "lines", theme, dpr: 1 });
  const firstColumn = (plan?.lines ?? []).find((line) => line.x1 === line.x2);
  assert.ok(firstColumn && firstColumn.x1 < 40, "平移后第一列应落在视口左侧 40px 内");
});

test("dots：每个交点一枚圆点，用更深的 dot 色阶", () => {
  const plan = computeGridPlan({ camera, width: 200, height: 200, grid: "dots", theme, dpr: 1 });
  assert.ok(plan && plan.kind === "dots");
  assert.deepEqual(plan.ramp, theme.grid.dot, "点状记号用 dot 色阶");
  assert.ok((plan.dots ?? []).length >= 9);
  assert.equal((plan.dots ?? [])[0]?.major, false, "单墨色单权重：不强调任何点");
});

test("crosses：交点上一个小十字，主刻度的臂更长", () => {
  const plan = computeGridPlan({ camera, width: 400, height: 400, grid: "crosses", theme, dpr: 1 });
  assert.ok(plan && plan.kind === "crosses");
  const crosses = plan.crosses ?? [];
  assert.ok(crosses.length > 0);
  const major = crosses.find((cross) => cross.major);
  const minor = crosses.find((cross) => !cross.major);
  assert.ok(major && minor);
  assert.equal(major.arm, 4.5);
  assert.equal(minor.arm, 3);
});

test("iso：两族 30° 斜线构成菱形织网（单一墨色）", () => {
  const plan = computeGridPlan({ camera, width: 400, height: 400, grid: "iso", theme, dpr: 1 });
  assert.ok(plan && plan.kind === "iso");
  const segments = plan.isoSegments ?? [];
  assert.ok(segments.length >= 2, "至少两族各一条");
  for (const [x1, y1, x2, y2] of segments) {
    const slope = (y2 - y1) / (x2 - x1);
    assert.ok(Math.abs(Math.abs(slope) - Math.tan(Math.PI / 6)) < 1e-6, `斜率应为 ±tan(30°)：${slope}`);
  }
});

test("dpr 把坐标乘回设备像素（渲染器不做二次换算）", () => {
  const planA = computeGridPlan({ camera, width: 400, height: 300, grid: "lines", theme, dpr: 1 });
  const planB = computeGridPlan({ camera, width: 400, height: 300, grid: "lines", theme, dpr: 2 });
  const firstA = (planA?.lines ?? []).find((line) => line.x1 === line.x2);
  const firstB = (planB?.lines ?? []).find((line) => line.x1 === line.x2);
  assert.ok(firstA && firstB);
  assert.ok(firstB.x1 > firstA.x1, "dpr=2 时第一条可见竖线更靠右（坐标×dpr）");
});

test("色阶：line 用 line 色阶，dots/crosses 用 dot 色阶", () => {
  assert.deepEqual(gridRampFor("lines", theme), theme.grid.line);
  assert.deepEqual(gridRampFor("dots", theme), theme.grid.dot);
  assert.deepEqual(gridRampFor("crosses", theme), theme.grid.dot);
  assert.deepEqual(gridRampFor("iso", theme), theme.grid.line);
});
