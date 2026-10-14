/**
 * 设计令牌 codegen 的入口（PRD-Quin-Work.md FR-8.22）。
 *
 * 用法（.mts 走 tsx，见 package.json 的 `native:tokens`）：
 *   pnpm native:tokens          # 生成（写盘）
 *   pnpm native:tokens:check    # 只校验是否漂移（CI 门禁）
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  renderArkTs,
  renderKotlin,
  renderSwift,
  loadDesignTokens,
  COLOR_TOKENS,
  RADIUS_TOKENS,
  TEXT_TOKENS,
} from "./native-tokens/generate.mts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = join(repoRoot, "native", "design-tokens");

const TARGETS = [
  { file: "swift/QuinTokens.swift", render: renderSwift },
  { file: "kotlin/QuinTokens.kt", render: renderKotlin },
  { file: "arkts/QuinTokens.ets", render: renderArkTs },
];

/** 机器可读的同源快照：漂移检测与"三端是否同源"的单一凭据。 */
function renderContractJson(tokens) {
  return `${JSON.stringify(
    {
      colors: Object.fromEntries(
        COLOR_TOKENS.map((token) => [
          token,
          { dark: tokens.dark[token], light: tokens.light[token] },
        ]),
      ),
      fonts: tokens.fonts,
      radius: tokens.radius,
      text: tokens.text,
    },
    null,
    2,
  )}\n`;
}

export function buildOutputs(tokens) {
  return [
    ...TARGETS.map((target) => ({ contents: target.render(tokens), file: target.file })),
    { contents: renderContractJson(tokens), file: "contract.json" },
  ];
}

async function main() {
  const tokens = await loadDesignTokens(repoRoot);
  const outputs = buildOutputs(tokens);
  for (const output of outputs) {
    const target = join(outputRoot, output.file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, output.contents, "utf8");
    console.log(`generated ${relative(repoRoot, target)}`);
  }
  console.log(
    `tokens: ${COLOR_TOKENS.length} colors × 2 themes, ${RADIUS_TOKENS.length} radius, ${TEXT_TOKENS.length} text sizes`,
  );
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url.endsWith(process.argv[1].replace(/\\/gu, "/"));

if (invokedDirectly) {
  await main();
}
