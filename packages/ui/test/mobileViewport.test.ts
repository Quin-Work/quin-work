import assert from "node:assert/strict";
import test from "node:test";
import {
  MOBILE_VIEWPORT_MAX_WIDTH,
  MOBILE_VIEWPORT_QUERY,
  isMobileViewportWidth,
} from "../src/hooks/useIsMobileViewport.js";

/**
 * 手机 / 窄窗口判定（PRD FR-8.6）。
 *
 * 这一层只有一条规则，但它被四个调用点共用（输入框自动聚焦、斜杠命令、侧栏形态），
 * 所以边界必须钉死：多个地方各写一个断点，就会出现"输入框当手机、侧栏当桌面"的错配。
 */

test("边界：≤767 算手机，768 起算桌面（与 Tailwind md 对齐，不留 1px 缝）", () => {
  assert.equal(MOBILE_VIEWPORT_MAX_WIDTH, 767);
  assert.equal(isMobileViewportWidth(320), true, "iPhone SE 宽度必须算手机");
  assert.equal(isMobileViewportWidth(767), true);
  assert.equal(isMobileViewportWidth(768), false, "Tailwind md 起点必须是桌面");
  assert.equal(isMobileViewportWidth(1440), false);
});

test("异常宽度：负数与 NaN/Infinity 一律当桌面（降级到功能更全的那一版）", () => {
  assert.equal(isMobileViewportWidth(-1), false);
  assert.equal(isMobileViewportWidth(Number.NaN), false);
  assert.equal(isMobileViewportWidth(Number.POSITIVE_INFINITY), false);
  assert.equal(isMobileViewportWidth(0), true, "0 是合法宽度（测试环境常见）");
});

test("媒体查询与常量同源：改了断点不会只改一半", () => {
  assert.equal(MOBILE_VIEWPORT_QUERY, `(max-width: ${MOBILE_VIEWPORT_MAX_WIDTH}px)`);
  // 语义自检：这个查询必须能表达"窄"，写错成 min-width 会让手机走进桌面布局。
  assert.match(MOBILE_VIEWPORT_QUERY, /^\(max-width: \d+px\)$/u);
});
