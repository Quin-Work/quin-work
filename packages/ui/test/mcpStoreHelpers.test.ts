import assert from "node:assert/strict";
import test from "node:test";
import type { QuinMcpServer, McpScope, NativeMcpServerRecord } from "@quin/shared";
import {
  DEFAULT_MCP_CONFIG,
  MCP_DELETED_PRELOAD_KEY,
  buildServerList,
  clearLegacyCommonMcpServers,
  getServerPriority,
  loadPersistedConfig,
  makeServerId,
  readLegacyCommonMcpServers,
  safeReadJson,
  safeWriteJson,
} from "../src/store/mcpStoreHelpers.js";

/**
 * mcpStore 的纯逻辑层（id 派生、列表合并、降级读写）。
 *
 * 这一层没有 UI，但决定了三件在真机上能看见的事：
 * 1. 每个服务器的 id 是 `enabledStates` / `deletedPreloadMcpServers` 的状态键，撞 id 就等于两个服务器共享开关；
 * 2. `buildServerList` 决定改配置后旧健康状态是否被沿用（改了配置必须回到 unknown，否则用户看到上一版连接结果）；
 * 3. 所有 localStorage 读写都必须降级，不能让存储异常穿透到设置页。
 * 断言按「主路径 → 边界 → 负例」组织，负例前先钉住同结构的合法输入能通过。
 */

/**
 * 最小存储替身：只实现被测代码真正用到的方法。
 * 注意实现里读的是**全局 `localStorage` 绑定**（`localStorage.getItem`），不是 `window.localStorage`，
 * 所以两个全局都要装，只装 `window` 会让所有读写静默走 fallback。
 */
const storageEntries = new Map<string, string>();
const storageFaults = { get: false, set: false, remove: false };

const localStorageStub = {
  getItem(key: string): string | null {
    if (storageFaults.get) throw new Error("SecurityError");
    return storageEntries.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    if (storageFaults.set) throw new Error("QuotaExceededError");
    storageEntries.set(key, value);
  },
  removeItem(key: string): void {
    if (storageFaults.remove) throw new Error("SecurityError");
    storageEntries.delete(key);
  },
};

function installDom(): void {
  const descriptors: PropertyDescriptor = { configurable: true, writable: true };
  Object.defineProperty(globalThis, "window", {
    value: { localStorage: localStorageStub },
    ...descriptors,
  });
  Object.defineProperty(globalThis, "localStorage", { value: localStorageStub, ...descriptors });
}

function removeDom(): void {
  delete (globalThis as Record<string, unknown>).window;
  delete (globalThis as Record<string, unknown>).localStorage;
}

installDom();

function nativeServer(
  overrides: Partial<NativeMcpServerRecord> & { name: string },
): NativeMcpServerRecord {
  return {
    source: "quinagentmcp",
    scope: "user",
    config: { command: "node", args: ["a"] },
    ...overrides,
  };
}

function serverWithScope(scope: McpScope): QuinMcpServer {
  return { id: "s", name: "s", config: {}, enabled: true, source: "quinagentmcp", scope };
}

test("默认配置与常量：默认命名空间齐全，删除记录 key 稳定", () => {
  assert.equal(MCP_DELETED_PRELOAD_KEY, "quin-mcp-deleted-preload");
  // 数据导入适配器带来的 CLI 侧命名空间也要齐全，否则导入的服务器没有落点。
  assert.deepEqual(DEFAULT_MCP_CONFIG, {
    mcp: { mcpServers: {} },
    quinagentmcp: { mcpServers: {}, projects: {} },
    claudeclimcp: { mcpServers: {}, projects: {} },
    geminiclimcp: { mcpServers: {}, projects: {} },
    codexclimcp: { mcpServers: {}, projects: {} },
    opencodemcp: { mcpServers: {}, projects: {} },
  });
});

test("loadPersistedConfig：返回顶层新对象，但嵌套对象与默认常量共享引用", () => {
  const first = loadPersistedConfig();
  const second = loadPersistedConfig();
  assert.notEqual(first, DEFAULT_MCP_CONFIG, "不能把模块级常量本身交给 store");
  assert.notEqual(first, second, "每次调用都必须是新对象");
  assert.deepEqual(first, DEFAULT_MCP_CONFIG);

  // 现状（浅拷贝）：往返回值的嵌套对象写数据会污染模块级常量，之后的 loadPersistedConfig 都带着脏数据。
  assert.equal(first.mcp, DEFAULT_MCP_CONFIG.mcp, "浅拷贝：mcp 子树仍是同一引用");
  assert.equal(first.quinagentmcp, DEFAULT_MCP_CONFIG.quinagentmcp);
});

test("makeServerId 主路径：源前缀 + 路径末两段 + 归一化名字", () => {
  assert.equal(makeServerId("mcp", "My Server"), "mcp-global-my-server");
  assert.equal(
    makeServerId("mcp", "My Server", "D:\\projects\\Quin"),
    "mcp-projects-quin-my-server",
  );
  assert.equal(
    makeServerId("mcp", "My Server", "/home/u/Quin/"),
    "mcp-u-quin-my-server",
    "结尾斜杠不影响结果",
  );
  assert.equal(
    makeServerId("mcp", "  My   Server!!  "),
    "mcp-global-my-server",
    "空格与标点归一化后与规范名同 id",
  );
  assert.equal(makeServerId("mcp", "a.b_c-d"), "mcp-global-a.b_c-d", "点/下划线/连字符保留");
});

test("makeServerId 目录来源：仅 quinagentmcp 且目录非 quin 时加一段前缀", () => {
  assert.equal(
    makeServerId("quinagentmcp", "fs", "/w/Quin", "quin"),
    "quinagentmcp-w-quin-fs",
    "quin 目录不加前缀，保持旧格式",
  );
  assert.equal(
    makeServerId("quinagentmcp", "fs", "/w/Quin", "claude"),
    "quinagentmcp-claude-w-quin-fs",
  );
  assert.equal(
    makeServerId("quinagentmcp", "fs", "/w/Quin", "agents"),
    "quinagentmcp-agents-w-quin-fs",
  );
  assert.equal(
    makeServerId("mcp", "fs", undefined, "claude"),
    "mcp-global-fs",
    "非 quinagentmcp 源忽略目录来源",
  );
  assert.equal(
    makeServerId("quinagentmcp", "fs"),
    "quinagentmcp-global-fs",
    "无目录来源时是旧格式",
  );
});

test("makeServerId 边界：空路径落 global、根路径落 workspace、空名字落 default", () => {
  const backslash = String.fromCharCode(92);
  assert.equal(makeServerId("mcp", "s", ""), "mcp-global-s", "空字符串按未提供处理");
  assert.equal(makeServerId("mcp", "s", "/"), "mcp-workspace-s");
  assert.equal(makeServerId("mcp", "s", backslash), "mcp-workspace-s");
  assert.equal(makeServerId("mcp", "s", "///"), "mcp-workspace-s");
  assert.equal(makeServerId("mcp", "s", "Quin"), "mcp-quin-s", "只有一段时直接用该段");
  assert.equal(makeServerId("mcp", ""), "mcp-global-default");
  assert.equal(makeServerId("mcp", "   "), "mcp-global-default");
});

test("makeServerId 负例：非 ASCII 名字被整段抹掉，不同中文名撞成同一个 id", () => {
  // 基准：ASCII 名字之间不会撞，撞 id 不是普遍现象
  assert.notEqual(makeServerId("mcp", "tool-a"), makeServerId("mcp", "tool-b"));

  // ASCII 片段会保留：Quin 前缀仍在，因此与纯中文名撞到同 id 的只是纯中文之间。
  assert.equal(makeServerId("mcp", "Quin工具"), "mcp-global-quin");
  assert.equal(makeServerId("mcp", "另一个服务"), "mcp-global-default");
  assert.equal(
    makeServerId("mcp", "另一个服务"),
    makeServerId("mcp", ""),
    "纯中文名与空名塌缩成同一个 default，两个服务器会共享 enabled/删除状态键",
  );
  assert.equal(makeServerId("mcp", "服务器 A"), "mcp-global-a", "中英混排只剩 ASCII 片段");
});

test("getServerPriority：workspace > user > common", () => {
  assert.equal(getServerPriority(serverWithScope("workspace")), 2);
  assert.equal(getServerPriority(serverWithScope("user")), 1);
  assert.equal(getServerPriority(serverWithScope("common")), 0);
  assert.ok(
    getServerPriority(serverWithScope("workspace")) > getServerPriority(serverWithScope("user")),
  );
  assert.ok(
    getServerPriority(serverWithScope("user")) > getServerPriority(serverWithScope("common")),
  );
});

test("buildServerList 主路径：按原生记录生成列表，首次构建为 unknown 且 changed=true", () => {
  const native: NativeMcpServerRecord[] = [
    nativeServer({
      name: "claude-fs",
      config: { command: "npx", args: ["-y", "server"] },
      location: { source: "claude", scope: "user", directoryPath: "/home/u/.claude" },
    }),
    nativeServer({
      source: "mcp",
      scope: "workspace",
      name: "ws-srv",
      config: { url: "http://localhost:9/mcp" },
      enabled: true,
      projectPath: "/w/Quin",
      location: { source: "claude", scope: "project", directoryPath: "/w/Quin/.claude" },
      file: { format: "json", filePath: "/w/Quin/.mcp.json" },
    }),
  ];

  const servers = buildServerList(DEFAULT_MCP_CONFIG, native, {}, new Set(), []);
  assert.deepEqual(
    servers.map((s) => s.id),
    ["quinagentmcp-claude-global-claude-fs", "mcp-w-quin-ws-srv"],
    "顺序与 id 都跟原生记录一致",
  );

  const claudeServer = servers[0];
  assert.ok(claudeServer);
  assert.equal(claudeServer.source, "quinagentmcp");
  assert.equal(claudeServer.scope, "user");
  assert.equal(claudeServer.enabled, true, "原生记录未给 enabled 时默认开启");
  assert.equal(claudeServer.changed, true, "首次构建必须标记为待检查");
  assert.equal(claudeServer.status, "unknown");
  assert.deepEqual(claudeServer.config, { command: "npx", args: ["-y", "server"] });
  assert.equal(claudeServer.projectPath, undefined);

  const workspaceServer = servers[1];
  assert.ok(workspaceServer);
  assert.equal(workspaceServer.scope, "workspace");
  assert.equal(workspaceServer.projectPath, "/w/Quin");
  assert.deepEqual(workspaceServer.location, {
    source: "claude",
    scope: "project",
    directoryPath: "/w/Quin/.claude",
  });
  assert.deepEqual(workspaceServer.file, { format: "json", filePath: "/w/Quin/.mcp.json" });
});

test("buildServerList 边界：空输入得到空列表", () => {
  assert.deepEqual(buildServerList(DEFAULT_MCP_CONFIG, [], {}, new Set(), []), []);
});

test("buildServerList 边界：enabled 优先级为 显式开关 > 历史值 > 原生记录 > 默认 true", () => {
  const id = makeServerId("quinagentmcp", "fs");
  const enabledNative = [nativeServer({ name: "fs", enabled: true })];
  assert.equal(
    buildServerList(DEFAULT_MCP_CONFIG, enabledNative, {}, new Set(), [])[0]?.enabled,
    true,
  );

  const disabledNative = [nativeServer({ name: "fs", enabled: false })];
  assert.equal(
    buildServerList(DEFAULT_MCP_CONFIG, disabledNative, {}, new Set(), [])[0]?.enabled,
    false,
  );

  const prevOff: QuinMcpServer = {
    ...serverWithScope("user"),
    id,
    name: "fs",
    enabled: false,
  };
  assert.equal(
    buildServerList(DEFAULT_MCP_CONFIG, enabledNative, {}, new Set(), [prevOff])[0]?.enabled,
    false,
    "历史关闭状态优先于原生记录的 enabled",
  );
  assert.equal(
    buildServerList(DEFAULT_MCP_CONFIG, enabledNative, { [id]: true }, new Set(), [prevOff])[0]
      ?.enabled,
    true,
    "显式开关覆盖历史值",
  );
  assert.equal(
    buildServerList(DEFAULT_MCP_CONFIG, enabledNative, { [id]: false }, new Set(), [])[0]?.enabled,
    false,
    "显式 false 不能被 ?? 吞掉",
  );
});

test("buildServerList：配置未变才沿用旧状态，配置一变就重置成 unknown 并清空诊断字段", () => {
  const native = [nativeServer({ name: "fs" })];
  const [base] = buildServerList(DEFAULT_MCP_CONFIG, native, {}, new Set(), []);
  assert.ok(base);
  const previous: QuinMcpServer = {
    ...base,
    changed: false,
    status: "error",
    error: "连接超时",
    toolCount: 7,
    lastConnected: new Date(0),
  };

  const unchanged = buildServerList(DEFAULT_MCP_CONFIG, native, {}, new Set(), [previous]);
  assert.equal(unchanged[0]?.status, "error", "配置没动，上一次的连接结果要留着");
  assert.equal(unchanged[0]?.error, "连接超时");
  assert.equal(unchanged[0]?.toolCount, 7);
  assert.deepEqual(unchanged[0]?.lastConnected, new Date(0));
  assert.equal(unchanged[0]?.changed, false, "unchanged 必须落成 false，而不是 undefined");

  const configChanged = buildServerList(
    DEFAULT_MCP_CONFIG,
    [nativeServer({ name: "fs", config: { command: "node", args: ["b"] } })],
    {},
    new Set(),
    [previous],
  );
  assert.deepEqual(configChanged[0]?.config, { command: "node", args: ["b"] }, "新配置已生效");
  assert.equal(configChanged[0]?.status, "unknown", "改配置后不能沿用上一版健康状态");
  assert.equal(configChanged[0]?.changed, true);
  assert.equal(configChanged[0]?.error, undefined);
  assert.equal(configChanged[0]?.toolCount, undefined);
  assert.equal(configChanged[0]?.lastConnected, undefined);
});

test("buildServerList 负例：配置比较是 JSON 字符串比较，仅字段顺序或空白字段不同也算变更", () => {
  const previous: QuinMcpServer = {
    ...serverWithScope("user"),
    id: makeServerId("quinagentmcp", "fs"),
    name: "fs",
    config: { command: "node", args: ["a"] },
    changed: false,
    status: "connected",
  };

  // 基准：完全相同的配置沿用旧状态
  const same = buildServerList(
    DEFAULT_MCP_CONFIG,
    [nativeServer({ name: "fs", config: { command: "node", args: ["a"] } })],
    {},
    new Set(),
    [previous],
  );
  assert.equal(same[0]?.status, "connected");

  const reordered = buildServerList(
    DEFAULT_MCP_CONFIG,
    [nativeServer({ name: "fs", config: { args: ["a"], command: "node" } })],
    {},
    new Set(),
    [previous],
  );
  assert.equal(reordered[0]?.status, "unknown", "仅字段顺序不同也会被判成变更");
  assert.equal(reordered[0]?.changed, true);

  const extraEmptyField = buildServerList(
    DEFAULT_MCP_CONFIG,
    [nativeServer({ name: "fs", config: { command: "node", args: ["a"], env: {} } })],
    {},
    new Set(),
    [previous],
  );
  assert.equal(extraEmptyField[0]?.changed, true, "多一个空字段同样算变更");
});

test("buildServerList 负例：deletedPreload 命中的服务器被剔除，列表只由原生记录派生", () => {
  const native = [
    nativeServer({ name: "fs" }),
    nativeServer({ source: "mcp", scope: "workspace", name: "ws-srv", projectPath: "/w/Quin" }),
  ];
  const full = buildServerList(DEFAULT_MCP_CONFIG, native, {}, new Set(), []);
  assert.equal(full.length, 2, "基准：没标记删除时两条都在");

  const filtered = buildServerList(
    DEFAULT_MCP_CONFIG,
    native,
    {},
    new Set([makeServerId("quinagentmcp", "fs")]),
    full,
  );
  assert.deepEqual(
    filtered.map((s) => s.id),
    ["mcp-w-quin-ws-srv"],
    "被标记删除的 preload 服务器整条消失",
  );

  assert.deepEqual(
    buildServerList(DEFAULT_MCP_CONFIG, [], {}, new Set(), full),
    [],
    "原生记录清空后旧条目必须一起消失（config 参数不提供服务器）",
  );
});

test("buildServerList 负例：同名但 scope 不同的记录会算出同一个 id，状态键互相覆盖", () => {
  const native = [
    nativeServer({ scope: "common", name: "fs" }),
    nativeServer({ scope: "user", name: "fs" }),
  ];
  const servers = buildServerList(DEFAULT_MCP_CONFIG, native, {}, new Set(), []);
  assert.equal(servers.length, 2, "列表不做去重，两条都留下");
  assert.equal(servers[0]?.id, servers[1]?.id, "id 里不含 scope，两条共用一个状态键");
  assert.equal(servers[0]?.id, "quinagentmcp-global-fs");

  const withOverride = buildServerList(
    DEFAULT_MCP_CONFIG,
    native,
    { "quinagentmcp-global-fs": false },
    new Set(),
    [],
  );
  assert.deepEqual(
    withOverride.map((s) => s.enabled),
    [false, false],
    "一个开关同时作用于两条不同 scope 的服务器",
  );
});

test("safeWriteJson / safeReadJson 主路径：走全局 localStorage 往返", () => {
  storageEntries.clear();
  safeWriteJson("probe", { a: 1 });
  assert.equal(storageEntries.get("probe"), '{"a":1}');
  assert.deepEqual(safeReadJson("probe", null), { a: 1 });
});

test("safeReadJson 边界：存储里是字面量 null 时返回 null，falsy 值也不会被当成缺失", () => {
  storageEntries.set("nullJson", "null");
  assert.equal(
    safeReadJson("nullJson", "FALLBACK"),
    null,
    "JSON.parse 成功，所以 fallback 不生效（调用方拿到 null）",
  );
  storageEntries.set("zero", "0");
  assert.equal(safeReadJson("zero", 42), 0);
  storageEntries.set("falseJson", "false");
  assert.equal(safeReadJson("falseJson", true), false);
});

test("safeReadJson 负例：坏 JSON、空串、无 key、getItem 抛错一律回退 fallback", () => {
  storageEntries.clear();
  storageEntries.set("bad", "{not json");
  assert.equal(safeReadJson("bad", "FALLBACK"), "FALLBACK");
  storageEntries.set("empty", "");
  assert.equal(safeReadJson("empty", "FALLBACK"), "FALLBACK", "空串按无值处理");
  assert.equal(safeReadJson("absent", "FALLBACK"), "FALLBACK");
  assert.deepEqual(safeReadJson("absent", { deep: { x: 1 } }), { deep: { x: 1 } });

  storageFaults.get = true;
  try {
    assert.equal(safeReadJson("bad", "FALLBACK"), "FALLBACK", "存储异常不能穿透");
  } finally {
    storageFaults.get = false;
  }
});

test("safeWriteJson 负例：写入抛错或值无法序列化时静默失败，不抛给调用方", () => {
  storageEntries.clear();
  storageFaults.set = true;
  try {
    assert.doesNotThrow(() => safeWriteJson("probe", { x: 1 }));
  } finally {
    storageFaults.set = false;
  }
  assert.equal(storageEntries.has("probe"), false);

  const circular: Record<string, unknown> = {};
  circular.self = circular;
  assert.doesNotThrow(() => safeWriteJson("circular", circular));
  assert.equal(storageEntries.has("circular"), false);
});

test("readLegacyCommonMcpServers 主路径：读取旧 quin-mcp-config 的 mcp.mcpServers", () => {
  storageEntries.clear();
  storageEntries.set(
    "quin-mcp-config",
    JSON.stringify({ mcp: { mcpServers: { fs: { command: "node", args: ["server.js"] } } } }),
  );
  assert.deepEqual(readLegacyCommonMcpServers(), {
    fs: { command: "node", args: ["server.js"] },
  });
});

test("readLegacyCommonMcpServers 负例：缺字段、非对象、坏 JSON 一律回退空对象", () => {
  const invalid = [
    "not-json",
    JSON.stringify({}),
    JSON.stringify({ mcp: {} }),
    JSON.stringify({ mcp: { mcpServers: null } }),
    JSON.stringify({ mcp: { mcpServers: "fs" } }),
    JSON.stringify({ mcp: { mcpServers: 7 } }),
    JSON.stringify({ quinagentmcp: { mcpServers: { x: {} } } }),
  ];
  for (const raw of invalid) {
    storageEntries.set("quin-mcp-config", raw);
    assert.deepEqual(readLegacyCommonMcpServers(), {}, `落库内容 ${raw} 应回退空对象`);
  }
  storageEntries.delete("quin-mcp-config");
  assert.deepEqual(readLegacyCommonMcpServers(), {}, "没有旧 key 时也是空对象");
});

test("readLegacyCommonMcpServers 边界：mcpServers 是数组时被原样透传（已知缺口）", () => {
  storageEntries.set("quin-mcp-config", JSON.stringify({ mcp: { mcpServers: [1, 2] } }));
  const read = readLegacyCommonMcpServers();
  assert.ok(Array.isArray(read), "typeof [] === object，数组能穿过对象校验");
});

test("clearLegacyCommonMcpServers：只清旧 common 配置 key，不动其它持久化数据", () => {
  storageEntries.clear();
  storageEntries.set("quin-mcp-config", "{}");
  storageEntries.set(MCP_DELETED_PRELOAD_KEY, "[]");
  clearLegacyCommonMcpServers();
  assert.equal(storageEntries.has("quin-mcp-config"), false);
  assert.equal(storageEntries.get(MCP_DELETED_PRELOAD_KEY), "[]", "删除记录 key 不属于清理范围");
});

test("clearLegacyCommonMcpServers 负例：removeItem 抛错时静默吞掉", () => {
  storageEntries.set("quin-mcp-config", "{}");
  storageFaults.remove = true;
  try {
    assert.doesNotThrow(() => clearLegacyCommonMcpServers());
  } finally {
    storageFaults.remove = false;
  }
  assert.equal(
    storageEntries.has("quin-mcp-config"),
    true,
    "失败后旧 key 仍在，调用方不会拿到假成功",
  );
});

test("无 window 环境（Node / SSR）：读写与清理全部降级且不抛错", () => {
  removeDom();
  try {
    assert.equal(typeof window, "undefined");
    assert.equal(safeReadJson("probe", "FALLBACK"), "FALLBACK");
    assert.doesNotThrow(() => safeWriteJson("probe", { a: 1 }));
    assert.doesNotThrow(() => clearLegacyCommonMcpServers());
    assert.deepEqual(readLegacyCommonMcpServers(), {});
    assert.deepEqual(
      buildServerList(DEFAULT_MCP_CONFIG, [nativeServer({ name: "fs" })], {}, new Set(), []).map(
        (s) => s.id,
      ),
      ["quinagentmcp-global-fs"],
      "纯逻辑部分不依赖 DOM",
    );
  } finally {
    installDom();
  }
});
