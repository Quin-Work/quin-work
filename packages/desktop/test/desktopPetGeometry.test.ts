import assert from "node:assert/strict";
import test from "node:test";
import {
  PET_WINDOW_RATIO,
  clampWindowPosition,
  resolveAnchoredPanelPosition,
  resolveDefaultWindowPosition,
  resolveDisplayScale,
  resolvePetLayout,
  resolveVisibleRect,
  resolveWindowSize,
} from "../src/main/desktopPet/desktopPetGeometry.js";

const envelope = { left: 13, top: 11, right: 119, bottom: 126 };
const workArea = { x: 0, y: 0, width: 1920, height: 1040 };

test("缩放按工作区高度计算并钳制在 0.8-1.0，绝不放大", () => {
  assert.equal(resolveDisplayScale(1040), 0.9);
  assert.equal(resolveDisplayScale(400), 0.8);
  assert.equal(resolveDisplayScale(4000), 1.0);
});

test("布局：1080p 下宠物 115px，透明窗口 184px", () => {
  assert.deepEqual(resolvePetLayout(1040), {
    petScale: 0.9,
    petSize: 115,
    padding: 35,
    windowSize: 184,
  });
  assert.equal(PET_WINDOW_RATIO, 1.6);
});

test("窗口尺寸为宠物尺寸乘 1.6 后取整的正方形", () => {
  assert.deepEqual(resolveWindowSize(1040), { width: 184, height: 184 });
});

test("默认位置按可见包络右下角内缩 8px", () => {
  const layout = resolvePetLayout(1040);
  const position = resolveDefaultWindowPosition(workArea, layout, envelope);
  // 以窗口原点为基准取可见包络偏移，与 resolveVisibleRect 的取整保持一致。
  const visibleFromOrigin = resolveVisibleRect({ x: 0, y: 0, width: 184, height: 184 }, layout, envelope);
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
    { x: 100, y: 200, width: 184, height: 184 },
    layout,
    envelope,
  );
  assert.deepEqual(visible, {
    x: 100 + layout.padding + Math.round(13 * layout.petScale),
    y: 200 + layout.padding + Math.round(11 * layout.petScale),
    width: Math.round((119 - 13) * layout.petScale),
    height: Math.round((126 - 11) * layout.petScale),
  });
  assert.equal(visible.x, 147);
  assert.equal(visible.y, 245);
  assert.equal(visible.width, 95);
  assert.equal(visible.height, 104);
});
