#!/usr/bin/env node
/**
 * 品牌残留门禁：确保仓库中不出现 ZCode / Luan 品牌标识（PRD-Quin-Work.md FR-1 的固化检查）。
 *
 * 这是硬要求「重构完成后不希望出现任何 ZCode、Luan 品牌相关名称、链接」的自动化保障：
 * 任何人把 zcode 或 luan 字样带回来，本地 `node scripts/check-brand-residuals.mjs` 与 CI 都会失败。
 *
 * 两个品牌分别检查，豁免规则也各自独立：
 * - ZCode 是**上游与数据导入来源**，导入相关字面量必须保留才能工作
 * - Luan 是本仓库改造前的身份，只允许出现在第三方版权材料里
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
  // turbo 构建缓存是打包后的二进制 tar.zst，按文本扫描会产生随机命中。
  ".turbo",
  // superpowers 子智能体开发流程的本地台账/任务简报（自带 .gitignore `*`，不进版本库）。
  // 它们必然点名 ZCode 才能描述导入适配器的改造，属工具产物而非仓库内容。
  ".superpowers",
]);

/**
 * 仓库相对路径前缀级豁免。
 * - `docs/superpowers/plans/`：迁移方案与交接归档。它们必须点名上游仓库（`D:/projects/ZCode`）
 *   才能描述「从哪个版本迁了什么」，改写会把历史记录变成错的；这些文档不进入产品。
 */
const EXCLUDED_PREFIXES = [
  "third-party/",
  "scripts/license-texts/",
  ".agents/skills/",
  "docs/superpowers/plans/",
  // 设计插件的 skill 资源：第三方素材（open-design / anthropics/skills）按 Apache-2.0 第 4(b) 条
  // 保留了上游改写声明 `Modified by ZCode:`，改掉就是伪造归属，必须原样保留。
  "apps/quin-cli/packages/design-plugin/skills/design/design-resources/",
  // 同一批素材的随包副本（build 时原样 vendored）。
  "packages/desktop/bundled-agents/",
];

/** 文件级豁免。 */
const EXCLUDED_FILES = new Set([
  "THIRD-PARTY-NOTICES.md",
  "pnpm-lock.yaml",
  "check-brand-residuals.mjs",
]);

/**
 * 无注释载体、但需要豁免的文件：
 * - `apps/quin-cli/packages/cli/package.json`：测试脚本路径指向导入测试。
 * - `packages/desktop/src/preinstalled-tools/catalog.json`：`zcode/constraints.txt` 与
 *   `/__zcode_python_install__` 是**预构建产物内部真实路径**（远端资源包内的文件、以及烘焙进
 *   python overlay 的 pyvenv.cfg 占位符），改名会让已发布资源 404 或重写失败。
 * - `apps/quin-cli/packages/design-plugin/MIGRATION.md`：设计插件的上游迁移对照记录。
 */
const EXEMPT_FILES = new Set([
  "apps/quin-cli/packages/cli/package.json",
  "packages/desktop/src/preinstalled-tools/catalog.json",
  "apps/quin-cli/packages/design-plugin/MIGRATION.md",
]);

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

/** ZCode 的合法保留写法（上游身份与数据导入来源）。 */
const ZCODE_ALLOWED = [
  // 业务错误码字段名，是本检查的已知假阳性。
  /bizCode/gi,
  // 官方插件市场 id：用户明确要求与 ZCode 插件市场完全对齐（见 PRD 与
  // packages/shared/src/plugin-marketplaces.ts），内置插件定义、缓存路径与
  // 插件身份（<name>@zcode-plugins-official）都引用该字面量，属合法保留写法。
  /zcode-plugins-official/g,
  // 数据导入来源的 i18n 键（display 值是外部产品名，与 Claude Code 同性质）。
  /externalImport\.source\.zcode/g,
  // 来源 display 值（外部产品显示名本身）。
  /"ZCode"/g,
  // 来源 id 作对象键（SOURCE_LABEL_IDS 映射表）的合法写法。
  /\bzcode(?=\s*:)/gm,
  // 外部产品的数据目录（数据导入来源，语义同 .claude / .codex——它们是别家产品的家目录）。
  /[."']zcode["']|\.zcode\//g,
  // 官方插件图标资产 CDN：上游发布的真实路径（含 zcode 段），换成 Quin 域会 404；
  // 客户端另有 packages/ui 的本地图标双保险，因此保留上游字面量。
  /cdn-zcode\.z\.ai(?:\/zcode)?/g,
  // 数据导入来源的**代码标识符**：`zcode` 是本产品上游同源产品的名字，处理它的适配器、
  // 类型与函数必须以它命名，才能在来源注册表里与 id 一一对应。这些是代码，不是品牌展示，
  // 用户永远看不到（对比：UI 上的显示名走 externalImport.source.zcode 的 i18n）。
  //
  // 不能加 `\b` 前缀：标识符里的品牌词常在词中（extractZcodeConversation 的 `t` 与 `Z`
  // 之间没有词边界），加了就漏掉一半。
  /Zcode(?=[A-Z])/g, // extractZcodeConversation / ZcodeConversation
  /zcode(?=[A-Z_])/g, // zcodeSessionAdapter / zcode_xxx
  /\.zcode\b/g, // adapters.zcode（属性访问，与 .zcode/ 数据目录同源）
  // 第三方 skill / hook 脚本按上游变量名取值：改名会让已发布的 skill 与 hook 失效。
  /\bZCODE_[A-Z0-9_]+/g,
  // 上游 usage 查询接口与官方插件资产 CDN 的真实主机名（换成 Quin 域会 404）。
  /\bzcode\.z\.ai\b/g,
  /cdn-zcode/g,
  // 预构建资源包内的文件名（`catalog.json` 的 requiredFiles 同名）。
  /zcode-tool-resource\.json/g,
  // 上游 CLI 的模块名（architecture-policy 的 `zcode-cli`）与源码 / 包路径引用（注释里的出处）。
  /"zcode-cli"/g,
  /apps\/zcode-cli\//g,
  /@zcode\//g,
  // 第三方参考项目（用量状态栏）的名字，注释里作为数据来源出处。
  /zcode-token-usage-statusbar/g,
  // 官方插件资产 CDN 的发布目录名（图标路径），与 `cdn-zcode` 同源。
  /zcode-guide/g,
  // 已在禁迁清单里的遥测头名字：注释用来说明「我们不发送它」。
  /x-zcode-anomaly-guard/g,
  // 差异文档的文件名（README 链接目标），改名会让链接与历史引用断掉。
  /quin-vs-zcode\.md/g,
];

/**
 * Luan 的合法保留写法。
 *
 * Luan 是本仓库改造前的身份，不像 ZCode 那样承担「数据导入来源」的职责，
 * 因此没有任何必须保留的业务字面量——第三方版权材料已由整树豁免覆盖。
 */
const LUAN_ALLOWED = [/bizCode/gi];

const BRANDS = [
  { label: "ZCode", needle: /zcode/i, allowed: ZCODE_ALLOWED },
  { label: "Luan", needle: /luan/i, allowed: LUAN_ALLOWED },
];

/** 剔除已知合法写法后再判断是否仍含目标字样。 */
function stripAllowed(value, allowed) {
  return allowed.reduce((acc, pattern) => acc.replace(pattern, ""), value);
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
      // 行级豁免：标记行自身、或**上方 2 行内**声明 `@brand-check-exempt` 的行都跳过。
      // 用于「说明迁移来源」这类必须提到上游品牌的文案；比整文件豁免更精确。
      //
      // 为什么是 2 行而不是 1 行：i18n 的长字符串会被格式化器折行，于是
      // `"key":` 与含品牌词的续行被拆成两行——只看紧邻上一行时，一次 `oxfmt` 就能让
      // 一条本来合规的豁免突然失败。窗口取 2 行覆盖「键行 + 续行」这一种折法，
      // 仍不足以豁免一整段无关代码。
      const lineExempt =
        EXEMPT_MARKER.test(line) ||
        (index > 0 && EXEMPT_MARKER.test(lines[index - 1])) ||
        (index > 1 && EXEMPT_MARKER.test(lines[index - 2]));

      for (const brand of BRANDS) {
        if (!brand.needle.test(line)) continue;
        if (!stripAllowed(line, brand.allowed).toLowerCase().includes(brand.label.toLowerCase())) {
          continue;
        }
        if (lineExempt) continue;
        hits.push({
          brand: brand.label,
          path: repoRelative,
          line: index + 1,
          text: line.trim().slice(0, 200),
        });
      }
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
    process.stdout.write("Brand residual check passed: no ZCode or Luan references found.\n");
  } else {
    process.stdout.write(`Brand residual check FAILED: ${hits.length} occurrence(s).\n\n`);
    for (const hit of hits) {
      process.stdout.write(`  [${hit.brand}] ${hit.path}:${hit.line}\n    ${hit.text}\n`);
    }
    process.stdout.write(
      "\nReplace these with the Quin Work wording, or add a justified exemption in scripts/check-brand-residuals.mjs.\n",
    );
  }

  return hits.length === 0 ? 0 : 1;
}

process.exitCode = await main();
