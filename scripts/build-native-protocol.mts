/**
 * 协议 codegen 的入口（PRD-Luan-Work.md FR-8.20 + FR-8.21）。
 *
 * 用法：
 *   pnpm native:protocol         # 生成三端模型 + 测试向量（写盘）
 *   pnpm native:protocol:check   # 只校验是否漂移（CI 门禁）
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PROTOCOL_SCHEMAS,
  describeAll,
  renderArkTs,
  renderKotlin,
  renderSwift,
} from "./native-protocol/generate.mts";
import { PROTOCOL_VECTORS, renderVectorsFile, verifyVectors } from "./native-protocol/vectors.mts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = join(repoRoot, "native", "protocol");

const TARGETS = [
  { file: "swift/LuanProtocol.swift", render: renderSwift },
  { file: "kotlin/LuanProtocol.kt", render: renderKotlin },
  { file: "arkts/LuanProtocol.ets", render: renderArkTs },
];

function renderContractJson(schemas: ReturnType<typeof describeAll>): string {
  return `${JSON.stringify(
    {
      schemas: schemas.map((schema) => ({ name: schema.name, type: schema.type })),
    },
    null,
    2,
  )}\n`;
}

export function buildOutputs(): readonly { readonly contents: string; readonly file: string }[] {
  // 生成前先复核向量：期望与 schema 不符就当场失败，绝不把错误期望写进产物。
  verifyVectors(PROTOCOL_SCHEMAS.map((entry) => ({ name: entry.name, schema: entry.schema })));
  const schemas = describeAll();
  return [
    ...TARGETS.map((target) => ({ contents: target.render(schemas), file: target.file })),
    { contents: renderContractJson(schemas), file: "contract.json" },
    { contents: renderVectorsFile(PROTOCOL_VECTORS), file: "vectors.json" },
  ];
}

async function main(): Promise<void> {
  const outputs = buildOutputs();
  for (const output of outputs) {
    const target = join(outputRoot, output.file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, output.contents, "utf8");
    console.log(`generated ${relative(repoRoot, target)}`);
  }
  console.log(
    `protocol: ${PROTOCOL_SCHEMAS.length} schemas × 3 languages, ${PROTOCOL_VECTORS.length} vectors`,
  );
}

/**
 * 只有**直接运行**这个脚本才生成（`check-native-protocol.mts` 会 import 它来复用渲染函数）。
 * 判据是"入口脚本路径就是我自己"——不能只看 `argv[1]` 存不存在，
 * 否则被 import 时也会写盘，漂移检测就变成"先重新生成再比对"，永远是绿的（真踩过）。
 */
const invokedDirectly =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (invokedDirectly) {
  await main();
}
