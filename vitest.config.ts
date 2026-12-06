import { readdirSync, readFileSync, realpathSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { defineConfig } from "vitest/config";

const NODE_TEST_IMPORT = /from\s+["']node:test["']/u;
const VITEST_IMPORT = /from\s+["']vitest["']/u;

/**
 * 与 `scripts/run-node-tests.mjs` 对称的那一半分流。
 *
 * 合并上游后，同一个 `test/` 目录里混着两套 harness：那份脚本把「不 import vitest」的
 * 文件交给 `node --test`（由各包的 `pnpm test` 触发），这里把「import node:test 且不
 * import vitest」的文件从 vitest 的收集范围里摘掉。缺了这一半，vitest 会捞到 node:test
 * 用例并逐个文件报 `No test suite found`——既不是失败也不是通过，只是把结果搅浑。
 */
function collectNodeTestStyleFiles(dir: string, out: string[] = []): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === "e2e") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectNodeTestStyleFiles(full, out);
      continue;
    }
    if (!entry.name.endsWith(".test.ts")) continue;
    try {
      const source = readFileSync(full, "utf8");
      if (NODE_TEST_IMPORT.test(source) && !VITEST_IMPORT.test(source)) {
        out.push(relative(__dirname, full).replaceAll("\\", "/"));
      }
    } catch {
      // 读不到就不排除：宁可让 vitest 把它报出来，也不要静默漏跑一个文件。
    }
  }
  return out;
}

const nodeTestStyleTests = collectNodeTestStyleFiles(resolve(__dirname, "packages"));

/**
 * 修复原因：Windows 上 `TEMP`/`TMP` 可能是 8.3 短名（如 `C:\Users\AUT-DE~1\…`）。
 * libuv 以短名注册 `fs.watch`、事件回调却给长名，`src\win\fs-event.c:72` 的
 * `!_wcsnicmp(filename, dir, dirlen)` 直接 assert abort，整个 vitest worker 随之
 * 「exited unexpectedly」——用例本身全绿，退出码却是 1。把临时目录规范成长名，
 * watch 注册与事件路径才是同一形态。
 */
function resolveLongTempDir(): string | undefined {
  if (process.platform !== "win32") return undefined;
  const raw = process.env.TEMP ?? process.env.TMP;
  if (!raw) return undefined;
  try {
    // 必须用 native：Windows 上 JS 版 realpath 不展开短名。
    return realpathSync.native(raw);
  } catch {
    return undefined;
  }
}

const longTempDir = resolveLongTempDir();

const processLifecycleTests = [
  "packages/services/test/processTreeTerminator.test.ts",
  "packages/services/test/quinAgentService.test.ts",
  "packages/services/test/quinAgentService.v4.test.ts",
  "packages/services/test/quinAgentProcessManager.test.ts",
  "packages/services/test/quinStdioTransport.test.ts",
];
const forkIsolatedTests = [
  ...processLifecycleTests,
  // electron-builder 下载 NSIS 时把进程 stdio 传给子进程，不能使用 threads 的虚拟 stdio。
  "packages/desktop/test/windowsInstallerCompile.test.ts",
  "packages/desktop/test/cdnPreloadScript.test.ts",
  "packages/desktop/test/desktopRuntimeEnv.test.ts",
  "packages/desktop/test/e2eDesktopBuildCache.test.ts",
  "packages/desktop/test/e2eSummarySpecCoverage.test.ts",
  "packages/desktop/test/migrateStableFeedScript.test.ts",
  "packages/desktop/test/pluginE2EAdmissionScripts.test.ts",
  "packages/desktop/test/uploadOssScript.test.ts",
  // 全量并发时真实心跳与嵌套构建会被调度延迟打穿；单独运行均通过，沿用串行组保留原时限。
  "packages/desktop/test/webRemoteControlTransport.test.ts",
  "packages/provider-node/test/builtin-provider-build.test.ts",
  "packages/provider-node/test/builtin-provider-test-config-sync.test.ts",
  "packages/server/test/remoteDeploy.test.ts",
  // Bugfix: 该集成测试会启动数百个真实 Git 子进程；放在普通 threads 并发组会让
  // macOS 进程启动队列饥饿，表现为 git init 长时间停在 dyld_start。
  "packages/services/test/gitService.test.ts",
  // Bugfix: checkpoint 集成测试同样会连续创建真实 Git 仓库；related 全量并发时会因
  // 子进程与磁盘调度饥饿超过 30 秒，隔离串行后保持聚焦运行时的真实耗时口径。
  "packages/services/test/gitCheckpointService.test.ts",
  "packages/services/test/mcpSyncService.test.ts",
  "packages/services/test/providerRuntimeResolver.test.ts",
  "packages/services/test/runtimeToolResolver.test.ts",
  // 该集成测试会真实启动 tsx、Supervisor 与多代 Core；放在普通 threads 中时，
  // 并行 worker 的进程启动压力会让 15 秒 ready barrier 偶发超时。
  "packages/quin-server-cli/test/runtimeUpdateIntegration.test.ts",
  // Bugfix: pdfjs-dist legacy build 在 threads worker 内偶发原生崩溃（0xC0000005，
  // 测试自身通过、worker 收尾时崩，会把整场全量跑拦腰截断）。隔离到 fork 池后崩溃
  // 波及面收敛到本文件，其余测试结果可完整收集；崩溃根因见
  // docs/windows-test-compatibility.md。
  "packages/ui/test/pdfJsCMapSupport.test.ts",
  // Bugfix：这两个文件在 16000+ 用例的全量并发里会被调度饥饿打穿 30s（单独运行
  // 分别约 13s / 0.5s）。它们分别要构建 Electron 字节码与等待事件代理，串行 fork
  // 下保持原时限，避免把真实回归淹没在偶发超时里。
  "packages/desktop/test/desktopAgentBytecode.test.ts",
  "packages/rpc/test/proxy-channel.test.ts",
];

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "packages/ui/src"),
      "@desktop": resolve(__dirname, "packages/desktop/src"),
      "@web": resolve(__dirname, "packages/web/src"),
    },
  },
  test: {
    setupFiles: ["./vitest.setup.ts"],
    // 见 resolveLongTempDir：worker 的临时目录必须与 fs.watch 的事件路径同为长名，
    // 否则 8.3 短名会打穿 libuv 断言、把 worker 进程直接 abort 掉。
    ...(longTempDir ? { env: { TEMP: longTempDir, TMP: longTempDir } } : {}),
    // 修复原因：全量 run 的 stdout 会把**通过**测试里的 console 输出一并转发——services 层
    // 用 createServiceLogger 的用例在绿态下也要刷几千行多行日志，全量输出因此膨胀到
    // ~3.3MB，超过 CI/工作流门禁对单条命令 256KB 的 stdout 上限，导致门禁整条命令被判
    // 「无法执行」而非测试失败。passed-only 只隐藏通过测试的 console，失败用例的日志与
    // 断言 diff 原样保留（诊断能力不降级）；全绿时输出收敛到 ~140KB。
    silent: "passed-only",
    // 修复原因：全量单测并发跑 Git、zip、Electron 模块导入时，默认 5s 超时在低配或高负载机器上
    // 容易被提前打穿（spawn git 子进程、模块 import 变慢 → flaky 超时）；中断后的文件句柄清理在
    // Windows 上还会触发 EPERM/ENOTEMPTY。此前只给 Windows 放宽，但 macOS/Linux 低配机同样会因
    // 内存抖动（swap thrashing）拖慢 spawn，故统一降低并发并放宽超时。
    hookTimeout: 30_000,
    maxWorkers: 4,
    testTimeout: 30_000,
    // 修复原因：900+ 文件全部使用隔离 fork 时，macOS 会在尾部因连续创建进程而随机
    // 启动 worker 超时。普通用例使用 threads；会修改 cwd/umask、回收 POSIX 进程树或
    // 密集 spawn shell 的用例最后串行 fork，避免跨用例误杀、进程级状态竞争和系统
    // spawn 队列饥饿。
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: [
            "packages/*/test/**/*.test.ts",
            // 修复原因：此前只收集 .test.ts，packages/ui/test 下的 .tsx 用例从未执行，
            // 其中三条已因工具卡/媒体预览重构而过期也没人发现。补上后它们进入默认门禁。
            "packages/*/test/**/*.test.tsx",
            // 架构治理要求 managed 模块自带 contract.test.ts（见 architecture-policy.yaml），放在模块目录内。
            "packages/*/src/**/contract.test.ts",
            // 修复原因：src 下还有一批「实现旁边放回归用例」的文件（gen-ui、plugin-ui、pluginSandbox、
            // plugin-ui-bridge 等共 23 个），此前只有上面那条 contract.test.ts 能收进 src，这些文件长期
            // 游离在门禁之外：单独跑绿，却从未在全量门禁里执行过。下面两条通用 glob 一并收齐。
            "packages/*/src/**/*.test.ts",
            "packages/*/src/**/*.test.tsx",
            // Gen UI 目录回归位于源码旁，默认入口也必须执行，避免只在手动定向运行时生效。
            // （已被上面的 src glob 覆盖，保留条目以留住原纳入理由。）
            "packages/shared/src/node/genUiPaths.test.ts",
            "packages/services/src/gen-ui/**/*.test.ts",
            "scripts/assert-safe-cua-helper-zip.test.mjs",
          ],
          exclude: [
            "packages/desktop/test/e2e/**",
            ...forkIsolatedTests,
            // node:test 风格的用例（含 web 那八个与 server 的三个）：它们由各包的
            // `pnpm test` 经 scripts/run-node-tests.mjs 运行，vitest 不收集。
            // 判据见文件头的 collectNodeTestStyleFiles——两套 harness 各跑各的。
            ...nodeTestStyleTests,
          ],
          // Node 24/macOS 的 threads 全量运行可触发 V8 SIGSEGV；诊断时切换进程隔离，测试范围不变。
          pool: process.env.QUIN_TEST_POOL === "forks" ? "forks" : "threads",
          maxWorkers: process.env.QUIN_TEST_POOL === "forks" ? 2 : 4,
          sequence: { groupOrder: 0 },
        },
      },
      {
        extends: true,
        test: {
          name: "fork-isolated",
          include: forkIsolatedTests,
          pool: "forks",
          fileParallelism: false,
          maxWorkers: 1,
          sequence: { groupOrder: 1 },
          // 这些用例会真实拉起/回收 CLI 进程树。机器有负载时 Windows 的进程身份查询
          // 与退出事件可能晚一拍，terminator 会把"晚一拍"报成残留（单跑必过、全量偶发）。
          // 只在这一层重试两次：真失败仍会暴露，调度抖动不再卡住 pre-push。
          retry: 2,
        },
      },
      // CLI 三包不在 packages/ 下，根 include 收不到；它们各自带 vitest.config.ts
      // （`test/` 是 node:test 风格，vitest 只收 `tests/`）。作为独立 project 挂上来，
      // `pnpm test:unit` 才会覆盖到，否则这三包整体游离在 pre-push 门禁之外。
      "apps/quin-cli/packages/adapters",
      "apps/quin-cli/packages/contracts",
      "apps/quin-cli/packages/core",
    ],
    coverage: {
      provider: "v8",
      include: ["packages/*/src/**/*.ts"],
    },
  },
});
