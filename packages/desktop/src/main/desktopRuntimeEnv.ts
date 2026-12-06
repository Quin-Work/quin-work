/* eslint-disable max-lines -- desktop runtime/env 解析需要集中维护 main/host/remote assets 的启动边界，拆分会扩大远程连接回归面。 */
/* @brand-check-exempt: 本文件实现「旧遥测环境变量过滤」，必须逐字列出 ZCode / Luan 时代的变量名前缀才能把它们挡在子进程之外。 */
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, win32 } from "node:path";
import type { ConnectOptions } from "@quin/server/remote";
import { listSSHConfigAliasesFromLocalConfig } from "@quin/services/node";
import { DEV_HELPER_APP_NAME, HELPER_APP_NAME } from "@quin/cua/broker/helperConstants";
import {
  QUIN_APP_VERSION_ENV,
  QUIN_BUILD_COMMIT_ID_ENV,
  QUIN_AGENT_RUNTIME,
  QUIN_COMMIT,
  QUIN_DYNAMIC_WORKFLOW_MODE_ENV,
  QUIN_ENV,
  QUIN_PRODUCT_FLAVOR,
  QUIN_RUNTIME_ENV_KEY,
  QUIN_VERSION,
  buildQuinToolEnvPassthroughEnv,
  resolveRuntimeQuinEndpointOrigin,
  resolveZaiBusinessBaseUrl,
  normalizeDynamicWorkflowMode,
  sanitizeQuinRuntimeEnv,
  type QuinRuntimeEnv,
} from "@quin/shared";
import { resolvePlatformKeyForPackagedApp } from "../../scripts/target-platform.mjs";
import {
  getAppConfigDir,
  getDataBaseDir,
  QUIN_CUA_BUNDLED_HELPER_APP_PATH_ENV,
  QUIN_WINDOWS_APP_INSTALL_DIR_ENV,
} from "@quin/services/node";
import {
  resolveRemoteCdnBaseUrls as resolveOrderedRemoteCdnBaseUrls,
  type ResolveRemoteCdnOptions,
} from "./remoteCdn.js";
import { getElectronAppPath, isElectronAppPackaged } from "./desktopElectronApp.js";

const isLocalDevelopmentRuntime = !isElectronAppPackaged();
export const desktopRuntimeEnv: QuinRuntimeEnv = isLocalDevelopmentRuntime
  ? "development"
  : "production";
// 身份看编译期 flavor 而不是 QUIN_ENV：QUIN_PREVIEW_IDENTITY=1 的生产后端构建同样是 Preview，
// 需要独立的应用名、Electron 数据目录和 Helper 安装子目录才能与正式版并排运行。
export const isPreviewPackagedRuntime =
  !isLocalDevelopmentRuntime && QUIN_PRODUCT_FLAVOR === "preview";

function readRuntimeEnvOverride(name: string): string | undefined {
  return process.env[name]?.trim() || undefined;
}

function isTruthyRuntimeEnvOverride(name: string): boolean {
  const value = readRuntimeEnvOverride(name)?.toLowerCase();
  return value === "1" || value === "true" || value === "yes" || value === "on";
}

// e2e 运行的是生产构建，默认会和本机正式版 Quin 共用 app name / userData，
// 触发 Electron 单实例锁后只激活已有窗口，Chromedriver 无法接管测试进程。
// 这里允许测试显式隔离运行时身份，正常桌面/远控路径保持原来的默认值。
export const runtimeApplicationName =
  readRuntimeEnvOverride("QUIN_DESKTOP_APPLICATION_NAME") ??
  (isLocalDevelopmentRuntime
    ? "Quin Work Dev"
    : isPreviewPackagedRuntime
      ? "Quin Work Preview"
      : "Quin Work");
// Electron 的 app.getPath("home") 不一定跟随测试进程里的 HOME 覆盖。
// e2e 默认工作区依赖 home 路径，因此提供显式覆盖，避免测试写到开发者真实 ~/QuinProject。
export const runtimeHomePath = readRuntimeEnvOverride("QUIN_DESKTOP_HOME_DIR");
// Chromedriver 管理 Electron 时会注入临时 userData；e2e 默认路径模式下导入期不能提前读取 appData。
export const shouldUseElectronDefaultUserDataPath = isTruthyRuntimeEnvOverride(
  "QUIN_DESKTOP_USE_ELECTRON_DEFAULT_USER_DATA",
);
export const runtimeUserDataPath =
  readRuntimeEnvOverride("QUIN_DESKTOP_USER_DATA_DIR") ??
  (shouldUseElectronDefaultUserDataPath
    ? undefined
    : join(getElectronAppPath("appData"), runtimeApplicationName));
export const runtimeSessionDataPath =
  readRuntimeEnvOverride("QUIN_DESKTOP_SESSION_DATA_DIR") ??
  (runtimeUserDataPath ? join(runtimeUserDataPath, "session") : undefined);
// Chromedriver 会注入临时 --user-data-dir，并在该目录等待 DevToolsActivePort。
// e2e 如果再用 app.setPath 覆盖 userData/sessionData，端口文件会被写到另一个目录，
// 导致 Electron 已启动但 WebDriver session 一直创建失败。测试态打开该开关后保留 Chromedriver 的目录。
export const hostModulePath = join(import.meta.dirname, "../host/index.js");
export const schedulerModulePath = join(import.meta.dirname, "../scheduler/index.js");
/**
 * 全 App 唯一的扩展进程（docs/plugins/extension-host.md §12.1）。
 * 与 host / scheduler 同构：运行时入口由打包步骤产出到 `out/extension-host/index.js`，
 * **不是** main 子工程的 tsc 产物（main 只负责类型检查）。打包入口尚未接线，见 E2 交接说明。
 */
export const extensionHostModulePath = join(import.meta.dirname, "../extension-host/index.js");
export function getCredentialsDir() {
  return getAppConfigDir();
}

export type RemoteAssetDirs = Pick<
  ConnectOptions,
  "mockCdnDir" | "remoteCdnBaseUrl" | "remoteCdnBaseUrls" | "remoteCacheDir"
>;
type LocalRuntimeEnv = Record<string, string | undefined>;

export async function isDockerDaemonAvailable(): Promise<boolean> {
  const { isDockerAvailable } = await import("@quin/server/remote");
  return isDockerAvailable();
}

export async function listAvailableWSLDistros() {
  const { listWSLDistros } = await import("@quin/server/remote");
  return listWSLDistros();
}

export async function listAvailableDockerContainers() {
  const { listDockerContainers } = await import("@quin/server/remote");
  return listDockerContainers();
}

export async function listSSHConfigAliases() {
  return await listSSHConfigAliasesFromLocalConfig();
}

function parseDotenv(content: string): Record<string, string> {
  const values: Record<string, string> = {};

  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#")) {
      continue;
    }

    const normalized = line.startsWith("export ") ? line.slice("export ".length).trim() : line;
    const equalsIndex = normalized.indexOf("=");
    if (equalsIndex <= 0) {
      continue;
    }

    const key = normalized.slice(0, equalsIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      continue;
    }

    let value = normalized.slice(equalsIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    values[key] = value;
  }

  return values;
}

function resolveWorkspaceRootForEnvFiles(): string | null {
  const workspaceRootCandidate = resolve(import.meta.dirname, "../../../..");
  return existsSync(join(workspaceRootCandidate, "pnpm-workspace.yaml"))
    ? workspaceRootCandidate
    : null;
}

/**
 * 旧遥测环境变量的前缀清单。
 *
 * 为什么要在 Main -> Host 的子进程边界主动丢弃（而不是只靠上游不注入）：
 * 1. Quin Work 的产品要求是**完全不包含任何监控与遥测**。上游 ZCode / Luan Work 时代的
 *    `QUIN_TELEMETRY_*`、`ZCODE_TELEMETRY_*`、`LUAN_TELEMETRY_*` 以及 ARMS / OTLP 连接
 *    变量，仍可能由用户 shell、启动脚本、IDE 或旧版安装残留带进 Main 进程；
 * 2. 只删掉「自己注入」的那几行，并不能阻止**外部环境**把这些变量原样继承给 Agent、
 *    Bash、MCP 与工具子进程 —— 那等于把已移除的上报链路重新打开；
 * 3. 因此这里采用「前缀黑名单、命中即丢弃」的 fail-closed 口径：后续即便上游再次新增
 *    遥测变量名（`*_TELEMETRY_*` / `*_ARMS_*` / `OTEL_*`）也会被一并拦下，无需再回来补名单。
 */
const LEGACY_TELEMETRY_ENV_PREFIXES = [
  "QUIN_TELEMETRY_",
  "ZCODE_TELEMETRY_",
  "LUAN_TELEMETRY_",
  "QUIN_ARMS_",
  "ZCODE_ARMS_",
  "LUAN_ARMS_",
  // ARMS RUM 的裸前缀（历史版本用它注入 license key / endpoint）。
  "ARMS_",
  // OpenTelemetry 是上面各套上报链路共用的传输通道，单独兜底以防只换前缀不换传输。
  "OTEL_",
  // 构建期曾用于把 Agent 的 OTLP 连接配置编译进 Main。
  "QUIN_PACKAGED_AGENT_OTEL_",
] as const;

/** 不带 TELEMETRY_ 前缀、历史上用来总开关上报的键名。 */
const LEGACY_TELEMETRY_ENV_EXACT_KEYS = [
  "QUIN_MODEL_TELEMETRY_ENABLED",
  "QUIN_TELEMETRY",
  "ZCODE_TELEMETRY",
  "LUAN_TELEMETRY",
] as const;

/** 判断单个环境变量名是否属于应被丢弃的旧遥测/监控变量（大小写不敏感）。 */
export function isLegacyTelemetryEnvKey(key: string): boolean {
  const upperKey = key.toUpperCase();
  return (
    LEGACY_TELEMETRY_ENV_EXACT_KEYS.some((candidate) => candidate === upperKey) ||
    LEGACY_TELEMETRY_ENV_PREFIXES.some((prefix) => upperKey.startsWith(prefix))
  );
}

/**
 * 过滤出可以继续向下传递的环境变量。
 *
 * 调用点是 Main 构造子进程 env 的**唯一入口**（`buildHostProcessEnv`），因此 Agent/Host
 * 及其派生的 Bash、MCP、工具子进程都不可能再看到旧遥测变量。纯函数、不读取 `process.env`，
 * 便于单测直接覆盖。
 */
export function filterLegacyTelemetryEnv<T extends Record<string, string | undefined>>(
  env: T,
): Record<string, string> {
  const filtered: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined || isLegacyTelemetryEnvKey(key)) {
      continue;
    }
    filtered[key] = value;
  }
  return filtered;
}

/**
 * 测试环境登录入口（ZAI OAuth 公开配置，不是凭据）。
 *
 * 两个来源：
 * - 开发态：`.env.development` 里以 `ZAI_TEST_*` 提供，加载时映射成运行时键；
 * - 打包的测试环境（Preview 包）：安装包里没有 .env——旧实现直接返回空对象，
 *   于是 Preview 包拿不到登录入口。这里内置同一份默认值。
 */
const TEST_ENVIRONMENT_LOGIN_ENV = {
  ZAI_OAUTH_ORIGIN: "https://chat.z.ai",
  ZAI_BUSINESS_BASE_URL: "https://api.z.ai",
  ZAI_OAUTH_CLIENT_ID: "client_P8X5CMWmlaRO9gyO-KSqtg",
} as const;

type TestEnvironmentLoginKey = keyof typeof TEST_ENVIRONMENT_LOGIN_ENV;

const TEST_ENVIRONMENT_LOGIN_ALIASES: Record<TestEnvironmentLoginKey, string> = {
  ZAI_OAUTH_ORIGIN: "ZAI_TEST_OAUTH_ORIGIN",
  ZAI_BUSINESS_BASE_URL: "ZAI_TEST_BUSINESS_BASE_URL",
  ZAI_OAUTH_CLIENT_ID: "ZAI_TEST_OAUTH_CLIENT_ID",
};

/** `.env` 里的 `ZAI_TEST_*` 变体映射成 host runtime 读取的运行时键；显式运行时键优先。 */
function resolveTestEnvironmentLoginEnv(env: Record<string, string>): Record<string, string> {
  const resolved: Record<string, string> = { ...env };
  for (const runtimeKey of Object.keys(TEST_ENVIRONMENT_LOGIN_ENV) as TestEnvironmentLoginKey[]) {
    const value = env[TEST_ENVIRONMENT_LOGIN_ALIASES[runtimeKey]];
    if (resolved[runtimeKey] === undefined && value !== undefined) {
      resolved[runtimeKey] = value;
    }
  }
  return resolved;
}

export function loadHostProcessEnvFromLocalFiles(): Record<string, string> {
  if (isElectronAppPackaged()) {
    // 正式安装包没有可读的 .env。测试环境的 Preview 包内置登录入口（见上方常量）；
    // 生产包保持空对象——不在产物里塞任何测试环境配置。
    return QUIN_ENV === "test" ? { ...TEST_ENVIRONMENT_LOGIN_ENV } : {};
  }

  const desktopRoot = resolve(import.meta.dirname, "../..");
  const workspaceRoot = resolveWorkspaceRootForEnvFiles();
  const fileCandidates = [
    ...(workspaceRoot
      ? [resolve(workspaceRoot, ".env"), resolve(workspaceRoot, ".env.local")]
      : []),
    // 开发态 host process 不经过 Vite，自行加载相同的 .env 文件以保持端点配置一致。
    ...(workspaceRoot && isLocalDevelopmentRuntime
      ? [
          resolve(workspaceRoot, ".env.development"),
          resolve(workspaceRoot, ".env.development.local"),
        ]
      : []),
    resolve(desktopRoot, ".env"),
    resolve(desktopRoot, ".env.local"),
    ...(isLocalDevelopmentRuntime
      ? [resolve(desktopRoot, ".env.development"), resolve(desktopRoot, ".env.development.local")]
      : []),
  ];

  const merged: Record<string, string> = {};
  const seen = new Set<string>();

  for (const candidate of fileCandidates) {
    if (seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);

    if (!existsSync(candidate)) {
      continue;
    }

    // 之前按 cwd 向上级目录泛搜 .env，容易误读到工作区外的同名文件。
    // 这里将加载范围收敛为 workspace 根与 desktop 包目录，避免配置来源漂移。
    const parsed = parseDotenv(readFileSync(candidate, "utf-8"));
    Object.assign(merged, parsed);
  }

  return applySelectedQuinEnvLinks(resolveTestEnvironmentLoginEnv(merged));
}

function resolveDevelopmentMockCdnDir(): string {
  return join(import.meta.dirname, "../../mock-cdn");
}

function resolveAvailableDevelopmentMockCdnDir(): string | undefined {
  const mockCdnDir = resolveDevelopmentMockCdnDir();
  const releaseDir = join(mockCdnDir, "releases", QUIN_VERSION);
  // 开发态 mock-cdn 是可选离线缓存。当前版本目录不存在时继续传 mockCdnDir，
  // 会让 WSL/SSH 重连先命中一个必然缺失的本地路径，遮蔽已有的 CDN/cache fallback。
  return existsSync(releaseDir) ? mockCdnDir : undefined;
}

function isTruthyEnvFlag(value: string | undefined): boolean {
  if (!value) {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes" || normalized === "on";
}

function shouldUseRemoteCdnInDevelopment(localEnv: LocalRuntimeEnv = {}): boolean {
  return isTruthyEnvFlag(resolveEnvValue("QUIN_DEV_REMOTE_ASSET_USE_CDN", localEnv));
}

function resolveRemoteCdnBaseUrls(
  options: ResolveRemoteCdnOptions = {},
  localEnv: LocalRuntimeEnv = {},
): string[] {
  const raw = resolveEnvValue("QUIN_REMOTE_ASSET_CDN_BASE_URL", localEnv);
  return resolveOrderedRemoteCdnBaseUrls({
    ...options,
    env: QUIN_ENV,
    overrideBaseUrl: raw,
    version: QUIN_VERSION,
  });
}

function resolveEnvValue(envName: string, localEnv: LocalRuntimeEnv = {}): string | undefined {
  return process.env[envName]?.trim() || localEnv[envName]?.trim() || undefined;
}

export function resolveQuinEndpointEnvBaseOrigin(
  localEnv: LocalRuntimeEnv = {},
): string | undefined {
  const scopedEnvName =
    QUIN_ENV === "production" ? "QUIN_PRODUCTION_BASE_URL" : "QUIN_TEST_BASE_URL";
  // Bugfix: main 进程临时验证更新服务时不会重新写 .env，命令行传入的 endpoint 必须优先于本地文件。
  return (
    process.env["QUIN_BASE_URL"]?.trim() ||
    process.env["QUIN_ENDPOINT_ORIGIN"]?.trim() ||
    process.env[scopedEnvName]?.trim() ||
    localEnv.QUIN_BASE_URL?.trim() ||
    localEnv.QUIN_ENDPOINT_ORIGIN?.trim() ||
    localEnv[scopedEnvName]?.trim() ||
    undefined
  );
}

function readDefinedProcessEnv(): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (typeof value === "string") {
      values[key] = value;
    }
  }
  return values;
}

function applySelectedQuinEnvLinks(env: Record<string, string>): Record<string, string> {
  const endpointEnv = {
    ...env,
    QUIN_ENV,
  };

  return {
    ...env,
    QUIN_BASE_URL: env.QUIN_BASE_URL ?? resolveRuntimeQuinEndpointOrigin(endpointEnv),
    // 业务网关基址指向部署自己的实例；默认值与 QUIN_BASE_URL 解析出的 origin 一致。
    QUIN_BUSINESS_BASE_URL: env.QUIN_BUSINESS_BASE_URL ?? resolveZaiBusinessBaseUrl(endpointEnv),
  };
}

function resolveHostProcessNodeEnv(): QuinRuntimeEnv {
  return desktopRuntimeEnv;
}

function resolveRemoteAssetCacheDir(localEnv: LocalRuntimeEnv = {}): string {
  const overrideCacheDir = resolveEnvValue("QUIN_REMOTE_ASSET_CACHE_DIR", localEnv);
  if (overrideCacheDir) {
    // 开发态需要复用正式版 remote cache 验证下载判断，但不能整体切换 Electron userData。
    // 因此只允许覆盖 remote assets cache 目录，避免污染登录态、窗口状态等其它开发数据。
    return resolve(overrideCacheDir);
  }

  return join(getElectronAppPath("userData"), "remote-assets-cache");
}

export function resolveRemoteAssetDirs(
  options: ResolveRemoteCdnOptions = {},
  localEnv: LocalRuntimeEnv = {},
): RemoteAssetDirs {
  const remoteCdnBaseUrls = resolveRemoteCdnBaseUrls(options, localEnv);
  const remoteCdnBaseUrl = remoteCdnBaseUrls[0];

  // remote 资源之前和 desktop 本地 provider 资源共用安装包内路径，
  // 结果打包后会把整套 Linux 远程运行时一起塞进 .app，和“remote 资源走 CDN / mock-cdn”的职责边界冲突。
  // 这里改成显式分流：开发态只读仓库里的 mock-cdn；生产态统一走 CDN + 本地缓存目录，
  // 不再暴露任何安装包内 remote-assets 路径，避免 remote 资源再次被塞回安装包。
  // 功能开关：开发态默认继续走 mock-cdn，只有显式打开开关才切到公网 CDN。
  // 这样能兼容离线开发场景，同时允许在开发环境提前验证真实 CDN 下载链路。
  if (isElectronAppPackaged() || shouldUseRemoteCdnInDevelopment(localEnv)) {
    return {
      remoteCdnBaseUrl,
      remoteCdnBaseUrls,
      remoteCacheDir: resolveRemoteAssetCacheDir(localEnv),
    };
  }

  const developmentMockCdnDir = resolveAvailableDevelopmentMockCdnDir();
  return {
    ...(developmentMockCdnDir ? { mockCdnDir: developmentMockCdnDir } : {}),
    remoteCdnBaseUrl,
    remoteCdnBaseUrls,
    remoteCacheDir: resolveRemoteAssetCacheDir(localEnv),
  };
}

function resolveBundledQuinAgentBinaryPath(): string | undefined {
  const runtime = QUIN_AGENT_RUNTIME;
  const entrySegments = runtime.resolveEntrySegments(process.platform);
  const platformKey = resolvePlatformKeyForPackagedApp();
  const candidates = [
    isElectronAppPackaged()
      ? join(process.resourcesPath, runtime.bundledResourceDir, ...entrySegments)
      : null,
    // desktop 开发态的启动 cwd 可能是 packages/desktop，也可能是仓库根，
    // 之前这里只按 import.meta.dirname 的相对路径推导 bundled-agents，
    // 这里补齐和 services 侧一致的多候选根目录，避免开发/构建/重启入口不同导致资源解析漂移。
    join(
      process.cwd(),
      "bundled-agents",
      platformKey,
      runtime.bundledResourceDir,
      ...entrySegments,
    ),
    join(
      process.cwd(),
      "packages",
      "desktop",
      "bundled-agents",
      platformKey,
      runtime.bundledResourceDir,
      ...entrySegments,
    ),
    join(
      import.meta.dirname,
      "../../bundled-agents",
      platformKey,
      runtime.bundledResourceDir,
      ...entrySegments,
    ),
  ].filter((candidate): candidate is string => Boolean(candidate));

  return candidates.find((candidate) => existsSync(candidate));
}

function resolveBundledRuntimeToolBinaryPath(
  toolDir: string,
  binaryName: string,
): string | undefined {
  const candidateBinaryName = process.platform === "win32" ? `${binaryName}.exe` : binaryName;
  const candidates = [
    isElectronAppPackaged()
      ? join(process.resourcesPath, "tools", toolDir, candidateBinaryName)
      : null,
    join(
      import.meta.dirname,
      "../../bundled-tools",
      resolvePlatformKeyForPackagedApp(),
      toolDir,
      candidateBinaryName,
    ),
  ].filter((candidate): candidate is string => Boolean(candidate));

  return candidates.find((candidate) => existsSync(candidate));
}

function resolveBundledLarkCliBinaryPath(): string | undefined {
  return resolveBundledRuntimeToolBinaryPath("lark-cli", "lark-cli");
}

/**
 * 预装工具的 Windows 入口 shim；其他平台没有入口 shim（用 sh 脚本）。
 *
 * 入口必须是独立 exe：Python、pdf2image、Node `execFile` 都直接 exec 它，不经 shell。
 * 打包态从 `resources/preinstalled-entry-shim/` 取；开发与 E2E 态按 `bundled-tools` 的
 * 多根目录候选查找，与其它随包二进制同一套口径。
 */
export function resolvePreinstalledEntryShimPath(): string | undefined {
  if (process.platform !== "win32") return undefined;
  const shimName = "quin-preinstalled-entry-shim.exe";
  const platformKey = resolvePlatformKeyForPackagedApp();
  const candidates = [
    isElectronAppPackaged()
      ? join(process.resourcesPath, "preinstalled-entry-shim", shimName)
      : null,
    // E2E 的运行目录携带独立副本，必须先于 cwd 共享缓存，避免后续构建改写读取源。
    join(
      import.meta.dirname,
      "../../bundled-tools",
      platformKey,
      "preinstalled-entry-shim",
      shimName,
    ),
    join(process.cwd(), "bundled-tools", platformKey, "preinstalled-entry-shim", shimName),
    join(
      process.cwd(),
      "packages",
      "desktop",
      "bundled-tools",
      platformKey,
      "preinstalled-entry-shim",
      shimName,
    ),
  ].filter((candidate): candidate is string => Boolean(candidate));

  return candidates.find((candidate) => existsSync(candidate));
}

export function resolveBundledGlmBinaryPath(): string | undefined {
  return resolveBundledQuinAgentBinaryPath();
}

function resolveHostProcessBinaryEnv(
  envVar: string,
  hostProcessLocalEnv: Record<string, string>,
  bundledPath: string | undefined,
): string | undefined {
  // Quin Agent 与 app 协议适配强绑定版本，生产包必须优先使用随包携带的固定 runtime。
  // 用户机器或本地 .env 里残留的 GLM_BINARY_PATH 即使存在，也可能版本不兼容。
  // 只有 bundled runtime 缺失时才把显式路径作为兜底，避免用户本机 CLI 覆盖内嵌版本。
  if (bundledPath) {
    return bundledPath;
  }
  const explicitPath = process.env[envVar]?.trim() || hostProcessLocalEnv[envVar]?.trim();
  if (explicitPath && existsSync(explicitPath)) {
    return explicitPath;
  }
  return undefined;
}

export function resolveWindowsAppInstallDirForDataBaseDirGuard(
  options: {
    platform?: NodeJS.Platform | string;
    isPackaged?: boolean;
    resourcesPath?: string;
  } = {},
): string | undefined {
  const platform = options.platform ?? process.platform;
  const packaged = options.isPackaged ?? isElectronAppPackaged();
  const resourcesPath = options.resourcesPath ?? process.resourcesPath;
  if (platform !== "win32" || !packaged) {
    return undefined;
  }

  const trimmedResourcesPath = resourcesPath?.trim();
  if (!trimmedResourcesPath) {
    return undefined;
  }

  return win32.dirname(trimmedResourcesPath);
}

/**
 * Dynamic Workflow 灰度的本地覆盖：合法继承值原样下发，非法或未设则不写入。
 *
 * 官方灰度下线后，本机/自托管部署已是该功能的裁决者，因此 production 包同样保留这个
 * 本地覆盖：
 *   - 合法值（disabled / onDemand / alwaysOn）→ 写入 Host env，作为 offer 默认值；
 *   - 未设或非法 → 不写入，Host 落到本机缺省 offer（onDemand）；
 *   - 显式 `disabled` 只决定默认模式：用户设置里的明确选择永远生效，可把它打开。
 *
 * `isPackaged` / `isPreview` 保留在签名里，供调用方与测试表达构建档位；档位差异
 * 不再改变本键的透传语义。
 */
export function resolveDynamicWorkflowModeHostEnv(options: {
  inheritedValue: string | undefined;
  isPackaged: boolean;
  isPreview: boolean;
}): Record<string, string> {
  const mode = normalizeDynamicWorkflowMode(options.inheritedValue);
  return mode ? { [QUIN_DYNAMIC_WORKFLOW_MODE_ENV]: mode } : {};
}

export function buildHostProcessEnv(hostProcessLocalEnv: Record<string, string>) {
  const glmBinaryPath = resolveBundledGlmBinaryPath();
  const larkCliBinaryPath = resolveBundledLarkCliBinaryPath();
  const resolvedGlmBinaryPath = resolveHostProcessBinaryEnv(
    "GLM_BINARY_PATH",
    hostProcessLocalEnv,
    glmBinaryPath,
  );
  const resolvedLarkCliBinaryPath = resolveHostProcessBinaryEnv(
    "QUIN_LARK_CLI_BINARY",
    hostProcessLocalEnv,
    larkCliBinaryPath,
  );
  const dataBaseDir = getDataBaseDir();
  // 旧遥测变量在进入任何下游计算之前就被丢弃：sanitize、tool-env passthrough 与身份注入
  // 都只看到过滤后的环境，因此不存在「某个分支又把它们拼回去」的可能。
  const rawInheritedEnv = filterLegacyTelemetryEnv({
    ...hostProcessLocalEnv,
    ...readDefinedProcessEnv(),
  });
  const packagedDesktop = isElectronAppPackaged();
  const bundledCuaHelperAppPath =
    process.platform !== "darwin"
      ? undefined
      : packagedDesktop
        ? join(process.resourcesPath, "cua-helper", HELPER_APP_NAME)
        : // Truthy grammar must match the producer's isUnsignedHelperLocalDevRequested
          // (1|true|on, case-insensitive). Accepting only the literal "1" silently
          // ignored `true`/`on` set by scripts following the documented dev flow.
          ["1", "true", "on"].includes(
              rawInheritedEnv.QUIN_CUA_HELPER_ALLOW_UNSIGNED_LOCAL?.trim().toLowerCase() ?? "",
            )
          ? rawInheritedEnv.QUIN_CUA_BUNDLED_HELPER_APP_PATH?.trim() ||
            join(
              rawInheritedEnv.QUIN_HOME?.trim() || join(homedir(), ".quin"),
              "computer-use",
              "dev",
              DEV_HELPER_APP_NAME,
            )
          : undefined;
  const windowsAppInstallDir = resolveWindowsAppInstallDirForDataBaseDirGuard();
  const inheritedEnv = applySelectedQuinEnvLinks({
    ...sanitizeQuinRuntimeEnv(rawInheritedEnv),
    ...buildQuinToolEnvPassthroughEnv(rawInheritedEnv),
  });
  // A release app must never inherit the local unsigned-Helper escape hatch.
  // Otherwise a developer shell/launchctl variable can make the signed app
  // reject its verified bundled Helper and route onboarding to a stale dev app.
  if (packagedDesktop) {
    delete inheritedEnv.QUIN_CUA_HELPER_ALLOW_UNSIGNED_LOCAL;
  }
  const dynamicWorkflowModeHostEnv = resolveDynamicWorkflowModeHostEnv({
    inheritedValue: rawInheritedEnv[QUIN_DYNAMIC_WORKFLOW_MODE_ENV],
    isPackaged: packagedDesktop,
    isPreview: isPreviewPackagedRuntime,
  });
  // 三层里有两层不写这个键，空对象无法覆盖 inheritedEnv，所以先无条件删掉继承值再按决策 spread 回去。
  // 少了这一行，production 包和 dev 的非法取值都会原样穿透到 Host。
  delete inheritedEnv[QUIN_DYNAMIC_WORKFLOW_MODE_ENV];

  return {
    ...inheritedEnv,
    // Quin 运行时不再使用 NODE_ENV；它会被用户 shell、包管理器和测试框架复用。
    // 这里显式下发 QUIN_RUNTIME_ENV，并在继承环境里清掉 NODE_ENV，避免 host/agent/Bash 被污染。
    [QUIN_RUNTIME_ENV_KEY]: resolveHostProcessNodeEnv(),
    // 显式注入编译期产品身份，保证主进程与 host 的身份语义一致；地址独立解析。
    // inheritedEnv 从 .env 通用变量补齐 Quin 端点与 BYOK 供应商链接，未覆盖时统一使用默认值。
    QUIN_ENV,
    // Preview 与生产版共享任务、配置和凭据，但不同版本的 Helper 不能互相覆盖或触发降级保护。
    // 只隔离 computer-use 下的运行组件，不改写 QUIN_HOME / QUIN_DATA_BASE_DIR 业务数据根。
    ...(isPreviewPackagedRuntime ? { QUIN_CUA_HELPER_INSTALL_VARIANT: "preview" } : {}),
    // Dynamic Workflow 的本地覆盖：只有合法值会写入；production 同样保留部署级 disabled kill switch。
    ...dynamicWorkflowModeHostEnv,
    // 模型请求默认 header 由 agent 进程构造，过去只继承 shell env 导致桌面启动时拿不到 app 版本。
    // 这里从 main 进程显式下发，agent 子进程继承 host env 后即可稳定写入请求 header。
    [QUIN_APP_VERSION_ENV]: QUIN_VERSION,
    // 构建身份必须来自 Desktop 编译期元数据，不能让 Agent 在运行时读取工作树
    // 或根据安装路径猜测；否则同一产品版本的不同修复包无法区分。
    [QUIN_BUILD_COMMIT_ID_ENV]: QUIN_COMMIT,
    ...(dataBaseDir !== homedir() ? { QUIN_DATA_BASE_DIR: dataBaseDir } : {}),
    ...(windowsAppInstallDir ? { [QUIN_WINDOWS_APP_INSTALL_DIR_ENV]: windowsAppInstallDir } : {}),
    ...(bundledCuaHelperAppPath
      ? { [QUIN_CUA_BUNDLED_HELPER_APP_PATH_ENV]: bundledCuaHelperAppPath }
      : {}),
    ...(resolvedGlmBinaryPath ? { GLM_BINARY_PATH: resolvedGlmBinaryPath } : {}),
    ...(resolvedLarkCliBinaryPath ? { QUIN_LARK_CLI_BINARY: resolvedLarkCliBinaryPath } : {}),
  };
}
