#!/usr/bin/env node
// 编译 Windows 本地 OCR helper（Windows.Media.Ocr）。
// 产物：packages/desktop/resources/ocr/quin-ocr.exe
// 依赖 .NET 8 SDK；缺少 dotnet 时跳过并提示，运行时本地 OCR 将给出可读不可用提示。
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, cpSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const projectDir = join(packageRoot, "native", "windows-ocr");
const outputDir = join(packageRoot, "resources", "ocr");

if (process.platform !== "win32") {
  console.log("[ocr] 跳过：Windows OCR helper 只在 Windows 上构建");
  process.exit(0);
}
if (!existsSync(join(projectDir, "quin-ocr.csproj"))) {
  console.error("[ocr] 缺少项目文件 quin-ocr.csproj");
  process.exit(1);
}
try {
  execFileSync("dotnet", ["--version"], { stdio: "ignore" });
} catch {
  console.warn("[ocr] 未找到 dotnet SDK；跳过后本地 OCR 不可用。");
  process.exit(0);
}
const publishDir = join(projectDir, "bin", "publish");
try {
  execFileSync(
    "dotnet",
    [
      "publish",
      join(projectDir, "quin-ocr.csproj"),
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
  cpSync(join(publishDir, "quin-ocr.exe"), join(outputDir, "quin-ocr.exe"));
  console.log(`[ocr] built ${join(outputDir, "quin-ocr.exe")}`);
} catch (error) {
  console.warn("[ocr] dotnet publish 失败，本地 OCR helper 未构建：", error?.message ?? error);
}
