#!/usr/bin/env node
/**
 * 社区文件门禁（PRD-Luan-Work.md FR-13.9）。
 *
 * 为什么这些"纯文档"也要过门禁：它们是**对外承诺的入口**，坏掉的方式又都很难在评审里看出来——
 *   1. 文件被删或被改名（例如把 `SECURITY.md` 挪进 `docs/`），外链与 issue 模板里的指引全部指向 404；
 *   2. 文件还在但是空壳（占位、只有标题），读者照着走什么也做不了；
 *   3. 新增了 `docs/**.md` 却没登记进索引，从此没人找得到（"文档写完就消失"的常见形态）。
 *
 * 所以检查三件事：**必存在**、**不是空壳**、**docs/ 下没有孤儿文档**。
 *
 * 用法：`node scripts/check-community-files.mjs`（CI 与 `pnpm verify:pre-push` 都跑它）。
 */

import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * 必须有、且必须写清内容的文件。
 *
 * `minBytes` 各自不同而不是统一一个数：`config.yml` 天生很短，而 `CONTRIBUTING.md` 短到
 * 一千字节就说明"命令与约定"这条主干根本没写。
 */
const REQUIRED_FILES = [
  { path: "CONTRIBUTING.md", minBytes: 800, why: "贡献者要照它跑起来（环境、命令、提交前验证）" },
  { path: "SECURITY.md", minBytes: 500, why: "漏洞必须走私有渠道，且要写清自托管安全基线" },
  { path: "CODE_OF_CONDUCT.md", minBytes: 500, why: "行为边界与投诉渠道" },
  { path: ".github/PULL_REQUEST_TEMPLATE.md", minBytes: 300, why: "PR 必须交代验证方式与验证边界" },
  {
    path: ".github/ISSUE_TEMPLATE/bug_report.yml",
    minBytes: 400,
    why: "没有复现步骤的 bug 报告无法处理",
  },
  { path: ".github/ISSUE_TEMPLATE/feature_request.yml", minBytes: 300, why: "先描述问题再谈方案" },
  {
    path: ".github/ISSUE_TEMPLATE/config.yml",
    minBytes: 100,
    why: "关掉空白 issue 并给出私有渠道入口",
  },
  { path: "docs/README.md", minBytes: 300, why: "文档索引；没有它，文档等于不存在" },
];

/** 文档索引必须逐条链接到 `docs/` 下的每一篇（防止"写完就消失"）。 */
const DOCS_INDEX = "docs/README.md";
const DOCS_DIR = "docs";

async function fileSize(absolutePath) {
  try {
    const info = await stat(absolutePath);
    return info.isFile() ? info.size : null;
  } catch {
    return null;
  }
}

async function listDocs(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => entry.name);
}

async function main() {
  const problems = [];

  for (const requirement of REQUIRED_FILES) {
    const size = await fileSize(join(repoRoot, requirement.path));
    if (size === null) {
      problems.push(`缺少 ${requirement.path}（${requirement.why}）`);
      continue;
    }
    if (size < requirement.minBytes) {
      problems.push(
        `${requirement.path} 只有 ${size} 字节（至少 ${requirement.minBytes}）：${requirement.why}`,
      );
    }
  }

  // 孤儿文档：`docs/` 下的每一篇都要在索引里出现，否则新文档不会被任何人读到。
  const indexContents = await readFile(join(repoRoot, DOCS_INDEX), "utf8").catch(() => null);
  if (indexContents !== null) {
    for (const name of await listDocs(join(repoRoot, DOCS_DIR))) {
      if (name === "README.md") continue;
      if (!indexContents.includes(name)) {
        problems.push(`${DOCS_DIR}/${name} 没登记进 ${DOCS_INDEX}（孤儿文档）`);
      }
    }
  }

  if (problems.length > 0) {
    console.error("社区文件门禁未通过：");
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exitCode = 1;
    return;
  }

  const checked = REQUIRED_FILES.map((requirement) =>
    relative(repoRoot, join(repoRoot, requirement.path)).split(sep).join("/"),
  );
  console.log(`社区文件门禁通过：${checked.length} 个必需文件都在，且 ${DOCS_DIR}/ 无孤儿文档。`);
}

await main();
