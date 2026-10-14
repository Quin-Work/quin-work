#!/usr/bin/env node
/**
 * 打 Windows Computer Use Helper 工件（PRD FR-7）。
 *
 * 为什么要有这一步：宿主 fork 的是**产线契约里的 entry 文件**（`package.json` 的
 * `luanCuaRuntime.windows.entry`），而不是源码。helper 的实现住在 `@luan/services`（TypeScript），
 * 而宿主 fork 出来的子进程是**纯 Node**（`ELECTRON_RUN_AS_NODE`，没有 TS loader），
 * 所以必须在构建期把它打成一份 JS。
 *
 * 实现只用 Node 内置模块（net / child_process / fs / path / os），因此不需要 native addon；
 * 契约仍要求一个 addon 文件存在，见 `windows/helper-addon.cjs` 里的说明。
 *
 * 用法：node scripts/build-cua-helper.mjs
 */
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Helper 入口的产线路径（宿主 fork 的就是它）。 */
export const helperEntryPath = path.join(repoRoot, "packages/luan-cua/windows/helper-entry.cjs");

/** 把 `@luan/services` 里的 Helper 打成纯 Node 可跑的 CJS 入口；返回字节与 sha256。 */
export async function buildHelperEntry(outFile = helperEntryPath) {
  await build({
    banner: {
      js: [
        "// 本文件由 scripts/build-cua-helper.mjs 生成——不要手改。",
        "// 它把 @luan/services 里的 Windows Computer Use Helper 打包成纯 Node 可跑的入口。",
      ].join("\n"),
    },
    bundle: true,
    entryPoints: [path.join(repoRoot, "packages/services/src/cua/windowsDevHelperEntry.ts")],
    external: ["electron"],
    format: "cjs",
    logLevel: "warning",
    outfile: outFile,
    platform: "node",
    target: "node20",
  });

  const bytes = await readFile(outFile);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { bytes: bytes.byteLength, outFile, sha256 };
}

/**
 * 只有**直接运行**这个脚本才写盘并打印（`build-cua-runtime.mjs` 会 import 它复用打包逻辑）。
 */
const invokedDirectly =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  const result = await buildHelperEntry();
  console.log(`helper entry: ${path.relative(repoRoot, result.outFile)} (${result.bytes} bytes)`);
  console.log(`sha256: ${result.sha256}`);
  // 产线清单里的哈希要和文件一致；dev 模式不校验哈希，但把它写下来便于打包时直接引用。
  await writeFile(
    path.join(path.dirname(result.outFile), "helper-entry.sha256"),
    `${result.sha256}\n`,
    "utf8",
  );
}
