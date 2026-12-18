#!/usr/bin/env node
// 编译 Windows 截图/滚轮注入 helper（GDI 采集 + SendInput 滚轮）。
// 产物：packages/desktop/resources/capture/quin-capture.exe
// 依赖 .NET 8 SDK；缺少 dotnet 时跳过，滚动截图按平台能力给出可读提示。
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const projectDir = join(packageRoot, "native", "windows-capture");
const outputDir = join(packageRoot, "resources", "capture");

if (process.platform !== "win32") {
  console.log("[capture] 跳过：Windows 截图 helper 只在 Windows 上构建");
  process.exit(0);
}
if (!existsSync(join(projectDir, "quin-capture.csproj"))) {
  console.error("[capture] 缺少项目文件 quin-capture.csproj");
  process.exit(1);
}
try {
  execFileSync("dotnet", ["--version"], { stdio: "ignore" });
} catch {
  console.warn("[capture] 未找到 dotnet SDK；跳过构建，滚动截图将提示不可用。");
  process.exit(0);
}
const publishDir = join(projectDir, "bin", "publish");
try {
  execFileSync(
    "dotnet",
    [
      "publish",
      join(projectDir, "quin-capture.csproj"),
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
  cpSync(join(publishDir, "quin-capture.exe"), join(outputDir, "quin-capture.exe"));
  console.log(`[capture] built ${join(outputDir, "quin-capture.exe")}`);
} catch (error) {
  console.warn("[capture] dotnet publish 失败，截图 helper 未构建：", error?.message ?? error);
}
