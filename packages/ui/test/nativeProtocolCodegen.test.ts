import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  renderArkTs,
  renderKotlin,
  renderSwift,
} from "../../../scripts/native-protocol/generate.mts";
import {
  PROTOCOL_SCHEMAS,
  checkShape,
  describeAll,
  describeSchema,
} from "../../../scripts/native-protocol/schema.mts";
import {
  PROTOCOL_VECTORS,
  withShapeExpectations,
} from "../../../scripts/native-protocol/vectors.mts";
import { buildOutputs } from "../../../scripts/build-native-protocol.mts";
import { z } from "zod";

/**
 * 协议 codegen（PRD FR-8.20 + FR-8.21）。
 *
 * 这组用例挡的是四类问题：
 *   ① **描述层读错**：zod 的 `int` 边界没读出来 → 三端把 `rowId` 当成浮点数（实测 v4 改过内部结构）；
 *   ② **渲染出无法编译的代码**：字段级枚举嵌进结构体却按顶层名引用（Kotlin 会直接编译不过）；
 *   ③ **向量与真相源不一致**：手写的期望值没人复核，等于把错误烧进三端的测试；
 *   ④ **生成物漂移**：改了 schema 忘了重跑，或有人手改生成物。
 */

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const protocolRoot = join(repoRoot, "native", "protocol");

test("描述层：整数与可空都从 JSON Schema 里读出来（不读 zod 的私有结构）", () => {
  const target = describeSchema(PROTOCOL_SCHEMAS[0].schema);
  assert.equal(target.kind, "object");
  const rowId =
    target.kind === "object" ? target.fields.find((f) => f.name === "rowId") : undefined;
  assert.equal(rowId?.type.kind, "number");
  assert.equal(
    rowId?.type.kind === "number" ? rowId.type.integer : undefined,
    true,
    "`.int()` 必须映射成整数类型，否则三端会把它当浮点数",
  );

  const attachments = describeSchema(PROTOCOL_SCHEMAS[3].schema);
  const preview =
    attachments.kind === "object"
      ? attachments.fields.find((f) => f.name === "previewRef")
      : undefined;
  assert.equal(preview?.optional, true, "`.optional()` 必须是可选字段");
  assert.equal(
    attachments.kind === "object" ? attachments.strict : undefined,
    true,
    "`.strict()` 要能被识别",
  );

  const capabilities = describeSchema(PROTOCOL_SCHEMAS[2].schema);
  assert.equal(capabilities.kind === "object" ? capabilities.strict : undefined, false);
});

test("子集之外的结构一律抛错（宁可构建失败，也不要三端各自猜）", () => {
  // record（键任意）与正则/format 都无法在三端一致表达——直接拒绝。
  assert.throws(() => describeSchema(z.record(z.string(), z.string())), /无法把|不支持/u);
  assert.throws(
    () => describeSchema(z.object({ a: z.string().regex(/^x$/u) })),
    /无法把|pattern|不支持/u,
  );
  assert.throws(() => describeSchema(z.string().email()), /无法把|format|不支持/u);

  // `.transform()` 走的是 **input** 一侧：客户端发过来的仍是原类型，
  // 变换在宿主侧发生。所以这里**不**报错，看到的是变换前的类型（这正是我们要的模型）。
  const transformed = describeSchema(z.object({ a: z.string().transform((v) => v.length) }));
  assert.equal(
    transformed.kind === "object" ? transformed.fields[0]?.type.kind : undefined,
    "string",
  );
});

test("三端渲染：整数、可选、枚举、wire 名都要对得上", () => {
  const schemas = describeAll();
  const swift = renderSwift(schemas);
  const kotlin = renderKotlin(schemas);
  const arkts = renderArkTs(schemas);

  assert.match(swift, /public let rowId: Int/u, "Swift 里 rowId 必须是 Int");
  assert.match(swift, /public let previewRef: String\?/u, "可选字段要带 ?");
  assert.match(
    swift,
    /case `output_text` = "output\.text"/u,
    "wire 名带点，Swift 的 case 名要合法",
  );
  assert.match(swift, /public enum HostCapabilitiesCompression/u, "字段级枚举提到顶层");

  assert.match(kotlin, /val rowId: Int,/u);
  assert.match(kotlin, /@SerialName\("output\.text"\) OUTPUT_TEXT,/u);
  assert.match(kotlin, /val previewRef: String\? = null,/u);
  assert.match(kotlin, /HostCapabilitiesCompression/u, "Kotlin 用同一个顶层名引用枚举");

  assert.match(
    arkts,
    /export type StreamablePath = "text" \| "inputText" \| "output\.text" \| "summaryText";/u,
  );
  assert.match(arkts, /export function parseAttachmentRef/u);
  assert.match(arkts, /return fail\("fileName"\);/u, "失败要带字段路径");
});

test("形状校验器与 ArkTS 生成物同一套规则：类型/必需性查，边界不查", () => {
  const target = describeSchema(PROTOCOL_SCHEMAS[0].schema);
  assert.equal(checkShape(target, { entityId: "a", rowId: 1 }).ok, true);
  assert.equal(checkShape(target, { entityId: "a" }).ok, false, "缺必需字段");
  assert.deepEqual(checkShape(target, { entityId: "a", rowId: "1" }), { ok: false, path: "rowId" });
  assert.equal(
    checkShape(target, { entityId: "a", rowId: -5 }).ok,
    true,
    "负数在形状层是合法的：边界（minimum）由宿主裁决，三端不重复实现",
  );
});

test("向量：宿主口径与形状口径并存，且宿主口径由 zod 现场复核过", async () => {
  const vectors = JSON.parse(await readFile(join(protocolRoot, "vectors.json"), "utf8")) as {
    vectors: readonly { accepted: boolean; name: string; schema: string; shapeAccepted: boolean }[];
  };
  assert.ok(vectors.vectors.length >= 10);
  const byName = new Map(PROTOCOL_SCHEMAS.map((entry) => [entry.name, entry.schema]));
  for (const vector of vectors.vectors) {
    const schema = byName.get(vector.schema);
    assert.ok(schema !== undefined, `向量引用了未知 schema：${vector.schema}`);
    assert.equal(
      schema.safeParse(vectorJsonOf(vector)).success,
      vector.accepted,
      `向量「${vector.name}」的宿主口径与 schema 不一致`,
    );
  }
  // 形状口径必须与生成时现算的一致（不是手写的）。
  const recomputed = withShapeExpectations();
  assert.deepEqual(
    recomputed.map((vector) => [vector.name, vector.shapeAccepted]),
    vectors.vectors.map((vector) => [vector.name, vector.shapeAccepted]),
  );
  // 两种口径**本来就该有差异**：边界与 strict 只有宿主管——差异是设计，不是 bug。
  assert.ok(
    vectors.vectors.some((vector) => vector.accepted !== vector.shapeAccepted),
    "至少应有一条向量体现「宿主拒、形状过」的差异（否则说明边界没被覆盖）",
  );
});

test("漂移（FR-8.20）：仓库里的三端模型必须与 zod schema 逐字节一致", async () => {
  for (const output of buildOutputs()) {
    const onDisk = await readFile(join(protocolRoot, output.file), "utf8");
    assert.equal(
      onDisk,
      output.contents,
      `${output.file} 与 schema 不一致：跑 \`pnpm native:protocol\``,
    );
  }
});

/** 从**手写清单**里读回原始 json：生成物是它的序列化，比对自己即可。 */
function vectorJsonOf(vector: { name: string }): unknown {
  const found = PROTOCOL_VECTORS.find((entry) => entry.name === vector.name);
  if (found === undefined) throw new Error(`向量清单里没有：${vector.name}`);
  return found.json;
}
