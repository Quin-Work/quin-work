import { defineConfig } from "vitest/config";

/**
 * CLI contracts 包的测试配置（`npx vitest run --root apps/quin-cli/packages/contracts`）。
 *
 * 与根 `vitest.config.ts` 对齐时限口径：用 `--root` 启动后根配置不再生效，
 * 超时回落到默认 5s。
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
