/**
 * 协议 codegen（PRD-Quin-Work.md FR-8.20 + FR-8.21）。
 *
 * 为什么必须生成：三端各自手写 JSON 解析，必然在某次协议改动后漂移，
 * 而漂移的表现是"某端某个字段永远是 null"这种最难查的问题（R27 把它列为高风险，
 * 并要求"手写协议解析一律拒绝"）。真相源是 `packages/shared/quin-protocol-v4` 的 zod schema。
 *
 * 支持范围是**显式子集**，遇到不认识的东西**直接抛错**：
 * `z.object(...)`（含 `.strict()`）、`z.string()`、`z.number()/.int()`、`z.boolean()`、`z.literal()`、
 * `z.enum()`、`z.array()`、`.optional()/.nullable()/.default()`、由字面量组成的 `z.union()`、`z.unknown()`。
 *
 * **不支持的：**`.superRefine()` 这类跨字段校验、正则/邮箱/URL 校验、递归 schema、tuple、record。
 * 跨字段语义留在宿主侧：生成物里的校验器**只查形状**，原注释会带进生成物，
 * 免得有人以为末端也管那些规则。
 *
 * 三种输出的取舍：
 * - **未知字段一律忽略**（三端一致）：与既有合同测试"额外字段被忽略而不是拒绝——前向兼容"对齐，
 *   否则一边 strict 一边 ignore，向量就会在两端给出不同结论；
 * - 枚举字段生成**真枚举**（Swift/Kotlin）与**字面量联合**（ArkTS），wire 名用 `@SerialName` 保原样；
 * - ArkTS 没有反射式反序列化，所以额外生成**手写校验器**，并让失败带上 `path`（与测试向量里的
 *   `errorPath` 对得上：三端不仅要都拒绝，还要**拒绝在同一个字段上**）。
 */

import type { DescribedSchema, ObjectField, ObjectType } from "./schema.mts";
import { pascalCase, snakeUpper } from "./schema.mts";

const HEADER =
  "由 scripts/build-native-protocol.mts 生成，勿手改（改协议请改 packages/shared 的 zod schema）。";

// 对外 API 保持不变：CLI 与用例只从这一个入口拿东西。
export { PROTOCOL_SCHEMAS, checkShape, describeAll, describeSchema } from "./schema.mts";
export type { DescribedSchema, ObjectField, ObjectType } from "./schema.mts";

// ── Swift ──

/**
 * 字段级枚举**提到顶层**，名字是「外层类型 + 字段名」（`HostCapabilitiesCompression`）。
 * 为什么不嵌进结构体：Swift 外部引用要写 `Outer.Inner`，而 Kotlin 用顶层名——
 * 两端同名才不会在协议对齐时对不上号。
 */
function swiftFieldEnums(schema: DescribedSchema): readonly string[] {
  if (schema.type.kind !== "object") return [];
  const blocks: string[] = [];
  for (const field of schema.type.fields) {
    if (field.type.kind === "string" && field.type.enumValues !== undefined) {
      const cases = field.type.enumValues
        .map((value) => `    case \`${value.replace(/[^A-Za-z0-9_]/gu, "_")}\` = "${value}"`)
        .join("\n");
      blocks.push(
        `public enum ${schema.name}${pascalCase(field.name)}: String, Codable {\n${cases}\n}`,
      );
    }
  }
  return blocks;
}

function swiftType(type: ObjectType, owner: string, fieldName?: string): string {
  switch (type.kind) {
    case "string":
      // 字段级枚举是**顶层类型**（`外层名 + 字段名`）：与 Kotlin 侧同名，读起来一致。
      return type.enumValues === undefined
        ? "String"
        : `${owner}${pascalCase(fieldName ?? "value")}`;
    case "number":
      return type.integer ? "Int" : "Double";
    case "boolean":
      return "Bool";
    case "json":
      return "QuinJSONValue";
    case "literal":
      return typeof type.value === "boolean"
        ? "Bool"
        : typeof type.value === "number"
          ? "Double"
          : "String";
    case "array":
      return `[${swiftType(type.item, owner)}]`;
    case "object":
      throw new Error("嵌套对象无法在单文件里命名（子集不支持深层对象）");
  }
}

export function renderSwift(schemas: readonly DescribedSchema[]): string {
  const body: string[] = [];
  let usesJsonValue = false;
  for (const schema of schemas) {
    if (schema.type.kind === "string" && schema.type.enumValues !== undefined) {
      const cases = schema.type.enumValues
        .map((value) => `    case \`${value.replace(/[^A-Za-z0-9_]/gu, "_")}\` = "${value}"`)
        .join("\n");
      body.push(`public enum ${schema.name}: String, Codable {\n${cases}\n}`);
      continue;
    }
    if (schema.type.kind !== "object") {
      body.push(`public typealias ${schema.name} = ${swiftType(schema.type, schema.name)}`);
      continue;
    }
    const properties = schema.type.fields
      .map((field) => {
        if (field.type.kind === "json") usesJsonValue = true;
        const type = swiftType(field.type, schema.name, field.name);
        return `    public let ${field.name}: ${type}${field.optional ? "?" : ""}`;
      })
      .join("\n");
    body.push(...swiftFieldEnums(schema));
    body.push(`public struct ${schema.name}: Codable {\n${properties}\n}`);
  }

  const jsonValue = usesJsonValue
    ? `/// 兜底用的 JSON 值：协议里标为 unknown 的字段在末端只当"能解码就行"。\npublic enum QuinJSONValue: Codable {\n    case array([QuinJSONValue])\n    case bool(Bool)\n    case number(Double)\n    case object([String: QuinJSONValue])\n    case string(String)\n    case null\n\n    public init(from decoder: Decoder) throws {\n        let container = try decoder.singleValueContainer()\n        if container.decodeNil() {\n            self = .null\n        } else if let value = try? container.decode(Bool.self) {\n            self = .bool(value)\n        } else if let value = try? container.decode(Double.self) {\n            self = .number(value)\n        } else if let value = try? container.decode(String.self) {\n            self = .string(value)\n        } else if let value = try? container.decode([QuinJSONValue].self) {\n            self = .array(value)\n        } else if let value = try? container.decode([String: QuinJSONValue].self) {\n            self = .object(value)\n        } else {\n            throw DecodingError.dataCorruptedError(in: container, debugDescription: "无法识别的 JSON 值")\n        }\n    }\n\n    public func encode(to encoder: Encoder) throws {\n        var container = encoder.singleValueContainer()\n        switch self {\n        case .null: try container.encodeNil()\n        case let .bool(value): try container.encode(value)\n        case let .number(value): try container.encode(value)\n        case let .string(value): try container.encode(value)\n        case let .array(value): try container.encode(value)\n        case let .object(value): try container.encode(value)\n        }\n    }\n}\n`
    : "";

  return `// ${HEADER}
// 未知字段：Swift 的 JSONDecoder 默认忽略，这份生成物**不改**这个行为（与另外两端一致；见 native/README.md）。
import Foundation

${jsonValue}${body.join("\n\n")}
`;
}

// ── Kotlin ──

function kotlinType(type: ObjectType, owner: string, fieldName: string): string {
  switch (type.kind) {
    case "string":
      return type.enumValues === undefined ? "String" : `${owner}${pascalCase(fieldName)}`;
    case "number":
      return type.integer ? "Int" : "Double";
    case "boolean":
      return "Boolean";
    case "json":
      return "JsonElement";
    case "literal":
      return typeof type.value === "boolean"
        ? "Boolean"
        : typeof type.value === "number"
          ? "Double"
          : "String";
    case "array":
      return `List<${kotlinType(type.item, owner, fieldName)}>`;
    case "object":
      throw new Error("嵌套对象无法在单文件里命名（子集不支持深层对象）");
  }
}

export function renderKotlin(schemas: readonly DescribedSchema[]): string {
  const body: string[] = [];
  let usesJson = false;
  for (const schema of schemas) {
    if (schema.type.kind === "string" && schema.type.enumValues !== undefined) {
      const values = schema.type.enumValues
        .map((value) => `    @SerialName("${value}") ${snakeUpper(value)},`)
        .join("\n");
      body.push(`@Serializable\nenum class ${schema.name} {\n${values}\n}`);
      continue;
    }
    if (schema.type.kind !== "object") {
      body.push(`typealias ${schema.name} = ${kotlinType(schema.type, schema.name, "value")}`);
      continue;
    }
    const nested: string[] = [];
    const properties = schema.type.fields
      .map((field) => {
        if (field.type.kind === "json") usesJson = true;
        if (field.type.kind === "string" && field.type.enumValues !== undefined) {
          const values = field.type.enumValues
            .map((value) => `    @SerialName("${value}") ${snakeUpper(value)},`)
            .join("\n");
          nested.push(
            `@Serializable\nenum class ${schema.name}${pascalCase(field.name)} {\n${values}\n}`,
          );
        }
        const type = kotlinType(field.type, schema.name, field.name);
        return `    @SerialName("${field.name}")\n    val ${field.name}: ${type}${field.optional ? "? = null" : ""},`;
      })
      .join("\n");
    body.push(...nested);
    body.push(`@Serializable\ndata class ${schema.name}(\n${properties}\n)`);
  }

  return `// ${HEADER}
// 未知字段：这里给出的 Json 实例**忽略**未知键，与另外两端一致（见 native/README.md）。
package com.quinwork.protocol

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement

val QuinProtocolJson = Json { ignoreUnknownKeys = true }

${usesJson ? "" : ""}${body.join("\n\n")}
`;
}

// ── ArkTS ──

function arktsType(type: ObjectType): string {
  switch (type.kind) {
    case "string":
      return type.enumValues === undefined
        ? "string"
        : type.enumValues.map((value) => `"${value}"`).join(" | ");
    case "number":
      return "number";
    case "boolean":
      return "boolean";
    case "json":
      return "object";
    case "literal":
      return typeof type.value === "boolean"
        ? "boolean"
        : typeof type.value === "number"
          ? "number"
          : `"${type.value}"`;
    case "array":
      return `Array<${arktsType(type.item)}>`;
    case "object":
      throw new Error("嵌套对象无法在单文件里命名（子集不支持深层对象）");
  }
}

function arktsChecks(type: ObjectType, accessor: string, path: string, lines: string[]): void {
  switch (type.kind) {
    case "string":
      if (type.enumValues === undefined) {
        lines.push(`  if (typeof ${accessor} !== "string") return fail("${path}");`);
      } else {
        const allowed = type.enumValues.map((value) => `"${value}"`).join(", ");
        lines.push(
          `  if (typeof ${accessor} !== "string" || ![${allowed}].includes(${accessor})) return fail("${path}");`,
        );
      }
      return;
    case "number":
      lines.push(`  if (typeof ${accessor} !== "number") return fail("${path}");`);
      if (type.integer) {
        lines.push(`  if (!Number.isInteger(${accessor})) return fail("${path}");`);
      }
      return;
    case "boolean":
      lines.push(`  if (typeof ${accessor} !== "boolean") return fail("${path}");`);
      return;
    case "json":
      return;
    case "literal":
      lines.push(`  if (${accessor} !== ${JSON.stringify(type.value)}) return fail("${path}");`);
      return;
    case "array": {
      lines.push(`  if (!Array.isArray(${accessor})) return fail("${path}");`);
      const item = `${path.replace(/\./gu, "_")}_item`;
      lines.push(`  for (const ${item} of ${accessor}) {`);
      arktsChecks(type.item, item, path, lines);
      lines.push("  }");
      return;
    }
    case "object":
      throw new Error("嵌套对象无法在单文件里命名（子集不支持深层对象）");
  }
}

export function renderArkTs(schemas: readonly DescribedSchema[]): string {
  const interfaces: string[] = [];
  const validators: string[] = [];

  for (const schema of schemas) {
    if (schema.type.kind === "string" && schema.type.enumValues !== undefined) {
      interfaces.push(
        `export type ${schema.name} = ${schema.type.enumValues.map((value) => `"${value}"`).join(" | ")};`,
      );
      const allowed = schema.type.enumValues.map((value) => `"${value}"`).join(", ");
      validators.push(
        `export function parse${schema.name}(value: unknown): QuinParseResult<${schema.name}> {\n  if (typeof value !== "string" || ![${allowed}].includes(value)) return { ok: false, path: "" };\n  return { ok: true, value: value as ${schema.name} };\n}`,
      );
      continue;
    }
    if (schema.type.kind !== "object") {
      interfaces.push(`export type ${schema.name} = ${arktsType(schema.type)};`);
      continue;
    }

    const fields = schema.type.fields
      .map((field) => `  ${field.name}${field.optional ? "?" : ""}: ${arktsType(field.type)};`)
      .join("\n");
    interfaces.push(`export interface ${schema.name} {\n${fields}\n}`);

    const lines: string[] = [
      `export function parse${schema.name}(value: unknown): QuinParseResult<${schema.name}> {`,
      `  const fail = (path: string): QuinParseResult<${schema.name}> => { return { ok: false, path } };`,
      `  if (typeof value !== "object" || value === null || Array.isArray(value)) return fail("");`,
      `  const record = value as Record<string, unknown>;`,
    ];
    for (const field of schema.type.fields) {
      const accessor = `record["${field.name}"]`;
      if (field.optional) {
        lines.push(`  if (${accessor} !== undefined && ${accessor} !== null) {`);
        // 可选字段的检查多缩进一层：生成物是给人看的，读不出层级就等于没有类型信息。
        const nested: string[] = [];
        arktsChecks(field.type, accessor, field.name, nested);
        lines.push(...nested.map((line) => `  ${line}`));
        lines.push("  }");
      } else {
        arktsChecks(field.type, accessor, field.name, lines);
      }
    }
    lines.push(`  return { ok: true, value: value as ${schema.name} };`);
    lines.push("}");
    validators.push(lines.join("\n"));
  }

  return `// ${HEADER}
// 未知字段：**忽略**（与另外两端一致；见 native/README.md）。ArkTS 没有反射式反序列化，
// 所以这里给的是手写校验器：失败时带 path，便于与另外两端对齐"拒绝在同一个字段上"。

export type QuinParseResult<T> = { ok: true; value: T } | { ok: false; path: string };

${interfaces.join("\n\n")}

${validators.join("\n\n")}
`;
}
