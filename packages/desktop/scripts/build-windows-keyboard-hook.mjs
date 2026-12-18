#!/usr/bin/env node
// 编译 Windows 键盘钩子 helper（WH_KEYBOARD_LL，down/up 两相 + 吞键）。
// 产物：packages/desktop/resources/keyboard-hook/quin-keyboard-hook.exe
// 依赖 .NET 8 SDK；缺少 dotnet 时跳过，主进程回退 globalShortcut。
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const projectDir = join(packageRoot, "native", "windows-keyboard-hook");
const outputDir = join(packageRoot, "resources", "keyboard-hook");

if (process.platform !== "win32") {
  console.log("[keyboard-hook] 跳过：Windows 键盘钩子只在 Windows 上构建");
  process.exit(0);
}
if (!existsSync(join(projectDir, "quin-keyboard-hook.csproj"))) {
  console.error("[keyboard-hook] 缺少项目文件 quin-keyboard-hook.csproj");
  process.exit(1);
}
try {
  execFileSync("dotnet", ["--version"], { stdio: "ignore" });
} catch {
  console.warn("[keyboard-hook] 未找到 dotnet SDK；跳过构建，热键将回退 globalShortcut。");
  process.exit(0);
}
const publishDir = join(projectDir, "bin", "publish");
try {
  execFileSync(
    "dotnet",
    [
      "publish",
      join(projectDir, "quin-keyboard-hook.csproj"),
      "-c",
      "Release",
      "-r",
      "win-x64",
      "--self-contained",
      "true",
      "-p:PublishSingleFile=true",
      "-o",
      publishDir,
    ],
    { stdio: "inherit" },
  );
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(publishDir, "quin-keyboard-hook.exe"), join(outputDir, "quin-keyboard-hook.exe"));
  console.log(`[keyboard-hook] built ${join(outputDir, "quin-keyboard-hook.exe")}`);
} catch (error) {
  console.warn("[keyboard-hook] dotnet publish 失败，键盘钩子 helper 未构建：", error?.message ?? error);
}
