/**
 * 跨语言测试向量（PRD-Luan-Work.md FR-8.21）。
 *
 * 向量是**手写**的（不是生成出来的样本）：只有人来挑"这些边界值"，才可能覆盖真正会出事的形状。
 * 但每条向量的**期望结论必须由 zod 现场复核**：声明 `accepted: true` 就得真的解析通过，
 * 声明 `accepted: false` 就得真的失败、且失败路径与 `errorPath` 一致——对不上就让生成失败。
 * 这样向量本身就是"真相源说了什么"，而不是"我以为真相源会说什么"。
 *
 * 每条向量的形状：
 * ```jsonc
 * { "schema": "AttachmentRef", "name": "缺 fileName 要被拒", "json": { ... }, "accepted": false, "errorPath": "fileName" }
 * ```
 */

import { z } from "zod";
import { checkShape, describeSchema, PROTOCOL_SCHEMAS } from "./schema.mts";

export interface ProtocolVector {
  /**
   * 宿主（zod）是否接受。边界规则（`minimum`/`minLength`）与跨字段规则都在宿主这一侧。
   */
  readonly accepted: boolean;
  /** 被拒时必须给出**失败字段的路径**（三端不仅要都拒绝，还要拒绝在同一个字段上）。 */
  readonly errorPath?: string | undefined;
  readonly json: unknown;
  readonly name: string;
  readonly schema: string;
}

export const PROTOCOL_VECTORS: readonly ProtocolVector[] = [
  {
    accepted: true,
    json: { entityId: "row-1", rowId: 0 },
    name: "最小合法行目标（rowId 可以为 0）",
    schema: "ConversationRowTarget",
  },
  {
    accepted: false,
    errorPath: "rowId",
    json: { entityId: "row-1", rowId: -1 },
    name: "rowId 为负要被拒",
    schema: "ConversationRowTarget",
  },
  {
    accepted: false,
    errorPath: "rowId",
    json: { entityId: "row-1", rowId: "3" },
    name: "rowId 传字符串（旧客户端常见的宽容写法）要被拒",
    schema: "ConversationRowTarget",
  },
  {
    accepted: false,
    errorPath: "entityId",
    json: { entityId: 3, rowId: 1 },
    name: "entityId 不是字符串要被拒",
    schema: "ConversationRowTarget",
  },
  {
    // 注意：`ConversationRowTarget` 是 `.strict()` 的，宿主**会拒**多余字段；
    // 生成的原生模型只查形状、忽略未知字段（差异有意，见 native/README.md），
    // 所以"忽略多余字段"这条只在非 strict 的 schema 上断言。
    accepted: true,
    json: {
      binaryFrames: false,
      compression: "none",
      extra: "ignored",
      localTerminal: true,
      nativeDialogs: true,
    },
    name: "非 strict 的 schema：多余字段被忽略（前向兼容）",
    schema: "HostCapabilities",
  },
  {
    accepted: false,
    // `.strict()` 的失败发生在**对象层**（zod 的 unrecognized_keys 没有字段路径），所以路径是空串。
    errorPath: "",
    json: { entityId: "row-1", extra: "ignored", rowId: 2 },
    name: "strict 的 schema：多余字段被拒（宿主口径，真相源如此）",
    schema: "ConversationRowTarget",
  },
  {
    accepted: true,
    json: "output.text",
    name: "合法流式路径",
    schema: "StreamablePath",
  },
  {
    accepted: false,
    // 顶层是枚举：失败路径为空（没有"哪个字段"可言）。
    errorPath: "",
    json: "output_text",
    name: "流式路径写错（下划线）要被拒",
    schema: "StreamablePath",
  },
  {
    accepted: true,
    json: { binaryFrames: false, compression: "none", localTerminal: true, nativeDialogs: true },
    name: "最小合法握手能力（可选字段全缺）",
    schema: "HostCapabilities",
  },
  {
    accepted: false,
    errorPath: "compression",
    json: { binaryFrames: false, compression: "gzip", localTerminal: true, nativeDialogs: true },
    name: "压缩算法不在枚举里要被拒",
    schema: "HostCapabilities",
  },
  {
    accepted: false,
    errorPath: "nativeDialogs",
    json: { binaryFrames: false, compression: "none", localTerminal: true },
    name: "缺必填能力位要被拒",
    schema: "HostCapabilities",
  },
  {
    accepted: false,
    errorPath: "workspaceHookReview",
    json: {
      binaryFrames: false,
      compression: "none",
      localTerminal: true,
      nativeDialogs: true,
      workspaceHookReview: "yes",
    },
    name: "可选位给了错类型也要被拒（可空 ≠ 任意类型）",
    schema: "HostCapabilities",
  },
  {
    accepted: true,
    json: { bytes: 1024, fileName: "a.txt", mime: "text/plain", ref: "blob:1" },
    name: "最小合法附件引用（previewRef 可缺）",
    schema: "AttachmentRef",
  },
  {
    accepted: false,
    errorPath: "fileName",
    json: { bytes: 1024, mime: "text/plain", ref: "blob:1" },
    name: "缺 fileName 要被拒",
    schema: "AttachmentRef",
  },
];

/** 用 zod 复核每条向量的声明是否成立；不成立就抛（防止把错误期望烧进向量）。 */
export function verifyVectors(
  schemas: readonly { readonly name: string; readonly schema: z.ZodType }[],
  vectors: readonly ProtocolVector[] = PROTOCOL_VECTORS,
): void {
  const byName = new Map(schemas.map((entry) => [entry.name, entry.schema]));
  for (const vector of vectors) {
    const schema = byName.get(vector.schema);
    if (schema === undefined) {
      throw new Error(`向量 ${vector.name} 引用了未声明的 schema：${vector.schema}`);
    }
    const result = schema.safeParse(vector.json);
    if (result.success !== vector.accepted) {
      throw new Error(
        `向量「${vector.name}」的期望与 schema 不符：声明 accepted=${String(vector.accepted)}，实际 ${result.success ? "通过" : "失败"}`,
      );
    }
    if (!result.success) {
      const firstPath = result.error.issues[0]?.path.join(".") ?? "";
      if (vector.errorPath !== undefined && firstPath !== vector.errorPath) {
        throw new Error(
          `向量「${vector.name}」的失败路径对不上：声明 ${vector.errorPath}，实际 ${firstPath}`,
        );
      }
      if (vector.errorPath === undefined) {
        throw new Error(`向量「${vector.name}」被拒但没写 errorPath（三端要对齐失败位置）`);
      }
    }
    if (result.success && vector.errorPath !== undefined) {
      throw new Error(`向量「${vector.name}」声明了 errorPath 但其实是合法输入`);
    }
  }
}

/**
 * 形状层是否接受（类型与必需性）。生成时**现算**，不手写：
 * 三端共用的就是这一层，手写期望等于让人去猜生成物会怎么判。
 */
export interface EmittedVector extends ProtocolVector {
  readonly shapeAccepted: boolean;
}

export function withShapeExpectations(
  vectors: readonly ProtocolVector[] = PROTOCOL_VECTORS,
): readonly EmittedVector[] {
  const byName = new Map(PROTOCOL_SCHEMAS.map((entry) => [entry.name, entry.schema]));
  return vectors.map((vector) => {
    const schema = byName.get(vector.schema);
    if (schema === undefined) {
      throw new Error(`向量 ${vector.name} 引用了未声明的 schema：${vector.schema}`);
    }
    const shape = checkShape(describeSchema(schema), vector.json);
    return { ...vector, shapeAccepted: shape.ok };
  });
}

export function renderVectorsFile(vectors: readonly ProtocolVector[]): string {
  return `${JSON.stringify(
    {
      // 三端各自的测试都读这一份：同一份 JSON，三端结论必须一致（FR-8.21）。
      note: "由 scripts/build-native-protocol.mts 生成；期望结论已由 zod 现场复核。",
      // 两种期望并存，含义写清楚：宿主口径（含边界）与末端形状口径（只查类型）。
      vectors: withShapeExpectations(vectors),
    },
    null,
    2,
  )}\n`;
}
