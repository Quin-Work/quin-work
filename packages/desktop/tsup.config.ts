import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig } from "tsup";
import { getBuildMetadata } from "./scripts/build-metadata.mjs";
import { resolveDesktopProductFlavor } from "./scripts/desktop-product-identity.mjs";
const { copyGenUiRuntimeAssets } = await import(
  pathToFileURL(resolve(import.meta.dirname, "scripts/gen-ui-runtime-assets.mjs")).href
);
// tsup 会先打包配置文件；动态加载构建工具，避免其 import.meta.dirname 被重定位到 desktop。
const { loadBuiltinProviderConfig } = await import(
  pathToFileURL(resolve(import.meta.dirname, "../../scripts/builtin-provider-config.mjs")).href
);
const { resolveBuildTimeConfig, createBuildTimeConfigDefines } = await import(
  pathToFileURL(resolve(import.meta.dirname, "../../scripts/build-time-config.mjs")).href
);
// 构建期可选能力（当前仅自动更新）。
const buildTimeConfigDefines = createBuildTimeConfigDefines(
  await resolveBuildTimeConfig(process.env),
);

const buildMetadata = getBuildMetadata();

// 手动加载 .env 文件，tsup 不像 Vite 会自动读取 .env.*；这些文件只提供链接常量。
function loadEnvFiles(): Record<string, string> {
  const vars: Record<string, string> = {};
  const files = ["../../.env"];
  if (process.env.NODE_ENV === "production") {
    files.push("../../.env.production");
  } else {
    files.push("../../.env.development", "../../.env.development.local");
  }
  for (const file of files) {
    if (existsSync(file)) {
      for (const line of readFileSync(file, "utf-8").split("\n")) {
        const match = line.match(/^(\w+)=(.*)$/);
        if (match) vars[match[1]] = match[2];
      }
    }
  }
  // 真实环境变量优先级最高
  if (process.env.QUIN_ENV) vars.QUIN_ENV = process.env.QUIN_ENV;
  if (process.env.QUIN_BASE_URL) vars.QUIN_BASE_URL = process.env.QUIN_BASE_URL;
  if (process.env.VITE_QUIN_BASE_URL) vars.VITE_QUIN_BASE_URL = process.env.VITE_QUIN_BASE_URL;
  if (process.env.QUIN_BUSINESS_BASE_URL) {
    vars.QUIN_BUSINESS_BASE_URL = process.env.QUIN_BUSINESS_BASE_URL;
  }
  // OAuth origin/client_id 由 host runtime 读取；这里保留覆盖入口，方便开发构建时观察统一 env 来源。
  if (process.env.ZAI_OAUTH_CLIENT_ID) vars.ZAI_OAUTH_CLIENT_ID = process.env.ZAI_OAUTH_CLIENT_ID;
  if (process.env.ZAI_OAUTH_ORIGIN) vars.ZAI_OAUTH_ORIGIN = process.env.ZAI_OAUTH_ORIGIN;
  if (process.env.ZAI_BUSINESS_BASE_URL) {
    vars.ZAI_BUSINESS_BASE_URL = process.env.ZAI_BUSINESS_BASE_URL;
  }
  if (process.env.ZAI_BUSINESS_LOGIN_URL) {
    vars.ZAI_BUSINESS_LOGIN_URL = process.env.ZAI_BUSINESS_LOGIN_URL;
  }
  if (process.env.CDN_DOMAIN) vars.CDN_DOMAIN = process.env.CDN_DOMAIN;
  if (process.env.OSS_PATH_PREFIX) vars.OSS_PATH_PREFIX = process.env.OSS_PATH_PREFIX;
  if (process.env.VITE_ZAI_OAUTH_CLIENT_ID) {
    vars.VITE_ZAI_OAUTH_CLIENT_ID = process.env.VITE_ZAI_OAUTH_CLIENT_ID;
  }
  if (process.env.VITE_ZAI_OAUTH_ORIGIN) {
    vars.VITE_ZAI_OAUTH_ORIGIN = process.env.VITE_ZAI_OAUTH_ORIGIN;
  }
  return vars;
}

const env = loadEnvFiles();
const { environment: quinEnv } = await loadBuiltinProviderConfig();
// 安装包身份与后端环境分轴：QUIN_PREVIEW_IDENTITY=1 让生产后端的构建仍以 Quin Preview 身份打包运行。
const quinProductFlavor = resolveDesktopProductFlavor({ ...process.env, QUIN_ENV: quinEnv });
console.log(`[tsup] QUIN_ENV=${quinEnv} QUIN_PRODUCT_FLAVOR=${quinProductFlavor}`);

function parseCsvEnv(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

// 上游官方资产与发布产物的 CDN 是真实外部地址，路径属于该 CDN 本体；
// OSS_PATH_PREFIX 只覆盖 Quin 自己的 CDN，不能把 Quin 前缀套到上游路径上。
// @brand-check-exempt: 上游 CDN 的真实发布路径，改成 Quin 路径会 404
const LEGACY_CDN_DOMAIN = "cdn-zcode.z.ai";
const LEGACY_RELEASE_PATH_PREFIX = "zcode/electron/releases";
const DEFAULT_RELEASE_PATH_PREFIX = "quin/electron/releases";

export function resolveBuildRemoteCdnReleaseRoots(runtimeEnv: Record<string, string | undefined>) {
  const domains = parseCsvEnv(runtimeEnv.CDN_DOMAIN);
  const pathPrefixes = parseCsvEnv(runtimeEnv.OSS_PATH_PREFIX);
  if (domains.length === 0) {
    return [];
  }
  if (pathPrefixes.length > 1 && pathPrefixes.length !== domains.length) {
    throw new Error(
      `OSS_PATH_PREFIX must contain one value or match CDN_DOMAIN count (${domains.length}), got ${pathPrefixes.length}`,
    );
  }

  return domains.map((domain, index) => {
    const pathPrefix =
      pathPrefixes.length > 1
        ? pathPrefixes[index]
        : domain.toLowerCase() === LEGACY_CDN_DOMAIN
          ? LEGACY_RELEASE_PATH_PREFIX
          : pathPrefixes[0] || DEFAULT_RELEASE_PATH_PREFIX;
    return `https://${domain}/${pathPrefix}`.replace(/\/+$/, "");
  });
}

export function resolveDesktopTsupBundleSecurityOptions(
  runtimeEnv: Record<string, string | undefined> = process.env,
) {
  const isProduction = runtimeEnv.NODE_ENV === "production";
  const isE2ECoverageBuild = runtimeEnv.QUIN_E2E_COVERAGE === "1";
  return {
    // 发布包的 main/host/preload 之前没有随 NODE_ENV=production 压缩，
    // 产物保留大量源码注释与格式化换行，增加逆向和内部实现暴露风险。
    keepNames: isProduction && !isE2ECoverageBuild,
    minify: isProduction && !isE2ECoverageBuild,
    // 生产包不随包发布 sourcemap，继续生成 sourceMappingURL 会暴露无效映射路径。
    // E2E coverage build 只会进入隔离 app cache，需要保留 map 才能把 V8 bundle range
    // 还原到 TypeScript 源码；正常发布构建仍保持无 sourcemap。
    sourcemap: isE2ECoverageBuild || !isProduction,
  };
}

type DesktopTsupEsbuildOptions = {
  chunkNames?: string;
  legalComments?: "none" | "inline" | "eof" | "linked" | "external";
};

export function applyDesktopTsupEsbuildSecurityOptions(options: DesktopTsupEsbuildOptions) {
  // 生产压缩时 esbuild 默认可能保留 license/legal 注释，
  // 发布包不应在 main/host/preload 里留下源码注释或 sourcemap 入口注释。
  options.legalComments = "none";
}

const desktopTsupBundleSecurityOptions = resolveDesktopTsupBundleSecurityOptions();

function createSharedDefines() {
  return {
    __QUIN_VERSION__: JSON.stringify(buildMetadata.appVersion),
    __QUIN_COMMIT__: JSON.stringify(buildMetadata.buildCommitId),
    __QUIN_BUILD_TIME__: JSON.stringify(buildMetadata.buildTime),
    __QUIN_ENV__: JSON.stringify(quinEnv),
    __QUIN_PRODUCT_FLAVOR__: JSON.stringify(quinProductFlavor),
    ...buildTimeConfigDefines,
    // Computer Use Helper build identity — helperInstaller 读它决定下载哪个 Helper bundle。
    // 缺失时 installer 抛 "Packaged Quin is missing its embedded Computer Use Helper build identity"。
    // CI 构建时通过 QUIN_CUA_HELPER_BUILD_ID env 注入；dev 为空串走兜底（dev helper 不走下载）。
    __QUIN_CUA_HELPER_BUILD_ID__: JSON.stringify(
      process.env.QUIN_CUA_HELPER_BUILD_ID?.trim() ?? "",
    ),
    // Bugfix: remote runtime CDN 根之前硬编码在 main bundle 里，OSS/CDN 切换必须改代码。
    // 这里改成构建期从 CI 的 CDN_DOMAIN/OSS_PATH_PREFIX 注入；没有配置时保留旧默认。
    __QUIN_REMOTE_CDN_RELEASE_ROOTS__: JSON.stringify(resolveBuildRemoteCdnReleaseRoots(env)),
  };
}

function createMainDefines() {
  // Main 不再需要额外编译期常量：Agent 遥测（OTLP）注入链路已随遥测一并移除。
  return {
    ...createSharedDefines(),
  };
}

const desktopNodeRuntimeExternals = [
  "electron",
  "node-pty",
  "ssh2",
  "undici",
  "@larksuiteoapi/node-sdk",
  "yaml",
  // node-forge 内部用动态 require("crypto")，内联进 ESM main/host bundle 后 Electron 会报
  // Dynamic require of "crypto" is not supported。和 undici 同样保留为运行时外部依赖。
  "node-forge",
  // ZIP 解包器内部依赖 CommonJS require("fs")，不能内联到 ESM main/host 产物。
  "yauzl",
  // 原生模块：index.js 逐个 require('./keyring.<platform>.node')，内联会让 esbuild 解析
  // 全部平台分支，干净环境只有当前平台的 .node，构建直接失败。外部依赖由 electron-builder
  // 随生产依赖一起打进安装包。
  "@napi-rs/keyring",
];

function createDevReadyMarkerHook(target: "main" | "host" | "preload"): string {
  // CLI 级 --onSuccess 在多 config watch 模式下会被每个子构建分别触发。
  // 之前 preload 先成功时就提前写入 ready 标记，Electron 仍会在 main/host 未完成时启动。
  // 这里改成每个 config 自己在成功后写独立 marker，让 dev 启动脚本能精确等待全部构建完成。
  return `node scripts/write-dev-ready-marker.mjs ${target}`;
}

export default defineConfig([
  {
    name: "main",
    // tsup 默认会把 node:sqlite 剥成 sqlite（后者不是合法包名），宿主启动即 ERR_MODULE_NOT_FOUND。
    // 目标运行时是 Node 22，保留 node: 前缀即可。
    removeNodeProtocol: false,
    entry: {
      "main/index": "src/main/index.ts",
      "main/browserWebmRecorder": "src/main/browserView/electronBrowserWebmRecorder.ts",
      "main/quinDataSizeWorker": "src/main/quinDataSizeWorker.ts",
      // 资源管理器「存储」tab 的扫描 Worker：main 持有 StorageService，遍历放独立线程，供 new Worker(new URL()) 解析。
      "main/storageScanWorker": "src/main/storageScanWorker.ts",
    },
    outDir: "out",
    format: "esm",
    platform: "node",
    target: "node22",
    // undici 如果被 main ESM bundle 直接内联，运行时会落到它内部的 CommonJS require("assert")，
    // Electron 加载 main 产物时会报 Dynamic require of "assert" is not supported。
    // desktop 保持 undici 为外部依赖，remote 单文件 bundle 再单独内联。
    external: desktopNodeRuntimeExternals,
    noExternal: [
      "@quin/server",
      "@quin/shared",
      // @quin/collab 也导出 TS 源码：不内联就会在 Electron 运行时去 require 一个 .ts 入口，
      // 结果是主进程启动即 ERR_MODULE_NOT_FOUND（实测过：桌面端只剩 1 个进程、DB 不 ready）。
      "@quin/collab",
      "@quin/rpc",
      "@quin/services",
      "@quin/client",
      // Provider Refactor 的 workspace 包导出 TypeScript 源码；Electron 生产运行时没有
      // TS loader，必须随 Desktop bundle 内联，不能留下指向 src/index.ts 的裸包引用。
      "@quin/provider",
      "@quin/provider-node",
      // services 已内联进 main，但其 producer import 曾被保留为裸包引用；
      // electron-builder 又会排除 node_modules/@quin，导致安装包启动即 ERR_MODULE_NOT_FOUND。
      // producer 的 JS broker 必须跟随 services 一起内联，原生 addon 仍只存在于独立 Helper。
      "@quin/cua",
      // @quin/chatbot 同样导出 TS 源码（`exports` 直指 ./src/*.ts），而它住在 CLI 工作区里；
      // 不内联的话桌面运行时会去 require 一个 .ts 入口 → 启动即 ERR_MODULE_NOT_FOUND
      // （与上面 @quin/collab 踩过的是同一个坑，且 electron-builder 会排除 node_modules/@quin）。
      "@quin/chatbot",
    ],
    define: createMainDefines(),
    // 修复原因：main/host 同时 watch 且共享 out 根目录时，默认 chunk 命名会互相覆盖，
    // 可能让 main 的 import 指向被 host 刚重写的 chunk，触发“缺少命名导出”的偶发启动报错。
    // 这里按目标分目录输出 chunk，确保并发构建下产物隔离。
    esbuildOptions(options) {
      applyDesktopTsupEsbuildSecurityOptions(options);
      options.chunkNames = "main/chunk-[hash]";
    },
    onSuccess: createDevReadyMarkerHook("main"),
    ...desktopTsupBundleSecurityOptions,
  },
  {
    name: "preload",
    removeNodeProtocol: false,
    entry: {
      "preload/embeddedBrowserJavaScriptDialog": "src/preload/embeddedBrowserJavaScriptDialog.ts",
      "preload/codingPlanWebview": "src/preload/codingPlanWebview.ts",
      "preload/rewardsWebview": "src/preload/rewardsWebview.ts",
      "preload/browserVideoRecorder": "src/preload/browserVideoRecorder.ts",
      "preload/index": "src/preload/index.ts",
      "preload/resourceManager": "src/preload/resourceManager.ts",
      "preload/cuaPermissionPanel": "src/preload/cuaPermissionPanel.ts",
      "preload/pluginSandbox": "src/preload/pluginSandbox/index.ts",
      // 桌宠独立窗口的桥接 preload（contextBridge 暴露 window.desktopPet）。
      "preload/desktopPet": "src/preload/desktopPet.ts",
      // 启动器 / 独立截图 / 录屏悬浮条三个独立窗口的桥接 preload。
      "preload/launcher": "src/preload/launcher.ts",
      "preload/captureSurface": "src/preload/captureSurface.ts",
      "preload/pin": "src/preload/pin.ts",
      "preload/pinManager": "src/preload/pinManager.ts",
    },
    outDir: "out",
    format: "cjs",
    platform: "node",
    target: "node22",
    external: ["electron"],
    noExternal: ["@quin/shared", "@quin/collab"],
    outExtension: () => ({ js: ".cjs" }),
    define: createSharedDefines(),
    esbuildOptions(options) {
      applyDesktopTsupEsbuildSecurityOptions(options);
    },
    onSuccess: createDevReadyMarkerHook("preload"),
    ...desktopTsupBundleSecurityOptions,
  },
  {
    // 插件 iframe 内的 window.quin / window.openai 别名脚本（官方 ext-apps `App` 上的薄封装）：IIFE、浏览器平台，
    // 由 quin-sandbox:// protocol handler 同源服务。
    name: "plugin-sandbox-alias",
    loader: { ".css": "text" },
    entry: {
      "plugin-sandbox-alias": "src/renderer/src/plugin-sandbox/alias.ts",
      "gen-ui": "src/renderer/src/plugin-sandbox/genUi.ts",
    },
    // 不能放 out/renderer：vite renderer 构建 emptyOutDir 会把先落盘的别名脚本清掉。
    outDir: "out/plugin-sandbox",
    onSuccess: () => copyGenUiRuntimeAssets(resolve("out/plugin-sandbox")),
    format: "iife",
    platform: "browser",
    target: "es2022",
    // 沙箱页面没有 node_modules：SDK（ext-apps / client / core / zod）必须全部打进 IIFE。
    noExternal: [/.*/],
    outExtension: () => ({ js: ".js" }),
    define: createSharedDefines(),
    esbuildOptions(options) {
      applyDesktopTsupEsbuildSecurityOptions(options);
    },
    ...desktopTsupBundleSecurityOptions,
  },
  {
    name: "host",
    removeNodeProtocol: false,
    entry: {
      "host/index": "src/host/index.ts",
      "host/tasksStorageWorker": "src/host/tasksStorageWorker.ts",
      // 文件监听线程：fs.watch 的建立跑在这里，避免同步 open() 卡住 Host 主线程。
      "host/fileWatchWorker": "src/host/fileWatchWorker.ts",
    },
    outDir: "out",
    format: "esm",
    platform: "node",
    target: "node22",
    // host 与 main 共用同一套 services 图，继续内联 undici 会在 Electron ESM runtime 里触发同样的 dynamic require 崩溃。
    // 这里同样保留为外部依赖，避免 desktop 开发态和打包态 host 进程启动失败。
    external: desktopNodeRuntimeExternals,
    noExternal: [
      "@quin/server",
      "@quin/shared",
      // @quin/collab 也导出 TS 源码：不内联就会在 Electron 运行时去 require 一个 .ts 入口，
      // 结果是主进程启动即 ERR_MODULE_NOT_FOUND（实测过：桌面端只剩 1 个进程、DB 不 ready）。
      "@quin/collab",
      "@quin/rpc",
      "@quin/services",
      "@quin/client",
      "@quin/provider",
      "@quin/provider-node",
      "@quin/cua",
    ],
    define: createSharedDefines(),
    // 与 main 保持一致的 chunk 隔离策略，避免 host/main 产物相互覆盖。
    esbuildOptions(options) {
      applyDesktopTsupEsbuildSecurityOptions(options);
      options.chunkNames = "host/chunk-[hash]";
    },
    onSuccess: createDevReadyMarkerHook("host"),
    ...desktopTsupBundleSecurityOptions,
  },
  {
    name: "scheduler",
    removeNodeProtocol: false,
    entry: { "scheduler/index": "src/scheduler/index.ts" },
    outDir: "out",
    format: "esm",
    platform: "node",
    target: "node22",
    // 与 host 同构：常驻 cron scheduler 进程复用 @quin/services（tasks-index + cron），
    // 同样保留 undici 等为外部依赖，避免 Electron ESM runtime 的 dynamic require 崩溃。
    external: desktopNodeRuntimeExternals,
    noExternal: [
      "@quin/server",
      "@quin/shared",
      // @quin/collab 也导出 TS 源码：不内联就会在 Electron 运行时去 require 一个 .ts 入口，
      // 结果是主进程启动即 ERR_MODULE_NOT_FOUND（实测过：桌面端只剩 1 个进程、DB 不 ready）。
      "@quin/collab",
      "@quin/rpc",
      "@quin/services",
      "@quin/client",
      "@quin/provider",
      "@quin/provider-node",
      "@quin/cua",
    ],
    define: createSharedDefines(),
    esbuildOptions(options) {
      applyDesktopTsupEsbuildSecurityOptions(options);
      options.chunkNames = "scheduler/chunk-[hash]";
    },
    onSuccess: createDevReadyMarkerHook("scheduler"),
    ...desktopTsupBundleSecurityOptions,
  },
  {
    name: "preinstalled-tools",
    removeNodeProtocol: false,
    entry: { "preinstalled-tools/process": "src/preinstalled-tools/process.ts" },
    outDir: "out",
    format: "esm",
    platform: "node",
    target: "node22",
    // 与 scheduler 同构：预装工具进程复用 @quin/services 的设置与网络传输。
    external: desktopNodeRuntimeExternals,
    noExternal: ["@quin/server", "@quin/shared", "@quin/rpc", "@quin/services", "@quin/client", "@quin/provider", "@quin/provider-node"],
    define: createSharedDefines(),
    esbuildOptions(options) {
      applyDesktopTsupEsbuildSecurityOptions(options);
      options.chunkNames = "preinstalled-tools/chunk-[hash]";
    },
    onSuccess: createDevReadyMarkerHook("preinstalled-tools"),
    ...desktopTsupBundleSecurityOptions,
  },
  {
    // 全 App 唯一的扩展进程（docs/plugins/extension-host.md §12.1）。扩展代码在运行时按插件路径
    // 动态 import，不进入本 bundle；这里只打包宿主本身（rpc、shared）与扩展视图用的 MCP SDK
    // （§8：进程内 MCP Client 与低层 Server）。SDK 内联进产物，安装包不依赖 node_modules 布局。
    name: "extension-host",
    entry: { "extension-host/index": "src/extension-host/index.ts" },
    outDir: "out",
    format: "esm",
    platform: "node",
    removeNodeProtocol: false,
    target: "node22",
    external: desktopNodeRuntimeExternals,
    noExternal: ["@quin/shared", "@quin/rpc", /^@modelcontextprotocol\//],
    define: createSharedDefines(),
    esbuildOptions(options) {
      applyDesktopTsupEsbuildSecurityOptions(options);
      options.chunkNames = "extension-host/chunk-[hash]";
    },
    onSuccess: createDevReadyMarkerHook("extension-host"),
    ...desktopTsupBundleSecurityOptions,
  },
]);
