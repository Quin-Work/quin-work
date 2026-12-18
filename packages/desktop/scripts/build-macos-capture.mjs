#!/usr/bin/env node
// 编译 macOS 截图/滚轮注入 helper（CoreGraphics 采集 + CGEvent 滚轮）。
// 产物：packages/desktop/resources/capture/quin-capture（universal 二进制）
// 需要 swiftc；缺失时跳过，滚动截图按平台能力给出可读提示。
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = join(packageRoot, "native", "macos-capture", "main.swift");
const outputDir = join(packageRoot, "resources", "capture");
const outputPath = join(outputDir, "quin-capture");

if (process.platform !== "darwin") {
  console.log("[capture] 跳过：macOS 截图 helper 只在 macOS 上构建");
  process.exit(0);
}
if (!existsSync(sourcePath)) {
  console.error(`[capture] 源文件缺失：${sourcePath}`);
  process.exit(1);
}
try {
  execFileSync("xcrun", ["--find", "swiftc"], { stdio: "ignore" });
} catch {
  console.warn("[capture] 未找到 swiftc；跳过构建，滚动截图将提示不可用。");
  process.exit(0);
}
mkdirSync(outputDir, { recursive: true });
const frameworks = [
  "-framework",
  "CoreGraphics",
  "-framework",
  "Foundation",
  "-framework",
  "ImageIO",
  "-framework",
  "UniformTypeIdentifiers",
];
try {
  execFileSync(
    "xcrun",
    ["swiftc", "-O", "-target", "arm64-apple-macos11", sourcePath, ...frameworks, "-o", `${outputPath}-arm64`],
    { stdio: "inherit" },
  );
  execFileSync(
    "xcrun",
    ["swiftc", "-O", "-target", "x86_64-apple-macos11", sourcePath, ...frameworks, "-o", `${outputPath}-x86_64`],
    { stdio: "inherit" },
  );
  execFileSync("lipo", ["-create", `${outputPath}-arm64`, `${outputPath}-x86_64`, "-output", outputPath], {
    stdio: "inherit",
  });
  console.log(`[capture] built ${outputPath}`);
} catch (error) {
  console.warn("[capture] 构建失败，滚动截图将提示不可用：", error?.message ?? error);
}
