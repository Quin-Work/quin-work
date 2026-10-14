import assert from "node:assert/strict";
import test from "node:test";
import {
  ARMS_CUSTOM_EVENT_PROPERTY_LIMIT,
  LUAN_CLI_RESOURCE_SAMPLE_INTERVAL_MS,
  PERF_PROCESS_WINDOW_PROPERTY_KEYS,
  PERF_SYSTEM_WINDOW_PROPERTY_KEYS,
  PERF_TOOL_EXEC_RESOURCE_PROPERTY_KEYS,
  PROCESS_RESOURCE_CLI_LANES,
  PROCESS_RESOURCE_EVENT_NAMES,
  PROCESS_RESOURCE_FORBIDDEN_PROPERTY_KEY_PATTERN,
  PROCESS_RESOURCE_ROLES,
  checkProcessResourceEventProperties,
  resolveCliProcessResourceRole,
  type ProcessResourceEventName,
} from "../src/processResourceTelemetry.js";

/**
 * 进程资源埋点的共享契约（main 与 CLI 必须同源的那一份）。
 *
 * 这里没有采样逻辑，全是"边界"，所以断言集中在三件事：
 * ① **属性预算是真的**：process_window 白名单是各角色并集（21），单条事件上限是 20，
 *    两者刻意不等大——表本身不能当成"一条事件该发什么"来用；
 * ② **隐私红线只认 key**：命中模式的属性名必须被点名列出，而 `device_mid` / `mcp_id` 不能误伤；
 * ③ **计数只认有值的属性**：可选属性可以无条件展开成 `undefined`，不污染属性数。
 */

const PROCESS_WINDOW_KEYS: readonly string[] = PERF_PROCESS_WINDOW_PROPERTY_KEYS;
const SYSTEM_WINDOW_KEYS: readonly string[] = PERF_SYSTEM_WINDOW_PROPERTY_KEYS;
const TOOL_EXEC_KEYS: readonly string[] = PERF_TOOL_EXEC_RESOURCE_PROPERTY_KEYS;
const ALL_WHITELIST_KEYS: readonly string[] = [
  ...PROCESS_WINDOW_KEYS,
  ...SYSTEM_WINDOW_KEYS,
  ...TOOL_EXEC_KEYS,
];
const GLOBAL_PROPERTY_KEYS = ["platform", "app_version", "arms_env", "device_mid"] as const;

function propertiesOf(keys: readonly string[]): Record<string, number> {
  return Object.fromEntries(keys.map((key) => [key, 1]));
}

/** 一条形状真实的 tool exec 样本，作为各负例的合法对照。 */
const LEGAL_TOOL_EXEC_PROPERTIES: Record<string, string | number> = {
  ...propertiesOf(GLOBAL_PROPERTY_KEYS),
  runtime_surface: "local",
  tool_name: "read_file",
  exit_kind: "success",
  tree_rss_kb_peak: 400_000,
  sample_count: 3,
};

test("事件名、角色枚举与属性数上限是写死的上报契约", () => {
  assert.deepEqual(PROCESS_RESOURCE_EVENT_NAMES, {
    processWindow: "perf_process_window",
    systemWindow: "perf_system_window",
    toolExecResource: "perf_tool_exec_resource",
  });
  assert.equal(ARMS_CUSTOM_EVENT_PROPERTY_LIMIT, 20);

  assert.equal(PROCESS_RESOURCE_ROLES.length, 10);
  assert.equal(new Set(PROCESS_RESOURCE_ROLES).size, PROCESS_RESOURCE_ROLES.length, "角色不能重复");
  assert.deepEqual([...PROCESS_RESOURCE_ROLES].sort(), [
    "chromium_other",
    "cli_aux",
    "cli_chat",
    "gpu",
    "host",
    "main",
    "mcp",
    "renderer_guest",
    "renderer_main",
    "scheduler",
  ]);
});

test("CLI 采样周期：60 秒，是 CLI 定时器与 main 侧过期判据的共同基数", () => {
  assert.equal(LUAN_CLI_RESOURCE_SAMPLE_INTERVAL_MS, 60_000);
});

test("泳道映射角色：缺省与 chat 归 cli_chat，其余控制面 swimlane 归 cli_aux", () => {
  assert.deepEqual([...PROCESS_RESOURCE_CLI_LANES], ["chat", "plugin", "mcp-status"]);

  assert.equal(resolveCliProcessResourceRole(undefined), "cli_chat");
  assert.equal(resolveCliProcessResourceRole("chat"), "cli_chat");
  assert.equal(resolveCliProcessResourceRole("plugin"), "cli_aux");
  assert.equal(resolveCliProcessResourceRole("mcp-status"), "cli_aux");

  for (const lane of PROCESS_RESOURCE_CLI_LANES) {
    const role = resolveCliProcessResourceRole(lane);
    assert.ok(PROCESS_RESOURCE_ROLES.includes(role), `${lane} 必须落到一个已声明的角色`);
    assert.notEqual(role, lane, `${lane} 是泳道不是角色，不能原样当角色返回`);
  }
});

test("白名单规模：process_window 的并集 21 大于上限 20，system / tool exec 两张表本身装得下", () => {
  assert.equal(PROCESS_WINDOW_KEYS.length, 21);
  assert.equal(SYSTEM_WINDOW_KEYS.length, 17);
  assert.equal(TOOL_EXEC_KEYS.length, 12);
  for (const keys of [PROCESS_WINDOW_KEYS, SYSTEM_WINDOW_KEYS, TOOL_EXEC_KEYS]) {
    assert.equal(new Set(keys).size, keys.length, "白名单内不能有重复 key");
  }

  // 17 与 12 可以直接当一条事件的属性集发出
  const system = checkProcessResourceEventProperties(
    PROCESS_RESOURCE_EVENT_NAMES.systemWindow,
    propertiesOf(SYSTEM_WINDOW_KEYS),
  );
  assert.equal(system.ok, true);
  assert.equal(system.count, 17);
  assert.equal(system.overLimit, false);

  const tool = checkProcessResourceEventProperties(
    PROCESS_RESOURCE_EVENT_NAMES.toolExecResource,
    propertiesOf(TOOL_EXEC_KEYS),
  );
  assert.equal(tool.ok, true);
  assert.equal(tool.count, 12);

  // 21 个全发出去必然越界：这张表是所有角色变体的并集，不是一条事件的属性集
  const processWindow = checkProcessResourceEventProperties(
    PROCESS_RESOURCE_EVENT_NAMES.processWindow,
    propertiesOf(PROCESS_WINDOW_KEYS),
  );
  assert.equal(processWindow.count, 21);
  assert.equal(processWindow.overLimit, true);
  assert.equal(processWindow.ok, false);
  assert.deepEqual(processWindow.unknownKeys, [], "越界与白名单无关，key 全在表内");
});

test("process_window 的角色变体各自都在上限内：Node 类 20、mcp 19、轻量角色 18", () => {
  const heapKeys = PROCESS_WINDOW_KEYS.filter((key) => key.startsWith("heap_"));
  assert.deepEqual([...heapKeys], ["heap_used_kb_mean", "heap_used_kb_peak"]);

  const variants = [
    {
      role: "Node 类角色：含 heap、不含 mcp_id",
      keys: PROCESS_WINDOW_KEYS.filter((key) => key !== "mcp_id"),
      expectedCount: 20,
    },
    {
      role: "mcp：含 mcp_id、不含 heap",
      keys: PROCESS_WINDOW_KEYS.filter((key) => !heapKeys.includes(key)),
      expectedCount: 19,
    },
    {
      role: "gpu / renderer_guest / chromium_other：两者都没有",
      keys: PROCESS_WINDOW_KEYS.filter((key) => key !== "mcp_id" && !heapKeys.includes(key)),
      expectedCount: 18,
    },
  ];

  for (const variant of variants) {
    const check = checkProcessResourceEventProperties(
      PROCESS_RESOURCE_EVENT_NAMES.processWindow,
      propertiesOf(variant.keys),
    );
    assert.equal(check.count, variant.expectedCount, variant.role);
    assert.equal(check.overLimit, false, `${variant.role} 不该越界`);
    assert.equal(check.ok, true, `${variant.role} 必须是合法属性集`);
  }
});

test("三张表共用同一组全局属性，事件专属 key 不串表", () => {
  for (const key of GLOBAL_PROPERTY_KEYS) {
    for (const keys of [PROCESS_WINDOW_KEYS, SYSTEM_WINDOW_KEYS, TOOL_EXEC_KEYS]) {
      assert.ok(keys.includes(key), `${key} 应当出现在每张表里`);
    }
  }

  // 每条事件都能报采样数，否则"这个窗口有几个样本"无从判断
  for (const keys of [PROCESS_WINDOW_KEYS, SYSTEM_WINDOW_KEYS, TOOL_EXEC_KEYS]) {
    assert.ok(keys.includes("sample_count"));
  }

  // runtime_surface 只对"进程/工具跑在哪"有意义，整机窗口没有
  assert.ok(PROCESS_WINDOW_KEYS.includes("runtime_surface"));
  assert.ok(TOOL_EXEC_KEYS.includes("runtime_surface"));
  assert.ok(!SYSTEM_WINDOW_KEYS.includes("runtime_surface"));

  // 自身开销只在整机窗口里报
  assert.ok(SYSTEM_WINDOW_KEYS.includes("telemetry_self_ms"));
  assert.ok(!PROCESS_WINDOW_KEYS.includes("telemetry_self_ms"));
  assert.ok(!TOOL_EXEC_KEYS.includes("telemetry_self_ms"));

  // 工具特有的执行结果字段不外泄到窗口事件
  for (const key of ["tool_name", "exit_kind", "tree_rss_kb_peak", "tree_cpu_time_ms"]) {
    assert.ok(TOOL_EXEC_KEYS.includes(key));
    assert.ok(!PROCESS_WINDOW_KEYS.includes(key), `${key} 不该出现在 process_window`);
    assert.ok(!SYSTEM_WINDOW_KEYS.includes(key), `${key} 不该出现在 system_window`);
  }
});

test("未知属性被拒：同结构的合法样本先通过，多一个未声明的 key 才报错", () => {
  const baseline = checkProcessResourceEventProperties(
    PROCESS_RESOURCE_EVENT_NAMES.toolExecResource,
    LEGAL_TOOL_EXEC_PROPERTIES,
  );
  assert.equal(baseline.ok, true, "先确认同结构的合法输入能通过");
  assert.equal(baseline.count, 9);
  assert.deepEqual(baseline.unknownKeys, []);
  assert.deepEqual(baseline.forbiddenKeys, []);

  // mcp_id 是 process_window 的 key，发到 tool exec 上就是未知属性
  const withForeignKey = checkProcessResourceEventProperties(
    PROCESS_RESOURCE_EVENT_NAMES.toolExecResource,
    { ...LEGAL_TOOL_EXEC_PROPERTIES, mcp_id: "official-mcp" },
  );
  assert.equal(withForeignKey.ok, false);
  assert.equal(withForeignKey.count, 10);
  assert.equal(withForeignKey.overLimit, false);
  assert.deepEqual(withForeignKey.unknownKeys, ["mcp_id"]);
});

test("值为 undefined 的属性等于不存在：不计入数量，也不触发未知或隐私判定", () => {
  const check = checkProcessResourceEventProperties(PROCESS_RESOURCE_EVENT_NAMES.toolExecResource, {
    ...LEGAL_TOOL_EXEC_PROPERTIES,
    tree_cpu_time_ms: undefined,
    ghost_key: undefined,
    pid: undefined,
  });

  assert.equal(check.ok, true, "可选属性可以无条件展开");
  assert.equal(check.count, 9, "与只发必填字段时数量一致");
  assert.deepEqual(check.unknownKeys, []);
  assert.deepEqual(check.forbiddenKeys, []);
});

test("隐私红线：命中模式的属性名被点名列出，device_mid 与 mcp_id 不误伤", () => {
  const allLegal = checkProcessResourceEventProperties(
    PROCESS_RESOURCE_EVENT_NAMES.systemWindow,
    propertiesOf(SYSTEM_WINDOW_KEYS),
  );
  assert.equal(allLegal.ok, true, "先确认白名单整体是合法的，下面的负例才有意义");
  assert.deepEqual(allLegal.forbiddenKeys, []);

  // 白名单里不允许存在任何命中隐私模式的 key
  for (const key of ALL_WHITELIST_KEYS) {
    assert.ok(
      !PROCESS_RESOURCE_FORBIDDEN_PROPERTY_KEY_PATTERN.test(key),
      `${key} 不该命中隐私模式`,
    );
  }
  assert.ok(!PROCESS_RESOURCE_FORBIDDEN_PROPERTY_KEY_PATTERN.test("device_mid"));
  assert.ok(!PROCESS_RESOURCE_FORBIDDEN_PROPERTY_KEY_PATTERN.test("mcp_id"));

  // 这些 key 目前同时也不在白名单内，所以 ok 会因两个原因变 false；
  // 要钉的是它们必须被点名进 forbiddenKeys（这是隐私诊断的唯一出口）。
  for (const key of [
    "pid",
    "process_pid",
    "workspace_path",
    "session_id",
    "task_id",
    "shell_command",
  ]) {
    const check = checkProcessResourceEventProperties(PROCESS_RESOURCE_EVENT_NAMES.processWindow, {
      platform: "win32",
      [key]: 1,
    });
    assert.equal(check.ok, false, `${key} 必须是非法属性`);
    assert.ok(check.forbiddenKeys.includes(key), `${key} 必须出现在 forbiddenKeys`);
  }

  // 判定必须稳定：连查多次结果一致（正则带 g 会因 lastIndex 交替给出真/假）
  const first = checkProcessResourceEventProperties(PROCESS_RESOURCE_EVENT_NAMES.processWindow, {
    workspace_path: "/tmp/x",
  });
  for (let round = 0; round < 3; round += 1) {
    assert.deepEqual(
      checkProcessResourceEventProperties(PROCESS_RESOURCE_EVENT_NAMES.processWindow, {
        workspace_path: "/tmp/x",
      }),
      first,
      `第 ${round + 2} 次判定与第 1 次不一致`,
    );
  }
});

test("属性数上限是硬边界：恰好 20 个合法 key 通过，第 21 个才越界", () => {
  const twentyKeys = PROCESS_WINDOW_KEYS.filter((key) => key !== "mcp_id");
  assert.equal(twentyKeys.length, 20);

  const atLimit = checkProcessResourceEventProperties(
    PROCESS_RESOURCE_EVENT_NAMES.processWindow,
    propertiesOf(twentyKeys),
  );
  assert.equal(atLimit.ok, true, "第 20 个不越界");
  assert.equal(atLimit.count, 20);
  assert.equal(atLimit.overLimit, false);

  const overLimit = checkProcessResourceEventProperties(
    PROCESS_RESOURCE_EVENT_NAMES.processWindow,
    propertiesOf([...twentyKeys, "mcp_id"]),
  );
  assert.equal(overLimit.count, 21);
  assert.equal(overLimit.overLimit, true);
  assert.equal(overLimit.ok, false);
  assert.deepEqual(overLimit.unknownKeys, [], "越界时 key 仍全在白名单内，唯一原因是属性数");

  // 未知 key 一样占额度：20 个合法 + 1 个未声明，两个字段同时命中
  const mixed = checkProcessResourceEventProperties(
    PROCESS_RESOURCE_EVENT_NAMES.processWindow,
    propertiesOf([...twentyKeys, "ghost_key"]),
  );
  assert.equal(mixed.count, 21);
  assert.equal(mixed.overLimit, true);
  assert.deepEqual(mixed.unknownKeys, ["ghost_key"]);
});

test("空属性集合在结构上合法：ok 不是「有没有数据」的判据", () => {
  const empty = checkProcessResourceEventProperties(PROCESS_RESOURCE_EVENT_NAMES.processWindow, {});

  assert.equal(empty.ok, true);
  assert.equal(empty.count, 0);
  assert.equal(empty.overLimit, false);
  assert.deepEqual(empty.unknownKeys, []);
});

test("未声明的事件名失败关闭：白名单为空，连全局属性都过不去", () => {
  const declared = checkProcessResourceEventProperties(PROCESS_RESOURCE_EVENT_NAMES.systemWindow, {
    platform: "win32",
  });
  assert.equal(declared.ok, true, "同一个 key 在已声明事件上合法");

  const undeclared = checkProcessResourceEventProperties(
    "perf_not_declared" as ProcessResourceEventName,
    { platform: "win32" },
  );
  assert.equal(undeclared.ok, false);
  assert.deepEqual(undeclared.unknownKeys, ["platform"]);
  assert.equal(undeclared.count, 1, "计数不依赖事件名是否已声明");
});
