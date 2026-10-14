/**
 * 协议生成物的**漂移检测**（PRD FR-8.20）：重新生成一遍，与仓库里的文件逐字节比。
 *
 * 与令牌那一条同样的理由：三端模型一旦和 zod schema 不一致，
 * 表现是"某端某字段总是空"，没有任何人会报 bug——让它在这里失败最便宜。
 */

import { readFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildOutputs } from "./build-native-protocol.mts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = join(repoRoot, "native", "protocol");

const outputs = buildOutputs();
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
  console.error("跑 `pnpm native:protocol` 重新生成（真相源是 packages/shared 的 zod schema）。");
  process.exitCode = 1;
} else {
  console.log(`native protocol: ${outputs.length} 个生成物与 zod schema 一致`);
}
