import { defineConfig } from "tsup";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// tsup 配置自身会被打包，构建工具需保留原始文件位置，不能被内联后重定位。
const { loadBuiltinProviderConfig } = await import(
  pathToFileURL(resolve(import.meta.dirname, "../../scripts/builtin-provider-config.mjs")).href
);

const { content: quinBuiltinProviderConfigJson } = await loadBuiltinProviderConfig();

export const SERVER_CLI_DEFINES = {
  __QUIN_BUILTIN_PROVIDER_CONFIG_JSON__: JSON.stringify(quinBuiltinProviderConfigJson),
};

export default defineConfig({
  entry: {
    "server-cli": "src/main.ts",
    "server-core": "src/server-core/entry.ts",
  },
  outDir: "dist",
  format: ["esm"],
  platform: "node",
  target: "node22",
  sourcemap: true,
  splitting: false,
  // 自包含打包时 CJS 依赖（yaml 等）内部仍会 `require("process")` 这类内置模块。
  // ESM 输出里没有 require，需要 tsup 注入 createRequire 版 shim——否则运行期
  // 抛 `Dynamic require of "process" is not supported`，而且只在真正 import 到那一步才炸。
  shims: true,
  banner: {
    // `const require = createRequire(...)` 是**必需**的，不是顺手加的：自包含打包会把 CJS 依赖
    // （yaml/node-forge 等）内联进来，它们内部 `require("process")` 会被 esbuild 改写成
    // `__require(...)`，而 `__require` 只有在这里定义了真的 `require` 时才会用它——否则
    // 运行期抛 `Dynamic require of "process" is not supported`（tsup 的 `shims` 会被自定义
    // banner 覆盖掉，所以必须自己写全）。
    js: 'import { createRequire as __quinCreateRequire } from "node:module"; import { fileURLToPath as __quinFileURLToPath } from "node:url"; import { dirname as __quinDirname } from "node:path"; const __filename = __quinFileURLToPath(import.meta.url); const __dirname = __quinDirname(__filename); const require = __quinCreateRequire(import.meta.url);',
  },
  // 自包含打包（FR-4.11）：容器镜像里只放 Node + dist/*.js，不搬 node_modules。
  // 因此把**纯 JS** 依赖全部内联；只留真正带原生绑定的（node-pty 及其平台包）为 external。
  // 这条边界是「镜像里有没有 node_modules」的唯一决定因素，改动前先看 dist 顶部的 import。
  noExternal: [
    "@quin/shared",
    "@quin/rpc",
    "@quin/services",
    "@hono/node-server",
    "@hono/node-ws",
    "hono",
    "ws",
    "zod",
    "yauzl",
    "yaml",
    "node-forge",
    "undici",
    "bufferutil",
    "utf-8-validate",
  ],
  define: SERVER_CLI_DEFINES,
  external: [
    "node-pty",
    "ssh2",
    "@lydell/node-pty-darwin-arm64",
    "@lydell/node-pty-darwin-x64",
    "@lydell/node-pty-linux-arm64",
    "@lydell/node-pty-linux-x64",
    // 原生模块：index.js 里逐个 require('./keyring.<platform>.node')，内联时 esbuild 会把
    // 所有平台分支都当真实模块解析，干净环境只有当前平台的 .node，构建直接失败。
    // 保持外部后由运行时动态 import；容器里没有它时 shared 会回退到 env/私有文件密钥。
    "@napi-rs/keyring",
  ],
});
