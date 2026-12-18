#!/usr/bin/env node
// 编译 macOS 本地 OCR helper（Vision 框架）。非 darwin 或缺少 swiftc 时跳过并提示。
// 产物：packages/desktop/resources/ocr/quin-ocr（universal 二进制）。
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = join(packageRoot, "native", "macos-ocr", "main.swift");
const outputDir = join(packageRoot, "resources", "ocr");
const outputPath = join(outputDir, "quin-ocr");

if (process.platform !== "darwin") {
  console.log("[ocr] 跳过：macOS OCR helper 只在 macOS 上构建");
  process.exit(0);
}
if (!existsSync(sourcePath)) {
  console.error(`[ocr] 源文件缺失：${sourcePath}`);
  process.exit(1);
}
try {
  execFileSync("xcrun", ["--find", "swiftc"], { stdio: "ignore" });
} catch {
  console.warn("[ocr] 未找到 swiftc（需 Xcode Command Line Tools）；跳过后本地 OCR 不可用。");
  process.exit(0);
}
mkdirSync(outputDir, { recursive: true });
const frameworks = ["-framework", "Vision", "-framework", "AppKit"];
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
console.log(`[ocr] built ${outputPath}`);
