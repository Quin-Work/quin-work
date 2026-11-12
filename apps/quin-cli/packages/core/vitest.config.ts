import { defineConfig } from "vitest/config";

/**
 * CLI core 包的测试配置（`npx vitest run --root apps/quin-cli/packages/core`）。
 *
 * 与根 `vitest.config.ts` 对齐时限口径：用 `--root` 启动后根配置不再生效，
 * 超时回落到默认 5s；本包用例会真实拉起子进程与临时工作区，Windows 上调度抖动
 * 会把「慢」误报成 `Test timed out in 5000ms`。
 *
 * `test/` 目录在本包全是 node:test 风格用例（`import test from "node:test"`，
 * 由 `node --test` 运行，见 scripts/run-node-tests.mjs 的分流说明），vitest 只收
 * `tests/`。少了这条，每个 node:test 文件都会被报成 `No test suite found`。
 */
export default defineConfig({
  test: {
    hookTimeout: 30_000,
    testTimeout: 30_000,
    maxWorkers: 4,
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.{idea,git,cache,output,temp}/**",
      "test/**",
    ],
  },
});
