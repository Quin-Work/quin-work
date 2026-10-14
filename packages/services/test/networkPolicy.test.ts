import assert from "node:assert/strict";
import test from "node:test";
import {
  OFFLINE_BLOCKED_ERROR_CODE,
  OfflineBlockedError,
  createNetworkPolicy,
  getNetworkActivityLog,
  isLoopbackHostname,
  parseNetworkAllowlist,
  parseOfflineFlag,
} from "@luan/shared";
import {
  createHostApiNetworkTransport,
  resolveHostNetworkPolicyOptions,
} from "../src/providers/api/nodeApiNetwork.js";

/**
 * 离线模式与出网白名单（PRD-Luan-Work.md FR-3.5）。
 *
 * 两组断言各有各的必要性：
 * - **判定**（`createNetworkPolicy`）：哪些地址算本机、白名单怎么匹配、非 http 协议怎么办；
 * - **拦截**（`createHostApiNetworkTransport`）：开关真的挂在了唯一那条 Host 出网链上——
 *   判定写得再对，没接上去也等于没做（而且不会报错，只会静默出网）。
 */

test("本机地址：localhost / 127 整段 / ::1 / 0.0.0.0 都算，公网地址不算", () => {
  for (const host of [
    "localhost",
    "LocalHost",
    "api.localhost",
    "127.0.0.1",
    "127.1.2.3",
    "::1",
    "0.0.0.0",
  ]) {
    assert.equal(isLoopbackHostname(host), true, `${host} 应算本机`);
  }
  for (const host of ["example.com", "127.0.0.1.evil.com", "notlocalhost", "10.0.0.1"]) {
    assert.equal(isLoopbackHostname(host), false, `${host} 不该算本机`);
  }
});

test("离线模式：本机放行、公网被拦且给出可读原因（含主机名）", () => {
  const policy = createNetworkPolicy({ offline: true });

  assert.deepEqual(policy.decide("http://127.0.0.1:11434/v1/models"), {
    allowed: true,
    reason: "loopback",
  });

  const blocked = policy.decide("https://api.example.com/v1/chat");
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, "offline_blocked");
  assert.match(String(blocked.message), /离线模式已开启/);
  assert.match(String(blocked.message), /api\.example\.com/, "原因里要带上被拦的主机名");
});

test("离线模式 + 白名单：白名单主机（含子域）放行，其余仍拦", () => {
  const policy = createNetworkPolicy({
    allowlist: ["Example.com", "*.internal.test"],
    offline: true,
  });

  assert.equal(policy.decide("https://example.com/x").allowed, true);
  assert.equal(policy.decide("https://api.example.com/x").allowed, true, "子域跟随主域");
  assert.equal(policy.decide("https://a.b.internal.test/x").allowed, true);
  assert.equal(policy.decide("https://other.test/x").allowed, false);
  // 后缀匹配不能宽到把 `example.com.evil.test` 也放进来。
  assert.equal(policy.decide("https://example.com.evil.test/x").allowed, false);
});

test("关掉离线模式：一切照旧放行（这个开关默认必须是关的）", () => {
  const policy = createNetworkPolicy({});
  assert.deepEqual(policy.describe(), { allowlist: [], offline: false });
  assert.equal(policy.decide("https://api.example.com/v1").allowed, true);
});

test("非 http(s) 协议不出网，一律放行；无法解析的地址按拦截处理", () => {
  const offline = createNetworkPolicy({ offline: true });
  assert.equal(offline.decide("file:///tmp/x").allowed, true);
  assert.equal(offline.decide("data:text/plain,hi").allowed, true);
  assert.equal(offline.decide("not a url").allowed, false);

  const online = createNetworkPolicy({});
  assert.equal(online.decide("not a url").allowed, true, "没开离线就不该因为解析失败而拒");
});

test("env 解析：LUAN_OFFLINE 的真值集合与白名单分隔符", () => {
  for (const value of ["1", "true", "TRUE", "yes", "on", " on "]) {
    assert.equal(parseOfflineFlag(value), true, `${value} 应为开`);
  }
  for (const value of [undefined, "", "0", "false", "off", "no"]) {
    assert.equal(parseOfflineFlag(value), false, `${value} 应为关`);
  }
  assert.deepEqual(parseNetworkAllowlist(" Example.com, api.test internal.test\n"), [
    "example.com",
    "api.test",
    "internal.test",
  ]);
});

test("拦截真的挂在 Host 出网链上：公网被拒（带 code），本机与白名单放行", async () => {
  const seen: string[] = [];
  const transport = createHostApiNetworkTransport(
    async () => ({ caCertPath: "ca.pem", networkAllowlist: ["allowed.test"], offline: true }),
    {
      // 用替身顶掉真实 socket：这条用例测的是"拦没拦"，不是能不能连通。
      // 带上 `caCertPath` 是为了让请求走 dispatcher 分支（否则直连分支会绕过替身）。
      createDispatcher: async () => ({}) as never,
      fetchWithDispatcher: async (input) => {
        seen.push(input);
        return new Response("{}", { status: 200 });
      },
    },
  );

  try {
    await assert.rejects(
      () => transport.fetch("https://api.example.com/v1"),
      (error: unknown) => {
        assert.ok(
          error instanceof OfflineBlockedError,
          "应是带 code 的可读错误，而不是普通网络错误",
        );
        assert.equal((error as OfflineBlockedError).code, OFFLINE_BLOCKED_ERROR_CODE);
        return true;
      },
    );
    assert.deepEqual(seen, [], "被拦的请求不该走到 fetch");

    // 本机：即使离线也放行（本地推理服务就是靠这条）。
    await transport.fetch("http://127.0.0.1:11434/v1/models");
    // 白名单：放行。
    await transport.fetch("https://allowed.test/v1");
    assert.deepEqual(seen, ["http://127.0.0.1:11434/v1/models", "https://allowed.test/v1"]);
  } finally {
    transport.dispose();
  }
});

test("出网记录与拦截同源：放行/拦截各记一条，且只记主机不记 query（FR-3.9 数据层）", async () => {
  const log = getNetworkActivityLog();
  log.clear();
  const transport = createHostApiNetworkTransport(
    async () => ({ caCertPath: "ca.pem", networkAllowlist: ["allowed.test"], offline: true }),
    {
      createDispatcher: async () => ({}) as never,
      fetchWithDispatcher: async () => new Response("{}", { status: 200 }),
    },
  );

  try {
    await assert.rejects(() => transport.fetch("https://blocked.test/v1?key=SECRET"));
    await transport.fetch("https://allowed.test/v1");
    await transport.fetch("http://127.0.0.1:11434/v1/models");

    const [loopback, allowlisted, blocked] = log.snapshot();
    assert.equal(blocked?.decision, "blocked");
    assert.equal(blocked?.reason, "offline_blocked");
    // 隐私边界：query 里的凭据绝不能进记录。
    assert.equal(blocked?.host, "blocked.test");
    assert.equal(allowlisted?.decision, "allowed");
    assert.equal(allowlisted?.reason, "allowlisted");
    assert.equal(loopback?.reason, "loopback");
    assert.equal(loopback?.host, "127.0.0.1:11434");
    assert.equal(loopback?.method, "GET");
  } finally {
    transport.dispose();
    log.clear();
  }
});

test("没有策略约束时也记一条 unrestricted：仪表盘不能只记被拦的请求", async () => {
  const log = getNetworkActivityLog();
  log.clear();
  const transport = createHostApiNetworkTransport(async () => ({ caCertPath: "ca.pem" }), {
    createDispatcher: async () => ({}) as never,
    fetchWithDispatcher: async () => new Response("{}", { status: 200 }),
  });

  try {
    await transport.fetch("https://open.example.com/v1", { method: "POST" });
    const [entry] = log.snapshot();
    assert.equal(entry?.decision, "allowed");
    assert.equal(entry?.reason, "unrestricted");
    assert.equal(entry?.method, "POST");
  } finally {
    transport.dispose();
    log.clear();
  }
});

test("关掉离线模式时同一条链不再拦（对照组：确认拦住的是开关而不是别的）", async () => {
  const seen: string[] = [];
  const transport = createHostApiNetworkTransport(async () => ({ caCertPath: "ca.pem" }), {
    createDispatcher: async () => ({}) as never,
    fetchWithDispatcher: async (input) => {
      seen.push(input);
      return new Response("{}", { status: 200 });
    },
  });

  try {
    await transport.fetch("https://api.example.com/v1");
    assert.deepEqual(seen, ["https://api.example.com/v1"]);
  } finally {
    transport.dispose();
  }
});

test("设置与环境合成：任一来源打开即打开，白名单取并集（FR-3.5）", () => {
  // 设置打开、环境没配 → 开。
  assert.deepEqual(resolveHostNetworkPolicyOptions({ offlineMode: true }, {}), {
    offline: true,
  });
  // 环境打开、设置没开 → 仍然开（运维的硬开关不该被设置页里的一次点击关掉）。
  assert.deepEqual(resolveHostNetworkPolicyOptions({ offlineMode: false }, { LUAN_OFFLINE: "1" }), {
    offline: true,
  });
  // 两边都关 → 关。
  assert.deepEqual(resolveHostNetworkPolicyOptions({}, {}), { offline: false });
  // 白名单并集，且都做小写规范化。
  assert.deepEqual(
    resolveHostNetworkPolicyOptions(
      { networkAllowlist: "Settings.test, shared.test" },
      { LUAN_NETWORK_ALLOWLIST: "env.test shared.test" },
    ),
    {
      networkAllowlist: ["settings.test", "shared.test", "env.test", "shared.test"],
      offline: false,
    },
  );
});

test("遥测默认关闭（FR-3.6）：没有 LUAN_TELEMETRY 时编译期开关就是 false", async () => {
  const { LUAN_TELEMETRY_ENABLED } = await import("@luan/shared");
  // 测试进程没设 LUAN_TELEMETRY，所以这里必须拿到 false。
  assert.equal(
    LUAN_TELEMETRY_ENABLED,
    false,
    "FR-3.6 要求遥测默认关闭：改回常量 true 会让这条断言失败",
  );
});
