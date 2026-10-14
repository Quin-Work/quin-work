#!/usr/bin/env node
/**
 * 打 **Windows Computer Use 产线 runtime**（PRD FR-7 的产线契约）。
 *
 * 与 `build-cua-helper.mjs` 的分工：那一个产出**入口文件**（dev 路径 fork 的就是它），
 * 这一个产出**可安装的整个 runtime 目录**——入口 + addon 位 + `runtime-manifest.json`，
 * 清单里带两个文件的 sha256。
 *
 * 为什么清单必须由构建期生成而不是手写：宿主在产线模式下**按清单校验哈希**
 * （`windowsCuaDevRuntime.ts` 的 `requireArtifactHash`），手写的哈希过不了几次改动就会失效，
 * 而失效的表现是"Computer Use 起不来"——这类问题在打包机上发现最便宜，在用户机器上最贵。
 *
 * 用法（默认 arch/electron 版本取自当前环境与依赖）：
 *   node scripts/build-cua-runtime.mjs [--out <dir>] [--arch x64|arm64] [--electron-version <v>]
 *
 * 产物布局（与 `windowsCuaDevRuntime.ts` 的 `["tools","cua-helper"]` 段一致）：
 *   <out>/helper-entry.cjs
 *   <out>/helper-addon.cjs
 *   <out>/runtime-manifest.json
 */

import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildHelperEntry, repoRoot } from "./build-cua-helper.mjs";

const PACKAGE_NAME = "@quin/cua";
const RUNTIME_PACKAGE_JSON = "packages/quin-cua/package.json";
const ADDON_SOURCE = "packages/quin-cua/windows/helper-addon.cjs";

function parseArgs(argv) {
  const args = { arch: process.arch, electronVersion: undefined, out: undefined };
  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    if (current === "--out") {
      args.out = argv[index + 1];
      index += 1;
      continue;
    }
    if (current === "--arch") {
      args.arch = argv[index + 1];
      index += 1;
      continue;
    }
    if (current === "--electron-version") {
      args.electronVersion = argv[index + 1];
      index += 1;
    }
  }
  if (args.out === undefined || args.out.trim() === "") {
    throw new Error("必须给 --out <dir>：产线 runtime 要落在一个明确的目录里");
  }
  if (args.arch !== "x64" && args.arch !== "arm64") {
    throw new Error(`--arch 只接受 x64 / arm64，收到：${args.arch}`);
  }
  return args;
}

/** 从装好的 electron 读版本（清单里的版本必须与宿主运行时一致）。 */
async function resolveElectronVersion(explicit) {
  if (explicit !== undefined && explicit.trim() !== "") return explicit.trim();
  const electronPackageJson = path.join(repoRoot, "node_modules/electron/package.json");
  const raw = JSON.parse(await readFile(electronPackageJson, "utf8"));
  const version = typeof raw.version === "string" ? raw.version.trim() : "";
  if (version === "") {
    throw new Error("读不到 electron 版本：请显式传 --electron-version");
  }
  return version;
}

export async function buildCuaRuntime(options) {
  const out = path.resolve(options.out);
  const arch = options.arch ?? process.arch;
  const electronVersion = await resolveElectronVersion(options.electronVersion);
  const runtimePackage = JSON.parse(
    await readFile(path.join(repoRoot, RUNTIME_PACKAGE_JSON), "utf8"),
  );
  const packageVersion = String(runtimePackage.version ?? "");
  if (packageVersion === "") throw new Error("packages/quin-cua 的 package.json 缺少 version");

  await mkdir(out, { recursive: true });
  const entryPath = path.join(out, "helper-entry.cjs");
  const addonPath = path.join(out, "helper-addon.cjs");

  const entry = await buildHelperEntry(entryPath);
  await copyFile(path.join(repoRoot, ADDON_SOURCE), addonPath);

  const addonBytes = await readFile(addonPath);
  const addonHash = createHash("sha256").update(addonBytes).digest("hex");

  const manifest = {
    schemaVersion: 1,
    packageName: PACKAGE_NAME,
    packageVersion,
    platform: "win32",
    arch,
    electronVersion,
    entry: "helper-entry.cjs",
    addon: "helper-addon.cjs",
    sha256: { addon: addonHash, entry: entry.sha256 },
  };
  const manifestPath = path.join(out, "runtime-manifest.json");
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  return { addonPath, entryPath, manifest, manifestPath, out };
}

const invokedDirectly =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === import.meta.filename;

if (invokedDirectly) {
  const result = await buildCuaRuntime(parseArgs(process.argv.slice(2)));
  console.log(`cua runtime: ${path.relative(repoRoot, result.out)}`);
  console.log(`  entry sha256: ${result.manifest.sha256.entry}`);
  console.log(`  addon sha256: ${result.manifest.sha256.addon}`);
  console.log(`  electron: ${result.manifest.electronVersion} arch: ${result.manifest.arch}`);
}
