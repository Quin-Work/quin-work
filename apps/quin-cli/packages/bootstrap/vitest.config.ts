import { defineConfig } from "vitest/config";

/**
 * CLI bootstrap 包的测试配置。
 *
 * 根 `vitest.config.ts` 的 `unit` 项目只收集 `packages/*`，本包的用例一直是
 * `npx vitest run --root apps/quin-cli/packages/bootstrap tests/...` 手动跑的；一旦
 * 用 `--root` 启动，根配置不再生效，超时回落到默认 5s。这些用例会真实拉起 sqlite、
 * 子进程与临时工作区，Windows 上文件锁与调度抖动就会把「慢」误报成
 * `Test timed out in 5000ms`，与断言内容无关。
 *
 * 这里只对齐根配置的时限口径，不改变收集范围。
 */
export default defineConfig({
  test: {
    hookTimeout: 30_000,
    testTimeout: 30_000,
    // 用 --root 启动时根配置失效，setup 要单独指一遍（Windows 真实 watcher 会打崩 worker）。
    setupFiles: ["../../vitest-setup-chokidar-mock.ts"],
  },
});
