#!/usr/bin/env node
// 编译 macOS 键盘钩子 helper（CGEventTap，down/up 两相 + 吞键）。
// 产物：packages/desktop/resources/keyboard-hook/quin-keyboard-hook（universal 二进制）
// 需要「辅助功能」授权；未构建时主进程回退 Electron globalShortcut（单击触发）。
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = join(packageRoot, "native", "macos-keyboard-hook", "main.swift");
const outputDir = join(packageRoot, "resources", "keyboard-hook");
const outputPath = join(outputDir, "quin-keyboard-hook");

if (process.platform !== "darwin") {
  console.log("[keyboard-hook] 跳过：macOS 键盘钩子只在 macOS 上构建");
  process.exit(0);
}
if (!existsSync(sourcePath)) {
  console.error(`[keyboard-hook] 源文件缺失：${sourcePath}`);
  process.exit(1);
}
try {
  execFileSync("xcrun", ["--find", "swiftc"], { stdio: "ignore" });
} catch {
  console.warn("[keyboard-hook] 未找到 swiftc；跳过构建，热键将回退 globalShortcut。");
  process.exit(0);
}
mkdirSync(outputDir, { recursive: true });
const frameworks = ["-framework", "CoreGraphics", "-framework", "Foundation"];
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
  console.log(`[keyboard-hook] built ${outputPath}`);
} catch (error) {
  console.warn("[keyboard-hook] 构建失败，热键将回退 globalShortcut：", error?.message ?? error);
}
