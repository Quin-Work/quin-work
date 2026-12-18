#!/usr/bin/env node
// 编译 Linux X11 截图/滚轮注入 helper（XGetImage + XTest）。
// 产物：packages/desktop/resources/capture/quin-capture
// 需要 libX11 / libXtst 开发头与 C 编译器；缺失时跳过，Wayland 下滚动截图提示不可用。
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = join(packageRoot, "native", "linux-capture", "main.c");
const outputDir = join(packageRoot, "resources", "capture");
const outputPath = join(outputDir, "quin-capture");

if (process.platform !== "linux") {
  console.log("[capture] 跳过：Linux 截图 helper 只在 Linux 上构建");
  process.exit(0);
}
if (!existsSync(sourcePath)) {
  console.error(`[capture] 源文件缺失：${sourcePath}`);
  process.exit(1);
}
const compiler = process.env.CC || "cc";
try {
  execFileSync(compiler, ["--version"], { stdio: "ignore" });
} catch {
  console.warn("[capture] 未找到 C 编译器；跳过构建，滚动截图将提示不可用。");
  process.exit(0);
}
mkdirSync(outputDir, { recursive: true });
try {
  execFileSync(compiler, ["-O2", "-o", outputPath, sourcePath, "-lX11", "-lXtst"], {
    stdio: "inherit",
  });
  chmodSync(outputPath, 0o755);
  console.log(`[capture] built ${outputPath}`);
} catch (error) {
  console.warn("[capture] 构建失败（可能缺少 libX11/libXtst 开发头），滚动截图将提示不可用：", error?.message ?? error);
}
