import { chmod, readFile, rm } from "node:fs/promises";
import { basename, dirname, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { stageBuiltinProviderConfig } from "../../../../../scripts/builtin-provider-config.mjs";
import { stageThirdPartyNotices } from "../../../../../scripts/third-party-notices.mjs";

const cliRoot = resolve(import.meta.dirname, "..");
const projectRoot = resolve(cliRoot, "../..");
const executableFileMode = 0o755;
const packageJsonFile = "package.json";
const rootPackageVersionError = "Root package.json must define a non-empty string version.";
const desktopAgentBuildFlag = "--desktop-agent";
export const resolveBuildExternal = () => ["@quin/tui", "playwright-core", "koffi"];

export const readZodBuildVersion = async () => {
  const sharedPackage = JSON.parse(
    await readFile(resolve(projectRoot, "../../packages/shared/package.json"), "utf8"),
  );
  const version = sharedPackage.dependencies?.zod;
  if (typeof version !== "string" || !/^4\.\d+\.\d+$/.test(version)) {
    throw new Error("packages/shared must pin one exact Zod v4 version.");
  }
  return version;
};

async function readZodPackage(file, cache) {
  for (
    let directory = dirname(file);
    directory !== dirname(directory);
    directory = dirname(directory)
  ) {
    if (basename(directory) !== "zod") continue;
    if (!cache.has(directory)) {
      cache.set(
        directory,
        readFile(resolve(directory, "package.json"), "utf8").then((text) => {
          const manifest = JSON.parse(text);
          if (manifest.name !== "zod" || typeof manifest.version !== "string") {
            throw new Error(`Invalid Zod package metadata: ${directory}`);
          }
          return { root: directory, version: manifest.version };
        }),
      );
    }
    return cache.get(directory);
  }
  return undefined;
}

function assertZodVersion(pkg, expectedV4Version) {
  if (pkg.version.startsWith("4.") && pkg.version !== expectedV4Version) {
    throw new Error(`Expected Zod v4 ${expectedV4Version}, found ${pkg.version}: ${pkg.root}`);
  }
}

export async function assertZodBundleIdentity(metafile, { workingDirectory, expectedV4Version }) {
  if (!metafile) throw new Error("Zod bundle validation requires an esbuild metafile.");
  const packages = new Map();
  const cache = new Map();
  for (const input of Object.keys(metafile.inputs)) {
    if (!/(?:^|[/\\])zod[/\\]/.test(input)) continue;
    const pkg = await readZodPackage(resolve(workingDirectory, input), cache);
    if (!pkg) continue;
    assertZodVersion(pkg, expectedV4Version);
    const previous = packages.get(pkg.version);
    if (previous && previous !== pkg.root) {
      throw new Error(`Duplicate Zod ${pkg.version} in bundle: ${previous}, ${pkg.root}`);
    }
    packages.set(pkg.version, pkg.root);
  }
}

export function createZodDedupePlugin({ expectedV4Version }) {
  return {
    name: "quin-zod-dedupe",
    setup(builder) {
      const packages = new Map();
      const cache = new Map();
      // hoisted 安装可能给多个消费者留下字节相同、路径不同的 Zod。
      // 必须先按原消费者解析版本和 exports，再归并安装根，不能把 v3 alias 成 v4。
      builder.onResolve({ filter: /^zod(?:\/|$)/ }, async (args) => {
        if (args.pluginData?.quinZodResolving) return;
        const resolved = await builder.resolve(args.path, {
          importer: args.importer,
          resolveDir: args.resolveDir,
          kind: args.kind,
          pluginData: { quinZodResolving: true },
        });
        if (resolved.errors.length || resolved.external) return resolved;
        const pkg = await readZodPackage(resolved.path, cache);
        if (!pkg) throw new Error(`Cannot identify resolved Zod package: ${resolved.path}`);
        assertZodVersion(pkg, expectedV4Version);
        if (!packages.has(pkg.version)) packages.set(pkg.version, pkg.root);
        return {
          ...resolved,
          // 保留 exports 已选出的子入口和 .js/.cjs，不能再用 require.resolve 改写条件。
          path: resolve(packages.get(pkg.version), relative(pkg.root, resolved.path)),
          pluginData: args.pluginData,
        };
      });
      builder.onEnd(async (result) => {
        if (result.errors.length) return;
        await assertZodBundleIdentity(result.metafile, {
          workingDirectory: builder.initialOptions.absWorkingDir ?? process.cwd(),
          expectedV4Version,
        });
      });
    },
  };
}

export const readRootPackageVersion = async ({ root = projectRoot } = {}) => {
  const packageJson = JSON.parse(await readFile(resolve(root, packageJsonFile), "utf8"));

  if (typeof packageJson.version !== "string" || packageJson.version.trim() === "") {
    throw new Error(rootPackageVersionError);
  }

  return packageJson.version;
};

export const resolveBuildOptions = (args = [], env = process.env) => {
  const desktopAgent = args.includes(desktopAgentBuildFlag);
  const e2eCoverage = env.QUIN_E2E_COVERAGE === "1";

  return {
    // desktop-agent 正常发布仍需压缩且不携带 map；E2E coverage
    // 专用构建必须保留原始符号和 source map，c8 才能回映到各 package 的 TS 源码。
    minify: desktopAgent && !e2eCoverage,
    sourcemap: e2eCoverage || !desktopAgent,
  };
};

export const resolveBuildAliases = ({
  cliDirectory = cliRoot,
  rootDirectory = projectRoot,
} = {}) => ({
  "@quin/shared-types": resolve(cliDirectory, "../shared-types/dist/index.js"),
  // plugin-host 启动只需这些独立入口，不能经通用 alias 重新求值 shared 总入口。
  "@quin/shared/runtime-env": resolve(rootDirectory, "../../packages/shared/src/runtimeEnv.ts"),
  "@quin/shared/mcp": resolve(rootDirectory, "../../packages/shared/src/mcp.ts"),
  "@quin/shared/runtime-tool-runtime": resolve(
    rootDirectory,
    "../../packages/shared/src/runtime-tool-runtime.ts",
  ),
  // esbuild alias 按前缀改写导入路径。所有 shared subpath 必须在通用入口前精确声明，
  // 否则会被错误解析为 `src/index.ts/<subpath>` 并让 Desktop agent/SEA 打包失败。
  "@quin/shared/quin-protocol-v4": resolve(
    rootDirectory,
    "../../packages/shared/src/quin-protocol-v4/index.ts",
  ),
  // ModelSelection schema 改为 shared 单一事实源后新增了本子路径引用。
  // esbuild alias 按前缀改写；若不在通用入口前精确声明，会错误拼到
  // `src/index.ts/model-selection`，导致 Desktop agent 打包失败。
  "@quin/shared/model-selection": resolve(
    rootDirectory,
    "../../packages/shared/src/model-selection.ts",
  ),
  // 共享 Model Schema 新增的子路径不能被通用 alias 拼到 index.ts 后面。
  "@quin/shared/model-config": resolve(rootDirectory, "../../packages/shared/src/model-config.ts"),
  // 价格表的 schema（FR-3.16）：provider 的手动配置白名单也要它，同样必须精确声明。
  "@quin/shared/model-pricing": resolve(
    rootDirectory,
    "../../packages/shared/src/model-pricing.ts",
  ),
  // 图像生成契约与 provider 载荷映射（FR-15.5）：core 的 handler、adapters 的出网客户端与
  // bootstrap 的端口装配共用同一份；漏声明会同样被通用 alias 拼成 `index.ts/image-generation`。
  "@quin/shared/image-generation": resolve(
    rootDirectory,
    "../../packages/shared/src/image-generation.ts",
  ),
  // 视频生成契约与任务状态判定（FR-15.3）：同一批消费方，同样必须精确声明。
  "@quin/shared/video-generation": resolve(
    rootDirectory,
    "../../packages/shared/src/video-generation.ts",
  ),
  // 语音合成契约（FR-14.5/14.7）：同一批消费方，同样必须精确声明。
  "@quin/shared/speech-generation": resolve(
    rootDirectory,
    "../../packages/shared/src/speech-generation.ts",
  ),
  // 工具产物的落盘布局与引用格式（FR-20 的产物清单）：写方（adapters/store）与读方（窗口 Host）
  // 必须共用同一份；漏声明会被通用 alias 拼成 `index.ts/tool-artifacts` 而构建失败。
  "@quin/shared/tool-artifacts": resolve(
    rootDirectory,
    "../../packages/shared/src/tool-artifacts.ts",
  ),
  // 语音转写契约（FR-14.1/14.3）：multipart 拼装与文本解析也在其中。
  "@quin/shared/transcription": resolve(
    rootDirectory,
    "../../packages/shared/src/transcription.ts",
  ),
  // 进程异常边界在 bootstrap 之前使用该轻量契约，不能落入 shared 的通用前缀 alias。
  "@quin/shared/process-diagnostic": resolve(
    rootDirectory,
    "../../packages/shared/src/process-diagnostic.ts",
  ),
  "@quin/shared/config-schema": resolve(
    rootDirectory,
    "../../packages/shared/src/config-schema.ts",
  ),
  "@quin/shared/workspace-hook-discovery": resolve(
    rootDirectory,
    "../../packages/shared/src/workspace-hook-discovery.ts",
  ),
  // review controller 直连 WorkspaceHookMutationError 需要本精确
  // alias（esbuild 前缀改写规则同上，漏声明会在 Desktop agent/SEA 打包失败）。
  "@quin/shared/workspace-hook-mutation": resolve(
    rootDirectory,
    "../../packages/shared/src/workspace-hook-mutation.ts",
  ),
  // verdict 直连 import 需要本精确 alias；漏声明会被通用
  // "@quin/shared" 前缀改写成 `src/index.ts/workspace-hook-review-monotonicity`，
  // Desktop agent/SEA 打包直接失败。
  "@quin/shared/workspace-hook-review-monotonicity": resolve(
    rootDirectory,
    "../../packages/shared/src/workspace-hook-review-monotonicity.ts",
  ),
  // 旧数据一次性导入的核心（PRD 3.8）；漏声明会被通用 "@quin/shared" 前缀改写，
  // Desktop agent/SEA 打包失败。
  "@quin/shared/legacy-import": resolve(
    rootDirectory,
    "../../packages/shared/src/legacy-import/index.ts",
  ),
  // 进化的声明式资产修改管线（PRD FR-18.E）；同样是 subpath，
  // 漏声明会被通用 "@quin/shared" 前缀改写，Desktop agent/SEA 打包失败。
  "@quin/shared/evolution": resolve(rootDirectory, "../../packages/shared/src/evolution/index.ts"),
  // trust store 文件 schema 单源下沉后的新 subpath；漏声明会被通用
  // "@quin/shared" 前缀改写成 `src/index.ts/workspace-hook-trust-store-file`，
  // Desktop agent/SEA 打包失败（同上两类既有规则）。
  "@quin/shared/workspace-hook-trust-store-file": resolve(
    rootDirectory,
    "../../packages/shared/src/workspace-hook-trust-store-file.ts",
  ),
  "@quin/shared/quinEndpoint": resolve(rootDirectory, "../../packages/shared/src/quinEndpoint.ts"),
  "@quin/shared/node": resolve(rootDirectory, "../../packages/shared/src/node.ts"),
  // 记忆巡检 journal 的读写面：为保住浏览器安全的根入口而从 index.ts 摘出成 subpath
  // （它碰 node:fs）。**必须精确声明**——漏了会被通用 "@quin/shared" 前缀改写成
  // `src/index.ts/memory/sweep-journal`，Desktop agent/SEA 打包直接失败。
  "@quin/shared/memory/sweep-journal": resolve(
    rootDirectory,
    "../../packages/shared/src/memory/sweep-journal.ts",
  ),
  // node-repl 的浏览器 broker 契约：同样是为浏览器安全摘出的 subpath，规则同上。
  "@quin/shared/node-repl-browser-broker": resolve(
    rootDirectory,
    "../../packages/shared/src/browser-use/nodeReplBroker.ts",
  ),
  // 称呼与身份（FR-19）的 persona 契约：`@quin/identity` 依赖它，而 subpath 漏声明会被
  // 通用 "@quin/shared" 前缀改写成 `src/index.ts/persona`，Desktop agent/SEA 打包直接失败。
  // 用量预算 / 路由策略 / 成本导出 / 端点模型探测：都是近几轮新增的 subpath，
  // **必须精确声明**——漏了会被通用 "@quin/shared" 前缀改写成 `src/index.ts/<sub>`，
  // Desktop agent / SEA 打包直接失败（本文件里这条坑已注明多次）。
  "@quin/shared/usage-budget": resolve(rootDirectory, "../../packages/shared/src/usage-budget.ts"),
  "@quin/shared/usage-routing": resolve(rootDirectory, "../../packages/shared/src/usage-routing.ts"),
  "@quin/shared/usage-export": resolve(rootDirectory, "../../packages/shared/src/usage-export.ts"),
  "@quin/shared/provider-model-discovery": resolve(
    rootDirectory,
    "../../packages/shared/src/provider-model-discovery.ts",
  ),
  "@quin/shared/persona": resolve(rootDirectory, "../../packages/shared/src/persona.ts"),
  // 插件 UI（MCP Apps）协议子路径：adapters/core/contracts 的 dist 引用它，同样要先于通用入口声明。
  "@quin/shared/mcp-apps": resolve(rootDirectory, "../../packages/shared/src/mcp-apps/index.ts"),
  "@quin/shared/node": resolve(rootDirectory, "../../packages/shared/src/node.ts"),
  // 通用 alias 会把子入口拼到 index.ts 后，发行实现必须独立解析。
  "@quin/shared/request-security": resolve(
    rootDirectory,
    "../../packages/shared/src/request-security-edition/index.ts",
  ),
  // 凭据安全子系统（D10）：services/bootstrap 的 dist 经本 subpath 引用；漏声明会被通用前缀
  // 改写成 `src/index.ts/credential-security`，Desktop agent/SEA 打包直接失败。
  "@quin/shared/credential-security": resolve(
    rootDirectory,
    "../../packages/shared/src/credential-security/module.ts",
  ),
  // workspace hook 摘要迁移：bootstrap dist 引用；同样是漏声明即打包失败的 subpath。
  "@quin/shared/workspace-hook-digest-migration": resolve(
    rootDirectory,
    "../../packages/shared/src/workspace-hook-digest-migration.ts",
  ),
  // Worktree 信任身份（D23）：adapters dist 引用 managed-worktree 子路径；
  // 漏声明会被通用前缀改写成 `src/index.ts/managed-worktree`，Desktop agent 打包直接失败。
  "@quin/shared/managed-worktree": resolve(
    rootDirectory,
    "../../packages/shared/src/managed-worktree/index.ts",
  ),
  // 远程工作区 trust identity 归一（CR-01/CR-02）：adapters 与 bootstrap 的 dist 均引用。
  "@quin/shared/remote-workspace-identity": resolve(
    rootDirectory,
    "../../packages/shared/src/remote-workspace-identity.ts",
  ),
  // gen-ui 模型上下文：core 的 dist 引用该子路径；漏声明会被通用前缀改写成
  // `src/index.ts/gen-ui`，Desktop agent 打包直接失败。
  "@quin/shared/gen-ui": resolve(rootDirectory, "../../packages/shared/src/gen-ui/index.ts"),
  "@quin/shared": resolve(rootDirectory, "../../packages/shared/src/index.ts"),
  "@quin/core": resolve(cliDirectory, "../core/dist/index.js"),
});

export const buildCli = async ({
  cliDirectory = cliRoot,
  rootDirectory = projectRoot,
  minify = false,
  sourcemap = true,
  env = process.env,
  version = readRootPackageVersion({
    root: rootDirectory,
  }),
} = {}) => {
  const cliVersion = await version;
  const outfile = resolve(cliDirectory, "dist/quin.cjs");
  const sourcemapFile = `${outfile}.map`;

  await stageBuiltinProviderConfig({
    root: resolve(rootDirectory, "../.."),
    directory: resolve(cliDirectory, "dist/provider"),
    env,
  });

  await build({
    banner: {
      js: "#!/usr/bin/env node",
    },
    bundle: true,
    define: {
      __CLI_VERSION__: JSON.stringify(cliVersion),
    },
    entryPoints: [resolve(cliDirectory, "src/main.ts")],
    // Ink 7 and yoga-layout use top-level await, so the CJS CLI bundle loads the TUI
    // through Node's native dynamic import path instead of forcing esbuild to lower it.
    // playwright-core 依赖运行时 package assets 与 require.resolve，相比内联 bundle 必须保持外置。
    // managed headless adapter 只在显式 --browser-use=headless 时延迟加载，不影响 app-server/普通 CLI。
    // koffi 会按当前平台动态 require 原生 `.node` 文件；内联会让 esbuild 遍历所有
    // 平台产物并直接报 "No loader is configured for .node"。运行时仍从依赖包加载，
    // SEA 资源由 build-sea 的 native asset 收集阶段单独处理。
    external: resolveBuildExternal(),
    format: "cjs",
    // 桌面 app 集成只内置 quin.cjs，旧 desktop-agent 构建复用 CLI 调试产物，
    // 未压缩且会留下指向未随包复制的 sourcemap。桌面 agent 模式压缩 JS，同时保留
    // 函数/类名，避免依赖 name 的诊断与注册逻辑被 esbuild 标识符压缩影响。
    keepNames: minify,
    legalComments: "none",
    logLevel: "info",
    minify,
    metafile: true,
    plugins: [createZodDedupePlugin({ expectedV4Version: await readZodBuildVersion() })],
    outfile,
    platform: "node",
    sourcemap,
    // target 取所有承载运行时里最低的 Node 版本：桌面用 Electron 内置 Node 24，
    // 远端 SSH 复用已部署的独立 Node v22.16 跑同一份 quin.cjs。降到 node22 保证这份产物
    // 在两端都不会用到目标运行时不支持的语法/特性。
    target: "node22",
    alias: resolveBuildAliases({ cliDirectory, rootDirectory }),
  });

  if (!sourcemap) {
    await rm(sourcemapFile, { force: true });
  }

  await chmod(outfile, executableFileMode);
  // quin.cjs 内联了第三方代码；dist 旁的伴随声明供发行 CLI 与统一分发包（build-quin）复制。
  await stageThirdPartyNotices(resolve(cliDirectory, "dist"), resolve(rootDirectory, "../.."));
};

const entryPath = process.argv[1];
if (entryPath && import.meta.url === pathToFileURL(entryPath).href) {
  await buildCli(resolveBuildOptions(process.argv.slice(2)));
}
