import { defineConfig } from "vitest/config";

/**
 * CLI adapters 包的测试配置（`npx vitest run --root apps/quin-cli/packages/adapters`）。
 *
 * 两点必须显式写在这里：
 *   ① 与根 `vitest.config.ts` 对齐时限口径。用 `--root` 启动后根配置不再生效，
 *      超时回落到默认 5s；本包的用例会真实拉起子进程、sqlite 与临时工作区，
 *      Windows 上调度抖动就会把「慢」误报成 `Test timed out in 5000ms`。
 *   ② `test/` 目录在本包全是 node:test 风格用例（`import test from "node:test"`，
 *      由 `node --test` 运行，见 scripts/run-node-tests.mjs 的分流说明），vitest
 *      只收 `tests/`。少了这条，每个 node:test 文件都会被报成 `No test suite found`，
 *      把真实失败淹掉。
 *   ③ 本包大量用例真实 spawn Git Bash/Node 子进程并按「子进程落盘」做断言。它们挂在根
 *      `vitest run` 上（pre-push 全量）时会和另外几个 project 抢 CPU，固定 sleep 之类的
 *      等待会被调度打穿（实测 `bash-direct-execution`/`exec` 各挂一条，已改为条件轮询）。
 *      `retry: 1` 只吸收残余的调度抖动——断言不改，真失败仍会暴露。
 *      注意：`maxWorkers` 必须与同 `sequence.groupOrder` 的其它 project 一致，
 *      vitest 会直接拒绝启动（所以不能把这里单独调小）。
 */
export default defineConfig({
  test: {
    hookTimeout: 30_000,
    testTimeout: 30_000,
    maxWorkers: 4,
    retry: 1,
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.{idea,git,cache,output,temp}/**",
      "test/**",
    ],
  },
});
