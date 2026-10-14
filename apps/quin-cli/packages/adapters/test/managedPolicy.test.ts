import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { RuntimeConfig } from "@quin/contracts";
import { createConfig } from "../src/config/config-factory.js";
import { mergeManagedPolicy, parseManagedPolicy } from "../src/config/managed-policy.js";
import {
  loadManagedPolicy,
  loadManagedPolicyCached,
  resetManagedPolicyCache,
  resolveManagedPolicyFilePath,
} from "../src/config/managed-policy.js";
import { policyFromRegistryValues } from "../src/config/managed-policy.js";
import { parseRegQueryOutput, readManagedPolicyRegistry } from "../src/config/managed-policy-registry.js";

/**
 * 托管策略（PRD-Quin-Work.md FR-9.11）。
 *
 * 这组用例守着两条"错了会很严重"的线：
 *   ① **只紧不松**：合并只能把开关推向更严的一侧。任何一条断言反了，企业里"用户关掉约束"就成了可能；
 *   ② **不认识的键必须报错**：静默忽略拼错的键，表现是"管理员以为配了、实际没生效"——
 *      这类问题在出事之前不会被任何人发现。
 */

function config(overrides: Partial<RuntimeConfig> = {}): RuntimeConfig {
  return {
    features: { compact: true, memory: true, mcp: true, rewind: true, skill: true, subagent: true },
    memory: { use: true },
    network: {},
    permission: {
      allowMediumRiskInAuto: true,
      allowedTools: [],
      autoApproveHighRisk: true,
      disallowedTools: ["Existing"],
      mode: "yolo",
    },
    plugins: { dirs: [], enabled: true, enabledPlugins: [], extraKnownMarketplaces: [] },
    sandbox: { osEnabled: false, presets: ["workspace-write"] },
    ...overrides,
  } as RuntimeConfig;
}

test("解析：未知键直接拒绝（拼错的键会被静默忽略，因此不能只警告）", () => {
  const result = parseManagedPolicy({ requireSandbox: true, requireSandox: true });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.reason, /未知键/u);
});

test("解析：类型错误逐项拒绝（布尔/字符串/数组各一条）", () => {
  for (const [raw, pattern] of [
    [{ requireSandbox: "yes" }, /requireSandbox/u],
    [{ httpProxy: "" }, /httpProxy/u],
    [{ disallowedTools: ["ok", 3] }, /disallowedTools/u],
    [{ allowedPermissionModes: [] }, /allowedPermissionModes/u],
    [{ allowedPermissionModes: ["turbo"] }, /未知模式/u],
    [{ fallbackMode: "turbo" }, /fallbackMode/u],
  ] as const) {
    const result = parseManagedPolicy(raw);
    assert.equal(result.ok, false, JSON.stringify(raw));
    if (!result.ok) assert.match(result.reason, pattern);
  }
});

test("解析：allowedPermissionModes 必须与 fallbackMode 成对，且回退值要在白名单内", () => {
  const missingFallback = parseManagedPolicy({ allowedPermissionModes: ["plan", "build"] });
  assert.equal(missingFallback.ok, false);
  if (!missingFallback.ok) assert.match(missingFallback.reason, /fallbackMode/u);

  const contradictory = parseManagedPolicy({ allowedPermissionModes: ["plan"], fallbackMode: "yolo" });
  assert.equal(contradictory.ok, false);
  if (!contradictory.ok) assert.match(contradictory.reason, /自相矛盾/u);

  const ok = parseManagedPolicy({ allowedPermissionModes: ["plan", "build"], fallbackMode: "plan" });
  assert.equal(ok.ok, true);
});

test("合并：权限模式不在白名单时回退到策略指定的模式（不猜严格程度顺序）", () => {
  const parsed = parseManagedPolicy({ allowedPermissionModes: ["plan", "build"], fallbackMode: "plan" });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const merged = mergeManagedPolicy(config({ permission: { ...config().permission, mode: "yolo" } }), parsed.policy);
  assert.equal(merged.config.permission.mode, "plan");
  assert.deepEqual(merged.applied, [{ by: "allowedPermissionModes", from: "yolo", to: "plan" }]);

  // 已经在白名单里的模式不动，也不产生"被强制"的记录。
  const already = mergeManagedPolicy(config({ permission: { ...config().permission, mode: "build" } }), parsed.policy);
  assert.equal(already.config.permission.mode, "build");
  assert.deepEqual(already.applied, []);
});

test("合并：禁用工具清单取并集（用户只能加不能减），且不重复", () => {
  const parsed = parseManagedPolicy({ disallowedTools: ["Existing", "Dangerous"] });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const merged = mergeManagedPolicy(config(), parsed.policy);
  assert.deepEqual(merged.config.permission.disallowedTools.sort(), ["Dangerous", "Existing"]);
  assert.deepEqual(merged.applied, [{ by: "disallowedTools", from: "Existing", to: "Existing,Dangerous" }]);

  // 用户已经禁掉的东西不会被"放开"：并集里始终含它。
  const user = mergeManagedPolicy(
    config({ permission: { ...config().permission, disallowedTools: ["Existing", "Dangerous", "Local"] } }),
    parsed.policy,
  );
  assert.equal(user.config.permission.disallowedTools.includes("Local"), true);
});

test("合并：requireSandbox 只会打开；false 不强制关闭（策略没提的事不替用户决定）", () => {
  const on = parseManagedPolicy({ requireSandbox: true });
  const off = parseManagedPolicy({ requireSandbox: false });
  assert.equal(on.ok && off.ok, true);
  if (!on.ok || !off.ok) return;

  const enabled = mergeManagedPolicy(config(), on.policy);
  assert.equal(enabled.config.sandbox.osEnabled, true);
  assert.deepEqual(enabled.applied, [{ by: "requireSandbox", from: "false", to: "true" }]);

  const untouched = mergeManagedPolicy(config({ sandbox: { osEnabled: true, presets: ["workspace-write"] } }), off.policy);
  assert.equal(untouched.config.sandbox.osEnabled, true, "策略没要求关闭，就不该关闭");
  assert.deepEqual(untouched.applied, []);
});

test("合并：自动放行类开关只能被关上，且只在真的变化时记录", () => {
  const parsed = parseManagedPolicy({
    forbidAutoApproveHighRisk: true,
    forbidMediumRiskInAuto: true,
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const merged = mergeManagedPolicy(config(), parsed.policy);
  assert.equal(merged.config.permission.autoApproveHighRisk, false);
  assert.equal(merged.config.permission.allowMediumRiskInAuto, false);
  assert.equal(merged.applied.length, 2);

  // 已经是关的：不产生"被强制"的记录（日志里出现无意义的变更会掩盖真正的变更）。
  const already = mergeManagedPolicy(
    config({ permission: { ...config().permission, allowMediumRiskInAuto: false, autoApproveHighRisk: false } }),
    parsed.policy,
  );
  assert.deepEqual(already.applied, []);
});

test("合并：disableMemory / disablePlugins / disableMcp 关掉对应能力，反向不成立", () => {
  const parsed = parseManagedPolicy({ disableMcp: true, disableMemory: true, disablePlugins: true });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const merged = mergeManagedPolicy(config(), parsed.policy);
  assert.equal(merged.config.memory.use, false);
  assert.equal(merged.config.plugins.enabled, false);
  assert.equal(merged.config.features.mcp, false);
  assert.deepEqual(
    merged.applied.map((entry) => entry.by).sort(),
    ["disableMcp", "disableMemory", "disablePlugins"],
  );
});

test("合并：代理与证书由策略钉住（用户配置被覆盖），并如实记录原值", () => {
  const parsed = parseManagedPolicy({ caCertFile: "/etc/quin/ca.pem", httpProxy: "http://proxy.corp:8080" });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const merged = mergeManagedPolicy(config({ network: { httpProxy: "http://user-chosen:3128" } }), parsed.policy);
  assert.equal(merged.config.network.httpProxy, "http://proxy.corp:8080");
  assert.equal(merged.config.network.caCertFile, "/etc/quin/ca.pem");
  assert.deepEqual(merged.applied, [
    { by: "httpProxy", from: "http://user-chosen:3128", to: "http://proxy.corp:8080" },
    { by: "caCertFile", from: "", to: "/etc/quin/ca.pem" },
  ]);
});

test("合并：不修改传入的配置对象（纯函数契约）", () => {
  const input = config();
  const parsed = parseManagedPolicy({ requireSandbox: true });
  if (!parsed.ok) return;
  mergeManagedPolicy(input, parsed.policy);
  assert.equal(input.sandbox.osEnabled, false, "入参不得被就地修改");
});

test("文件位置：显式环境变量优先；各平台默认位置不同；用户目录永远不是候选", () => {
  const explicit = resolveManagedPolicyFilePath({ env: { QUIN_MANAGED_POLICY_FILE: "D:\\p\\policy.json" }, platform: "win32" });
  assert.equal(explicit.explicit, true);
  assert.equal(explicit.path, "D:\\p\\policy.json");

  assert.equal(resolveManagedPolicyFilePath({ env: {}, platform: "linux" }).path, "/etc/quin/managed-policy.json");
  assert.equal(resolveManagedPolicyFilePath({ env: {}, platform: "darwin" }).path, "/Library/Application Support/Quin/managed-policy.json");
  assert.equal(resolveManagedPolicyFilePath({ env: {}, platform: "win32" }).path, "C:\\ProgramData\\Quin\\managed-policy.json");
  // 不认识的平台：没有默认位置（宁可"没有策略"也不要猜一个用户可写的位置）。
  assert.equal(resolveManagedPolicyFilePath({ env: {}, platform: "freebsd" }).path, undefined);
});

test("加载：文件不存在 / 读到坏 JSON / 含未知键 —— 三种结果必须能分开", () => {
  const directory = mkdtempSync(join(tmpdir(), "quin-managed-policy-"));
  const path = join(directory, "policy.json");
  try {
    assert.deepEqual(loadManagedPolicy({ env: { QUIN_MANAGED_POLICY_FILE: path } }), { kind: "none" });

    writeFileSync(path, "{ 这不是 JSON", "utf8");
    const broken = loadManagedPolicy({ env: { QUIN_MANAGED_POLICY_FILE: path } });
    assert.equal(broken.kind, "invalid");

    writeFileSync(path, JSON.stringify({ requireSandbox: true, typo: 1 }), "utf8");
    const unknownKey = loadManagedPolicy({ env: { QUIN_MANAGED_POLICY_FILE: path } });
    assert.equal(unknownKey.kind, "invalid");
    if (unknownKey.kind === "invalid") assert.match(unknownKey.reason, /未知键/u);

    writeFileSync(path, JSON.stringify({ fallbackMode: "plan", allowedPermissionModes: ["plan"] }), "utf8");
    const loaded = loadManagedPolicy({ env: { QUIN_MANAGED_POLICY_FILE: path } });
    assert.equal(loaded.kind, "loaded");
    if (loaded.kind === "loaded") {
      assert.equal(loaded.policy.fallbackMode, "plan");
      assert.equal(loaded.path, path);
    }
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});


test("注册表：DWORD 当布尔、SZ 当字符串/逗号列表；未知值名必须报错", () => {
  const mapped = policyFromRegistryValues({
    AllowedPermissionModes: "plan,build",
    DisallowedTools: "Bash(git push *),WebFetch",
    FallbackMode: "plan",
    RequireSandbox: 1,
  });
  assert.equal(mapped.ok, true);
  if (!mapped.ok) return;
  assert.equal(mapped.policy.requireSandbox, true);
  assert.deepEqual(mapped.policy.allowedPermissionModes, ["plan", "build"]);
  assert.deepEqual(mapped.policy.disallowedTools, ["Bash(git push *)", "WebFetch"]);

  // 拼错的值名 = 约束静默失效，因此与策略文件的未知键同样处理。
  const typo = policyFromRegistryValues({ RequireSandox: 1 });
  assert.equal(typo.ok, false);
  if (!typo.ok) assert.match(typo.reason, /未知值名/u);

  // DWORD 0 是明确的 false（不会被当成"没写"）。
  const off = policyFromRegistryValues({ RequireSandbox: 0 });
  assert.equal(off.ok, true);
  if (off.ok) assert.equal(off.policy.requireSandbox, false);
});

test("reg query 输出解析：真实格式（缩进、多空格、值含空格）", () => {
  const parsed = parseRegQueryOutput(
    [
      "",
      "HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Quin",
      "    AllowedPermissionModes    REG_SZ    plan,build",
      "    DisallowedTools    REG_SZ    Bash(git push *)",
      "    RequireSandbox    REG_DWORD    0x1",
      "",
    ].join("\r\n"),
  );
  assert.equal("values" in parsed, true);
  if ("values" in parsed) {
    assert.deepEqual(parsed.values, {
      AllowedPermissionModes: "plan,build",
      DisallowedTools: "Bash(git push *)",
      RequireSandbox: 1,
    });
  }

  // REG_EXPAND_SZ 按「展开环境变量后的字符串」处理：它是路径类值最自然的写法。
  const expanded = parseRegQueryOutput("    CaCertFile    REG_EXPAND_SZ    %QUIN_TEST_ROOT%\\ca.pem", {
    env: { QUIN_TEST_ROOT: "C:/corp" },
  });
  assert.equal("values" in expanded, true);
  if ("values" in expanded) assert.equal(expanded.values["CaCertFile"], "C:/corp\\ca.pem");

  // 认不出的变量保持原样（展开成空串会让路径指向当前目录）。
  const unknownVar = parseRegQueryOutput("    CaCertFile    REG_EXPAND_SZ    %NOPE%\\ca.pem", { env: {} });
  assert.equal("values" in unknownVar, true);
  if ("values" in unknownVar) assert.equal(unknownVar.values["CaCertFile"], "%NOPE%\\ca.pem");

  // 其余类型必须报错：写了 REG_MULTI_SZ 却不生效，比启动失败难查得多。
  const unsupported = parseRegQueryOutput("    DisallowedTools    REG_MULTI_SZ    a\\0b");
  assert.equal("reason" in unsupported, true);
});

test("注册表载体：非 Windows 判为没有；键不存在判为没有；坏值名判为不可用", () => {
  assert.deepEqual(readManagedPolicyRegistry({ platform: "darwin" }), { kind: "none" });
  // reg.exe 对不存在的键返回非零：**缺键是正常状态**，不是故障。
  // 注意要区分"我们的键不存在"（探测键仍然读得到）与"reg.exe 用不了"（两个键都失败，见下一条用例）。
  assert.deepEqual(
    readManagedPolicyRegistry({
      exec: (args) => (args[1].includes("Policies") ? { status: 1, stdout: "" } : { status: 0, stdout: "x" }),
      platform: "win32",
    }),
    { kind: "none" },
  );
  const bad = readManagedPolicyRegistry({
    exec: () => ({
      status: 0,
      stdout: "HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Quin\r\n    Oops    REG_DWORD    0x1",
    }),
    platform: "win32",
  });
  assert.equal(bad.kind, "unavailable");

  const good = readManagedPolicyRegistry({
    exec: () => ({
      status: 0,
      stdout: "HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Quin\r\n    RequireSandbox    REG_DWORD    0x1",
    }),
    platform: "win32",
  });
  assert.equal(good.kind, "values");
});

test("加载：文件缺失时走注册表；两者都在时文件为准并标记影子载体", () => {
  const directory = mkdtempSync(join(tmpdir(), "quin-managed-policy-reg-"));
  const path = join(directory, "policy.json");
  try {
    // 只有注册表：应当生效，路径标记成 registry:…
    const registryOnly = loadManagedPolicy({
      env: { QUIN_MANAGED_POLICY_FILE: path },
      registryValues: () => ({ RequireSandbox: 1 }),
    });
    assert.equal(registryOnly.kind, "loaded");
    if (registryOnly.kind === "loaded") {
      assert.equal(registryOnly.path.startsWith("registry:"), true);
      assert.equal(registryOnly.policy.requireSandbox, true);
    }

    // 两者都在：文件为准，并标记「注册表被影子覆盖」。
    writeFileSync(path, JSON.stringify({ requireSandbox: true }), "utf8");
    const both = loadManagedPolicy({
      env: { QUIN_MANAGED_POLICY_FILE: path },
      registryValues: () => ({ DisableMcp: 1 }),
    });
    assert.equal(both.kind, "loaded");
    if (both.kind === "loaded") {
      assert.equal(both.shadowedRegistry, true);
      assert.equal(both.policy.disableMcp, undefined, "文件优先：注册表的值不该混进来");
    }

    // 注册表读取抛异常但文件仍在：文件策略照常生效（注册表只是影子载体）。
    const broken = loadManagedPolicy({
      env: { QUIN_MANAGED_POLICY_FILE: path },
      registryValues: () => {
        throw new Error("reg.exe unavailable");
      },
    });
    assert.equal(broken.kind, "loaded");
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

test("注册表映射覆盖：每一个受支持的值名都必须真的落到策略对象上", () => {
  // 这条用例的存在理由：`fallbackMode` 曾被漏在三个集合之外，表现是"策略读进来了却报缺少 fallbackMode"，
  // 而且只有配上白名单时才暴露——静默丢字段是最难查的一类错。
  const cases: readonly [string, string | number, readonly string[]][] = [
    ["AllowedPermissionModes", "plan", ["allowedPermissionModes", "fallbackMode"]],
    ["CaCertFile", "/etc/quin/ca.pem", ["caCertFile"]],
    ["DisableMcp", 1, ["disableMcp"]],
    ["DisableMemory", 1, ["disableMemory"]],
    ["DisablePlugins", 1, ["disablePlugins"]],
    ["DisallowedTools", "WebFetch", ["disallowedTools"]],
    ["FallbackMode", "plan", ["fallbackMode"]],
    ["ForbidAutoApproveHighRisk", 1, ["forbidAutoApproveHighRisk"]],
    ["ForbidMediumRiskInAuto", 1, ["forbidMediumRiskInAuto"]],
    ["HttpProxy", "http://proxy.corp:8080", ["httpProxy"]],
    ["RequireSandbox", 1, ["requireSandbox"]],
  ];
  for (const [name, value, expectedKeys] of cases) {
    const values: Record<string, string | number> = { [name]: value };
    if (name === "AllowedPermissionModes") values["FallbackMode"] = "plan";
    const mapped = policyFromRegistryValues(values);
    assert.equal(mapped.ok, true, `${name} 应当被接受`);
    if (!mapped.ok) continue;
    for (const key of expectedKeys) {
      assert.notEqual(
        (mapped.policy as Record<string, unknown>)[key],
        undefined,
        `${name} 必须落到策略键 ${key} 上`,
      );
    }
  }
});

test("注册表载体：reg.exe 用不了时报不可用（不能把「读不到」当成「没有策略」）", () => {
  // 我们的键与二次探测键都失败 ⇒ 环境异常，必须暴露成 unavailable（fail-closed 由调用方决定）。
  const calls: string[][] = [];
  const broken = readManagedPolicyRegistry({
    exec: (args) => {
      calls.push([...args]);
      return { status: 1, stdout: "" };
    },
    platform: "win32",
  });
  assert.equal(broken.kind, "unavailable");
  assert.equal(calls.length, 2, "应当用第二个键做二次探测");

  // 我们的键失败但探测键成功 ⇒ 只是"没有配策略"（Windows 上的常态）。
  const missingKey = readManagedPolicyRegistry({
    exec: (args) => (args[1].includes("Windows\\CurrentVersion") ? { status: 0, stdout: "x" } : { status: 1, stdout: "" }),
    platform: "win32",
  });
  assert.deepEqual(missingKey, { kind: "none" });
});

test("配置工厂：策略在 createConfig 里生效（所有入口共用一处），坏策略抛错", () => {
  const directory = mkdtempSync(join(tmpdir(), "quin-policy-factory-"));
  const path = join(directory, "policy.json");
  const env = { QUIN_MANAGED_POLICY_FILE: path };
  try {
    // 没有策略文件：配置原样，不产生 managedPolicy 记录。
    resetManagedPolicyCache();
    const plain = createConfig({ env, skipUserConfig: true });
    assert.equal(plain.managedPolicy, undefined);
    assert.equal(plain.config.sandbox.osEnabled, false);

    // 有策略文件：强制开沙箱 + 追加禁用工具，并如实记录"被策略改掉的值"。
    writeFileSync(path, JSON.stringify({ disallowedTools: ["WebFetch"], requireSandbox: true }), "utf8");
    resetManagedPolicyCache();
    const policied = createConfig({ env, skipUserConfig: true });
    assert.equal(policied.config.sandbox.osEnabled, true);
    assert.equal(policied.config.permission.disallowedTools.includes("WebFetch"), true);
    assert.equal(policied.managedPolicy?.applied.length, 2);
    assert.equal(policied.managedPolicy?.path, path);
    assert.equal(policied.managedPolicy?.shadowedRegistry, false);

    // 坏策略：抛错（fail-closed），而不是"当成没有策略"。
    writeFileSync(path, JSON.stringify({ requireSandox: true }), "utf8");
    resetManagedPolicyCache();
    assert.throws(() => createConfig({ env, skipUserConfig: true }), /托管策略不可用/u);

    // 测试用开关：跳过策略读取，让用例与所在机器无关。
    resetManagedPolicyCache();
    const skipped = createConfig({ env, skipManagedPolicy: true, skipUserConfig: true });
    assert.equal(skipped.managedPolicy, undefined);
    assert.equal(skipped.config.sandbox.osEnabled, false);
  } finally {
    resetManagedPolicyCache();
    rmSync(directory, { force: true, recursive: true });
  }
});

test("进程级缓存：同一次运行里读到什么就一直是什么（改了文件也不会中途换口径）", () => {
  const directory = mkdtempSync(join(tmpdir(), "quin-policy-cache-"));
  const path = join(directory, "policy.json");
  const env = { QUIN_MANAGED_POLICY_FILE: path };
  try {
    writeFileSync(path, JSON.stringify({ requireSandbox: true }), "utf8");
    resetManagedPolicyCache();
    assert.equal(loadManagedPolicyCached({ env }).kind, "loaded");

    // 文件被改坏：缓存仍返回第一次的结果（避免"一半代码看到有策略、另一半没有"）。
    writeFileSync(path, "{ 坏掉的 JSON", "utf8");
    assert.equal(loadManagedPolicyCached({ env }).kind, "loaded");

    // 显式重置后才重新读，此时如实报 invalid。
    resetManagedPolicyCache();
    assert.equal(loadManagedPolicyCached({ env }).kind, "invalid");
  } finally {
    resetManagedPolicyCache();
    rmSync(directory, { force: true, recursive: true });
  }
});
