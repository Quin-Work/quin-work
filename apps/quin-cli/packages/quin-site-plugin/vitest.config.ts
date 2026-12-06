import { defineConfig } from "vitest/config";

// 用例放在 test/ 下：apps/quin-cli 的 vitest 配置收 `packages/*/test/**/*.test.ts`，
// 从仓里根目录跑也会被收集；包内 `pnpm test` 用这份配置跑同一批文件。
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
  },
});
