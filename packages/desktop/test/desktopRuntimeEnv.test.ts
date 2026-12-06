/* @brand-check-exempt: 本用例验证「旧遥测环境变量被过滤」，必须逐字构造 ZCode / Luan 时代的变量名作为输入。 */
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const appMock = {
  isPackaged: false,
  getPath: vi.fn((name: string) => `/mock/${name}`),
};

// 编译期常量 QUIN_PRODUCT_FLAVOR 决定 isPreviewPackagedRuntime；Dynamic Workflow 灰度的
// 「打包 production」档位必须能与 preview 区分，因此这里改成可切换的持有者，默认仍是 preview。
const productFlavorMock = { value: "preview" as string };

vi.mock("electron", () => ({
  app: appMock,
}));

vi.mock("@quin/shared", () => ({
  QUIN_APP_VERSION_ENV: "QUIN_APP_VERSION",
  QUIN_BUILD_COMMIT_ID_ENV: "QUIN_BUILD_COMMIT_ID",
  QUIN_RUNTIME_ENV_KEY: "QUIN_RUNTIME_ENV",
  QUIN_TOOL_ENV_PASSTHROUGH_ENV_KEY: "QUIN_TOOL_ENV_PASSTHROUGH_JSON",
  QUIN_AGENT_RUNTIME: {
    binaryKind: "native-binary",
    binaryEnvVar: "GLM_BINARY_PATH",
    bundledResourceDir: "glm",
    version: "0.0.0-test",
    spawnArgs: ["app-server", "--stdio"],
    nativeConfigDir: ".quin/cli",
    nativeConfigFileName: "config.json",
    missingBinaryMessage: "[Quin Work Agent] missing test binary",
    resolveEntrySegments: (platform: string) => [
      platform === "win32" ? "quin-agent.exe" : "quin-agent",
    ],
  },
  QUIN_ENV: "test",
  get QUIN_PRODUCT_FLAVOR() {
    return productFlavorMock.value;
  },
  QUIN_DYNAMIC_WORKFLOW_MODE_ENV: "QUIN_DYNAMIC_WORKFLOW_MODE",
  normalizeDynamicWorkflowMode: (value: unknown) => {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return ["disabled", "onDemand", "alwaysOn"].includes(trimmed) ? trimmed : undefined;
  },
  QUIN_COMMIT: "commit-test",
  QUIN_VERSION: "0.0.0-test",
  DEFAULT_QUIN_ENDPOINT_ORIGIN: "https://www.quinwork.com",
  TEST_QUIN_ENDPOINT_ORIGIN: "https://www.quinwork.com",
  resolveRuntimeQuinEndpointOrigin: (env: Record<string, string | undefined>) =>
    env.QUIN_BASE_URL ?? env.QUIN_TEST_BASE_URL ?? "https://www.quinwork.com",
  resolveZaiOAuthOrigin: (env: Record<string, string | undefined>) =>
    env.ZAI_OAUTH_ORIGIN ?? env.ZAI_TEST_OAUTH_ORIGIN ?? "https://chat.z.ai",
  resolveZaiBusinessBaseUrl: (env: Record<string, string | undefined>) =>
    env.ZAI_BUSINESS_BASE_URL ?? env.ZAI_TEST_BUSINESS_BASE_URL ?? "https://api.z.ai",
  resolveZaiOAuthClientId: (env: Record<string, string | undefined>) =>
    env.ZAI_OAUTH_CLIENT_ID ?? env.ZAI_TEST_OAUTH_CLIENT_ID ?? "client_P8X5CMWmlaRO9gyO-KSqtg",
  sanitizeQuinRuntimeEnv: (env: Record<string, string | undefined>) => {
    const sanitizedKeys = new Set([
      "NODE_ENV",
      "ELECTRON_RUN_AS_NODE",
      "NODE_NO_WARNINGS",
      "HTTP_PROXY",
      "HTTPS_PROXY",
      "ALL_PROXY",
      "NO_PROXY",
      "NODE_EXTRA_CA_CERTS",
      "SSL_CERT_FILE",
      "SSL_CERT_DIR",
      "REQUESTS_CA_BUNDLE",
      "CURL_CA_BUNDLE",
      "GIT_SSL_CAINFO",
    ]);
    const sanitized: Record<string, string> = {};
    for (const [key, value] of Object.entries(env)) {
      if (
        value == null ||
        sanitizedKeys.has(key.toUpperCase()) ||
        key.toUpperCase().startsWith("OTEL_") ||
        key.toUpperCase().startsWith("QUIN_TELEMETRY_") ||
        key.toUpperCase() === "QUIN_MODEL_TELEMETRY_ENABLED" ||
        /^(npm_config|yarn|pnpm)_(http_proxy|https_proxy|proxy|all_proxy|no_proxy|cafile|ca)$/i.test(
          key,
        )
      ) {
        continue;
      }
      sanitized[key] = value;
    }
    return sanitized;
  },
  buildQuinToolEnvPassthroughEnv: (env: Record<string, string | undefined>) => {
    const captured: Record<string, string> = {};
    for (const [key, value] of Object.entries(env)) {
      const upperKey = key.toUpperCase();
      if (
        value != null &&
        !["NODE_ENV", "ELECTRON_RUN_AS_NODE", "NODE_NO_WARNINGS"].includes(upperKey) &&
        ([
          "HTTP_PROXY",
          "HTTPS_PROXY",
          "ALL_PROXY",
          "NO_PROXY",
          "NODE_EXTRA_CA_CERTS",
          "SSL_CERT_FILE",
          "SSL_CERT_DIR",
          "REQUESTS_CA_BUNDLE",
          "CURL_CA_BUNDLE",
          "GIT_SSL_CAINFO",
        ].includes(upperKey) ||
          /^(npm_config|yarn|pnpm)_(http_proxy|https_proxy|proxy|all_proxy|no_proxy|cafile|ca)$/i.test(
            key,
          ))
      ) {
        captured[key] = value;
      }
    }
    return Object.keys(captured).length > 0
      ? { QUIN_TOOL_ENV_PASSTHROUGH_JSON: JSON.stringify(captured) }
      : {};
  },
}));

vi.mock("@quin/services/node", () => ({
  getAppConfigDir: vi.fn(() => "/mock/config"),
  getDataBaseDir: vi.fn(() => "/mock/db"),
  QUIN_CUA_BUNDLED_HELPER_APP_PATH_ENV: "QUIN_CUA_BUNDLED_HELPER_APP_PATH",
  QUIN_WINDOWS_APP_INSTALL_DIR_ENV: "QUIN_WINDOWS_APP_INSTALL_DIR",
}));

const originalUseCdnSwitch = process.env["QUIN_DEV_REMOTE_ASSET_USE_CDN"];
const originalCdnBaseUrl = process.env["QUIN_REMOTE_ASSET_CDN_BASE_URL"];
const originalRemoteAssetCacheDir = process.env["QUIN_REMOTE_ASSET_CACHE_DIR"];
const originalNodeNoWarnings = process.env["NODE_NO_WARNINGS"];
const originalNodeEnv = process.env["NODE_ENV"];
const originalQuinRuntimeEnv = process.env["QUIN_RUNTIME_ENV"];
const originalGlmBinaryPath = process.env["GLM_BINARY_PATH"];
const originalQuinBaseUrl = process.env["QUIN_BASE_URL"];
const originalQuinEndpointOrigin = process.env["QUIN_ENDPOINT_ORIGIN"];
const originalDynamicWorkflowMode = process.env["QUIN_DYNAMIC_WORKFLOW_MODE"];
const originalZaiOAuthOrigin = process.env["ZAI_OAUTH_ORIGIN"];
const originalZaiBusinessBaseUrl = process.env["ZAI_BUSINESS_BASE_URL"];
const originalZaiOAuthClientId = process.env["ZAI_OAUTH_CLIENT_ID"];
const originalDesktopApplicationName = process.env["QUIN_DESKTOP_APPLICATION_NAME"];
const originalDesktopHomeDir = process.env["QUIN_DESKTOP_HOME_DIR"];
const originalDesktopUserDataDir = process.env["QUIN_DESKTOP_USER_DATA_DIR"];
const originalDesktopSessionDataDir = process.env["QUIN_DESKTOP_SESSION_DATA_DIR"];
const originalDesktopUseElectronDefaultUserData =
  process.env["QUIN_DESKTOP_USE_ELECTRON_DEFAULT_USER_DATA"];
const originalCwd = process.cwd();
const originalResourcesPathDescriptor = Object.getOwnPropertyDescriptor(process, "resourcesPath");
const createdDirs: string[] = [];

function restoreEnvValue(key: string, value: string | undefined) {
  if (value == null) {
    delete process.env[key];
    return;
  }
  process.env[key] = value;
}

// Bugfix: 开发机 shell（如 ~/.codegeex/mamba profile）常注入 NO_PROXY/SSL_CERT_FILE 等代理证书
// 变量，buildHostProcessEnv 会把它们并入 QUIN_TOOL_ENV_PASSTHROUGH_JSON / telemetry env，
// 断言随宿主机环境漂移。逐个枚举清单必然漏网，这里按 passthrough/telemetry 捕获口径全量清理并恢复。
const AMBIENT_TOOL_PASSTHROUGH_ENV_KEYS = new Set([
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "ALL_PROXY",
  "NO_PROXY",
  "NODE_EXTRA_CA_CERTS",
  "SSL_CERT_FILE",
  "SSL_CERT_DIR",
  "REQUESTS_CA_BUNDLE",
  "CURL_CA_BUNDLE",
  "GIT_SSL_CAINFO",
  "QUIN_MODEL_TELEMETRY_ENABLED",
]);
const AMBIENT_PACKAGE_MANAGER_PROXY_ENV_PATTERN =
  /^(npm_config|yarn|pnpm)_(http_proxy|https_proxy|proxy|all_proxy|no_proxy|cafile|ca)$/i;

function isAmbientHostEnvKey(key: string): boolean {
  const upperKey = key.toUpperCase();
  return (
    AMBIENT_TOOL_PASSTHROUGH_ENV_KEYS.has(upperKey) ||
    upperKey.startsWith("OTEL_") ||
    upperKey.startsWith("QUIN_TELEMETRY_") ||
    AMBIENT_PACKAGE_MANAGER_PROXY_ENV_PATTERN.test(key)
  );
}

const originalAmbientHostEnv: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (value !== undefined && isAmbientHostEnvKey(key)) {
    originalAmbientHostEnv[key] = value;
  }
}

function deleteAmbientHostEnv(): void {
  for (const key of Object.keys(process.env)) {
    if (isAmbientHostEnvKey(key)) {
      delete process.env[key];
    }
  }
}

function resolveTestMockCdnReleaseDir(): string {
  return join(process.cwd(), "packages", "desktop", "mock-cdn", "releases", "0.0.0-test");
}

async function withTestMockCdnReleaseDir<T>(
  mode: "present" | "missing",
  task: () => Promise<T>,
): Promise<T> {
  const releaseDir = resolveTestMockCdnReleaseDir();
  const backupDir = `${releaseDir}.backup-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const hadReleaseDir = existsSync(releaseDir);
  if (hadReleaseDir) {
    renameSync(releaseDir, backupDir);
  }

  try {
    if (mode === "present") {
      mkdirSync(releaseDir, { recursive: true });
    } else {
      rmSync(releaseDir, { recursive: true, force: true });
    }
    vi.resetModules();
    return await task();
  } finally {
    rmSync(releaseDir, { recursive: true, force: true });
    if (hadReleaseDir) {
      renameSync(backupDir, releaseDir);
    }
  }
}
function expectRuntimePath(actualPath: string | undefined, expectedPath: string) {
  // Bugfix: macOS 的 /var 是 /private/var 的符号链接，chdir 后 process.cwd() 会返回真实路径。
  // buildHostProcessEnv 按 cwd 解析 bundled runtime，因此断言也要比较真实路径，避免路径拼写差异掩盖优先级语义。
  expect(actualPath).toBe(realpathSync(expectedPath));
}

describe("desktopRuntimeEnv resolveRemoteAssetDirs", () => {
  beforeEach(() => {
    vi.resetModules();
    appMock.isPackaged = false;
    appMock.getPath.mockImplementation((name: string) => `/mock/${name}`);
    delete process.env["QUIN_DEV_REMOTE_ASSET_USE_CDN"];
    delete process.env["QUIN_REMOTE_ASSET_CDN_BASE_URL"];
    delete process.env["QUIN_REMOTE_ASSET_CACHE_DIR"];
  });

  afterAll(() => {
    if (originalUseCdnSwitch == null) {
      delete process.env["QUIN_DEV_REMOTE_ASSET_USE_CDN"];
    } else {
      process.env["QUIN_DEV_REMOTE_ASSET_USE_CDN"] = originalUseCdnSwitch;
    }

    if (originalCdnBaseUrl == null) {
      delete process.env["QUIN_REMOTE_ASSET_CDN_BASE_URL"];
    } else {
      process.env["QUIN_REMOTE_ASSET_CDN_BASE_URL"] = originalCdnBaseUrl;
    }

    if (originalRemoteAssetCacheDir == null) {
      delete process.env["QUIN_REMOTE_ASSET_CACHE_DIR"];
    } else {
      process.env["QUIN_REMOTE_ASSET_CACHE_DIR"] = originalRemoteAssetCacheDir;
    }

    if (originalNodeNoWarnings == null) {
      delete process.env["NODE_NO_WARNINGS"];
    } else {
      process.env["NODE_NO_WARNINGS"] = originalNodeNoWarnings;
    }
  });

  it("开发态当前版本 mock-cdn 存在时默认走 mock-cdn", async () => {
    await withTestMockCdnReleaseDir("present", async () => {
      const { resolveRemoteAssetDirs } = await import("../src/main/desktopRuntimeEnv.js");
      const dirs = resolveRemoteAssetDirs({
        locale: "zh-CN",
        timeZone: "Asia/Shanghai",
      });

      expect(dirs.mockCdnDir).toMatch(/[\\/]mock-cdn$/);
      expect(dirs.remoteCdnBaseUrl).toBe(
        "http://intranet.example.invalid:12345/ssh-remote-assets/0.0.0-test",
      );
      expect(dirs.remoteCdnBaseUrls).toEqual([
        "http://intranet.example.invalid:12345/ssh-remote-assets/0.0.0-test",
      ]);
      expect(dirs.remoteCacheDir).toMatch(/[\\/]userData[\\/]remote-assets-cache$/);
    });
  });

  it("开发态当前版本 mock-cdn 缺失时回退到 CDN cache", async () => {
    await withTestMockCdnReleaseDir("missing", async () => {
      const { resolveRemoteAssetDirs } = await import("../src/main/desktopRuntimeEnv.js");
      const dirs = resolveRemoteAssetDirs({
        locale: "zh-CN",
        timeZone: "Asia/Shanghai",
      });

      expect(dirs.mockCdnDir).toBeUndefined();
      expect(dirs.remoteCdnBaseUrl).toBe(
        "http://intranet.example.invalid:12345/ssh-remote-assets/0.0.0-test",
      );
      expect(dirs.remoteCdnBaseUrls).toEqual([
        "http://intranet.example.invalid:12345/ssh-remote-assets/0.0.0-test",
      ]);
      expect(dirs.remoteCacheDir).toMatch(/[\\/]userData[\\/]remote-assets-cache$/);
    });
  });
  it("开发态打开开关后应直接走 CDN", async () => {
    process.env["QUIN_DEV_REMOTE_ASSET_USE_CDN"] = "TRUE";
    const { resolveRemoteAssetDirs } = await import("../src/main/desktopRuntimeEnv.js");
    const dirs = resolveRemoteAssetDirs({
      locale: "en-US",
      timeZone: "Asia/Shanghai",
    });

    expect(dirs.mockCdnDir).toBeUndefined();
    expect(dirs.remoteCdnBaseUrl).toBe(
      "http://intranet.example.invalid:12345/ssh-remote-assets/0.0.0-test",
    );
    expect(dirs.remoteCdnBaseUrls).toEqual([
      "http://intranet.example.invalid:12345/ssh-remote-assets/0.0.0-test",
    ]);
    expect(dirs.remoteCacheDir).toMatch(/[\\/]userData[\\/]remote-assets-cache$/);
  });

  it("生产态应始终走 CDN 分支", async () => {
    appMock.isPackaged = true;
    process.env["QUIN_DEV_REMOTE_ASSET_USE_CDN"] = "0";
    process.env["QUIN_REMOTE_ASSET_CDN_BASE_URL"] = "https://cdn.example.com/releases///";
    const { resolveRemoteAssetDirs } = await import("../src/main/desktopRuntimeEnv.js");
    const dirs = resolveRemoteAssetDirs({
      locale: "zh-CN",
      timeZone: "Asia/Shanghai",
    });

    expect(dirs.mockCdnDir).toBeUndefined();
    expect(dirs.remoteCdnBaseUrl).toBe("https://cdn.example.com/releases");
    expect(dirs.remoteCdnBaseUrls).toEqual(["https://cdn.example.com/releases"]);
    expect(dirs.remoteCacheDir).toMatch(/[\\/]userData[\\/]remote-assets-cache$/);
  });

  it("remote asset cache 目录支持环境变量覆盖", async () => {
    const overrideCacheDir = join(tmpdir(), "quin-prod-remote-assets-cache");
    process.env["QUIN_REMOTE_ASSET_CACHE_DIR"] = overrideCacheDir;
    const { resolveRemoteAssetDirs } = await import("../src/main/desktopRuntimeEnv.js");
    const dirs = resolveRemoteAssetDirs({
      locale: "zh-CN",
      timeZone: "Asia/Shanghai",
    });

    expect(dirs.remoteCacheDir).toBe(overrideCacheDir);
  });

  it("remote asset cache 目录支持本地 env 文件覆盖", async () => {
    const overrideCacheDir = join(tmpdir(), "quin-local-env-remote-assets-cache");
    const { resolveRemoteAssetDirs } = await import("../src/main/desktopRuntimeEnv.js");
    const dirs = resolveRemoteAssetDirs(
      {
        locale: "zh-CN",
        timeZone: "Asia/Shanghai",
      },
      {
        QUIN_REMOTE_ASSET_CACHE_DIR: overrideCacheDir,
      },
    );

    expect(dirs.remoteCacheDir).toBe(overrideCacheDir);
  });

  it("开发态本地 env 文件可切到 CDN 并覆盖 CDN 与 cache", async () => {
    const overrideCacheDir = join(tmpdir(), "quin-local-env-cdn-remote-assets-cache");
    const { resolveRemoteAssetDirs } = await import("../src/main/desktopRuntimeEnv.js");
    const dirs = resolveRemoteAssetDirs(
      {
        locale: "zh-CN",
        timeZone: "Asia/Shanghai",
      },
      {
        QUIN_DEV_REMOTE_ASSET_USE_CDN: "1",
        QUIN_REMOTE_ASSET_CDN_BASE_URL: "https://cdn.example.com/releases///",
        QUIN_REMOTE_ASSET_CACHE_DIR: overrideCacheDir,
      },
    );

    expect(dirs.mockCdnDir).toBeUndefined();
    expect(dirs.remoteCdnBaseUrl).toBe("https://cdn.example.com/releases");
    expect(dirs.remoteCdnBaseUrls).toEqual(["https://cdn.example.com/releases"]);
    expect(dirs.remoteCacheDir).toBe(overrideCacheDir);
  });
});

describe("desktopRuntimeEnv buildHostProcessEnv", () => {
  beforeEach(() => {
    vi.resetModules();
    appMock.isPackaged = false;
    appMock.getPath.mockImplementation((name: string) => `/mock/${name}`);
    delete process.env["NODE_NO_WARNINGS"];
    delete process.env["NODE_ENV"];
    delete process.env["QUIN_RUNTIME_ENV"];
    deleteAmbientHostEnv();
    delete process.env["GLM_BINARY_PATH"];
    delete process.env["QUIN_BASE_URL"];
    delete process.env["QUIN_ENDPOINT_ORIGIN"];
    delete process.env["QUIN_DYNAMIC_WORKFLOW_MODE"];
    productFlavorMock.value = "preview";
    process.chdir(originalCwd);
  });

  afterAll(() => {
    restoreEnvValue("NODE_NO_WARNINGS", originalNodeNoWarnings);
    restoreEnvValue("QUIN_DYNAMIC_WORKFLOW_MODE", originalDynamicWorkflowMode);
    productFlavorMock.value = "preview";
    restoreEnvValue("NODE_ENV", originalNodeEnv);
    restoreEnvValue("QUIN_RUNTIME_ENV", originalQuinRuntimeEnv);
    deleteAmbientHostEnv();
    for (const [key, value] of Object.entries(originalAmbientHostEnv)) {
      process.env[key] = value;
    }

    if (originalGlmBinaryPath == null) {
      delete process.env["GLM_BINARY_PATH"];
    } else {
      process.env["GLM_BINARY_PATH"] = originalGlmBinaryPath;
    }
    restoreEnvValue("QUIN_BASE_URL", originalQuinBaseUrl);
    restoreEnvValue("QUIN_ENDPOINT_ORIGIN", originalQuinEndpointOrigin);
    restoreEnvValue("ZAI_OAUTH_ORIGIN", originalZaiOAuthOrigin);
    restoreEnvValue("ZAI_BUSINESS_BASE_URL", originalZaiBusinessBaseUrl);
    restoreEnvValue("ZAI_OAUTH_CLIENT_ID", originalZaiOAuthClientId);
    if (originalResourcesPathDescriptor) {
      Object.defineProperty(process, "resourcesPath", originalResourcesPathDescriptor);
    } else {
      Reflect.deleteProperty(process, "resourcesPath");
    }

    process.chdir(originalCwd);
    for (const dir of createdDirs.splice(0).reverse()) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("host 进程 env 不再注入 NODE_NO_WARNINGS", async () => {
    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv({});

    // Bugfix: warning 抑制改由 utilityProcess.fork 的 execArgv 负责，避免 Node 专用变量继续泄漏到 shell。
    expect(env.NODE_NO_WARNINGS).toBeUndefined();
  });

  it("host 进程显式注入 app version 和 build commit 供 agent 使用", async () => {
    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv({});

    expect(env.QUIN_APP_VERSION).toBe("0.0.0-test");
    expect(env.QUIN_BUILD_COMMIT_ID).toBe("commit-test");
  });

  it("丢弃外部注入的旧遥测变量，不放行给 host/Agent 子进程", async () => {
    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv({
      OTEL_EXPORTER_OTLP_TRACES_ENDPOINT: "https://arms.example.com/v1/traces",
      OTEL_EXPORTER_OTLP_TRACES_HEADERS: "Authorization=secret",
      OTEL_SERVICE_NAME: "quin-cli-agent",
      QUIN_TELEMETRY: "1",
      QUIN_TELEMETRY_USER_ID: "raw-oauth-user",
      QUIN_TELEMETRY_USER_SUBJECT_ID: "spoofed-user-subject",
      QUIN_TELEMETRY_IDENTITY_STATE: "authenticated",
      QUIN_TELEMETRY_DEVICE_MID: "spoofed-device",
      QUIN_TELEMETRY_RUNTIME_SURFACE: "standalone-cli",
      QUIN_TELEMETRY_RUNTIME_DISTRIBUTION: "packaged",
      QUIN_MODEL_TELEMETRY_ENABLED: "1",
      QUIN_ARMS_RUM_ENDPOINT: "https://arms.example.com/rum",
      ARMS_LICENSE_KEY: "write-only",
      ZCODE_TELEMETRY_USER_ID: "legacy-zcode",
      LUAN_TELEMETRY_USER_ID: "legacy-luan",
      QUIN_PACKAGED_AGENT_OTEL_ENDPOINT: "https://arms.example.com/otlp",
    });

    for (const key of [
      "OTEL_EXPORTER_OTLP_TRACES_ENDPOINT",
      "OTEL_EXPORTER_OTLP_TRACES_HEADERS",
      "OTEL_SERVICE_NAME",
      "QUIN_TELEMETRY",
      "QUIN_TELEMETRY_USER_ID",
      "QUIN_TELEMETRY_USER_SUBJECT_ID",
      "QUIN_TELEMETRY_IDENTITY_STATE",
      "QUIN_TELEMETRY_DEVICE_MID",
      "QUIN_TELEMETRY_RUNTIME_SURFACE",
      "QUIN_TELEMETRY_RUNTIME_DISTRIBUTION",
      "QUIN_MODEL_TELEMETRY_ENABLED",
      "QUIN_ARMS_RUM_ENDPOINT",
      "ARMS_LICENSE_KEY",
      "ZCODE_TELEMETRY_USER_ID",
      "LUAN_TELEMETRY_USER_ID",
      "QUIN_PACKAGED_AGENT_OTEL_ENDPOINT",
    ]) {
      expect(env[key]).toBeUndefined();
    }
    // 遥测变量也不会被塞进 tool-env passthrough 的 JSON 快照里。
    expect(env.QUIN_TOOL_ENV_PASSTHROUGH_JSON).toBeUndefined();
  });

  it("过滤函数按前缀与显式键名判定，普通环境变量原样保留", async () => {
    const { filterLegacyTelemetryEnv, isLegacyTelemetryEnvKey } =
      await import("../src/main/desktopRuntimeEnv.js");

    expect(isLegacyTelemetryEnvKey("quin_telemetry_user_id")).toBe(true);
    expect(isLegacyTelemetryEnvKey("ZCODE_TELEMETRY_USER_ID")).toBe(true);
    expect(isLegacyTelemetryEnvKey("LUAN_TELEMETRY_USER_ID")).toBe(true);
    expect(isLegacyTelemetryEnvKey("QUIN_ARMS_RUM_ENDPOINT")).toBe(true);
    expect(isLegacyTelemetryEnvKey("ARMS_LICENSE_KEY")).toBe(true);
    expect(isLegacyTelemetryEnvKey("OTEL_EXPORTER_OTLP_ENDPOINT")).toBe(true);
    expect(isLegacyTelemetryEnvKey("QUIN_MODEL_TELEMETRY_ENABLED")).toBe(true);
    expect(isLegacyTelemetryEnvKey("QUIN_HOME")).toBe(false);
    expect(isLegacyTelemetryEnvKey("HTTPS_PROXY")).toBe(false);

    expect(
      filterLegacyTelemetryEnv({
        QUIN_HOME: "/home/tester/.quin",
        PATH: "/usr/bin",
        QUIN_TELEMETRY_USER_ID: "raw-oauth-user",
        ARMS_LICENSE_KEY: "write-only",
        MISSING: undefined,
      }),
    ).toEqual({ QUIN_HOME: "/home/tester/.quin", PATH: "/usr/bin" });
  });

  it("正式安装包不再从编译期常量恢复任何遥测连接配置", async () => {
    const { loadHostProcessEnvFromLocalFiles } = await import("../src/main/desktopRuntimeEnv.js");

    appMock.isPackaged = true;
    try {
      const env = loadHostProcessEnvFromLocalFiles();
      // 测试环境的打包产物现在会内置登录入口（见「打包后的测试环境」用例）；
      // 这条用例只钉住遥测连接配置仍然不会被恢复。
      expect(Object.keys(env).sort()).toEqual([
        "ZAI_BUSINESS_BASE_URL",
        "ZAI_OAUTH_CLIENT_ID",
        "ZAI_OAUTH_ORIGIN",
      ]);
    } finally {
      appMock.isPackaged = false;
    }
  });

  it("Windows 打包态会从 resourcesPath 推导安装目录供数据目录保护使用", async () => {
    const { resolveWindowsAppInstallDirForDataBaseDirGuard } =
      await import("../src/main/desktopRuntimeEnv.js");

    expect(
      resolveWindowsAppInstallDirForDataBaseDirGuard({
        platform: "win32",
        isPackaged: true,
        resourcesPath: "C:\\Users\\tester\\AppData\\Local\\Programs\\Quin Work\\resources",
      }),
    ).toBe("C:\\Users\\tester\\AppData\\Local\\Programs\\Quin Work");
  });

  it("非 Windows 或开发态不会注入安装目录保护路径", async () => {
    const { resolveWindowsAppInstallDirForDataBaseDirGuard } =
      await import("../src/main/desktopRuntimeEnv.js");

    expect(
      resolveWindowsAppInstallDirForDataBaseDirGuard({
        platform: "darwin",
        isPackaged: true,
        resourcesPath: "/Applications/Quin Work.app/Contents/Resources",
      }),
    ).toBeUndefined();
    expect(
      resolveWindowsAppInstallDirForDataBaseDirGuard({
        platform: "win32",
        isPackaged: false,
        resourcesPath: "C:\\repo\\packages\\desktop",
      }),
    ).toBeUndefined();
  });

  it("本地开发态 host 进程显式注入 QUIN_RUNTIME_ENV=development 且不传 NODE_ENV", async () => {
    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv({});

    expect(env.QUIN_RUNTIME_ENV).toBe("development");
    expect(env.NODE_ENV).toBeUndefined();
  });

  // 根因：bundledCuaHelperAppPath 只在 darwin 上计算（desktopRuntimeEnv.ts:474 直接
  // `process.platform !== "darwin" ? undefined : ...`），其他平台不写这个键，继承值原样穿透。
  // Windows CUA 走独立的 Node Helper，不使用 .app bundle，所以下面几条 dev bundle 断言
  // 只在 darwin 上有意义。
  it.skipIf(process.platform !== "darwin")(
    "本地免签 CUA 使用 dev Helper bundle，且不回退网络下载",
    async () => {
      const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

      const env = buildHostProcessEnv({
        QUIN_HOME: "/tmp/quin-cua-dev-home",
        QUIN_CUA_PRODUCT_HELPER: "1",
        QUIN_CUA_HELPER_ALLOW_UNSIGNED_LOCAL: "1",
      });

      expect(env.QUIN_CUA_BUNDLED_HELPER_APP_PATH).toBe(
        join("/tmp/quin-cua-dev-home", "computer-use", "dev", "Quin Work Computer Use Dev.app"),
      );
    },
  );

  it.skipIf(process.platform !== "darwin")(
    "本地免签 CUA 尊重显式 bundled Helper 路径以支持无打包源码验证",
    async () => {
      const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

      const env = buildHostProcessEnv({
        QUIN_HOME: "/tmp/quin-cua-dev-home",
        QUIN_CUA_PRODUCT_HELPER: "1",
        QUIN_CUA_HELPER_ALLOW_UNSIGNED_LOCAL: "1",
        QUIN_CUA_BUNDLED_HELPER_APP_PATH: "/tmp/new-helper/Quin Work Computer Use Dev.app",
      });

      expect(env.QUIN_CUA_BUNDLED_HELPER_APP_PATH).toBe(
        "/tmp/new-helper/Quin Work Computer Use Dev.app",
      );
    },
  );

  it.skipIf(process.platform !== "darwin")(
    "本地免签 CUA 在显式 bundled Helper 路径为空白时回退到默认 dev bundle",
    async () => {
      const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

      const env = buildHostProcessEnv({
        QUIN_HOME: "/tmp/quin-cua-dev-home",
        QUIN_CUA_PRODUCT_HELPER: "1",
        QUIN_CUA_HELPER_ALLOW_UNSIGNED_LOCAL: "1",
        QUIN_CUA_BUNDLED_HELPER_APP_PATH: "   ",
      });

      expect(env.QUIN_CUA_BUNDLED_HELPER_APP_PATH).toBe(
        join("/tmp/quin-cua-dev-home", "computer-use", "dev", "Quin Work Computer Use Dev.app"),
      );
    },
  );

  it("打包态 host 进程显式注入 QUIN_RUNTIME_ENV=production 且不传 NODE_ENV", async () => {
    appMock.isPackaged = true;
    Object.defineProperty(process, "resourcesPath", {
      value: "/mock/resources",
      configurable: true,
    });
    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv({
      QUIN_CUA_BUNDLED_HELPER_APP_PATH: "/tmp/untrusted-helper.app",
      QUIN_CUA_HELPER_ALLOW_UNSIGNED_LOCAL: "1",
    });

    expect(env.QUIN_RUNTIME_ENV).toBe("production");
    expect(env.NODE_ENV).toBeUndefined();
    expect(env.QUIN_CUA_HELPER_ALLOW_UNSIGNED_LOCAL).toBeUndefined();
  });

  it("打包 Preview 不向 Host 注入 storage profile 或精确 CLI 根", async () => {
    appMock.isPackaged = true;
    Object.defineProperty(process, "resourcesPath", {
      value: "/mock/resources",
      configurable: true,
    });
    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv({});

    expect(env.QUIN_STORAGE_PROFILE).toBeUndefined();
    expect(env.QUIN_STORAGE_DIR).toBeUndefined();
    expect(env.QUIN_HOME).toBeUndefined();
  });

  it("源码开发态不向 Host 注入独立 storage profile 或精确 CLI 根", async () => {
    appMock.isPackaged = false;
    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv({});

    expect(env.QUIN_STORAGE_PROFILE).toBeUndefined();
    expect(env.QUIN_STORAGE_DIR).toBeUndefined();
    expect(env.QUIN_HOME).toBeUndefined();
  });

  // 拆出来的原因：「打包态用 Resources 里的签名 Helper 覆盖外部传入路径」这条断言只在 darwin
  // 成立（desktopRuntimeEnv.ts:474 非 darwin 直接给 undefined，继承值原样穿透），
  // 而同一条用例里的 QUIN_RUNTIME_ENV / NODE_ENV / ALLOW_UNSIGNED 是跨平台契约，
  // 整条 skip 会连带丢掉这三条覆盖，所以只把 macOS 专属的那条单独 gate。
  it.skipIf(process.platform !== "darwin")(
    "打包态 host 进程用 Resources 里的 Helper 覆盖外部传入的 bundled 路径",
    async () => {
      appMock.isPackaged = true;
      Object.defineProperty(process, "resourcesPath", {
        value: "/mock/resources",
        configurable: true,
      });
      const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

      const env = buildHostProcessEnv({
        QUIN_CUA_BUNDLED_HELPER_APP_PATH: "/tmp/untrusted-helper.app",
        QUIN_CUA_HELPER_ALLOW_UNSIGNED_LOCAL: "1",
      });

      expect(env.QUIN_CUA_BUNDLED_HELPER_APP_PATH).toBe(
        join("/mock/resources", "cua-helper", "Quin Work Computer Use.app"),
      );
    },
  );

  it("host 进程过滤 shell 注入的运行时、代理和证书变量", async () => {
    process.env["NODE_ENV"] = "development";
    process.env["HTTP_PROXY"] = "http://ambient-proxy:8080";
    process.env["NODE_EXTRA_CA_CERTS"] = "/tmp/ambient-ca.pem";
    process.env["npm_config_proxy"] = "http://npm-proxy:8080";
    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv({
      http_proxy: "http://local-proxy:8080",
      NODE_NO_WARNINGS: "1",
    });

    expect(env.QUIN_RUNTIME_ENV).toBe("development");
    expect(env.NODE_ENV).toBeUndefined();
    expect(env.HTTP_PROXY).toBeUndefined();
    expect(env.http_proxy).toBeUndefined();
    expect(env.NODE_EXTRA_CA_CERTS).toBeUndefined();
    expect(env.NODE_NO_WARNINGS).toBeUndefined();
    expect(env.npm_config_proxy).toBeUndefined();
    expect(JSON.parse(env.QUIN_TOOL_ENV_PASSTHROUGH_JSON ?? "{}")).toMatchObject({
      http_proxy: "http://local-proxy:8080",
      HTTP_PROXY: "http://ambient-proxy:8080",
      NODE_EXTRA_CA_CERTS: "/tmp/ambient-ca.pem",
      npm_config_proxy: "http://npm-proxy:8080",
    });
  });

  it("bundled GLM runtime 优先于本地显式 GLM_BINARY_PATH", async () => {
    const sandboxRoot = mkdtempSync(join(tmpdir(), "quin-desktop-runtime-env-"));
    createdDirs.push(sandboxRoot);
    const platformKey = `${process.platform}-${process.arch}`;
    const bundledBinaryName = process.platform === "win32" ? "quin-agent.exe" : "quin-agent";
    const bundledPath = join(sandboxRoot, "bundled-agents", platformKey, "glm", bundledBinaryName);
    const localGlmPath = join(sandboxRoot, "local", "quin-agent");
    mkdirSync(join(sandboxRoot, "bundled-agents", platformKey, "glm"), {
      recursive: true,
    });
    mkdirSync(join(sandboxRoot, "local"), { recursive: true });
    writeFileSync(bundledPath, "bundled\n", "utf-8");
    writeFileSync(localGlmPath, "local\n", "utf-8");
    process.chdir(sandboxRoot);

    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv({ GLM_BINARY_PATH: localGlmPath });

    expectRuntimePath(env.GLM_BINARY_PATH, bundledPath);
  });

  it("本地 host 进程加载工作区 .env.development 的测试环境 API 与 ZAI 登录入口", async () => {
    const { loadHostProcessEnvFromLocalFiles } = await import("../src/main/desktopRuntimeEnv.js");

    const env = loadHostProcessEnvFromLocalFiles();

    expect(env.QUIN_BASE_URL).toBe("https://www.quinwork.com");
    expect(env.ZAI_OAUTH_ORIGIN).toBe("https://chat.z.ai");
    expect(env.ZAI_BUSINESS_BASE_URL).toBe("https://api.z.ai");
    expect(env.ZAI_OAUTH_CLIENT_ID).toBe("client_P8X5CMWmlaRO9gyO-KSqtg");
  });

  it("main 进程 endpoint 临时覆盖优先读取命令行环境变量", async () => {
    process.env["QUIN_ENDPOINT_ORIGIN"] = "http://127.0.0.1:18765";
    const { resolveQuinEndpointEnvBaseOrigin } = await import("../src/main/desktopRuntimeEnv.js");

    expect(
      resolveQuinEndpointEnvBaseOrigin({
        QUIN_BASE_URL: "https://www.quinwork.com",
      }),
    ).toBe("http://127.0.0.1:18765");
  });

  it("打包后的测试环境 host 进程应内置测试环境登录入口", async () => {
    appMock.isPackaged = true;
    Object.defineProperty(process, "resourcesPath", {
      value: "/mock/resources",
      configurable: true,
    });
    delete process.env["QUIN_BASE_URL"];
    delete process.env["QUIN_ENDPOINT_ORIGIN"];
    delete process.env["ZAI_OAUTH_ORIGIN"];
    delete process.env["ZAI_BUSINESS_BASE_URL"];
    delete process.env["ZAI_OAUTH_CLIENT_ID"];

    const { buildHostProcessEnv, loadHostProcessEnvFromLocalFiles } =
      await import("../src/main/desktopRuntimeEnv.js");

    const env = buildHostProcessEnv(loadHostProcessEnvFromLocalFiles());

    expect(env.QUIN_ENV).toBe("test");
    expect(env.QUIN_BASE_URL).toBe("https://www.quinwork.com");
    expect(env.ZAI_OAUTH_ORIGIN).toBe("https://chat.z.ai");
    expect(env.ZAI_BUSINESS_BASE_URL).toBe("https://api.z.ai");
    expect(env.ZAI_OAUTH_CLIENT_ID).toBe("client_P8X5CMWmlaRO9gyO-KSqtg");
    expect(env.QUIN_CUA_HELPER_INSTALL_VARIANT).toBe("preview");
  });

  // DWG-05（docs/dynamic-workflow/launch.md「Gray release」）：官方灰度下线后，
  // 本机/自托管部署已是该功能的裁决者。Main 只丢弃非法值；合法值在各构建档位一致透传，
  // 显式 disabled 仍是部署级关闭开关。
  describe("resolveDynamicWorkflowModeHostEnv", () => {
    it("未打包 dev 透传 shell 里的合法取值", async () => {
      const { resolveDynamicWorkflowModeHostEnv } =
        await import("../src/main/desktopRuntimeEnv.js");

      expect(
        resolveDynamicWorkflowModeHostEnv({
          inheritedValue: "disabled",
          isPackaged: false,
          isPreview: false,
        }),
      ).toEqual({ QUIN_DYNAMIC_WORKFLOW_MODE: "disabled" });
    });

    it("丢弃非法取值和缺省值，而不是转发给 Host", async () => {
      const { resolveDynamicWorkflowModeHostEnv } =
        await import("../src/main/desktopRuntimeEnv.js");

      expect(
        resolveDynamicWorkflowModeHostEnv({
          inheritedValue: "garbage",
          isPackaged: false,
          isPreview: false,
        }),
      ).toEqual({});
      expect(
        resolveDynamicWorkflowModeHostEnv({
          inheritedValue: undefined,
          isPackaged: false,
          isPreview: false,
        }),
      ).toEqual({});
    });

    it("打包 preview 同样透传合法取值，不再强制改写", async () => {
      const { resolveDynamicWorkflowModeHostEnv } =
        await import("../src/main/desktopRuntimeEnv.js");

      expect(
        resolveDynamicWorkflowModeHostEnv({
          inheritedValue: "disabled",
          isPackaged: true,
          isPreview: true,
        }),
      ).toEqual({ QUIN_DYNAMIC_WORKFLOW_MODE: "disabled" });
    });

    it("打包 production 同样透传合法取值，保留部署级关闭开关", async () => {
      const { resolveDynamicWorkflowModeHostEnv } =
        await import("../src/main/desktopRuntimeEnv.js");

      expect(
        resolveDynamicWorkflowModeHostEnv({
          inheritedValue: "alwaysOn",
          isPackaged: true,
          isPreview: false,
        }),
      ).toEqual({ QUIN_DYNAMIC_WORKFLOW_MODE: "alwaysOn" });
    });
  });

  it("未打包 dev 的 host env 带上 shell 里的 Dynamic Workflow 覆盖，非法取值则整键消失", async () => {
    process.env["QUIN_DYNAMIC_WORKFLOW_MODE"] = "onDemand";
    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    expect(buildHostProcessEnv({}).QUIN_DYNAMIC_WORKFLOW_MODE).toBe("onDemand");

    vi.resetModules();
    process.env["QUIN_DYNAMIC_WORKFLOW_MODE"] = "not-a-mode";
    const { buildHostProcessEnv: rebuilt } = await import("../src/main/desktopRuntimeEnv.js");

    // 非法值必须被删掉而不是随 inheritedEnv 穿透；否则 Host 还要自己分辨来源。
    expect(rebuilt({}).QUIN_DYNAMIC_WORKFLOW_MODE).toBeUndefined();
  });

  it("打包 preview 的 host env 透传 Dynamic Workflow 覆盖", async () => {
    appMock.isPackaged = true;
    productFlavorMock.value = "preview";
    Object.defineProperty(process, "resourcesPath", {
      value: "/mock/resources",
      configurable: true,
    });
    process.env["QUIN_DYNAMIC_WORKFLOW_MODE"] = "disabled";

    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    expect(buildHostProcessEnv({}).QUIN_DYNAMIC_WORKFLOW_MODE).toBe("disabled");
  });

  it("打包 production 的 host env 透传合法覆盖，部署级关闭仍可用", async () => {
    appMock.isPackaged = true;
    productFlavorMock.value = "production";
    Object.defineProperty(process, "resourcesPath", {
      value: "/mock/resources",
      configurable: true,
    });
    process.env["QUIN_DYNAMIC_WORKFLOW_MODE"] = "alwaysOn";

    const { buildHostProcessEnv } = await import("../src/main/desktopRuntimeEnv.js");

    expect(buildHostProcessEnv({}).QUIN_DYNAMIC_WORKFLOW_MODE).toBe("alwaysOn");

    // 显式 disabled 是部署级 kill switch：进程环境未设时由 hostProcessLocalEnv 提供。
    delete process.env["QUIN_DYNAMIC_WORKFLOW_MODE"];
    expect(
      buildHostProcessEnv({ QUIN_DYNAMIC_WORKFLOW_MODE: "disabled" }).QUIN_DYNAMIC_WORKFLOW_MODE,
    ).toBe("disabled");
  });
});

describe("desktopRuntimeEnv runtime identity", () => {
  beforeEach(() => {
    vi.resetModules();
    appMock.isPackaged = false;
    appMock.getPath.mockClear();
    appMock.getPath.mockImplementation((name: string) => `/mock/${name}`);
    delete process.env["QUIN_DESKTOP_APPLICATION_NAME"];
    delete process.env["QUIN_DESKTOP_HOME_DIR"];
    delete process.env["QUIN_DESKTOP_USER_DATA_DIR"];
    delete process.env["QUIN_DESKTOP_SESSION_DATA_DIR"];
    delete process.env["QUIN_DESKTOP_USE_ELECTRON_DEFAULT_USER_DATA"];
  });

  afterAll(() => {
    if (originalDesktopApplicationName == null) {
      delete process.env["QUIN_DESKTOP_APPLICATION_NAME"];
    } else {
      process.env["QUIN_DESKTOP_APPLICATION_NAME"] = originalDesktopApplicationName;
    }

    if (originalDesktopHomeDir == null) {
      delete process.env["QUIN_DESKTOP_HOME_DIR"];
    } else {
      process.env["QUIN_DESKTOP_HOME_DIR"] = originalDesktopHomeDir;
    }

    if (originalDesktopUserDataDir == null) {
      delete process.env["QUIN_DESKTOP_USER_DATA_DIR"];
    } else {
      process.env["QUIN_DESKTOP_USER_DATA_DIR"] = originalDesktopUserDataDir;
    }

    if (originalDesktopSessionDataDir == null) {
      delete process.env["QUIN_DESKTOP_SESSION_DATA_DIR"];
    } else {
      process.env["QUIN_DESKTOP_SESSION_DATA_DIR"] = originalDesktopSessionDataDir;
    }

    if (originalDesktopUseElectronDefaultUserData == null) {
      delete process.env["QUIN_DESKTOP_USE_ELECTRON_DEFAULT_USER_DATA"];
    } else {
      process.env["QUIN_DESKTOP_USE_ELECTRON_DEFAULT_USER_DATA"] =
        originalDesktopUseElectronDefaultUserData;
    }
  });

  it("e2e 可通过环境变量隔离应用名和 Electron 数据目录", async () => {
    process.env["QUIN_DESKTOP_APPLICATION_NAME"] = "Quin Work E2E";
    process.env["QUIN_DESKTOP_HOME_DIR"] = "/tmp/quin-e2e/home";
    process.env["QUIN_DESKTOP_USER_DATA_DIR"] = "/tmp/quin-e2e/user-data";
    process.env["QUIN_DESKTOP_SESSION_DATA_DIR"] = "/tmp/quin-e2e/session-data";

    const { runtimeApplicationName, runtimeHomePath, runtimeSessionDataPath, runtimeUserDataPath } =
      await import("../src/main/desktopRuntimeEnv.js");

    expect(runtimeApplicationName).toBe("Quin Work E2E");
    expect(runtimeHomePath).toBe("/tmp/quin-e2e/home");
    expect(runtimeUserDataPath).toBe("/tmp/quin-e2e/user-data");
    expect(runtimeSessionDataPath).toBe("/tmp/quin-e2e/session-data");
  });

  it("打包测试环境使用 Preview 应用名和独立 Electron 数据目录", async () => {
    appMock.isPackaged = true;

    const {
      isPreviewPackagedRuntime,
      runtimeApplicationName,
      runtimeSessionDataPath,
      runtimeUserDataPath,
    } = await import("../src/main/desktopRuntimeEnv.js");

    expect(isPreviewPackagedRuntime).toBe(true);
    expect(runtimeApplicationName).toBe("Quin Work Preview");
    // Bugfix：这两条路径由实现用宿主 path.join 从 app.getPath("appData") 拼出，
    // Windows 上是 `\mock\appData\Quin Work Preview`，写死 POSIX 字面量必然失败。
    // 用例要断言的是「Preview 单独占一个 Electron 数据目录」的目录结构，与分隔符无关，
    // 所以用同样的 join 表达；在 POSIX 上是恒等变换。
    expect(runtimeUserDataPath).toBe(join("/mock/appData", "Quin Work Preview"));
    expect(runtimeSessionDataPath).toBe(join("/mock/appData", "Quin Work Preview", "session"));
  });

  it("e2e 可保留 Chromedriver 注入的 Electron userData 目录", async () => {
    process.env["QUIN_DESKTOP_USE_ELECTRON_DEFAULT_USER_DATA"] = "1";
    appMock.getPath.mockImplementation((name: string) => {
      if (name === "appData") {
        throw new Error("Failed to get 'appData' path");
      }
      return `/mock/${name}`;
    });

    const { runtimeSessionDataPath, runtimeUserDataPath, shouldUseElectronDefaultUserDataPath } =
      await import("../src/main/desktopRuntimeEnv.js");

    expect(shouldUseElectronDefaultUserDataPath).toBe(true);
    expect(runtimeUserDataPath).toBeUndefined();
    expect(runtimeSessionDataPath).toBeUndefined();
    expect(appMock.getPath).not.toHaveBeenCalledWith("appData");
  });
});

describe("desktopRuntimeEnv resolvePreinstalledEntryShimPath", () => {
  it("Windows 开发态解析到已构建的入口 shim，非 Windows 恒为 undefined", async () => {
    const { resolvePreinstalledEntryShimPath } = await import("../src/main/desktopRuntimeEnv.js");
    const shim = resolvePreinstalledEntryShimPath();

    if (process.platform !== "win32") {
      expect(shim).toBeUndefined();
      return;
    }

    // 仓库里没构建过产物时允许解析失败（dev 链的 ensure 脚本会先补），
    // 但只要解析出路径，就必须指向真实存在的 shim，不能返回悬空路径。
    const expected = fileURLToPath(
      new URL(
        `../bundled-tools/win32-${process.arch}/preinstalled-entry-shim/quin-preinstalled-entry-shim.exe`,
        import.meta.url,
      ),
    );
    if (existsSync(expected)) expect(shim).toBe(expected);
    if (shim !== undefined) {
      expect(shim.endsWith("quin-preinstalled-entry-shim.exe")).toBe(true);
      expect(existsSync(shim)).toBe(true);
    }
  });
});
