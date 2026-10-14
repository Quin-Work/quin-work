#!/usr/bin/env node
/**
 * 官方集成残留门禁（PRD FR-4.14 的"无残留引用"验收 + D3 的完全分叉裁决）。
 *
 * 为什么单独一把尺子、而不是并进 `brand:check`：两者管的东西不一样。
 * - 品牌门禁管"出现过旧品牌名"，它是**零容忍**（本脚本不重复那条判据）；
 * - 这里管"还引用着官方服务"，而其中**有一部分是允许的**——D6 保留了
 *   Z.ai / BigModel 作为 **BYOK（api-key）** provider：用户自己填 key、端点就是官方 API，
 *   这属于"可选供应商"，不是"官方集成"。
 *
 * 所以判据是**白名单 + 类别**：
 * - `kind: "byok"` —— 允许长期存在（BYOK 端点、模型清单）；
 * - `kind: "pending-removal"` —— 待移除（OAuth 登录、套餐订阅、额度、网关改写、分享端点、遥测标签…），
 *   每条都要写 `category` 与 `reason`；**移除一批就删一批条目**，所以这份清单同时是**进度表**。
 *
 * 三种失败要当场报出来：
 * 1. 出现白名单之外的新引用（新泄漏）；
 * 2. 白名单条目已经匹配不到任何东西（陈旧条目——文件删了/改了却忘了清）；
 * 3. 白名单条目缺 `category` 或 `reason`（清单要能当交接口径用）。
 *
 * 用法：`node scripts/check-official-integrations.mjs`（CI 与 pre-push 都跑它）。
 */

import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const allowlistPath = join(repoRoot, "scripts/official-integrations-allowlist.json");

/** 判定"引用了官方服务"的形态。刻意只认域名，不认变量名（变量名会改名，域名不会）。 */
export const OFFICIAL_PATTERNS = [
  { id: "zai", pattern: /\b(?:api|chat|cdn)\.z\.ai\b/u },
  { id: "bigmodel", pattern: /\b(?:api|open|www)?\.?bigmodel\.cn\b/u },
  // 旧 CDN 域名不在这里判：它是**品牌残留**，`brand:check` 已经零容忍地管着，
  // 两处都写会让同一件事有两个真相源（而且脚本里出现那个字面量本身就会被品牌门禁拦下）。
];

const SCAN_EXTENSIONS = [".ts", ".tsx", ".mts", ".mjs", ".json", ".yml", ".yaml"];
const SCAN_ROOTS = ["packages", "apps", "scripts"];
const SKIP_SEGMENTS = new Set([
  ".git",
  ".turbo",
  "dist",
  "dist-runtime",
  "node_modules",
  "out",
  "out-types",
]);

/** 扫源码树，返回每处命中（文件 + 行号 + 形态）。 */
export async function scanOfficialReferences(root = repoRoot) {
  const hits = [];
  for (const scanRoot of SCAN_ROOTS) {
    const absoluteRoot = join(root, scanRoot);
    if (!(await isDirectory(absoluteRoot))) continue;
    for (const file of await walk(absoluteRoot)) {
      if (!SCAN_EXTENSIONS.some((extension) => file.endsWith(extension))) continue;
      const contents = await readFile(file, "utf8").catch(() => null);
      if (contents === null) continue;
      const lines = contents.split(/\r?\n/u);
      for (const [index, line] of lines.entries()) {
        for (const { id, pattern } of OFFICIAL_PATTERNS) {
          if (!pattern.test(line)) continue;
          hits.push({
            file: relative(root, file).split(sep).join("/"),
            form: id,
            line: index + 1,
          });
        }
      }
    }
  }
  return hits;
}

async function isDirectory(path) {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

async function walk(directory) {
  const files = [];
  const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (SKIP_SEGMENTS.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(path)));
      continue;
    }
    if (entry.isFile()) files.push(path);
  }
  return files;
}

/** 白名单条目校验：类别与理由都必须写清楚（清单要能当交接口径）。 */
export function validateAllowlistEntries(entries) {
  const problems = [];
  for (const entry of entries) {
    if (typeof entry?.path !== "string" || entry.path.trim() === "") {
      problems.push(`条目缺少 path：${JSON.stringify(entry)}`);
      continue;
    }
    if (entry.kind !== "byok" && entry.kind !== "pending-removal") {
      problems.push(`${entry.path}：kind 必须是 byok 或 pending-removal`);
    }
    if (typeof entry.category !== "string" || entry.category.trim() === "") {
      problems.push(`${entry.path}：缺少 category`);
    }
    if (typeof entry.reason !== "string" || entry.reason.trim() === "") {
      problems.push(`${entry.path}：缺少 reason`);
    }
  }
  return problems;
}

/** 命中是否被白名单覆盖（按文件路径前缀，避免为行号写一份会漂的清单）。 */
export function matchAllowlist(hits, entries) {
  const allowed = new Map();
  for (const entry of entries) allowed.set(entry.path, entry);
  const unmatched = [];
  const used = new Set();
  for (const hit of hits) {
    const entry = [...allowed.values()].find(
      (candidate) => hit.file === candidate.path || hit.file.startsWith(`${candidate.path}/`),
    );
    if (entry === undefined) {
      unmatched.push(hit);
      continue;
    }
    used.add(entry.path);
  }
  const stale = entries.filter((entry) => !used.has(entry.path));
  return { stale, unmatched };
}

async function main() {
  const allowlist = JSON.parse(await readFile(allowlistPath, "utf8"));
  const entries = Array.isArray(allowlist?.entries) ? allowlist.entries : [];
  const hits = await scanOfficialReferences();
  const problems = validateAllowlistEntries(entries);
  const { stale, unmatched } = matchAllowlist(hits, entries);

  const pending = entries.filter((entry) => entry.kind === "pending-removal");
  console.log(
    `官方集成残留：命中 ${hits.length} 处 / 白名单 ${entries.length} 条` +
      `（BYOK ${entries.length - pending.length}，待移除 ${pending.length}）`,
  );

  if (problems.length > 0) {
    console.error("\n白名单条目本身有问题：");
    for (const problem of problems) console.error(`  - ${problem}`);
  }
  if (unmatched.length > 0) {
    console.error("\n出现白名单之外的新引用（要么删掉，要么按 BYOK/待移除登记并写清理由）：");
    for (const hit of unmatched.slice(0, 40)) {
      console.error(`  - ${hit.file}:${hit.line} [${hit.form}]`);
    }
    if (unmatched.length > 40) console.error(`  … 另有 ${unmatched.length - 40} 处`);
  }
  if (stale.length > 0) {
    console.error("\n白名单里的陈旧条目（已经匹配不到任何引用，删掉它）：");
    for (const entry of stale) console.error(`  - ${entry.path}`);
  }
  if (problems.length + unmatched.length + stale.length > 0) {
    process.exitCode = 1;
    return;
  }

  if (pending.length > 0) {
    const byCategory = new Map();
    for (const entry of pending) {
      byCategory.set(entry.category, (byCategory.get(entry.category) ?? 0) + 1);
    }
    console.log("待移除（按类别）：");
    for (const [category, count] of [...byCategory].sort((a, b) => b[1] - a[1])) {
      console.log(`  - ${category}: ${count}`);
    }
  }
  console.log("官方集成残留门禁通过。");
}

// 只有直接运行时才跑 main（被测试 import 时不能有副作用，也不能刷屏）。
const invokedDirectly =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (invokedDirectly) {
  await main();
}
