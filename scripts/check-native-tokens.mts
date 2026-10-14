/**
 * 令牌生成物的**漂移检测**（PRD FR-8.25）：重新生成一遍，和仓库里的文件逐字节比。
 *
 * 为什么放在 CI 而不是"记得重跑"：手改生成物、或改了 `styles.css` 却忘了生成，
 * 结果都是"三端颜色与 Web 不一致"——这种问题没有任何人会报 bug，只会觉得"哪里怪怪的"。
 * 让它在这里失败，比在三台设备上找便宜得多。
 */

import { readFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildOutputs } from "./build-native-tokens.mts";
import { loadDesignTokens } from "./native-tokens/generate.mts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = join(repoRoot, "native", "design-tokens");

const tokens = await loadDesignTokens(repoRoot);
const outputs = buildOutputs(tokens);
const drifted: string[] = [];
const missing: string[] = [];

for (const output of outputs) {
  const target = join(outputRoot, output.file);
  let actual: string;
  try {
    actual = await readFile(target, "utf8");
  } catch {
    missing.push(relative(repoRoot, target));
    continue;
  }
  if (actual !== output.contents) drifted.push(relative(repoRoot, target));
}

if (missing.length > 0 || drifted.length > 0) {
  for (const file of missing) console.error(`缺失：${file}`);
  for (const file of drifted) console.error(`漂移：${file}`);
  console.error("跑 `pnpm native:tokens` 重新生成（令牌真相源是 packages/ui/src/styles.css）。");
  process.exitCode = 1;
} else {
  console.log(`native tokens: ${outputs.length} 个生成物与真相源一致`);
}
