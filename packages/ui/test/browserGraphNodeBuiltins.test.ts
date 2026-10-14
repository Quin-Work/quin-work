import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";

import { build } from "esbuild";

/**
 * 浏览器图里**不许加载 Node 内置模块**（一次真实事故的守卫）。
 *
 * 事故经过：把两个用 `node:fs` 的 Node-only 模块挂进了「浏览器也会加载的根入口」——
 * `@quin/shared` 的根 index 与 `@quin/services` 的根 index。渲染层沿
 * `@quin/ui/index → Root → RootShell → CuaPermissionObservationAttachment → @quin/services`
 * 静态加载到 `node:fs/promises`，Vite 抛 "externalized for browser compatibility"，**整个应用的 JS 起不来**：
 * 界面只剩 index.html 的静态启动骨架、日志里一行渲染层输出都没有。
 * 它极难定位——类型检查全绿、服务端全绿、单测全绿，只有真跑起来才看得见。
 *
 * 为什么这条守卫住在 `packages/ui/test/`：桌面包（`packages/desktop`）**没有测试入口**
 * （package.json 里没有 test 脚本），写在那边等于永不执行；而 `pnpm test` 会收 ui 包，
 * 所以三个入口的检查都放在这里跑。
 *
 * 为什么用 esbuild 而不是自己扫 import：**只有打包器知道哪些 import 是运行时的**。
 * 我先写过一版正则扫描，结果把"按名字导出的类型"也算成运行时依赖，误报 21 处；
 * 而 esbuild 按浏览器语义（`platform: "browser"`）解析，报出来的就是浏览器真会加载的。
 */

const repoRoot = resolve(import.meta.dirname, "../../..");
const uiRoot = resolve(repoRoot, "packages/ui");

/** Node 内置模块名（`node:` 前缀与裸名都算）。 */
const NODE_BUILTINS = new Set([
  "assert",
  "buffer",
  "child_process",
  "cluster",
  "console",
  "crypto",
  "dgram",
  "dns",
  "events",
  "fs",
  "http",
  "http2",
  "https",
  "module",
  "net",
  "os",
  "path",
  "perf_hooks",
  "process",
  "querystring",
  "readline",
  "stream",
  "string_decoder",
  "timers",
  "tls",
  "tty",
  "url",
  "util",
  "v8",
  "vm",
  "worker_threads",
  "zlib",
]);

/**
 * 一条用例覆盖三个"浏览器/沙箱侧"入口：UI 库、桌面渲染入口、preload。
 *
 * 为什么三个一起测：它们的破坏方式完全一样（静态加载到 Node 内置模块 → 抛错 → **整个应用起不来**），
 * 而 2026-09-22 那次真实事故就是从这个缺口进来的——`@quin/ui` 的守卫当时还不存在。
 * 渲染入口是真正启动的那一个（UI 库只是它的一环），preload 跑在**沙箱**里、拿到 `fs` 也只有报错，
 * 所以三者都按同一把尺子量。
 */

async function collectNodeBuiltins(
  entry: string,
  alias?: Record<string, string>,
): Promise<string[]> {
  const violations = new Set<string>();
  await build({
    absWorkingDir: uiRoot,
    ...(alias ? { alias } : {}),
    bundle: true,
    entryPoints: [entry],
    external: [],
    format: "esm",
    jsx: "automatic",
    // 资源文件与本次判断无关：空实现即可（我们要看的是模块图里的 Node 内置模块）。
    loader: {
      ".css": "empty",
      ".json": "json",
      ".mp3": "empty",
      ".png": "empty",
      ".svg": "empty",
      ".ttf": "empty",
      ".wav": "empty",
      ".wasm": "empty",
      ".woff": "empty",
      ".woff2": "empty",
    },
    logLevel: "silent",
    platform: "browser",
    plugins: [
      {
        name: "collect-node-builtins",
        setup(builder) {
          builder.onResolve({ filter: /./ }, (args) => {
            // `?url` / `?raw` / `?worker`：Vite 的资源后缀，按外部资源处理。
            if (/\?(url|raw|inline|worker)$/u.test(args.path)) {
              return { external: true, path: args.path };
            }
            // electron 是 preload 唯一合法的外部模块（它由 Electron 注入，不是 Node 内置）。
            if (args.path === "electron") return { external: true, path: args.path };
            const bare = args.path.startsWith("node:") ? args.path.slice(5) : args.path;
            const [head] = bare.split("/");
            if (head && (args.path.startsWith("node:") || NODE_BUILTINS.has(head))) {
              violations.add(`${args.importer.replace(repoRoot, "")} → ${args.path}`);
              return { external: true, path: args.path };
            }
            return null;
          });
        },
      },
    ],
    write: false,
  });
  return [...violations].sort();
}

/**
 * 浏览器图里还**不许用全局 `Buffer`**（第二次真实事故的守卫）。
 *
 * 事故经过（2026-09-22）：房间 id 修好之后，渲染层第一次真正走进 Yjs 收发路径，
 * 立刻抛 `Uncaught ReferenceError: Buffer is not defined`——`packages/collab/src/room.ts`
 * 用 `Buffer.from(...).toString("base64")` 做编解码，而它同时服务浏览器与 Host。
 * 先前的守卫只查"是否 import 了 Node 内置模块"，**查不到全局对象的用法**，
 * 所以这类问题只在真机上第一次走到那条路径时才炸。这里按模块扫一遍成员访问。
 */

/** 全局 Buffer 的成员访问（`Buffer.from` / `Buffer.alloc` / …）：这些在浏览器里必然抛错。 */
const BUFFER_MEMBER_PATTERN =
  /\bBuffer\s*\.\s*(alloc|allocUnsafe|allocUnsafeSlow|byteLength|compare|concat|copyBytesFrom|from|isBuffer)\b/u;

async function collectGlobalBufferUsages(
  entry: string,
  alias?: Record<string, string>,
): Promise<string[]> {
  const violations = new Set<string>();
  await build({
    absWorkingDir: uiRoot,
    ...(alias ? { alias } : {}),
    bundle: true,
    entryPoints: [entry],
    external: [],
    format: "esm",
    jsx: "automatic",
    loader: {
      ".css": "empty",
      ".json": "json",
      ".mp3": "empty",
      ".png": "empty",
      ".svg": "empty",
      ".ttf": "empty",
      ".wav": "empty",
      ".wasm": "empty",
      ".woff": "empty",
      ".woff2": "empty",
    },
    logLevel: "silent",
    platform: "browser",
    plugins: [
      {
        name: "collect-global-buffer",
        setup(builder) {
          // `?url` / `?raw` / `?worker`：Vite 的资源后缀，按外部资源处理（与内置模块那条守卫同规）。
          builder.onResolve({ filter: /./ }, (args) => {
            if (/\?(url|raw|inline|worker)$/u.test(args.path)) {
              return { external: true, path: args.path };
            }
            return null;
          });
          // 只判我们自己的 TS/TSX 源码；带 Vite 资源后缀（`?url` 等）的路径交回给打包器。
          // 注意 filter 是 **Go 正则**（不支持 `u` 标志与 `[cm]?` 这类写法）。
          builder.onLoad({ filter: /\.(ts|tsx)$/ }, async (args) => {
            if (args.path.includes("?")) return undefined;
            const { readFile } = await import("node:fs/promises");
            const contents = await readFile(args.path, "utf8");
            if (BUFFER_MEMBER_PATTERN.test(contents)) {
              violations.add(args.path.replace(repoRoot, ""));
            }
            return { contents, loader: args.path.endsWith("x") ? "tsx" : "ts" };
          });
        },
      },
    ],
    write: false,
  });
  return [...violations].sort();
}

test("浏览器图里不许用全局 Buffer（渲染层没有它）", async () => {
  const violations = await collectGlobalBufferUsages(resolve(uiRoot, "src/index.ts"));
  assert.deepEqual(violations, []);
});

test("UI 库入口：按浏览器语义打包，不会加载任何 Node 内置模块", async () => {
  const violations = await collectNodeBuiltins(resolve(uiRoot, "src/index.ts"), {
    "@": resolve(uiRoot, "src"),
  });
  assert.deepEqual(violations, [], describeViolations("UI 库入口", violations));
});

test("桌面渲染入口：真正启动的那一个，同样不许出现 Node 内置模块", async () => {
  const rendererRoot = resolve(repoRoot, "packages/desktop");
  const violations = await collectNodeBuiltins(resolve(rendererRoot, "src/renderer/src/main.tsx"), {
    "@": resolve(uiRoot, "src"),
  });
  assert.deepEqual(violations, [], describeViolations("桌面渲染入口", violations));
});

test("preload：跑在沙箱里，拿到 Node 内置模块也只有报错（只允许 electron）", async () => {
  const desktopRoot = resolve(repoRoot, "packages/desktop");
  const violations = await collectNodeBuiltins(resolve(desktopRoot, "src/preload/index.ts"), {});
  assert.deepEqual(violations, [], describeViolations("preload", violations));
});

function describeViolations(entryName: string, violations: readonly string[]): string {
  return [
    `${entryName} 的模块图里出现了 Node 内置模块（加载即抛 externalized / module not found，整个应用起不来）：`,
    ...violations,
  ].join("\n");
}
