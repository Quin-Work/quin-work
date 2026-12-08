#!/usr/bin/env node

/**
 * 构建预装工具的 Windows 入口 shim。
 *
 * 产物 `quin-preinstalled-entry-shim.exe` 是一个独立的启动器：它读取与自己同名的 `.shim`
 * 配置、设置环境、启动目标、透传退出码。预装工具安装时把它复制成每个入口的 `.exe`
 * （见 `src/preinstalled-tools/entries.ts`），因此这里只需要产出一份。
 *
 * 上游 ZCode 用 CMake + MSVC 编译 shim.c；Quin 沿用仓库已有的 C# 构建链（csc.exe），
 * 与 `build-windows-browser-import-helper.mjs` 同一套约定，不引入 CMake 依赖。
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { arch, platform } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runCommand } from "../../../scripts/spawn-command.mjs";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const desktopRoot = resolve(scriptDir, "..");
const workspaceRoot = resolve(desktopRoot, "../..");
const sourceRoot = resolve(desktopRoot, "native/windows-preinstalled-entry-shim");
const targetArch = (process.env.QUIN_TARGET_ARCH ?? arch()).toLowerCase();
const targetKey = `win32-${targetArch}`;
const outputDir = resolve(desktopRoot, `bundled-tools/${targetKey}/preinstalled-entry-shim`);
const outputPath = resolve(outputDir, "quin-preinstalled-entry-shim.exe");
const generatedAssemblyInfoPath = resolve(outputDir, "PreinstalledEntryShimAssemblyInfo.g.cs");
const appVersion = JSON.parse(readFileSync(resolve(workspaceRoot, "package.json"), "utf8")).version;
const buildCommit = (
  process.env.QUIN_COMMIT ??
  execFileSync("git", ["rev-parse", "--short=8", "HEAD"], {
    cwd: workspaceRoot,
    encoding: "utf8",
  })
).trim();
const cscCandidates = [
  process.env.QUIN_CSC_PATH,
  "C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe",
  "C:/Windows/Microsoft.NET/Framework/v4.0.30319/csc.exe",
].filter(Boolean);
const cscPath = cscCandidates.find((candidate) => existsSync(candidate));

if (platform() !== "win32") {
  console.log("[preinstalled-entry-shim] skip: Windows entry shim is built only on Windows");
  process.exit(0);
}
if (targetArch !== "x64" && targetArch !== "arm64") {
  throw new Error(`Unsupported Windows preinstalled entry shim architecture: ${targetArch}`);
}
// 说明：产物编译为 AnyCPU（见下方 csc 参数），同一份托管程序在 x64 / arm64 上由各自
// JIT 执行。原先对 arm64 强制要求 QUIN_CSC_PATH（Roslyn）——但 .NET Framework 自带的
// csc 本就不支持 /platform:arm64，而 CI 的 Windows runner 只有 Framework csc，
// 那条分支实际从未跑通，只会让 win-arm64 打包直接失败。
if (!cscPath) {
  throw new Error("Windows C# compiler not found; set QUIN_CSC_PATH to a trusted csc.exe");
}

mkdirSync(outputDir, { recursive: true });
rmSync(outputPath, { force: true });
const numericVersion = appVersion.split("-", 1)[0].split(".");
while (numericVersion.length < 4) numericVersion.push("0");
if (
  !/^\d+(?:\.\d+){2}(?:-[0-9A-Za-z.-]+)?$/.test(appVersion) ||
  !/^[0-9A-Za-z.-]+$/.test(buildCommit) ||
  numericVersion.some((part) => !/^\d+$/.test(part))
) {
  throw new Error("Invalid Windows preinstalled entry shim build identity");
}
writeFileSync(
  generatedAssemblyInfoPath,
  [
    "using System.Reflection;",
    `[assembly: AssemblyVersion("${numericVersion.slice(0, 4).join(".")}")]`,
    `[assembly: AssemblyFileVersion("${numericVersion.slice(0, 4).join(".")}")]`,
    `[assembly: AssemblyInformationalVersion("${appVersion}|${buildCommit}")]`,
    "",
  ].join("\n"),
  "utf8",
);
try {
  runCommand(cscPath, [
    "/nologo",
    "/optimize+",
    "/target:exe",
    // AnyCPU：纯托管 + kernel32 P/Invoke，x64 与 arm64 各自 JIT，一份源码覆盖两种架构。
    // 不能按目标架构指定平台——Framework csc 不支持 arm64，CI 也只有 Framework csc。
    "/platform:anycpu",
    "/debug-",
    `/out:${outputPath}`,
    resolve(sourceRoot, "Program.cs"),
    generatedAssemblyInfoPath,
  ]);
} finally {
  rmSync(generatedAssemblyInfoPath, { force: true });
}
console.log(`[preinstalled-entry-shim] built ${outputPath}`);
