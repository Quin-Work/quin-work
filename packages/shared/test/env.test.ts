import assert from "node:assert/strict";
import test from "node:test";
import {
  QUIN_APP_VERSION_ENV,
  QUIN_BUILD_COMMIT_ID_ENV,
  QUIN_ENV,
  QUIN_PRODUCT_FLAVOR,
  mapQuinEnvToArmsRumEnv,
  normalizeQuinEnv,
  normalizeQuinProductFlavor,
} from "../src/env.js";

/**
 * 编译期环境与安装包身份——两条**正交**的轴，加上运行时读取的遥测开关。
 *
 * 这份模块的难点是"值来自哪里"：
 * - `QUIN_ENV` / `QUIN_PRODUCT_FLAVOR` 由构建期 define 注入；未注入 define 的 bundle
 *   （web、CLI、测试）走回退值，此时 `QUIN_ENV` 恒为 test、身份回退到 preview；
 * - 遥测开关与端点来自运行时 `process.env`，且**只在模块加载时读一次**。
 *
 * 所以断言分三层：纯函数归一化、构建期 define 注入后的加载结果、运行时 env 缺失时的默认值。
 * define 注入不可用构造函数参数模拟（那是 bundler 的文本替换），这里用带 query 的动态 import
 * 取独立模块实例，配合把 define 名挂到 globalThis（模块里是 `typeof __QUIN_ENV__` 的裸引用）
 * 来复现"生产构建"的加载结果；每个用例结束都会还原 process.env 与 globalThis。
 */

type EnvModule = typeof import("../src/env.js");

const globalScope = globalThis as unknown as Record<string, unknown>;

/**
 * 以指定的运行时 env 与构建期 define 加载一份**独立**的 env 模块实例。
 * query 只用于让 ESM 缓存把每次调用当成不同模块；用例之间必须传不同 query。
 */
async function loadEnvModule(
  query: string,
  options: { env?: Record<string, string | undefined>; defines?: Record<string, string> } = {},
): Promise<EnvModule> {
  const savedEnv = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(options.env ?? {})) {
    savedEnv.set(key, process.env[key]);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  const savedDefines = new Map<string, unknown>();
  for (const [key, value] of Object.entries(options.defines ?? {})) {
    savedDefines.set(key, globalScope[key]);
    globalScope[key] = value;
  }
  try {
    const specifier = `../src/env.js?case=${query}`;
    return (await import(specifier)) as EnvModule;
  } finally {
    for (const [key, value] of savedEnv) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    for (const [key, value] of savedDefines) {
      if (value === undefined) delete globalScope[key];
      else globalScope[key] = value;
    }
  }
}

test("归一化后端环境：只有 production 被识别，大小写与首尾空白不影响判定", () => {
  assert.equal(normalizeQuinEnv("production"), "production");
  assert.equal(normalizeQuinEnv("PRODUCTION"), "production");
  assert.equal(normalizeQuinEnv("  Production\t"), "production");
  assert.equal(normalizeQuinEnv("test"), "test");
});

test("边界：空串、纯空白与 undefined 都落到 test，不会误判成 production", () => {
  assert.equal(normalizeQuinEnv(""), "test");
  assert.equal(normalizeQuinEnv("   "), "test");
  assert.equal(normalizeQuinEnv("\n\t"), "test");
  assert.equal(normalizeQuinEnv(undefined), "test");
});

test("负例：近似值不升级为 production（不是前缀匹配、也不是包含匹配）", () => {
  // 基准合法样本：同形态输入里确实存在能通过的那一个，负例才说明是判定严格而不是整体失效。
  assert.equal(normalizeQuinEnv("production"), "production");
  for (const value of [
    "prod",
    "productio",
    "production1",
    "production-x",
    "pröd",
    "staging",
    "preview",
    "测试",
  ]) {
    assert.equal(normalizeQuinEnv(value), "test", value);
  }
});

test("安装包身份：显式值优先，且与后端环境是两个独立的轴", () => {
  assert.equal(normalizeQuinProductFlavor("preview", "production"), "preview");
  assert.equal(normalizeQuinProductFlavor("production", "test"), "production");
  assert.equal(normalizeQuinProductFlavor("  PREVIEW  ", "production"), "preview");
  assert.equal(normalizeQuinProductFlavor("\tProduction\n", "test"), "production");
  assert.equal(normalizeQuinProductFlavor("preview", "test"), "preview");
  assert.equal(normalizeQuinProductFlavor("production", "production"), "production");
});

test("边界与负例：身份缺省或无法识别时跟随环境轴，且不会把脏值透传成身份", () => {
  // 缺省跟随后端环境（test → preview，production → production）。
  assert.equal(normalizeQuinProductFlavor(undefined, "production"), "production");
  assert.equal(normalizeQuinProductFlavor(undefined, "test"), "preview");
  assert.equal(normalizeQuinProductFlavor("", "test"), "preview");
  assert.equal(normalizeQuinProductFlavor("   ", "production"), "production");
  // 无法识别的值不被透传（否则应用名、app id、数据目录会拿到垃圾身份）。
  assert.equal(normalizeQuinProductFlavor("staging", "test"), "preview");
  assert.equal(normalizeQuinProductFlavor("staging", "production"), "production");
  assert.equal(normalizeQuinProductFlavor("preview-1", "production"), "production");
});

test("未注入 define 的 bundle（web、CLI、测试）两条轴都取回退值：test 环境 + preview 身份", async () => {
  assert.equal(QUIN_ENV, "test");
  assert.equal(QUIN_PRODUCT_FLAVOR, "preview");
  // 回退值与归一化函数的约定一致（改一处就必须同时改另一处）。
  assert.equal(normalizeQuinEnv(undefined), QUIN_ENV);
  assert.equal(normalizeQuinProductFlavor(undefined, QUIN_ENV), QUIN_PRODUCT_FLAVOR);
  // 身份与端点环境轴分离：production 构建也可以是 preview 身份。
  assert.equal(normalizeQuinProductFlavor("preview", QUIN_ENV), "preview");

  // 同名进程级环境变量不能顶替构建期常量：两条轴都只由 define 决定。
  const runtimeOverridden = await loadEnvModule("no-define-runtime-override", {
    env: { QUIN_ENV: "production", QUIN_PRODUCT_FLAVOR: "production" },
  });
  assert.equal(runtimeOverridden.QUIN_ENV, "test");
  assert.equal(runtimeOverridden.QUIN_PRODUCT_FLAVOR, "preview");
});

test("构建期注入 define 时：production 构建回退 production 身份，显式注入 preview 才是 Preview 包", async () => {
  const productionBundle = await loadEnvModule("define-environment", {
    defines: { __QUIN_ENV__: "production" },
  });
  assert.equal(productionBundle.QUIN_ENV, "production");
  assert.equal(productionBundle.QUIN_PRODUCT_FLAVOR, "production");

  const previewBundle = await loadEnvModule("define-flavor-preview", {
    defines: { __QUIN_ENV__: "production", __QUIN_PRODUCT_FLAVOR__: "preview" },
  });
  assert.equal(previewBundle.QUIN_ENV, "production");
  assert.equal(previewBundle.QUIN_PRODUCT_FLAVOR, "preview");
});

test("负例：无法识别的身份 define 不会被透传，仍按环境轴回退", async () => {
  const canaryBundle = await loadEnvModule("define-flavor-canary", {
    defines: { __QUIN_ENV__: "production", __QUIN_PRODUCT_FLAVOR__: "canary" },
  });
  assert.equal(canaryBundle.QUIN_PRODUCT_FLAVOR, "production");

  // 基准合法样本：同样的注入路径下 preview 确实能生效，说明上面的回退不是"注入失效"。
  const previewBundle = await loadEnvModule("define-flavor-canary-control", {
    defines: { __QUIN_ENV__: "production", __QUIN_PRODUCT_FLAVOR__: "preview" },
  });
  assert.equal(previewBundle.QUIN_PRODUCT_FLAVOR, "preview");

  // define 注入没生效的对照：只有 __QUIN_ENV__ 时身份照旧跟环境走。
  const testBundle = await loadEnvModule("define-flavor-canary-test-env", {
    defines: { __QUIN_ENV__: "test", __QUIN_PRODUCT_FLAVOR__: "canary" },
  });
  assert.equal(testBundle.QUIN_PRODUCT_FLAVOR, "preview");
});

test("遥测默认关闭：没有显式 QUIN_TELEMETRY 时开关为 false（PRD FR-3.6 的硬要求）", async () => {
  const unset = await loadEnvModule("telemetry-unset", { env: { QUIN_TELEMETRY: undefined } });
  assert.equal(unset.QUIN_TELEMETRY_ENABLED, false);

  const blank = await loadEnvModule("telemetry-blank", { env: { QUIN_TELEMETRY: "" } });
  assert.equal(blank.QUIN_TELEMETRY_ENABLED, false);

  // 基准合法样本：确实存在能打开开关的取值，默认关闭不是"开关永远读不到"。
  const enabled = await loadEnvModule("telemetry-one", { env: { QUIN_TELEMETRY: "1" } });
  assert.equal(enabled.QUIN_TELEMETRY_ENABLED, true);
});

test("遥测开关只认 1 ／ true ／ on 三个词（大小写与空白不敏感），其他真值写法一律不算", async () => {
  for (const [index, value] of ["1", "true", "TRUE", "  on  ", "\tOn\n", "TruE"].entries()) {
    const loaded = await loadEnvModule(`telemetry-on-${index}`, { env: { QUIN_TELEMETRY: value } });
    assert.equal(loaded.QUIN_TELEMETRY_ENABLED, true, value);
  }
  for (const [index, value] of [
    "0",
    "false",
    "off",
    "yes",
    "enabled",
    "2",
    "01",
    "truely",
    "on!",
    " none ",
  ].entries()) {
    const loaded = await loadEnvModule(`telemetry-off-${index}`, {
      env: { QUIN_TELEMETRY: value },
    });
    assert.equal(loaded.QUIN_TELEMETRY_ENABLED, false, value);
  }
});

test("编译期常量在模块加载时一次算定：之后再改 process.env 不影响已加载的导出", async () => {
  const loadedWithTelemetryOn = await loadEnvModule("telemetry-snapshot", {
    env: { QUIN_TELEMETRY: "on" },
  });
  assert.equal(loadedWithTelemetryOn.QUIN_TELEMETRY_ENABLED, true);

  const previous = process.env.QUIN_TELEMETRY;
  process.env.QUIN_TELEMETRY = "0";
  try {
    // 已加载的实例不会被后续 env 改动改写（导出是加载时的快照）。
    assert.equal(loadedWithTelemetryOn.QUIN_TELEMETRY_ENABLED, true);
    // 同一进程内新加载的实例则按当时的 env 重新取值。
    const loadedAfterTurnOff = await loadEnvModule("telemetry-snapshot-fresh");
    assert.equal(loadedAfterTurnOff.QUIN_TELEMETRY_ENABLED, false);
  } finally {
    if (previous === undefined) delete process.env.QUIN_TELEMETRY;
    else process.env.QUIN_TELEMETRY = previous;
  }
});

test("端点与调试端口按运行时环境原样透传：未配置是空串（等于停用），不做 trim 或校验", async () => {
  const unset = await loadEnvModule("runtime-env-unset", {
    env: {
      QUIN_TELEMETRY_REPORT_ENDPOINT: undefined,
      QUIN_ARMS_RUM_ENDPOINT: undefined,
      QUIN_DEBUG: undefined,
    },
  });
  assert.equal(unset.QUIN_TELEMETRY_REPORT_ENDPOINT, "");
  assert.equal(unset.QUIN_ARMS_RUM_ENDPOINT, "");
  assert.equal(unset.RUNTIME_QUIN_DEBUG, undefined);

  const configured = await loadEnvModule("runtime-env-configured", {
    env: {
      QUIN_TELEMETRY_REPORT_ENDPOINT: "  https://report.example/ingest  ",
      QUIN_ARMS_RUM_ENDPOINT: "https://arms.example/rum",
      QUIN_DEBUG: "not-a-port",
    },
  });
  // 只读不解析：空白会原样带出去，端口号也不在这里校验。
  assert.equal(configured.QUIN_TELEMETRY_REPORT_ENDPOINT, "  https://report.example/ingest  ");
  assert.equal(configured.QUIN_ARMS_RUM_ENDPOINT, "https://arms.example/rum");
  assert.equal(configured.RUNTIME_QUIN_DEBUG, "not-a-port");
});

test("ARMS 环境标签：只有 production 构建且非 development 运行态才上报 prod", async () => {
  // 未注入 define 的 bundle 里 QUIN_ENV 恒为 test，运行态再怎么设也不会被标成 prod。
  for (const runtimeEnv of ["development", "test", "production"] as const) {
    assert.equal(mapQuinEnvToArmsRumEnv(runtimeEnv), "local", runtimeEnv);
  }

  const productionBundle = await loadEnvModule("arms-production-build", {
    defines: { __QUIN_ENV__: "production" },
  });
  assert.equal(productionBundle.mapQuinEnvToArmsRumEnv("development"), "local");
  assert.equal(productionBundle.mapQuinEnvToArmsRumEnv("test"), "prod");
  assert.equal(productionBundle.mapQuinEnvToArmsRumEnv("production"), "prod");
});

test("环境变量键名是跨进程契约：字面值被外部启动器与 CLI 依赖，不能改", () => {
  assert.equal(QUIN_APP_VERSION_ENV, "QUIN_APP_VERSION");
  assert.equal(QUIN_BUILD_COMMIT_ID_ENV, "QUIN_BUILD_COMMIT_ID");
});
