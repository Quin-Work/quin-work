import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Bugfix: 外部 quin-cli 历史里同时存在 test/ 和 tests/ 目录；合入 apps 后需要同时保留两种约定，避免新增包测试被根 include 规则过滤掉。
    include: [
      "test/**/*.test.ts",
      "tests/**/*.test.ts",
      "packages/*/test/**/*.test.ts",
      "packages/*/tests/**/*.test.ts",
    ],
    // Windows 上真实目录 watcher 叠加临时目录 rm 会打崩 worker；所有用例统一用空 watcher。
    setupFiles: ["./vitest-setup-chokidar-mock.ts"],
    // 与仓根配置同一理由：本子工作区有用例真实拉起 AgentRuntime / 子进程，默认 5s 在负载高的
    // Windows 机器上会被打穿（表现为「Test timed out in 5000ms」而不是断言失败）。
    hookTimeout: 30_000,
    testTimeout: 30_000,
  },
});
