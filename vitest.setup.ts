import { afterEach, vi } from "vitest";
import { existsSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { configure } from "@testing-library/react";

// Bugfix: Testing Library 默认 asyncUtilTimeout 只有 1s。全量 4 worker 并发时，
// Lexical 编辑器挂载、动态 import 与首帧渲染经常超过 1s，表现为「单独跑绿、全量跑红」
// 的假失败（libraryFileViewer 的空 Markdown 用例即此类）。统一放宽异步等待预算；
// 真正失败用例最多多等几秒，不会掩盖断言问题。
configure({ asyncUtilTimeout: 5_000 });

process.env.GIT_CONFIG_COUNT = "2";

// Bugfix: Windows 的 %TEMP% 常带 8.3 短名（C:\Users\AUT-DE~1\...）。libuv 的 fs.watch 在
// 监视短名目录、而事件里的文件名是长名时会直接断言崩溃（src/win/fs-event.c），与用例内容
// 无关却会打断整条 pre-push。测试统一走长路径：产品侧各 watcher 也各自做了 realpath 兜底，
// 但那挡不住第三方 watcher（chokidar 等）。
if (process.platform === "win32") {
  for (const key of ["TEMP", "TMP"]) {
    const value = process.env[key];
    if (!value) continue;
    try {
      process.env[key] = realpathSync.native(value);
    } catch {
      // 路径不可解析时保留原值，不应让 setup 自己失败。
    }
  }
}

// Bugfix: Git Bash 会把 /usr/bin（GNU tar 1.35）注入 PATH 最前，子进程 spawn "tar"
// 解析到 GNU tar 后会把归档参数里的 `C:` 当远程主机（"Cannot connect to C"），
// quin-server-cli 打包/发布与 native-search 归档类测试因此在 Windows 开发机整批失败。
// 真实 Windows 用户 PATH 中 System32 本就靠前、产品环境一直用 bsdtar；这里恢复同样顺序。
if (process.platform === "win32") {
  const system32 = join(process.env.SystemRoot ?? "C:\\Windows", "System32");
  if (existsSync(join(system32, "tar.exe"))) {
    const entries = (process.env.PATH ?? "").split(";");
    const rest = entries.filter((entry) => entry.toLowerCase() !== system32.toLowerCase());
    process.env.PATH = [system32, ...rest].join(";");
  }
}
process.env.GIT_CONFIG_KEY_0 = "core.autocrlf";
process.env.GIT_CONFIG_VALUE_0 = "false";
process.env.GIT_CONFIG_KEY_1 = "core.eol";
process.env.GIT_CONFIG_VALUE_1 = "lf";
process.env.QUIN_TEST_RELEASE_TARGET = process.env.QUIN_TEST_RELEASE_TARGET ?? "darwin";
process.env.QUIN_TEST_RELEASE_ARCH = process.env.QUIN_TEST_RELEASE_ARCH ?? "aarch64";
process.env.QUIN_TEST_CLIENT_CONFIG_PLATFORM = process.env.QUIN_TEST_CLIENT_CONFIG_PLATFORM ?? "darwin-aarch64";
// Bugfix: 桌面端会把自定义 dataBaseDir 通过环境变量注入到 host/git 子进程。
// 很多服务层单测只通过覆盖 HOME 来隔离临时目录；若保留该变量，路径解析会继续优先命中真实 dataBaseDir，
// 从而导致“终端本地跑通过，但应用内 git push 触发 pre-push 时大量用例误写到同一目录”。
// 这里在测试入口统一清理，保证单测默认只受各自显式设置的 HOME / setDataBaseDir 控制。
delete process.env.QUIN_DATA_BASE_DIR;

afterEach(() => {
  delete process.env.QUIN_DATA_BASE_DIR;
});

vi.mock("node:os", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:os")>();

  return {
    ...actual,
    homedir: () => {
      const envHome = process.env.HOME?.trim() || process.env.USERPROFILE?.trim();
      return envHome && envHome.length > 0 ? envHome : actual.homedir();
    },
  };
});
