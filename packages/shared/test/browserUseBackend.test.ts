import assert from "node:assert/strict";
import test from "node:test";
import {
  browserBackendDescriptorSchema,
  browserBackendListResultSchema,
  browserBackendTypeSchema,
  browserCapabilityDescriptorSchema,
  browserDiscoveryContextSchema,
  browserSessionContextSchema,
} from "../src/browser-use/backend.js";

/**
 * browser-use backend 协议面（backend 家族、capability 条目、discovery/session 上下文、list 包装）。
 *
 * 这组 schema 是「当前有哪些浏览器可用」的唯一运行时校验入口，断言只盯三件可观察的事：
 * 1. **家族是闭集**：Playwright 是 Tab 上的能力层而不是 backend，混进来会让 discovery 结果无法路由；
 * 2. **身份隔离字段分层**：discovery 上下文只描述 workspace，browser identity（id + generation）
 *    只允许出现在执行期的 session 上下文里，两层不能互相放宽；
 * 3. **strict 穿透嵌套**：未知字段静默丢弃会让调用方以为参数生效了。
 */

/** 与 discovery 结果同形的最小可用 backend。 */
const BACKEND_BASE = {
  id: "iab-1",
  type: "iab",
  name: "内置浏览器",
  capabilities: { browser: [{ id: "browser.listTabs", description: "列出标签" }] },
} as const;

/** 与 discovery 请求同形的最小隔离上下文。 */
const DISCOVERY_BASE = {
  requestId: "request-1",
  workspaceKey: "workspace::local",
  workspacePath: "/workspace/demo",
  sessionId: "session-1",
  clientMode: "desktop-continuous",
  sessionContext: "live",
} as const;

test("基准样本合法：descriptor、discovery 上下文、session 上下文与 list 结果都能通过各自 schema", () => {
  const backend = browserBackendDescriptorSchema.parse(BACKEND_BASE);
  assert.deepEqual(backend.capabilities.browser, [
    { id: "browser.listTabs", description: "列出标签" },
  ]);

  const discovery = browserDiscoveryContextSchema.parse(DISCOVERY_BASE);
  assert.equal(discovery.workspaceKey, "workspace::local");

  const session = browserSessionContextSchema.parse({
    ...DISCOVERY_BASE,
    browserId: "iab-1",
    browserGeneration: 3,
  });
  assert.equal(session.browserId, "iab-1");
  assert.equal(session.browserGeneration, 3);

  const list = browserBackendListResultSchema.parse({ browsers: [BACKEND_BASE] });
  assert.equal(list.browsers.length, 1);
});

test("backend 家族是闭集：iab/extension/cdp 通过，Playwright 与近邻拼写被拒", () => {
  assert.deepEqual(browserBackendTypeSchema.options, ["iab", "extension", "cdp"]);

  for (const accepted of ["iab", "extension", "cdp"]) {
    assert.equal(browserBackendTypeSchema.safeParse(accepted).success, true, accepted);
  }

  for (const rejected of ["playwright", "Playwright", "IAB", "cdp ", "ws", ""]) {
    assert.equal(browserBackendTypeSchema.safeParse(rejected).success, false, rejected);
  }

  // descriptor 上的 type 复用同一闭集，拼错家族名不能只逃过顶层校验。
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, type: "playwright" }).success,
    false,
  );
});

test("generation 缺省为 0 并写入输出，显式代次原样保留，非法代次被拒", () => {
  const defaulted = browserBackendDescriptorSchema.parse(BACKEND_BASE);
  assert.equal(defaulted.generation, 0);
  // 缺省代次必须落到输出对象上：旧代次对象不能因为字段缺失而绕过代次比较。
  assert.equal(Object.hasOwn(defaulted, "generation"), true);

  const explicit = browserBackendDescriptorSchema.parse({ ...BACKEND_BASE, generation: 7 });
  assert.equal(explicit.generation, 7);

  for (const rejected of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, "1", null]) {
    assert.equal(
      browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, generation: rejected }).success,
      false,
      String(rejected),
    );
  }
});

test("capabilities 顶层必须存在，browser/tab 可分别省略，内层未知字段被拒", () => {
  assert.equal(browserBackendDescriptorSchema.safeParse(BACKEND_BASE).success, true);

  const empty = browserBackendDescriptorSchema.parse({ ...BACKEND_BASE, capabilities: {} });
  assert.equal(empty.capabilities.browser, undefined);
  assert.equal(empty.capabilities.tab, undefined);

  const tabOnly = browserBackendDescriptorSchema.parse({
    id: "ext-1",
    type: "extension",
    name: "浏览器扩展",
    capabilities: { tab: [{ id: "tab.navigate", description: "打开标签" }] },
  });
  assert.equal(tabOnly.capabilities.tab?.length, 1);

  // capabilities 本身缺失是错误：读不到能力清单就无法判断 backend 是否可用。
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ id: "x", type: "cdp", name: "调试端口" }).success,
    false,
  );
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, capabilities: null }).success,
    false,
  );
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, capabilities: { browser: {} } })
      .success,
    false,
  );
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, capabilities: { page: [] } })
      .success,
    false,
  );
});

test("capability 条目：id/description 去空白后必须非空，未知字段被拒", () => {
  const trimmed = browserCapabilityDescriptorSchema.parse({
    id: "  tab.navigate  ",
    description: " 打开标签 ",
  });
  assert.deepEqual(trimmed, { id: "tab.navigate", description: "打开标签" });

  assert.equal(
    browserCapabilityDescriptorSchema.safeParse({ id: "   ", description: "x" }).success,
    false,
  );
  assert.equal(
    browserCapabilityDescriptorSchema.safeParse({ id: "a", description: "  " }).success,
    false,
  );
  assert.equal(
    browserCapabilityDescriptorSchema.safeParse({ id: "a", description: 1 }).success,
    false,
  );
  assert.equal(
    browserCapabilityDescriptorSchema.safeParse({ id: "a", description: "b", enabled: true })
      .success,
    false,
  );
});

test("backend descriptor 拒绝未知字段与脏 metadata/override 值，且 id/name 去空白", () => {
  assert.equal(browserBackendDescriptorSchema.safeParse(BACKEND_BASE).success, true);

  assert.equal(
    browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, secret: "credential" }).success,
    false,
  );
  assert.equal(
    browserBackendDescriptorSchema.safeParse({
      ...BACKEND_BASE,
      capabilities: { tab: [], extra: 1 },
    }).success,
    false,
  );
  // metadata 是非敏感字符串白名单；credential 或结构化对象混进 discovery 会被拒。
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, metadata: { token: 1 } }).success,
    false,
  );
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, metadata: { token: undefined } })
      .success,
    false,
  );
  assert.equal(
    browserBackendDescriptorSchema.safeParse({
      ...BACKEND_BASE,
      apiSupportOverrides: { "tab.navigate": "yes" },
    }).success,
    false,
  );
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, id: "   " }).success,
    false,
  );
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ ...BACKEND_BASE, name: "  " }).success,
    false,
  );
  assert.equal(
    browserBackendDescriptorSchema.safeParse({ type: "iab", name: "n", capabilities: {} }).success,
    false,
  );

  const sanitized = browserBackendDescriptorSchema.parse({
    ...BACKEND_BASE,
    id: "  iab-1  ",
    name: "  内置浏览器  ",
    metadata: { source: "extension" },
    apiSupportOverrides: { "tab.navigate": false, "browser.listTabs": true },
  });
  assert.equal(sanitized.id, "iab-1");
  assert.equal(sanitized.name, "内置浏览器");
  assert.deepEqual(sanitized.metadata, { source: "extension" });
  assert.deepEqual(sanitized.apiSupportOverrides, {
    "tab.navigate": false,
    "browser.listTabs": true,
  });
});

test("discovery 上下文：身份字段可选且去空白，browser identity 不得出现在 discovery 层", () => {
  const base = browserDiscoveryContextSchema.parse(DISCOVERY_BASE);
  assert.equal(base.sessionContext, "live");

  const scoped = browserDiscoveryContextSchema.parse({
    ...DISCOVERY_BASE,
    workspaceIdentity: "  identity-1  ",
    remoteSessionId: "remote-1",
    turnId: "turn-1",
    sessionContext: "cached",
    clientMode: "web-remote-replayable",
  });
  assert.equal(scoped.workspaceIdentity, "identity-1");
  assert.equal(scoped.remoteSessionId, "remote-1");
  assert.equal(scoped.turnId, "turn-1");
  assert.equal(scoped.sessionContext, "cached");
  assert.equal(scoped.clientMode, "web-remote-replayable");

  // discovery 描述的是 workspace 隔离上下文，具体连接身份属于执行期。
  assert.equal(
    browserDiscoveryContextSchema.safeParse({
      ...DISCOVERY_BASE,
      browserId: "iab-1",
      browserGeneration: 0,
    }).success,
    false,
  );
  // 可选的隔离字段一旦出现就必须是非空字符串，空串会退化成按路径匹配。
  assert.equal(
    browserDiscoveryContextSchema.safeParse({ ...DISCOVERY_BASE, workspaceIdentity: "" }).success,
    false,
  );
  for (const field of ["requestId", "workspaceKey", "workspacePath", "sessionId"] as const) {
    assert.equal(
      browserDiscoveryContextSchema.safeParse({ ...DISCOVERY_BASE, [field]: "   " }).success,
      false,
      field,
    );
  }
  assert.equal(
    browserDiscoveryContextSchema.safeParse({ ...DISCOVERY_BASE, clientMode: "desktop" }).success,
    false,
  );
  assert.equal(
    browserDiscoveryContextSchema.safeParse({ ...DISCOVERY_BASE, sessionContext: "replay" })
      .success,
    false,
  );
  assert.equal(
    browserDiscoveryContextSchema.safeParse({ ...DISCOVERY_BASE, summary: "extra" }).success,
    false,
  );
});

test("session 上下文在 discovery 之上强制 runtime browser identity，两个校验面不互相放宽", () => {
  const session = browserSessionContextSchema.parse({
    ...DISCOVERY_BASE,
    browserId: "iab-1",
    browserGeneration: 0,
  });
  assert.equal(session.browserId, "iab-1");
  assert.equal(session.browserGeneration, 0);

  const cached = browserSessionContextSchema.parse({
    ...DISCOVERY_BASE,
    sessionContext: "cached",
    browserId: "  ext-1  ",
    browserGeneration: 12,
  });
  assert.equal(cached.browserId, "ext-1");
  assert.equal(cached.browserGeneration, 12);

  // 执行命令必须带精确 browser identity，只给 discovery 上下文无法定位连接。
  assert.equal(browserSessionContextSchema.safeParse(DISCOVERY_BASE).success, false);
  assert.equal(
    browserSessionContextSchema.safeParse({ ...DISCOVERY_BASE, browserId: "iab-1" }).success,
    false,
  );
  assert.equal(
    browserSessionContextSchema.safeParse({ ...DISCOVERY_BASE, browserGeneration: 0 }).success,
    false,
  );
  assert.equal(
    browserSessionContextSchema.safeParse({
      ...DISCOVERY_BASE,
      browserId: "   ",
      browserGeneration: 0,
    }).success,
    false,
  );
  // generation 在 session 上下文里没有默认值，也不能为负。
  assert.equal(
    browserSessionContextSchema.safeParse({
      ...DISCOVERY_BASE,
      browserId: "iab-1",
      browserGeneration: -1,
    }).success,
    false,
  );
  // discovery 层是 strict 的：session 上下文直接喂给它必须失败，避免两套语义混用。
  assert.equal(
    browserDiscoveryContextSchema.safeParse({
      ...DISCOVERY_BASE,
      browserId: "iab-1",
      browserGeneration: 0,
    }).success,
    false,
  );
});

test("list 结果只接受 browsers 数组，顺序与逐项代次原样保留", () => {
  const list = browserBackendListResultSchema.parse({
    browsers: [
      { ...BACKEND_BASE, id: "b-1" },
      { ...BACKEND_BASE, id: "b-2", type: "extension" },
      { ...BACKEND_BASE, id: "b-3", type: "cdp", generation: 2 },
    ],
  });
  assert.deepEqual(
    list.browsers.map((item) => [item.id, item.type, item.generation]),
    [
      ["b-1", "iab", 0],
      ["b-2", "extension", 0],
      ["b-3", "cdp", 2],
    ],
  );

  assert.deepEqual(browserBackendListResultSchema.parse({ browsers: [] }).browsers, []);

  assert.equal(browserBackendListResultSchema.safeParse({}).success, false);
  assert.equal(browserBackendListResultSchema.safeParse({ browsers: null }).success, false);
  assert.equal(browserBackendListResultSchema.safeParse({ browsers: {} }).success, false);
  assert.equal(
    browserBackendListResultSchema.safeParse({ browsers: [], nextCursor: "cursor-1" }).success,
    false,
  );
  assert.equal(
    browserBackendListResultSchema.safeParse({ browsers: [{ ...BACKEND_BASE, type: "nope" }] })
      .success,
    false,
  );
  assert.equal(
    browserBackendListResultSchema.safeParse({ browsers: [{ ...BACKEND_BASE, oops: 1 }] }).success,
    false,
  );
});
