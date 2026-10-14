import assert from "node:assert/strict";
import test from "node:test";
import {
  BROWSER_VIEWPORT_LIMITS,
  BROWSER_VIEWPORT_ZOOM_OPTIONS,
  DEFAULT_AGENT_BROWSER_VIEWPORT,
  DEFAULT_BROWSER_VIEWPORT_ZOOM,
  DEFAULT_EMBEDDED_BROWSER_VIEWPORT_PREFERENCE,
  browserClientModeSchema,
  browserCommandContextSchema,
  browserCommandMethodSchema,
  browserErrorCodeSchema,
  browserPageStateSchema,
  browserViewportInputSchema,
  browserViewportSizeSchema,
  browserViewportZoomSchema,
  embeddedBrowserViewportPreferenceSchema,
} from "../src/browser-use/command-metadata.js";

/**
 * browser-use 命令元数据（method 集合、会话上下文、viewport 边界）。
 *
 * 这组 schema 是 Agent 与浏览器之间唯一的运行时校验入口，所以每条断言都盯着
 * 「越界会不会被拒」而不是「字段名长什么样」：
 * 1. **闭集**：method / errorCode / zoom / clientMode 都是白名单，近邻拼写必须被拒；
 * 2. **边界是闭区间**：CSS px 上下限本身合法，越界一格即非法；
 * 3. **strict 穿透嵌套**：未知字段在顶层和嵌套对象里都要报错——静默丢弃会让
 *    调用方以为参数生效了。
 */

const PREFERENCE_BASE = {
  mode: "normal",
  viewport: { width: 393, height: 852 },
  zoom: "fit",
} as const;

const CONTEXT_BASE = {
  workspaceKey: "workspace::local",
  sessionId: "session-1",
  requestId: "request-1",
  clientMode: "desktop-continuous",
} as const;

const PAGE_STATE_BASE = {
  url: "https://example.test/",
  title: "Example",
  canGoBack: false,
  canGoForward: false,
} as const;

test("基准样本合法：默认偏好与默认会话上下文能通过各自 schema", () => {
  const preference = embeddedBrowserViewportPreferenceSchema.safeParse(PREFERENCE_BASE);
  assert.equal(preference.success, true, JSON.stringify(preference.error?.issues));
  assert.deepEqual(preference.data, PREFERENCE_BASE);

  const context = browserCommandContextSchema.safeParse(CONTEXT_BASE);
  assert.equal(context.success, true, JSON.stringify(context.error?.issues));
  assert.deepEqual(context.data, CONTEXT_BASE);
});

test("内置默认值自洽：随包发布的默认 viewport 与 zoom 都落在自己的校验边界内", () => {
  assert.equal(
    embeddedBrowserViewportPreferenceSchema.safeParse(DEFAULT_EMBEDDED_BROWSER_VIEWPORT_PREFERENCE)
      .success,
    true,
  );
  assert.equal(browserViewportInputSchema.safeParse(DEFAULT_AGENT_BROWSER_VIEWPORT).success, true);
  assert.equal(BROWSER_VIEWPORT_ZOOM_OPTIONS.includes(DEFAULT_BROWSER_VIEWPORT_ZOOM), true);
  assert.equal(DEFAULT_BROWSER_VIEWPORT_ZOOM, "fit");
});

test("setViewportSize 输入边界是闭区间：上下限本身合法，越界一格即被拒", () => {
  const { minWidth, maxWidth, minHeight, maxHeight } = BROWSER_VIEWPORT_LIMITS;
  assert.deepEqual([minWidth, maxWidth, minHeight, maxHeight], [320, 3840, 320, 2160]);

  assert.equal(
    browserViewportInputSchema.safeParse({ width: minWidth, height: minHeight }).success,
    true,
  );
  assert.equal(
    browserViewportInputSchema.safeParse({ width: maxWidth, height: maxHeight }).success,
    true,
  );
  assert.equal(
    browserViewportInputSchema.safeParse({ width: maxWidth, height: minHeight }).success,
    true,
  );

  assert.equal(
    browserViewportInputSchema.safeParse({ width: minWidth - 1, height: minHeight }).success,
    false,
  );
  assert.equal(
    browserViewportInputSchema.safeParse({ width: maxWidth + 1, height: minHeight }).success,
    false,
  );
  assert.equal(
    browserViewportInputSchema.safeParse({ width: minWidth, height: minHeight - 1 }).success,
    false,
  );
  assert.equal(
    browserViewportInputSchema.safeParse({ width: minWidth, height: maxHeight + 1 }).success,
    false,
  );
});

test("自由尺寸与输入边界不同源：画布尺寸没有上界，但没有下界豁免", () => {
  // 自然 viewport 可能大于自由尺寸画布上限，因此尺寸 schema 只要求正整数。
  assert.equal(
    browserViewportSizeSchema.safeParse({ width: 100_000, height: 100_000 }).success,
    true,
  );
  assert.equal(browserViewportSizeSchema.safeParse({ width: 1, height: 1 }).success, true);
  // 同一个超上限值必须以 setViewportSize 输入的身份被拒——两者不能互相顶替。
  assert.equal(
    browserViewportInputSchema.safeParse({ width: 100_000, height: 100_000 }).success,
    false,
  );

  assert.equal(browserViewportSizeSchema.safeParse({ width: 0, height: 1 }).success, false);
  assert.equal(browserViewportSizeSchema.safeParse({ width: -1, height: 1 }).success, false);
});

test("尺寸只认有限整数：小数、数字字符串、NaN、Infinity 与非对象一律非法", () => {
  assert.equal(browserViewportSizeSchema.safeParse({ width: 393, height: 852 }).success, true);

  assert.equal(browserViewportSizeSchema.safeParse({ width: 393.5, height: 852 }).success, false);
  assert.equal(browserViewportSizeSchema.safeParse({ width: "393", height: 852 }).success, false);
  assert.equal(
    browserViewportSizeSchema.safeParse({ width: Number.NaN, height: 852 }).success,
    false,
  );
  assert.equal(
    browserViewportSizeSchema.safeParse({ width: Number.POSITIVE_INFINITY, height: 852 }).success,
    false,
  );
  assert.equal(browserViewportSizeSchema.safeParse(null).success, false);
  assert.equal(browserViewportSizeSchema.safeParse([393, 852]).success, false);
  assert.equal(browserViewportSizeSchema.safeParse({ width: 393 }).success, false);
});

test("strict 生效且穿透 extend 与嵌套：未知字段在顶层和 viewport 内部都被拒", () => {
  assert.equal(
    browserViewportInputSchema.safeParse({ width: 1280, height: 720, deviceScaleFactor: 2 })
      .success,
    false,
  );
  assert.equal(
    browserViewportSizeSchema.safeParse({ width: 10, height: 10, extra: true }).success,
    false,
  );

  assert.equal(
    embeddedBrowserViewportPreferenceSchema.safeParse({ ...PREFERENCE_BASE, extra: true }).success,
    false,
  );
  assert.equal(
    embeddedBrowserViewportPreferenceSchema.safeParse({
      ...PREFERENCE_BASE,
      viewport: { width: 393, height: 852, dpr: 2 },
    }).success,
    false,
  );
  assert.equal(
    browserCommandContextSchema.safeParse({ ...CONTEXT_BASE, activeTab: "t-1" }).success,
    false,
  );
});

test("人类偏好沿用同一组 CSS px 边界：mode 与 zoom 也是闭集", () => {
  assert.equal(
    embeddedBrowserViewportPreferenceSchema.safeParse({
      ...PREFERENCE_BASE,
      viewport: {
        width: BROWSER_VIEWPORT_LIMITS.maxWidth,
        height: BROWSER_VIEWPORT_LIMITS.maxHeight,
      },
    }).success,
    true,
  );
  assert.equal(
    embeddedBrowserViewportPreferenceSchema.safeParse({ ...PREFERENCE_BASE, mode: "responsive" })
      .success,
    true,
  );

  assert.equal(
    embeddedBrowserViewportPreferenceSchema.safeParse({
      ...PREFERENCE_BASE,
      viewport: { width: BROWSER_VIEWPORT_LIMITS.maxWidth + 1, height: 852 },
    }).success,
    false,
  );
  // 偏好里的 viewport 与 setViewportSize 输入同源：1x1 在画布尺寸合法，在这里不合法。
  assert.equal(
    embeddedBrowserViewportPreferenceSchema.safeParse({
      ...PREFERENCE_BASE,
      viewport: { width: 1, height: 1 },
    }).success,
    false,
  );
  assert.equal(
    embeddedBrowserViewportPreferenceSchema.safeParse({ ...PREFERENCE_BASE, mode: "mobile" })
      .success,
    false,
  );
  assert.equal(
    embeddedBrowserViewportPreferenceSchema.safeParse({
      mode: "normal",
      viewport: { width: 393, height: 852 },
    }).success,
    false,
  );
});

test("zoom 只接受固定档位字面量：数值 100 不等于档位 100", () => {
  assert.deepEqual(
    [...BROWSER_VIEWPORT_ZOOM_OPTIONS],
    ["fit", "50", "75", "100", "125", "150", "200"],
  );
  for (const option of BROWSER_VIEWPORT_ZOOM_OPTIONS) {
    assert.equal(browserViewportZoomSchema.safeParse(option).success, true, option);
  }

  assert.equal(browserViewportZoomSchema.safeParse(100).success, false);
  assert.equal(browserViewportZoomSchema.safeParse("20").success, false);
  assert.equal(browserViewportZoomSchema.safeParse("Fit").success, false);
  assert.equal(browserViewportZoomSchema.safeParse("100%").success, false);
});

test("命令方法集是闭集：每个成员都能解析、无重复，近邻拼写被拒", () => {
  const methods = browserCommandMethodSchema.options;
  assert.equal(new Set(methods).size, methods.length, "method 白名单不应有重复项");
  for (const method of methods) {
    assert.equal(browserCommandMethodSchema.safeParse(method).success, true, method);
  }

  for (const method of [
    "navigate",
    "cuaKeypress",
    "domCuaScroll",
    "browserViewportSet",
    "finalizeTabs",
    "claimTab",
    "closeSession",
    "list",
  ]) {
    assert.equal(browserCommandMethodSchema.safeParse(method).success, true, method);
  }

  assert.equal(browserCommandMethodSchema.safeParse("Navigate").success, false);
  assert.equal(browserCommandMethodSchema.safeParse("cua_keypress").success, false);
  assert.equal(browserCommandMethodSchema.safeParse("navigatee").success, false);
  assert.equal(browserCommandMethodSchema.safeParse("").success, false);
});

test("错误码是闭集：九类结构化错误码可解析，未知码被拒", () => {
  const expected = [
    "backend_unavailable",
    "capability_unsupported",
    "duplicate_request_id",
    "ref_not_found",
    "navigation_blocked",
    "timeout",
    "renderer_unreachable",
    "cancelled",
    "execution_error",
  ].sort();
  // 闭集本身是契约：多一个少一个都会让模型侧的失败分支对不上号。
  assert.deepEqual([...browserErrorCodeSchema.options].sort(), expected);

  for (const code of expected) {
    assert.equal(browserErrorCodeSchema.safeParse(code).success, true, code);
  }

  assert.equal(browserErrorCodeSchema.safeParse("unknown").success, false);
  assert.equal(browserErrorCodeSchema.safeParse("CANCELLED").success, false);
  assert.equal(browserErrorCodeSchema.safeParse("").success, false);
});

test("会话上下文：四项必填、tabId 可选，空串与未知 clientMode 被拒", () => {
  assert.equal(
    browserCommandContextSchema.safeParse({ ...CONTEXT_BASE, tabId: "tab-1" }).success,
    true,
  );
  assert.equal(
    browserCommandContextSchema.safeParse({ ...CONTEXT_BASE, clientMode: "web-remote-replayable" })
      .success,
    true,
  );
  assert.equal(browserClientModeSchema.safeParse("web-remote-replayable").success, true);

  // 缺 tabId 表示「该 session 的活动受控 tab」，属于合法缺省。
  const withoutTab = browserCommandContextSchema.safeParse(CONTEXT_BASE);
  assert.equal(withoutTab.success, true);
  assert.equal(withoutTab.data?.tabId, undefined);

  assert.equal(
    browserCommandContextSchema.safeParse({ ...CONTEXT_BASE, tabId: "" }).success,
    false,
  );
  assert.equal(
    browserCommandContextSchema.safeParse({ ...CONTEXT_BASE, workspaceKey: "" }).success,
    false,
  );
  assert.equal(
    browserCommandContextSchema.safeParse({ ...CONTEXT_BASE, sessionId: "" }).success,
    false,
  );
  assert.equal(
    browserCommandContextSchema.safeParse({ ...CONTEXT_BASE, clientMode: "desktop" }).success,
    false,
  );
  assert.equal(
    browserCommandContextSchema.safeParse({ ...CONTEXT_BASE, clientMode: "DESKTOP-CONTINUOUS" })
      .success,
    false,
  );
  assert.equal(
    browserCommandContextSchema.safeParse({
      workspaceKey: "k",
      sessionId: "s",
      clientMode: "desktop-continuous",
    }).success,
    false,
  );
});

test("页面状态：四项必填、滚动与视口尺寸可省，未知字段与错类型被拒", () => {
  const minimal = browserPageStateSchema.safeParse(PAGE_STATE_BASE);
  assert.equal(minimal.success, true, JSON.stringify(minimal.error?.issues));
  assert.deepEqual(minimal.data, PAGE_STATE_BASE);

  assert.equal(
    browserPageStateSchema.safeParse({
      ...PAGE_STATE_BASE,
      scrollX: 0,
      scrollY: 120.5,
      viewportWidth: 1280,
      viewportHeight: 720,
    }).success,
    true,
  );

  assert.equal(browserPageStateSchema.safeParse({ ...PAGE_STATE_BASE, extra: 1 }).success, false);
  assert.equal(
    browserPageStateSchema.safeParse({ ...PAGE_STATE_BASE, scrollX: "0" }).success,
    false,
  );
  assert.equal(
    browserPageStateSchema.safeParse({ ...PAGE_STATE_BASE, title: null }).success,
    false,
  );
  assert.equal(
    browserPageStateSchema.safeParse({
      url: "https://example.test/",
      title: "Example",
      canGoForward: false,
    }).success,
    false,
  );
});
