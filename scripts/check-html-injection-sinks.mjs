/**
 * HTML 注入点门禁。
 *
 * 背景：`dangerouslySetInnerHTML` / `srcDoc` / `.innerHTML =` 这类写法会把字符串当
 * HTML 执行。agent 产出的内容（模型输出、工具结果、会话记录）**是不可信输入**，
 * 一旦被送进这些位置就是 XSS。
 *
 * 这个脚本不试图判断「内容是否安全」——那需要数据流分析。它只强制一件事：
 * **每个注入点都必须就地声明「内容来自哪里、为什么可以注入」**，用紧邻上一行的
 * `@html-sink-reviewed: <理由>` 标记。于是：
 * - 新增一个注入点时，作者必须写下来源依据（哪怕只是「应用内常量」）；
 * - 评审者能在 diff 里直接看到这个声明；
 * - 有人把已审的 sink 改成未审的来源时，声明与代码会同时出现在 diff 里。
 *
 * 与 `check-brand-residuals.mjs` 同一套惯例（扫描范围、标记写法、退出码）。
 */

import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const SCAN_ROOTS = ["packages", "apps"];

const EXCLUDED_DIRS = new Set([
  ".git",
  ".turbo",
  "bundled-agents",
  "coverage",
  "dist",
  "dist-release",
  "node_modules",
  "out",
]);

const BINARY_EXTENSIONS = new Set([
  ".gif",
  ".ico",
  ".jpg",
  ".jpeg",
  ".node",
  ".pdf",
  ".png",
  ".ttf",
  ".webp",
  ".woff",
  ".woff2",
  ".zip",
]);

/** 需要就地声明来源的写法。 */
const SINK_PATTERNS = [
  /dangerouslySetInnerHTML/,
  /\bsrcDoc\b/,
  /\.innerHTML\s*=/,
  /\binsertAdjacentHTML\s*\(/,
];

const REVIEW_MARKER = /@html-sink-reviewed:\s*\S/;

function isExcluded(repoRelativePath) {
  const segments = repoRelativePath.split("/");
  return segments.some((segment) => EXCLUDED_DIRS.has(segment));
}

function isTextCandidate(filePath) {
  const lower = filePath.toLowerCase();
  const dot = lower.lastIndexOf(".");
  // 无扩展名的文件按文本处理（脚本、配置）。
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

    try {
      if ((await stat(absolute)).size > 4 * 1024 * 1024) continue;
    } catch {
      continue;
    }

    let content;
    try {
      content = await readFile(absolute, "utf8");
    } catch {
      continue;
    }

    const lines = content.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (!SINK_PATTERNS.some((pattern) => pattern.test(line))) continue;
      if (REVIEW_MARKER.test(line)) continue;
      // 声明写在紧邻上一行（注入点常是 JSX 属性，行尾塞注释会很难看）。
      if (index > 0 && REVIEW_MARKER.test(lines[index - 1])) continue;
      hits.push({ path: repoRelative, line: index + 1, text: line.trim().slice(0, 200) });
    }
  }
}

async function main() {
  const asJson = process.argv.includes("--json");
  const hits = [];
  for (const root of SCAN_ROOTS) {
    await scan(join(REPO_ROOT, root), hits);
  }

  if (asJson) {
    process.stdout.write(`${JSON.stringify({ hitCount: hits.length, hits }, null, 2)}\n`);
  } else if (hits.length === 0) {
    process.stdout.write("HTML sink check passed: every injection point declares its source.\n");
  } else {
    process.stdout.write(`HTML sink check FAILED: ${hits.length} undocumented sink(s).\n\n`);
    for (const hit of hits) {
      process.stdout.write(`  ${hit.path}:${hit.line}\n    ${hit.text}\n`);
    }
    process.stdout.write(
      "\nAdd an adjacent `// @html-sink-reviewed: <why this content is safe to inject>` line.\n" +
        "  Agent/model output is untrusted: prefer rendering it as text, or sanitize it first.\n",
    );
  }

  return hits.length === 0 ? 0 : 1;
}

process.exitCode = await main();
