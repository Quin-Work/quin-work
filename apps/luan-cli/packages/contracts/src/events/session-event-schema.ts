import { z } from "zod";
import { SessionEventType, type SessionEvent } from "./session.events.js";

/**
 * 会话事件的**帧**级运行时校验（PRD-Luan-Work.md FR-13.2 ①）。
 *
 * 会话事件会跨越进程、网络与存储边界（CLI ↔ desktop ↔ web ↔ 持久化），
 * 但 `SessionEvent.payload` 此前是 `unknown`，**没有任何运行时校验**——类型只在编译期存在，
 * 对端发来的字节不会被 TypeScript 检查。CLI AGENTS.md 对这类数据的要求是
 * 「优先使用可运行时校验的 schema 描述，而不仅是 TypeScript 类型」。
 *
 * **边界说明（刻意划的）**：这里只校验**帧**，`payload` 仍由消费它的那一方校验。
 * 理由是 payload 有上百种形态，逐个 schema 化是独立工程；而帧是**所有事件共用的**，
 * 它错了会同时影响全部下游（投影、重放、UI 归并），收益最大、成本最低。
 * `payload` 保持 `unknown` 是有意的——虚假的 `z.unknown()` 校验只会制造「已经验过」的错觉。
 */

const nonEmptyString = z.string().trim().min(1);

const sessionEventTypeValues = Object.values(SessionEventType) as [string, ...string[]];

/**
 * `timestamp` 在内存里是 `Date`，跨进程后是 ISO 字符串。
 *
 * 两条都接受并**归一化成 `Date`**：只接受字符串会让本地直接构造的事件验不过，
 * 只接受 Date 会让所有跨进程事件验不过。归一化比「让调用方自己转」可靠。
 */
const timestampSchema = z.union([z.date(), z.string().datetime({ offset: true }), z.string().datetime()]).transform(
  (value) => (value instanceof Date ? value : new Date(value)),
);

export const sessionEventEnvelopeSchema = z.object({
  id: nonEmptyString,
  payload: z.unknown(),
  // 序列号必须是非负整数：投影与重放依赖它排序，NaN / 负数 / 小数会静默破坏顺序。
  sequenceNumber: z.number().int().nonnegative(),
  sessionId: nonEmptyString,
  timestamp: timestampSchema,
  traceId: nonEmptyString,
  turnId: nonEmptyString.optional(),
  // 未知 type 必须**显式失败**，而不是被下游 reducer 静默忽略——
  // 静默忽略的表现是「某个版本之后部分事件不再生效」，极难定位。
  type: z.enum(sessionEventTypeValues),
});

export interface SessionEventEnvelopeParseFailure {
  /** 人类可读的问题列表；用于服务器侧日志，**不应**直接回给客户端。 */
  issues: string[];
  ok: false;
}

export type SessionEventEnvelopeParseResult =
  | { event: SessionEvent; ok: true }
  | SessionEventEnvelopeParseFailure;

/**
 * 校验并归一化一个事件帧。
 *
 * 返回判别式结果而不是抛错：事件的来源可能是网络或磁盘，调用方通常希望
 * 「跳过这条并记录」而不是中断整条流。
 */
export function parseSessionEventEnvelope(input: unknown): SessionEventEnvelopeParseResult {
  const parsed = sessionEventEnvelopeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((issue) => `${issue.path.join(".") || "<root>"}: ${issue.message}`),
      ok: false,
    };
  }

  // 校验通过后帧已经与 `SessionEvent` 形状一致（`payload` 故意保持 unknown）。
  return { event: parsed.data as unknown as SessionEvent, ok: true };
}

/** 类型侧断言：schema 覆盖的字段与 `SessionEvent` 一致（新增字段时这里会失败）。 */
type SchemaKeys = keyof z.infer<typeof sessionEventEnvelopeSchema>;
type MissingFromSchema = Exclude<keyof SessionEvent, SchemaKeys>;
export type _SessionEventFieldsCovered = MissingFromSchema extends never ? true : MissingFromSchema;
