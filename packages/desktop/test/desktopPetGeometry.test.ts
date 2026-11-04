import assert from "node:assert/strict";
import test from "node:test";
import {
  PET_SIZE_FACTOR_DEFAULT,
  PET_SIZE_FACTOR_MAX,
  PET_SIZE_FACTOR_MIN,
  PET_WINDOW_RATIO,
  clampWindowPosition,
  normalizePetSizeFactor,
  resolveAnchoredPanelPosition,
  resolveDefaultWindowPosition,
  resolveDisplayScale,
  resolvePetLayout,
  resolveVisibleRect,
  resolveWindowShape,
  resolveWindowSize,
} from "../src/main/desktopPet/desktopPetGeometry.js";

const envelope = { left: 16, top: 8, right: 176, bottom: 194 };
const workArea = { x: 0, y: 0, width: 1920, height: 1040 };

test("默认倍率按工作区高度计算并钳制在 0.42-1.2，绝不无限放大", () => {
  assert.equal(resolveDisplayScale(1040), 0.52);
  assert.equal(resolveDisplayScale(400), 0.42);
  // 上界 1.2：0.95 会把 1440p 上 100%（4/3 倍）的放大悄悄截断。
  assert.equal(resolveDisplayScale(4000), 1.2);
  assert.equal(PET_SIZE_FACTOR_DEFAULT, 1);
});

test("1440p 在 4/3 倍率下不被 1.2 上界截断", () => {
  assert.ok(Math.abs(resolveDisplayScale(1440, 4 / 3) - 0.96) < 1e-9);
});

test("布局：1080p 默认倍率下单元格高 108px、宽 100px，透明窗口 173px", () => {
  assert.deepEqual(resolvePetLayout(1040), {
    petScale: 0.52,
    petSize: 108,
    cellWidth: 100,
    cellOffsetX: 4,
    padding: 33,
    windowSize: 173,
  });
  assert.equal(PET_WINDOW_RATIO, 1.6);
});

test("窗口尺寸为宠物尺寸乘 1.6 后取整的正方形", () => {
  assert.deepEqual(resolveWindowSize(1040), { width: 173, height: 173 });
});

test("sizeFactor=4/3 上限时单元格高 144px、窗口 230px", () => {
  const layout = resolvePetLayout(1040, 4 / 3);
  assert.ok(Math.abs(layout.petScale - 0.52 * (4 / 3)) < 1e-9);
  assert.equal(layout.petSize, 144);
  assert.equal(layout.cellWidth, 133);
  assert.equal(layout.cellOffsetX, 6);
  assert.equal(layout.padding, 43);
  assert.equal(layout.windowSize, 230);
  assert.deepEqual(resolveWindowSize(1040, 4 / 3), { width: 230, height: 230 });
});

test("1440 工作区默认倍率：单元格高 150px、窗口 240px", () => {
  const layout = resolvePetLayout(1440);
  assert.ok(Math.abs(layout.petScale - 0.72) < 1e-9);
  assert.equal(layout.petSize, 150);
  assert.equal(layout.cellWidth, 138);
  assert.equal(layout.windowSize, 240);
});

test("倍率归一：越界钳制到 2/3-4/3，非有限数字回落默认 1", () => {
  assert.equal(PET_SIZE_FACTOR_MIN, 2 / 3);
  assert.equal(PET_SIZE_FACTOR_MAX, 4 / 3);
  assert.equal(normalizePetSizeFactor(undefined), PET_SIZE_FACTOR_DEFAULT);
  assert.equal(normalizePetSizeFactor(Number.NaN), PET_SIZE_FACTOR_DEFAULT);
  assert.equal(normalizePetSizeFactor(Number.POSITIVE_INFINITY), PET_SIZE_FACTOR_DEFAULT);
  assert.equal(normalizePetSizeFactor(0), PET_SIZE_FACTOR_MIN);
  assert.equal(normalizePetSizeFactor(-1), PET_SIZE_FACTOR_MIN);
  assert.equal(normalizePetSizeFactor(99), PET_SIZE_FACTOR_MAX);
  // 0 / 负数按新下限 2/3 处理；非有限数字仍按「当前基准大小」1 倍处理。
  assert.ok(Math.abs(resolvePetLayout(1040, 0).petScale - 0.52 * (2 / 3)) < 1e-9);
  assert.ok(Math.abs(resolvePetLayout(1040, -1).petScale - 0.52 * (2 / 3)) < 1e-9);
  assert.ok(Math.abs(resolvePetLayout(1040, Number.NaN).petScale - 0.52) < 1e-9);
  assert.ok(Math.abs(resolvePetLayout(1040, 99).petScale - 0.52 * (4 / 3)) < 1e-9);
});

test("默认位置按可见包络右下角内缩 8px", () => {
  const layout = resolvePetLayout(1040);
  const position = resolveDefaultWindowPosition(workArea, layout, envelope);
  // 以窗口原点为基准取可见包络偏移，与 resolveVisibleRect 的取整保持一致。
  const visibleFromOrigin = resolveVisibleRect({ x: 0, y: 0, width: 173, height: 173 }, layout, envelope);
  assert.equal(position.x, 1920 - (visibleFromOrigin.x + visibleFromOrigin.width) - 8);
  assert.equal(position.y, 1040 - (visibleFromOrigin.y + visibleFromOrigin.height) - 8);
});

test("钳制保证可见包络完全落在工作区内", () => {
  const layout = resolvePetLayout(1040);
  const size = resolveWindowSize(1040);
  const clamped = clampWindowPosition(
    { x: -500, y: 5000, ...size },
    workArea,
    layout,
    envelope,
  );
  const visible = resolveVisibleRect({ ...clamped, ...size }, layout, envelope);
  assert.ok(visible.x >= workArea.x);
  assert.ok(visible.y >= workArea.y);
  assert.ok(visible.x + visible.width <= workArea.x + workArea.width);
  assert.ok(visible.y + visible.height <= workArea.y + workArea.height);
});

const menuPanel = { width: 324, height: 169 };

test("锚定面板右侧放得下时放在右侧", () => {
  const position = resolveAnchoredPanelPosition(
    { x: 100, y: 100, width: 50, height: 100 },
    menuPanel,
    { x: 0, y: 0, width: 1920, height: 1040 },
  );
  assert.deepEqual(position, { x: 158, y: 65 });
});

test("右侧放不下时改放左侧", () => {
  const position = resolveAnchoredPanelPosition(
    { x: 1700, y: 100, width: 50, height: 100 },
    menuPanel,
    { x: 0, y: 0, width: 1920, height: 1040 },
  );
  assert.deepEqual(position, { x: 1368, y: 65 });
});

test("左右都放不下时贴工作区右缘", () => {
  const position = resolveAnchoredPanelPosition(
    { x: 20, y: 100, width: 1900, height: 100 },
    menuPanel,
    { x: 0, y: 0, width: 1920, height: 1040 },
  );
  assert.deepEqual(position, { x: 1596, y: 65 });
});

test("垂直方向超出工作区顶部时钳制到上缘", () => {
  const position = resolveAnchoredPanelPosition(
    { x: 100, y: 100, width: 50, height: 20 },
    menuPanel,
    { x: 0, y: 100, width: 1920, height: 1040 },
  );
  assert.equal(position.y, 100);
});

test("垂直方向超出工作区底部时钳制到下缘", () => {
  const position = resolveAnchoredPanelPosition(
    { x: 100, y: 1100, width: 50, height: 20 },
    menuPanel,
    { x: 0, y: 100, width: 1920, height: 1040 },
  );
  assert.equal(position.y, 971);
});

test("可见包络相对窗口原点偏移透明边距并按缩放取整", () => {
  const layout = resolvePetLayout(1040);
  const visible = resolveVisibleRect(
    { x: 100, y: 200, width: 173, height: 173 },
    layout,
    envelope,
  );
  assert.deepEqual(visible, {
    x: 100 + layout.padding + layout.cellOffsetX + Math.round(16 * layout.petScale),
    y: 200 + layout.padding + Math.round(8 * layout.petScale),
    width: Math.round((176 - 16) * layout.petScale),
    height: Math.round((194 - 8) * layout.petScale),
  });
  assert.equal(visible.x, 145);
  assert.equal(visible.y, 237);
  assert.equal(visible.width, 83);
  assert.equal(visible.height, 97);
});

test("1080p 下单元格显示尺寸与窗口尺寸符合新比例", () => {
  const layout = resolvePetLayout(1080);
  assert.ok(layout.cellWidth > 0 && layout.cellWidth < 192);
  assert.equal(layout.windowSize, Math.round(layout.petSize * 1.6));
  assert.equal(layout.cellOffsetX, Math.round((layout.petSize - layout.cellWidth) / 2));
});

test("窗口形状包含单元格水平偏移", () => {
  const layout = resolvePetLayout(1080);
  const shape = resolveWindowShape(layout);
  assert.equal(shape[0]?.x, layout.padding + layout.cellOffsetX + Math.round(16 * layout.petScale));
});
