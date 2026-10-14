import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveWorkspaceSidebarPanelClass,
  shouldRenderSidebarResizeHandle,
  shouldRenderSidebarScrim,
} from "../src/app-shell/workspaceSidebarPanelClass.js";

/**
 * 左栏的形态判定（PRD FR-8.6 / DESIGN.md「单列 + 抽屉」）。
 *
 * 这条规则改错的代价很具体：桌面端要么分栏拖拽失灵，要么出现"打开任务列表把正文挤成一条缝"。
 * 所以三类场景逐条钉：桌面原样、窄窗口打开时盖在正文上、窄窗口关闭时不占宽度。
 */

test("桌面：仍然是原来那一列（宽度走 CSS 变量，绝不能被改成 fixed）", () => {
  const visible = resolveWorkspaceSidebarPanelClass({
    isMobileViewport: false,
    isSidebarPanelVisible: true,
  });
  assert.match(visible, /w-\[var\(--workspace-sidebar-panel-width\)\]/u);
  assert.match(visible, /opacity-100/u);
  assert.doesNotMatch(visible, /fixed/u, "桌面侧栏一旦脱离流布局，分栏拖拽就散了");

  const hidden = resolveWorkspaceSidebarPanelClass({
    isMobileViewport: false,
    isSidebarPanelVisible: false,
  });
  assert.match(hidden, /pointer-events-none/u);
  assert.match(hidden, /opacity-0/u);
});

test("窄窗口打开：浮层盖在正文上（fixed + 贴边 + 圆角 + 阴影），不再占一列", () => {
  const className = resolveWorkspaceSidebarPanelClass({
    isMobileViewport: true,
    isSidebarPanelVisible: true,
  });
  assert.match(className, /fixed/u);
  assert.match(className, /inset-y-0/u);
  assert.match(className, /start-0/u, "必须用逻辑方向，RTL 下才会从右侧进");
  assert.match(className, /w-\[min\(86vw,360px\)\]/u);
  assert.match(className, /translate-x-0/u);
  assert.doesNotMatch(className, /max-w-\[50%\]/u, "桌面那一列的最大宽度规则不能带进抽屉");
});

test("窄窗口关闭：滑出屏幕外且不接指针（关着的时候不挡正文）", () => {
  const className = resolveWorkspaceSidebarPanelClass({
    isMobileViewport: true,
    isSidebarPanelVisible: false,
  });
  assert.match(className, /-translate-x-full/u);
  assert.match(className, /rtl:translate-x-full/u, "RTL 下要往另一侧滑，否则会漏在屏幕上");
  assert.match(className, /pointer-events-none/u);
});

test("拖拽把手：窄窗口不渲染（触摸设备没用，而且它会占一列宽度）", () => {
  assert.equal(
    shouldRenderSidebarResizeHandle({ isMobileViewport: true, isSidebarVisible: true }),
    false,
  );
  assert.equal(
    shouldRenderSidebarResizeHandle({ isMobileViewport: false, isSidebarVisible: true }),
    true,
  );
  assert.equal(
    shouldRenderSidebarResizeHandle({ isMobileViewport: false, isSidebarVisible: false }),
    false,
  );
});

test("遮罩：只有「窄窗口 + 抽屉打开」才出现（桌面永远不该有全屏遮罩）", () => {
  assert.equal(
    shouldRenderSidebarScrim({ isMobileViewport: true, isSidebarPanelVisible: true }),
    true,
  );
  assert.equal(
    shouldRenderSidebarScrim({ isMobileViewport: true, isSidebarPanelVisible: false }),
    false,
  );
  assert.equal(
    shouldRenderSidebarScrim({ isMobileViewport: false, isSidebarPanelVisible: true }),
    false,
  );
});
