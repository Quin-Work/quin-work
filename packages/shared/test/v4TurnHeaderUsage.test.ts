import { describe, expect, it } from "vitest";
import { turnHeaderRowSchema } from "../src/quin-protocol-v4/rows.js";

const OPTIONAL_USAGE_FIELDS = [
  "inputTokens",
  "cacheReadTokens",
  "cacheWriteTokens",
  "reasoningTokens",
  "modelRequestCount",
  "toolCallCount",
  "timeToFirstTokenMs",
] as const;

// 最小合法 turnHeader 行（Task 1 之前就存在的形状），用于验证旧快照解析不报错。
const LEGACY_TURN_HEADER = {
  rowId: 7,
  turnId: "turn-1",
  createdAt: 1_760_000_000_000,
  createdAtSeq: 3,
  kind: "turnHeader" as const,
  origin: "userInput" as const,
  state: "completedSuccess" as const,
  startedAt: 1_760_000_000_000,
};

describe("turnHeader 用量字段", () => {
  it("全部为可选，旧快照缺失时不报错", () => {
    for (const field of OPTIONAL_USAGE_FIELDS) {
      const schema = turnHeaderRowSchema.shape[field];
      expect(schema, field).toBeDefined();
      expect(schema.isOptional(), field).toBe(true);
    }
  });

  it("完整旧式 turnHeader 行（不含新增用量键）可解析", () => {
    const parsed = turnHeaderRowSchema.parse(LEGACY_TURN_HEADER);
    expect(parsed).toMatchObject(LEGACY_TURN_HEADER);
    for (const field of OPTIONAL_USAGE_FIELDS) {
      expect((parsed as Record<string, unknown>)[field], field).toBeUndefined();
    }
  });

  it("带满 7 个新字段的整行可解析且字段值原样保留", () => {
    const usage = {
      inputTokens: 1_200,
      cacheReadTokens: 500,
      cacheWriteTokens: 100,
      reasoningTokens: 30,
      modelRequestCount: 2,
      toolCallCount: 3,
      timeToFirstTokenMs: 1_400,
    } as const;
    const parsed = turnHeaderRowSchema.parse({ ...LEGACY_TURN_HEADER, ...usage });
    for (const [field, value] of Object.entries(usage)) {
      expect((parsed as Record<string, unknown>)[field], field).toBe(value);
    }
  });

  it("新字段接受合法值", () => {
    const parsed = turnHeaderRowSchema.shape.inputTokens.parse(1234);
    expect(parsed).toBe(1234);
    expect(turnHeaderRowSchema.shape.timeToFirstTokenMs.parse(4900)).toBe(4900);
  });

  it("拒绝负数", () => {
    expect(turnHeaderRowSchema.shape.outputTokens.safeParse(-1).success).toBe(false);
    expect(turnHeaderRowSchema.shape.cacheReadTokens.safeParse(-1).success).toBe(false);
  });
});
