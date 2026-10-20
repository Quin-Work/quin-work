/**
 * 原生客户端 SDK 向量的漂移检测（PRD FR-8.24）：重新生成一遍逐字节比。
 *
 * 这条尤其重要：向量是"三端照着实现"的标准，参考实现一改而向量没重生成，
 * 三端就会照着**过期标准**通过自己的测试。
 */

import { readFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildOutputs } from "./build-native-sdk.mts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = join(repoRoot, "native", "sdk");

const drifted: string[] = [];
const missing: string[] = [];

for (const output of buildOutputs()) {
  const target = join(outputRoot, output.file);
  let actual: string;
  try {
    actual = await readFile(target, "utf8");
  } catch {
    missing.push(relative(repoRoot, target));
    continue;
  }
  // Windows checkout 可能把 JSON 转成 CRLF；漂移检测比较内容，不比较行尾风格。
  if (actual.replace(/\r\n/gu, "\n") !== output.contents) drifted.push(relative(repoRoot, target));
}

if (missing.length > 0 || drifted.length > 0) {
  for (const file of missing) console.error(`缺失：${file}`);
  for (const file of drifted) console.error(`漂移：${file}`);
  console.error(
    "跑 `pnpm native:sdk` 重新生成（参考实现在 packages/shared/src/nativeClientSdk.ts）。",
  );
  process.exitCode = 1;
} else {
  console.log("native sdk: 1 个生成物与参考实现一致");
}
