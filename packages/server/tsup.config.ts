import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig } from "tsup";
// tsup 配置自身会被打包，构建工具需保留原始文件位置，不能被内联后重定位。
const { loadBuiltinProviderConfig } = await import(
  pathToFileURL(resolve(import.meta.dirname, "../../scripts/builtin-provider-config.mjs")).href
);
const { stageThirdPartyNotices } = await import(
  pathToFileURL(resolve(import.meta.dirname, "../../scripts/third-party-notices.mjs")).href
);

// tsup config 可能从不同 cwd 加载，基于配置文件自身目录解析仓库根 package.json。
const rootPackageJsonPath = resolve(import.meta.dirname, "../../package.json");
const { version } = JSON.parse(readFileSync(rootPackageJsonPath, "utf-8"));

const { environment: quinEnv, content: quinBuiltinProviderConfigJson } =
  await loadBuiltinProviderConfig();

export const SERVER_HTTP_DEFINES = {
  __QUIN_VERSION__: JSON.stringify(version),
  __QUIN_ENV__: JSON.stringify(quinEnv),
  __QUIN_BUILTIN_PROVIDER_CONFIG_JSON__: JSON.stringify(quinBuiltinProviderConfigJson),
};

function createSharedDefines() {
  return SERVER_HTTP_DEFINES;
}

export const SERVER_HTTP_EXTERNAL_DEPENDENCIES = [
  "ssh2",
  "node-pty",
  "undici",
  "axios",
  "form-data",
  "combined-stream",
  "proxy-from-env",
  "follow-redirects",
  "yazl",
  // Bugfix: node-forge 内部用动态 require("crypto")，内联进 server ESM bundle 后 Node 会报
  // Dynamic require of "crypto" is not supported；这里和 desktop main/host 构建保持同一外置策略。
  "node-forge",
  "yaml",
  // services 的反馈日志压缩链路引入 CJS 包 yazl，被内联进 ESM bundle 后
  // 运行时命中 require("fs") 动态 require，entry-http 启动即崩；保留外部依赖交给 Node 原生加载。
  "yazl",
  // Bugfix: node-forge（appCaCert 自签 CA 链路）内部动态 require("crypto")，
  // 与 desktop tsup.config 的处理一致，必须外置交给 Node 原生加载。
  "node-forge",
  // 修复：云内容 ZIP 解包链路（services/cloud-content）引入 CJS 包 yauzl，内联进 ESM bundle 后
  // entry-http.js 加载即报 Dynamic require of "fs" is not supported；与 desktop 相同，外置交给 Node 原生加载。
  "yauzl",
  // 原生模块：@napi-rs/keyring 的 index.js 逐个 require('./keyring.<platform>.node')，
  // 内联会让 esbuild 解析全部平台分支，干净环境只有当前平台的 .node，构建直接失败。
  // 外置后由运行时动态 import；不可用时 shared 回退到 env/私有文件密钥。
  "@napi-rs/keyring",
];

export default defineConfig({
  // HTTP server 产物外置并内联第三方代码，dist 旁必须附带完整声明（Web/统一分发包直接复制 dist）。
  onSuccess: async () => {
    await stageThirdPartyNotices(resolve(import.meta.dirname, "dist"));
  },
  entry: { "entry-http": "src/entry-http.ts" },
  outDir: "dist",
  format: "esm",
  platform: "node",
  target: "node22",
  // workspace 包的 exports 指向 .ts 源码，node 运行时无法直接加载，需要 bundle 进来
  noExternal: [
    "@quin/shared",
    "@quin/rpc",
    "@quin/services",
    "@quin/services/node",
    "@quin/client",
    // 漏掉它会让构建通过、启动即崩：collab 包（/ws/collab 的路由与房间注册表在这里）的
    // exports 指向 .ts 源码，外置后 Node 去加载 `packages/collab/src/index.ts`，
    // 而它 import 的 `./client.js` 在源码目录里并不存在 → ERR_MODULE_NOT_FOUND。
    // 与桌面端那次 noExternal 漏项是同一类问题（见 IMPLEMENTATION-STATUS 四·补一百四十九）。
    "@quin/collab",
  ],
  // ssh2 / node-pty 含 .node native addon，不能被 esbuild 处理。
  // undici / axios 这类 CJS 依赖被内联进 ESM bundle 后，运行时会走到
  // require("assert") / require("util") / require("url") 等动态 require，Node 的 ESM wrapper 下会直接报 Dynamic require not supported。
  // HTTP server 场景保留为外部依赖，交给 Node 原生加载；remote 单文件 bundle 仍由 build-remote.ts 负责内联。
  external: SERVER_HTTP_EXTERNAL_DEPENDENCIES,
  // 原因：tsup 默认 removeNodeProtocol=true，会把 `node:sqlite` 改写成 `sqlite`；
  // 而 `sqlite` 并不是真实依赖（Node 只提供 `node:sqlite`），产物启动即 ERR_MODULE_NOT_FOUND
  // ——手机配对服务因此起不来、二维码空白。
  //
  // 注意：这里曾被写成 `nodeProtocol: "preserve"`，那是 tsup 早期版本的键名；8.x 已改名为
  // `removeNodeProtocol`（布尔），旧键被静默忽略、tsup 继续按默认值剥离前缀，
  // 于是「修好了」的注释与真实行为相反。改动此键前后务必 grep 产物里的 `from "node:`。
  removeNodeProtocol: false,
  define: createSharedDefines(),
  // esbuild 不认识 tsconfig.json 里的 es2025，用专门的 tsconfig.build.json 消除 warning
  tsconfig: "tsconfig.build.json",
});
