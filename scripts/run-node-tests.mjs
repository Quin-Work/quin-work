#!/usr/bin/env node
/**
 * 只跑 node:test 版测试的小工具。
 *
 * 背景：合并上游 v3.15.1 后，同一个 `test/` 目录里混着两套 harness —— 上游新增/迁移的
 * 用例用 vitest（由仓库根 `pnpm test:unit` 的 vitest projects 覆盖），Quin 既有的用例
 * 用 node:test（由各包的 `test` 脚本覆盖）。用 `node --test test/*.test.ts` 通配会把
 * vitest 文件也交给 node 的测试运行器，加载时直接抛错。
 *
 * 这里按「文件是否 import vitest」分流，只把 node:test 文件交给 node --test，
 * 从而让两套 harness 共存、各跑各的。
 *
 * 用法：node scripts/run-node-tests.mjs [目录或 glob 前缀 …]（默认 test）
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const VITEST_IMPORT = /from\s+["']vitest["']|require\(\s*["']vitest["']\s*\)/u;

/**
 * 视觉评审脚本（`test/browser/manual-review/**`）每个文件都会起一个 Vite dev server + 真实
 * Chromium 截图，必须串行跑：并行时端口抢占 + 首次依赖预构建会让 `page.goto` 10s 超时。
 * 默认包测试不收集它们，用 `--manual-review` 显式开启（同时强制 test-concurrency=1）。
 */
const RUN_MANUAL_REVIEW = process.argv.includes("--manual-review");

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));

const collect = (dir, out = []) => {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === "e2e") continue;
    if (entry.name === "manual-review" && !RUN_MANUAL_REVIEW) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collect(full, out);
      continue;
    }
    if (!/\.test\.(ts|mts|cts|js|mjs|cjs)$/u.test(entry.name)) continue;
    try {
      if (!statSync(full).isFile()) continue;
    } catch {
      continue;
    }
    out.push(full);
  }
  return out;
};

const roots = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const targets = roots.length > 0 ? roots : ["test"];
const files = [];
for (const target of targets) {
  const abs = resolve(process.cwd(), target);
  let isDir = false;
  try {
    isDir = statSync(abs).isDirectory();
  } catch {
    continue;
  }
  if (isDir) collect(abs, files);
  else files.push(abs);
}

const nodeTestFiles = files.filter((file) => {
  try {
    return !VITEST_IMPORT.test(readFileSync(file, "utf8"));
  } catch {
    return false;
  }
});

if (nodeTestFiles.length === 0) {
  console.log("[run-node-tests] 没有 node:test 文件，跳过。");
  process.exit(0);
}

console.log(
  `[run-node-tests] 运行 ${nodeTestFiles.length} 个 node:test 文件（已跳过 ${files.length - nodeTestFiles.length} 个 vitest 文件）。`,
);

// tsx 的解析基准必须是「脚本自身位置」，不能是 process.cwd()：
// 同一个脚本既要在 packages/<pkg>（`../../node_modules` 恰好是仓库根）下跑，
// 也要在 apps/<app>/packages/<pkg>（`../../node_modules` 落在 apps/<app> 下，没有 tsx）下跑。
// 两者唯一稳定的事实是脚本始终位于仓库根的 scripts/ 目录，因此用 createRequire 以脚本为起点
// 解析 tsx；解析不到时再沿脚本所在目录向上逐级找 node_modules/tsx 兜底。
function resolveTsxCli() {
  try {
    const resolved = createRequire(import.meta.url).resolve("tsx/cli");
    if (existsSync(resolved)) return resolved;
  } catch {
    // tsx 未安装或 exports 变体不同，落到下面的目录遍历兜底。
  }

  let dir = SCRIPT_DIR;
  for (;;) {
    const candidate = join(dir, "node_modules", "tsx", "dist", "cli.mjs");
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

const tsx = resolveTsxCli();
if (!tsx) {
  console.error(
    "[run-node-tests] 找不到 tsx（已尝试从脚本位置解析与逐级向上查找 node_modules/tsx），请先在仓库根安装依赖。",
  );
  process.exit(1);
}

const result = spawnSync(
  process.execPath,
  [
    tsx,
    "--test",
    ...(RUN_MANUAL_REVIEW ? ["--test-concurrency=1"] : []),
    ...nodeTestFiles.map((file) => relative(process.cwd(), file)),
  ],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
