/**
 * 原生客户端 SDK 一致性向量的生成入口（PRD-Quin-Work.md FR-8.24）。
 *
 * 用法：
 *   pnpm native:sdk         # 生成（写盘）
 *   pnpm native:sdk:check   # 只校验是否漂移（CI 门禁）
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSdkVectorsFile, SDK_SCENARIOS } from "./native-sdk/vectors.mts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = join(repoRoot, "native", "sdk");

export function buildOutputs(): readonly { readonly contents: string; readonly file: string }[] {
  return [{ contents: renderSdkVectorsFile(), file: "vectors.json" }];
}

async function main(): Promise<void> {
  for (const output of buildOutputs()) {
    const target = join(outputRoot, output.file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, output.contents, "utf8");
    console.log(`generated ${relative(repoRoot, target)}`);
  }
  console.log(`native sdk: ${SDK_SCENARIOS.length} 个一致性场景`);
}

// 只有直接运行才写盘（被 check 脚本 import 时不能有副作用，否则漂移检测永远是绿的）。
const invokedDirectly =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (invokedDirectly) {
  await main();
}
