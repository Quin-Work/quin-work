#!/usr/bin/env node

import process from "node:process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveNativeSearchReleasePlan } from "../../../scripts/native-search-tools-config.mjs";
import { runCommand } from "../../../scripts/spawn-command.mjs";
import { getTargetPlatform } from "./target-platform.mjs";
import { isRealComputerUseProducerInstalled } from "./computer-use-producer.mjs";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const desktopRoot = resolve(scriptDir, "..");
const pnpmCommand = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const target = getTargetPlatform();
const nativeSearchReleasePlan = resolveNativeSearchReleasePlan({
  platform: target.os,
  arch: target.arch,
});
// Windows Chrome 导入入口未启用，默认构建继续编译 helper 会增加 CI 时间和发布签名面。
// 保留显式开关，后续恢复入口时仍可复用既有原生实现和供应链校验。
const shouldPrepareWindowsBrowserImportHelper =
  target.os === "win32" && process.env.QUIN_ENABLE_WINDOWS_BROWSER_IMPORT === "1";
// Windows Computer Use Helper 由真实 producer 提供；开源占位包没有 Helper runtime，跳过准备。
const shouldPrepareWindowsCuaHelper =
  target.os === "win32" && isRealComputerUseProducerInstalled({ desktopPackageRoot: desktopRoot });
// CUA 权限浮窗的吸附数据源。仅 macOS；缺 swiftc 时脚本内部自行降级为跳过（浮窗 fail-open
// 到屏幕底部，仍可用），所以无条件挂在 darwin 上不会让构建变脆。
const shouldPrepareMacosWindowBounds = target.os === "darwin";
// 预装工具的 Windows 入口必须是独立 exe（Python / pdf2image / Node execFile 直接 exec，
// 不经 shell），因此 win32 构建无条件产出；脚本自身在非 Windows 上跳过。
const shouldPrepareWindowsEntryShim = target.os === "win32";
// CLI 进程组的 Job 宿主（C++ / CMake）是**可选**增强：electron-builder 在缺它时只跳过
// 该条 extraResources 映射，运行时退化为 taskkill /T，不阻塞打包。win-x64 的 CI runner
// 没有 MSVC（node-gyp 同样报 "Could not find any Visual Studio"），故 x64 在 CI 不现编、
// 直接用入库的预编译产物；仅本地开发时按需现编（--ensure：产物就绪即跳过）。
// win-arm64 的 windows-11-arm runner 自带 VS C++（ARM64）与 CMake，且仓库没有 arm64 预编译
// 产物（afterPack 的验签器断言需要 quin-update-signature.exe），因此 arm64 在 CI 现场编译。
const shouldBuildWindowsRuntimeHost =
  target.os === "win32" &&
  (process.env.GITHUB_ACTIONS !== "true" || target.arch === "arm64");

// 本机桌面包内置 agent 的 JS bundle（prepare:agent-bundle），运行时由 app 的 Electron Node runtime 执行。
// 远端跨平台原生二进制仍由上面的 prepare:remote-assets 提供。
// native-search 由 prepare-native-search-tools.mjs 统一准备：内网依赖源已配置时下载固定摘要的归档，
// 未配置时解包仓库内置的同名归档，两种情况都不需要额外开关。
const localRuntimeScripts = [
  "prepare:agent-bundle",
  ...(shouldPrepareWindowsCuaHelper ? ["prepare:windows-cua-helper"] : []),
  ...(nativeSearchReleasePlan.enabled ? ["prepare:native-search"] : []),
  ...(shouldPrepareWindowsBrowserImportHelper ? ["prepare:browser-import-helper"] : []),
  ...(shouldPrepareWindowsEntryShim ? ["prepare:preinstalled-entry-shim"] : []),
  // 安装器进程 helper：C# / AnyCPU（build-windows-installer-helper.mjs），CI 与本地都能编，
  // x64/arm64 共用一份源码；afterPack 会校验它的存在，缺失即整包失败。
  ...(target.os === "win32" ? ["prepare:installer-helper"] : []),
  // Job 宿主（C++ / CMake）：x64 只用预编译入库产物（CI x64 runner 无 MSVC）；
  // win-arm64 在 CI 现场编译（runner 自带 VS ARM64 工具链），缺它不阻塞打包
  // （electron-builder 会跳过该条映射、运行时退化为 taskkill /T）。
  ...(shouldBuildWindowsRuntimeHost ? ["prepare:windows-runtime-host"] : []),
  ...(shouldPrepareMacosWindowBounds ? ["prepare:macos-window-bounds"] : []),
  // 本地离线 OCR helper：可选增强，缺工具链时脚本自行跳过（运行时回退可读提示/远程 OCR）。
  ...(target.os === "darwin" ? ["prepare:macos-ocr"] : []),
  ...(target.os === "win32" ? ["prepare:windows-ocr"] : []),
  // 平台键盘钩子（长按听写 down/up）；缺失时主进程自动回退 globalShortcut。
  ...(target.os === "darwin"
    ? ["prepare:macos-keyboard-hook"]
    : target.os === "win32"
      ? ["prepare:windows-keyboard-hook"]
      : ["prepare:linux-keyboard-hook"]),
  // 平台采集/滚轮注入 helper（滚动截图）；缺失或 Wayland 下滚动截图给出可读提示。
  ...(target.os === "darwin"
    ? ["prepare:macos-capture"]
    : target.os === "win32"
      ? ["prepare:windows-capture"]
      : ["prepare:linux-capture"]),
];

function runTimedPnpmScript(scriptName) {
  const startMs = Date.now();
  console.log(`[ci][timer] prepare-runtime-assets:${scriptName} start`);
  try {
    runCommand(pnpmCommand, [scriptName], {
      cwd: desktopRoot,
      env: process.env,
    });
  } finally {
    console.log(
      `[ci][timer] prepare-runtime-assets:${scriptName} end duration_ms=${Date.now() - startMs}`,
    );
  }
}

const shouldSkipRemoteAssets = process.env.QUIN_SKIP_REMOTE_ASSETS === "1";

if (!shouldSkipRemoteAssets) {
  runTimedPnpmScript("prepare:remote-assets");
} else {
  // Windows build job 的桌面安装包不依赖 mock-cdn remote 资产。
  // 之前这里无条件执行 prepare:remote-assets，会在同一个 job 里串行下载/打包跨平台资源，
  // 导致 CI 时间被白白拉长并逼近 1 小时上限。增加显式开关，只在需要时才准备 remote 资产。
  console.log("[prepare:runtime-assets] skip prepare:remote-assets (QUIN_SKIP_REMOTE_ASSETS=1)");
}

for (const scriptName of localRuntimeScripts) {
  runTimedPnpmScript(scriptName);
}
