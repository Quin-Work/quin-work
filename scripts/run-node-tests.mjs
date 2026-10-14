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
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const VITEST_IMPORT = /from\s+["']vitest["']|require\(\s*["']vitest["']\s*\)/u;

const collect = (dir, out = []) => {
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

const roots = process.argv.slice(2);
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

const tsx = resolve(process.cwd(), "../../node_modules/tsx/dist/cli.mjs");
const result = spawnSync(
  process.execPath,
  [tsx, "--test", ...nodeTestFiles.map((file) => relative(process.cwd(), file))],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
