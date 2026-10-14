/**
 * 协议描述层（PRD-Quin-Work.md FR-8.20）：把 zod schema 变成一份与语言无关的中间表示。
 *
 * 单独一个文件的原因：这一层是**协议语义**（支持哪些结构、边界规则放哪儿、形状校验怎么算），
 * 而 `generate.mts` 是**各语言的写法**。两者改动的原因完全不同，混在一起会让"改渲染"看起来像"改协议"。
 */

import { z } from "zod";
import { attachmentRefSchema } from "../../packages/shared/src/quin-protocol-v4/attachment-ref.js";
import {
  conversationRowTargetSchema,
  streamablePathSchema,
} from "../../packages/shared/src/quin-protocol-v4/core.js";
import { hostCapabilitiesSchema } from "../../packages/shared/src/quin-protocol-v4/transport.js";

export type ObjectType =
  | { readonly kind: "array"; readonly item: ObjectType }
  | { readonly kind: "boolean" }
  | { readonly kind: "json" }
  | { readonly kind: "literal"; readonly value: string | number | boolean }
  | { readonly kind: "number"; readonly integer: boolean }
  | {
      readonly kind: "object";
      readonly fields: readonly ObjectField[];
      /** `.strict()` 的 schema：宿主会拒未知字段（原生端只查形状，差异见 native/README.md）。 */
      readonly strict: boolean;
    }
  | { readonly kind: "string"; readonly enumValues?: readonly string[] | undefined };

export interface ObjectField {
  readonly name: string;
  readonly optional: boolean;
  readonly type: ObjectType;
}

const MAX_DEPTH = 12;

/**
 * 描述一个 schema：走 **zod 的公开 API** `z.toJSONSchema`，而不是读它的私有 `_def`。
 *
 * 为什么不用 `_def`：那是内部结构，升级 zod 就变（实测 v4 的 `int` 校验从 `kind: "int"`
 * 变成 `format: "safeint"`，读 `_def` 的代码会安静地退化成"所有数字都是 Double"）。
 * JSON Schema 是稳定的交换格式，且 `io: "input"` 正好表达"客户端**发过来的**形状"：
 * `.transform()` 这类只在宿主侧发生的处理因此在生成物里"看不见"——那是对的，
 * 变换后的值从不跨线（跨线的是变换前的形状）。
 *
 * 支持范围是显式子集，遇到不认识的结构直接抛错（三端各错一点比直接失败糟糕得多）。
 */
export function describeSchema(schema: unknown, depth = 0): ObjectType {
  if (depth > MAX_DEPTH) throw new Error("schema 嵌套过深（可能有递归）");
  let jsonSchema: Record<string, unknown>;
  try {
    jsonSchema = z.toJSONSchema(schema as z.ZodType, { io: "input" }) as Record<string, unknown>;
  } catch (error) {
    throw new Error(
      `无法把这个 schema 转成 JSON Schema（多半是子集之外的结构，如 transform/递归）：${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return describeJsonSchema(jsonSchema, depth);
}

/**
 * 这些结构一律拒绝。
 *
 * `pattern` / `format` 也在里面，不是因为它们难，而是因为**三端做不到一致**：
 * 我们不会为此生成三个正则引擎，而"某一端少查一条正则"正是最难发现的漂移。
 * 数值/长度边界（`minimum` / `minLength` …）反过来**允许**：它们由宿主裁决，
 * 生成物只查形状——这条边界写在 native/README.md 里。
 */
const UNSUPPORTED_KEYS = [
  "$ref",
  "allOf",
  "anyOf",
  "oneOf",
  "not",
  "patternProperties",
  "pattern",
  "format",
] as const;

function describeJsonSchema(node: Record<string, unknown>, depth: number): ObjectType {
  for (const key of UNSUPPORTED_KEYS) {
    if (node[key] !== undefined) {
      throw new Error(`JSON Schema 里的 ${key} 无法生成三端模型（子集不支持）`);
    }
  }

  if (Array.isArray(node.enum)) {
    const values = node.enum as readonly unknown[];
    if (node.type === "string") {
      if (!values.every((value) => typeof value === "string")) {
        throw new Error("string 枚举里混了非字符串值");
      }
      return values.length === 1
        ? { kind: "literal", value: values[0] as string }
        : { enumValues: values as readonly string[], kind: "string" };
    }
    if (values.length === 1) {
      return { kind: "literal", value: values[0] as string | number | boolean };
    }
    throw new Error("混合类型的 enum 无法表达（子集不支持）");
  }

  if (node.const !== undefined) {
    return { kind: "literal", value: node.const as string | number | boolean };
  }

  switch (node.type) {
    case "object": {
      const properties = (node.properties ?? {}) as Record<string, Record<string, unknown>>;
      const required = new Set((node.required ?? []) as readonly string[]);
      const additional = node.additionalProperties;
      if (additional !== undefined && additional !== false) {
        throw new Error("additionalProperties 非 false 无法表达（子集不支持）");
      }
      const fields: ObjectField[] = Object.entries(properties).map(([name, field]) => ({
        name,
        optional: !required.has(name),
        type: describeJsonSchema(field, depth + 1),
      }));
      return { fields, kind: "object", strict: additional === false };
    }
    case "array":
      if (node.items === undefined) throw new Error("数组缺少 items，无法表达元素类型");
      return {
        item: describeJsonSchema(node.items as Record<string, unknown>, depth + 1),
        kind: "array",
      };
    case "string":
      return { kind: "string" };
    case "integer":
      return { integer: true, kind: "number" };
    case "number":
      return { integer: false, kind: "number" };
    case "boolean":
      return { kind: "boolean" };
    case "null":
      throw new Error("裸 null 类型无法表达（子集不支持）");
    case undefined:
      // 没有 type 的 schema：`z.unknown()` / `z.any()` 就是这样，映射成"能解码就行"的 JSON 值。
      return { kind: "json" };
    default:
      throw new Error(`不支持的 JSON Schema 类型：${String(node.type)}`);
  }
}

/**
 * **形状层**校验（只查类型与必需性，不查数值/长度边界）。
 *
 * 与 ArkTS 生成物同一套规则：边界（`minimum`/`minLength` 等）与跨字段规则由宿主裁决，
 * 三端不重复实现——否则每端会长出自己的一套边界，那正是漂移的来源（见 native/README.md）。
 */
export function checkShape(
  type: ObjectType,
  value: unknown,
  path = "",
): { readonly ok: boolean; readonly path: string } {
  switch (type.kind) {
    case "boolean":
      return typeof value === "boolean" ? { ok: true, path } : { ok: false, path };
    case "number":
      if (typeof value !== "number") return { ok: false, path };
      if (type.integer && !Number.isInteger(value)) return { ok: false, path };
      return { ok: true, path };
    case "string":
      if (typeof value !== "string") return { ok: false, path };
      if (type.enumValues !== undefined && !type.enumValues.includes(value)) {
        return { ok: false, path };
      }
      return { ok: true, path };
    case "literal":
      return value === type.value ? { ok: true, path } : { ok: false, path };
    case "json":
      return { ok: true, path };
    case "array": {
      if (!Array.isArray(value)) return { ok: false, path };
      for (const item of value) {
        const result = checkShape(type.item, item, path);
        if (!result.ok) return result;
      }
      return { ok: true, path };
    }
    case "object": {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return { ok: false, path };
      }
      const record = value as Record<string, unknown>;
      for (const field of type.fields) {
        const fieldValue = record[field.name];
        if (fieldValue === undefined) {
          if (!field.optional) return { ok: false, path: field.name };
          continue;
        }
        const result = checkShape(field.type, fieldValue, field.name);
        if (!result.ok) return result;
      }
      return { ok: true, path };
    }
  }
}

/** 生成哪些 schema（**只增不删**：这里的名字就是三端要用的类型名）。 */
export const PROTOCOL_SCHEMAS = [
  { name: "ConversationRowTarget", schema: conversationRowTargetSchema },
  { name: "StreamablePath", schema: streamablePathSchema },
  { name: "HostCapabilities", schema: hostCapabilitiesSchema },
  { name: "AttachmentRef", schema: attachmentRefSchema },
] as const;

export interface DescribedSchema {
  readonly name: string;
  readonly type: ObjectType;
}

export function describeAll(
  schemas: readonly { readonly name: string; readonly schema: unknown }[] = PROTOCOL_SCHEMAS,
): readonly DescribedSchema[] {
  return schemas.map((entry) => ({ name: entry.name, type: describeSchema(entry.schema) }));
}

// ── 命名 ──

export function pascalCase(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function snakeUpper(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/gu, "$1_$2")
    .replace(/[^A-Za-z0-9]+/gu, "_")
    .toUpperCase();
}
