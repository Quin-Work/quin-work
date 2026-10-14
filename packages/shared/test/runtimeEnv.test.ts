import assert from "node:assert/strict";
import test from "node:test";
import {
  QUIN_CUA_BROKER_SOCKET_ENV_KEY,
  QUIN_RUNTIME_ENV_KEY,
  QUIN_TOOL_ENV_PASSTHROUGH_ENV_KEY,
  buildQuinToolEnvPassthroughEnv,
  normalizeQuinRuntimeEnv,
  readQuinToolEnvPassthroughEnv,
  resolveQuinRuntimeEnv,
  sanitizeQuinRuntimeEnv,
  sanitizeQuinRuntimeEnvInPlace,
  shouldCaptureQuinToolEnvPassthroughKey,
  shouldSanitizeQuinRuntimeEnvKey,
} from "../src/runtimeEnv.js";

/**
 * 运行时环境变量的**剔除与转发**（泄露面）。
 *
 * 这份逻辑守的是 "confused deputy"：agent 的全局 env 会传给 Bash 与每个 MCP server 子进程，
 * 而其中有些键（CUA broker socket、OTLP 凭据、包管理器代理）只该给**特定**子进程。
 * 一旦漏剔，同 agent 内的恶意 MCP 或被 prompt-injection 触发的命令就能直接驱动已授权的 Helper。
 * 所以断言按"必须剔除 / 必须保留 / 必须不转发"三组写，而不是抽查几个键。
 */

test("运行时环境身份：只认三种取值，其余（含大小写与空白变体）归一为 undefined", () => {
  assert.equal(normalizeQuinRuntimeEnv("development"), "development");
  assert.equal(normalizeQuinRuntimeEnv("  PRODUCTION  "), "production");
  assert.equal(normalizeQuinRuntimeEnv("test"), "test");
  assert.equal(normalizeQuinRuntimeEnv("staging"), undefined);
  assert.equal(normalizeQuinRuntimeEnv(""), undefined);
  assert.equal(normalizeQuinRuntimeEnv(undefined), undefined);
});

test("解析带回退：缺失或非法时用 fallback，默认是 production（安全侧）", () => {
  assert.equal(resolveQuinRuntimeEnv({}), "production");
  assert.equal(resolveQuinRuntimeEnv({ [QUIN_RUNTIME_ENV_KEY]: "development" }), "development");
  assert.equal(resolveQuinRuntimeEnv({ [QUIN_RUNTIME_ENV_KEY]: "nope" }), "production");
  assert.equal(resolveQuinRuntimeEnv({ [QUIN_RUNTIME_ENV_KEY]: "nope" }, "test"), "test");
});

test("必须剔除：CUA broker socket 与插件权威不得进任何子进程全局 env", () => {
  for (const key of [QUIN_CUA_BROKER_SOCKET_ENV_KEY, "QUIN_CUA_PLUGIN_AUTHORITY"]) {
    assert.equal(shouldSanitizeQuinRuntimeEnvKey(key), true, key);
  }
});

test("必须剔除：OTLP 与遥测身份键（含历史遗留键）", () => {
  for (const key of [
    "OTEL_EXPORTER_OTLP_ENDPOINT",
    "OTEL_EXPORTER_OTLP_HEADERS",
    "OTEL_SERVICE_NAME",
    "QUIN_MODEL_TELEMETRY_ENABLED",
    "QUIN_TELEMETRY_DEVICE_MID",
    "QUIN_TELEMETRY_USER_ID",
    "QUIN_TELEMETRY_USER_ID_HASH",
  ]) {
    assert.equal(shouldSanitizeQuinRuntimeEnvKey(key), true, key);
  }
  // 小写写法同样命中（比较前统一大写）。
  assert.equal(shouldSanitizeQuinRuntimeEnvKey("otel_service_name"), true);
});

test("必须剔除：包管理器的代理/证书配置（它们会把工具网络请求导去别处）", () => {
  for (const key of [
    "npm_config_http_proxy",
    "npm_config_https_proxy",
    "NPM_CONFIG_PROXY",
    "yarn_cafile",
    "pnpm_ca",
    "YARN_NO_PROXY",
  ]) {
    assert.equal(shouldSanitizeQuinRuntimeEnvKey(key), true, key);
  }
  // 同前缀但不是代理/证书的键不该被牵连。
  assert.equal(shouldSanitizeQuinRuntimeEnvKey("npm_config_registry"), false);
});

test("必须保留：普通业务变量与 PATH 之类不受影响", () => {
  for (const key of ["PATH", "HOME", "QUIN_STORAGE_DIR", "MY_APP_FLAG", "npm_config_registry"]) {
    assert.equal(shouldSanitizeQuinRuntimeEnvKey(key), false, key);
  }
});

test("sanitize（返回新对象）：剔除命中键与 undefined 值，且不改动入参", () => {
  const input = {
    KEEP: "yes",
    PATH: "/usr/bin",
    [QUIN_CUA_BROKER_SOCKET_ENV_KEY]: "/tmp/sock",
    OTEL_SERVICE_NAME: "x",
    DROPPED_UNDEFINED: undefined,
  };
  const sanitized = sanitizeQuinRuntimeEnv(input);

  assert.deepEqual(Object.keys(sanitized).sort(), ["KEEP", "PATH"]);
  // 入参不被就地改动（这条是"纯函数"承诺的一部分）。
  assert.equal(input[QUIN_CUA_BROKER_SOCKET_ENV_KEY], "/tmp/sock");
  assert.equal(input.OTEL_SERVICE_NAME, "x");
});

test("sanitizeInPlace：就地删除命中键，保留其余", () => {
  const env: Record<string, string | undefined> = {
    KEEP: "1",
    [QUIN_CUA_BROKER_SOCKET_ENV_KEY]: "/tmp/sock",
    OTEL_SERVICE_NAME: "x",
  };
  sanitizeQuinRuntimeEnvInPlace(env);
  assert.deepEqual(Object.keys(env), ["KEEP"]);
});

test("转发通道不是「任意变量直通」：它只还回**被全局剔除过**的那些键", () => {
  // 普通业务变量从来不在剔除表里，也就不该出现在转发通道中
  //（否则这个通道会变成"绕过剔除"的第二条路）。
  for (const key of ["MY_TOOL_PROXY", "PATH", "HOME", QUIN_RUNTIME_ENV_KEY, "NODE_ENV"]) {
    assert.equal(shouldCaptureQuinToolEnvPassthroughKey(key), false, key);
  }
  // 在剔除表里的键才可转发——典型是包管理器代理：全局剔掉，按需还给特定工具。
  for (const key of ["npm_config_http_proxy", "npm_config_proxy", "yarn_cafile"]) {
    assert.equal(shouldCaptureQuinToolEnvPassthroughKey(key), true, key);
  }
});

test("转发通道的两条硬排除：遥测与 CUA 凭据不得被还回任何子进程", () => {
  assert.equal(shouldCaptureQuinToolEnvPassthroughKey("OTEL_SERVICE_NAME"), false);
  assert.equal(shouldCaptureQuinToolEnvPassthroughKey("OTEL_EXPORTER_OTLP_HEADERS"), false);
  assert.equal(shouldCaptureQuinToolEnvPassthroughKey("QUIN_TELEMETRY_DEVICE_MID"), false);
  assert.equal(shouldCaptureQuinToolEnvPassthroughKey(QUIN_CUA_BROKER_SOCKET_ENV_KEY), false);
  assert.equal(shouldCaptureQuinToolEnvPassthroughKey("QUIN_CUA_PLUGIN_AUTHORITY"), false);
  // 非 tool 的运行时开关同样排除。
  assert.equal(shouldCaptureQuinToolEnvPassthroughKey("ELECTRON_RUN_AS_NODE"), false);
});

test("readQuinToolEnvPassthroughEnv：非法 JSON / 非对象 / 非字符串值一律忽略", () => {
  assert.deepEqual(readQuinToolEnvPassthroughEnv({}), {});
  assert.deepEqual(
    readQuinToolEnvPassthroughEnv({ [QUIN_TOOL_ENV_PASSTHROUGH_ENV_KEY]: "{ not json" }),
    {},
  );
  assert.deepEqual(
    readQuinToolEnvPassthroughEnv({ [QUIN_TOOL_ENV_PASSTHROUGH_ENV_KEY]: "[1,2]" }),
    {},
  );
  assert.deepEqual(
    readQuinToolEnvPassthroughEnv({
      [QUIN_TOOL_ENV_PASSTHROUGH_ENV_KEY]: JSON.stringify({ A: "1", B: 2, "bad key": "x" }),
    }),
    {},
  );
});

test("readQuinToolEnvPassthroughEnv：非法键名与非白名单键都被丢弃", () => {
  const raw = JSON.stringify({
    "HAS SPACE": "x",
    "1LEADING_DIGIT": "y",
    NOT_IN_ANY_LIST: "z",
    npm_config_proxy: "http://proxy.example",
  });
  assert.deepEqual(readQuinToolEnvPassthroughEnv({ [QUIN_TOOL_ENV_PASSTHROUGH_ENV_KEY]: raw }), {
    npm_config_proxy: "http://proxy.example",
  });
});

test("build → read 往返：键序稳定（同一份输入永远同一串，便于比较与去重）", () => {
  const built = buildQuinToolEnvPassthroughEnv({
    npm_config_proxy: "http://p.example",
    yarn_cafile: "/ca",
  });
  const builtAgain = buildQuinToolEnvPassthroughEnv({
    yarn_cafile: "/ca",
    npm_config_proxy: "http://p.example",
  });
  assert.deepEqual(built, builtAgain);
  assert.equal(
    built[QUIN_TOOL_ENV_PASSTHROUGH_ENV_KEY],
    builtAgain[QUIN_TOOL_ENV_PASSTHROUGH_ENV_KEY],
  );
});

test("build：没有任何可转发键时返回空对象（不产出 `{}` 这种无信息的载荷）", () => {
  assert.deepEqual(buildQuinToolEnvPassthroughEnv({}), {});
  assert.deepEqual(buildQuinToolEnvPassthroughEnv({ NODE_ENV: "production", PATH: "/bin" }), {});
});
