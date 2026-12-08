#!/usr/bin/env node

/**
 * 构建安装器进程 helper（`quin-installer-process-helper.exe`）。
 *
 * 上游 ZCode 用 CMake + MSVC 编译同名 C++ 工具；但 CI 的 Windows runner **没有
 * MSVC/CMake**（同一份日志里 node-gyp 也报 "Could not find any Visual Studio"），
 * 现编必然失败。这里改用仓库既有的 C# 构建链（csc.exe，见
 * build-windows-preinstalled-entry-shim.mjs），并编译为 **AnyCPU**：
 * 纯托管 + kernel32 P/Invoke，x64 与 arm64 各自 JIT，一份源码覆盖两种架构。
 *
 * 产物：packages/desktop/bundled-tools/win32-<arch>/runtime-host/quin-installer-process-helper.exe
 * electron-builder 的 afterPack 会校验它存在并生成按架构的 NSIS define。
 */
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { arch, platform } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runCommand } from "../../../scripts/spawn-command.mjs";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const desktopRoot = resolve(scriptDir, "..");
const sourceRoot = resolve(desktopRoot, "native/windows-installer-process-helper");

const archArg = process.argv.slice(2).find((arg) => arg.startsWith("--arch="));
const targetArch = (archArg ? archArg.slice("--arch=".length) : process.env.QUIN_TARGET_ARCH ?? arch())
  .toLowerCase();

if (platform() !== "win32") {
  console.log("[installer-process-helper] skip: built only on Windows");
  process.exit(0);
}

if (targetArch !== "x64" && targetArch !== "arm64") {
  throw new Error(`Unsupported installer process helper architecture: ${targetArch}`);
}

const outputDir = resolve(desktopRoot, `bundled-tools/win32-${targetArch}/runtime-host`);
const outputPath = resolve(outputDir, "quin-installer-process-helper.exe");

const cscCandidates = [
  process.env.QUIN_CSC_PATH,
  "C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe",
  "C:/Windows/Microsoft.NET/Framework/v4.0.30319/csc.exe",
].filter(Boolean);
const cscPath = cscCandidates.find((candidate) => existsSync(candidate));
if (!cscPath) {
  throw new Error("Windows C# compiler not found; set QUIN_CSC_PATH to a trusted csc.exe");
}

mkdirSync(outputDir, { recursive: true });
rmSync(outputPath, { force: true });

runCommand(cscPath, [
  "/nologo",
  "/optimize+",
  "/target:exe",
  // AnyCPU：托管程序在 x64/arm64 上由各自 JIT 执行。.NET Framework 的 csc 不支持
  // /platform:arm64（那是 .NET SDK 的 Roslyn），这也是必须用 anycpu 的原因。
  "/platform:anycpu",
  "/debug-",
  `/out:${outputPath}`,
  resolve(sourceRoot, "Program.cs"),
]);

if (!existsSync(outputPath)) {
  throw new Error(`[installer-process-helper] build produced no output: ${outputPath}`);
}
console.log(`[installer-process-helper] built ${outputPath} (anycpu, target=${targetArch})`);
