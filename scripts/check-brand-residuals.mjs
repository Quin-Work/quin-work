#!/usr/bin/env node
/**
 * 品牌残留门禁：确保仓库中不出现 ZCode 品牌标识（PRD-Luan-Work.md FR-1 的固化检查）。
 *
 * 这是硬要求「重构完成后不希望出现任何 ZCode 品牌相关名称、链接」的自动化保障：
 * 任何人把 zcode 字样带回来，本地 `node scripts/check-brand-residuals.mjs` 与 CI 都会失败。
 *
 * 豁免项：
 * - `third-party/`、`scripts/license-texts/`、`THIRD-PARTY-NOTICES.md`：第三方许可材料，按来源保留原文
 * - `.git/`：历史不改写（D4）
 * - `bizCode`：业务错误码字段名，是本检查的已知假阳性
 * - 文件头 5 行内或紧邻目标行的 `@brand-check-exempt: <理由>` 标记：用于「ZCode 是其输入源」的场景
 *   与其测试——它们必须提到 ZCode 才能工作。理由随标记同行可见，便于审查。
 *
 * 用法：
 *   node scripts/check-brand-residuals.mjs            # 人类可读报告
 *   node scripts/check-brand-residuals.mjs --json     # 机器可读
 */

import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** 目录名级别的豁免（任一祖先目录命中即跳过整棵子树）。 */
const EXCLUDED_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "dist-release",
  "out",
  ".import-snapshots",
  ".e2e-cache",
  ".e2e-artifacts",
]);

/** 仓库相对路径前缀级豁免。 */
const EXCLUDED_PREFIXES = ["third-party/", "scripts/license-texts/", ".agents/skills/"];

/** 文件级豁免。 */
const EXCLUDED_FILES = new Set([
  "THIRD-PARTY-NOTICES.md",
  "pnpm-lock.yaml",
  "check-brand-residuals.mjs",
]);

/** 无注释载体、但需要豁免的文件（package.json 里的测试脚本路径指向导入测试）。 */
const EXEMPT_FILES = new Set(["apps/luan-cli/packages/cli/package.json"]);

/**
 * 文件头声明的豁免标记。要求带理由，避免出现无说明的永久豁免。
 * 形如：`@brand-check-exempt: 本工具以 ZCode 数据目录为输入源`
 */
const EXEMPT_MARKER = /@brand-check-exempt:\s*\S/;

/** 二进制扩展名：不参与文本扫描。 */
const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".avif",
  ".ico",
  ".icns",
  ".bmp",
  ".svgz",
  ".zip",
  ".gz",
  ".tgz",
  ".tar",
  ".7z",
  ".rar",
  ".pdf",
  ".wasm",
  ".node",
  ".dll",
  ".so",
  ".dylib",
  ".exe",
  ".blob",
  ".bin",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".eot",
  ".mp3",
  ".mp4",
  ".wav",
  ".webm",
  ".sqlite",
  ".sqlite3",
  ".db",
  ".db-wal",
  ".db-shm",
  ".jsc",
  ".class",
]);

const ALLOWED_PATTERN = /bizCode/gi;
// 官方插件市场 id：用户明确要求与 ZCode 插件市场完全对齐（见 PRD 与
// packages/shared/src/plugin-marketplaces.ts），内置插件定义、缓存路径与
// 插件身份（<name>@zcode-plugins-official）都引用该字面量，属合法保留写法。
const ALLOWED_OFFICIAL_MARKETPLACE_ID = /zcode-plugins-official/g;
// 外部产品的数据目录（数据导入来源，语义同 .claude / .codex——它们是别家产品的家目录）。
// 数据导入来源的 i18n 键（display 值是外部产品名，与 Claude Code 同性质）。
const ALLOWED_IMPORT_SOURCE_KEY = /externalImport\.source\.zcode/g;
// 来源 display 值（外部产品显示名本身）。
const ALLOWED_SOURCE_DISPLAY = /"ZCode"/g;
// 来源 id 作对象键（SOURCE_LABEL_IDS 映射表）的合法写法。
const ALLOWED_SOURCE_KEY_LINE = /\bzcode(?=\s*:)/gm;
const ALLOWED_EXTERNAL_DATA_DIRS = /[."']zcode["']|\.zcode\//g;
// 官方插件图标资产 CDN：上游发布的真实路径（含 zcode 段），换成 Luan 域会 404；
// 客户端另有 packages/ui 的本地图标双保险，因此保留上游字面量。
const ALLOWED_OFFICIAL_ASSET_CDN = /cdn-zcode\.z\.ai(?:\/zcode)?/g;
const NEEDLE = /zcode/i;

/** 剔除已知合法写法后再判断是否仍含目标字样。 */
function stripAllowed(value) {
  return value
    .replace(ALLOWED_PATTERN, "")
    .replace(ALLOWED_OFFICIAL_MARKETPLACE_ID, "")
    .replace(ALLOWED_IMPORT_SOURCE_KEY, "")
    .replace(ALLOWED_SOURCE_DISPLAY, "")
    .replace(ALLOWED_SOURCE_KEY_LINE, "")
    .replace(ALLOWED_EXTERNAL_DATA_DIRS, "")
    .replace(ALLOWED_OFFICIAL_ASSET_CDN, "");
}

function isExcluded(repoRelativePath) {
  const normalized = repoRelativePath.split("\\").join("/");
  const parts = normalized.split("/");
  if (parts.some((part) => EXCLUDED_DIRS.has(part))) return true;
  if (EXCLUDED_FILES.has(parts[parts.length - 1])) return true;
  return EXCLUDED_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function isTextCandidate(filePath) {
  const lower = filePath.toLowerCase();
  const dot = lower.lastIndexOf(".");
  if (dot < 0) return true;
  return !BINARY_EXTENSIONS.has(lower.slice(dot));
}

async function scan(dir, hits) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const absolute = join(dir, entry.name);
    const repoRelative = relative(REPO_ROOT, absolute).split("\\").join("/");
    if (isExcluded(repoRelative)) continue;
    if (entry.isDirectory()) {
      await scan(absolute, hits);
      continue;
    }
    if (!entry.isFile() || !isTextCandidate(absolute)) continue;

    let size = 0;
    try {
      size = (await stat(absolute)).size;
    } catch {
      continue;
    }
    // 超大文本（生成物、锁文件）不参与扫描，避免拖慢 CI。
    if (size > 4 * 1024 * 1024) continue;

    let content;
    try {
      content = await readFile(absolute, "utf8");
    } catch {
      continue;
    }
    if (EXEMPT_FILES.has(repoRelative)) continue;
    const lines = content.split(/\r?\n/);
    // 豁免标记只在文件头 5 行生效，避免正文里的字符串意外豁免整个文件。
    if (EXEMPT_MARKER.test(lines.slice(0, 5).join("\n"))) continue;

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (!NEEDLE.test(line)) continue;
      if (!stripAllowed(line).toLowerCase().includes("zcode")) continue;
      // 行级豁免：标记行自身、或**上方 2 行内**声明 `@brand-check-exempt` 的行都跳过。
      // 用于「说明迁移来源」这类必须提到 ZCode 的文案；比整文件豁免更精确。
      //
      // 为什么是 2 行而不是 1 行：i18n 的长字符串会被格式化器折行，于是
      // `"key":` 与含品牌词的续行被拆成两行——只看紧邻上一行时，一次 `oxfmt` 就能让
      // 一条本来合规的豁免突然失败。窗口取 2 行覆盖「键行 + 续行」这一种折法，
      // 仍不足以豁免一整段无关代码。
      if (EXEMPT_MARKER.test(line)) continue;
      if (index > 0 && EXEMPT_MARKER.test(lines[index - 1])) continue;
      if (index > 1 && EXEMPT_MARKER.test(lines[index - 2])) continue;
      hits.push({ path: repoRelative, line: index + 1, text: line.trim().slice(0, 200) });
    }
  }
}

async function main() {
  const asJson = process.argv.includes("--json");
  const hits = [];
  await scan(REPO_ROOT, hits);

  if (asJson) {
    process.stdout.write(`${JSON.stringify({ hitCount: hits.length, hits }, null, 2)}\n`);
  } else if (hits.length === 0) {
    process.stdout.write("Brand residual check passed: no ZCode references found.\n");
  } else {
    process.stdout.write(`Brand residual check FAILED: ${hits.length} occurrence(s).\n\n`);
    for (const hit of hits) {
      process.stdout.write(`  ${hit.path}:${hit.line}\n    ${hit.text}\n`);
    }
    process.stdout.write(
      "\nReplace these with the Luan Work wording, or add a justified exemption in scripts/check-brand-residuals.mjs.\n",
    );
  }

  return hits.length === 0 ? 0 : 1;
}

process.exitCode = await main();
