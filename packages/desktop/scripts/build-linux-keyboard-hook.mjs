#!/usr/bin/env node
// 编译 Linux X11 键盘钩子 helper（XGrabKey，down/up 两相 + 吞键）。
// 产物：packages/desktop/resources/keyboard-hook/quin-keyboard-hook
// 需要 libX11 开发头与 C 编译器；缺失时跳过，主进程回退 globalShortcut。
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = join(packageRoot, "native", "linux-keyboard-hook", "main.c");
const outputDir = join(packageRoot, "resources", "keyboard-hook");
const outputPath = join(outputDir, "quin-keyboard-hook");

if (process.platform !== "linux") {
  console.log("[keyboard-hook] 跳过：Linux 键盘钩子只在 Linux 上构建");
  process.exit(0);
}
if (!existsSync(sourcePath)) {
  console.error(`[keyboard-hook] 源文件缺失：${sourcePath}`);
  process.exit(1);
}
const compiler = process.env.CC || "cc";
try {
  execFileSync(compiler, ["--version"], { stdio: "ignore" });
} catch {
  console.warn("[keyboard-hook] 未找到 C 编译器；跳过构建，热键将回退 globalShortcut。");
  process.exit(0);
}
mkdirSync(outputDir, { recursive: true });
try {
  execFileSync(compiler, ["-O2", "-o", outputPath, sourcePath, "-lX11"], { stdio: "inherit" });
  chmodSync(outputPath, 0o755);
  console.log(`[keyboard-hook] built ${outputPath}`);
} catch (error) {
  console.warn("[keyboard-hook] 构建失败（可能缺少 libX11 开发头），热键将回退 globalShortcut：", error?.message ?? error);
}
