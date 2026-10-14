import { describe, expect, it } from "vitest";
import { conversationActivityFactSchema } from "../src/quin-protocol-v4/index.js";

const base = {
  version: 1 as const,
  eventId: "event-1",
  eventSeq: 1,
  occurredAt: 1_700_000_000_000,
  sessionId: "session-1",
};

describe("ConversationActivityFact schema", () => {
  it("只留本地功能消费的四种 kind：轮次起止、工具生命周期、权限生命周期", () => {
    for (const fact of [
      { ...base, kind: "turn.started" },
      { ...base, kind: "turn.terminal", status: "success" },
      { ...base, kind: "tool.lifecycle", phase: "completed", toolCallId: "tool-1" },
      { ...base, kind: "permission.lifecycle", phase: "denied", toolCallId: "tool-1" },
    ]) {
      expect(conversationActivityFactSchema.parse(fact).kind).toBe(fact.kind);
    }
  });

  it("纯分析用的 kind 不再进协议：模型请求状态 / 流式分片 / token / 子代理 / 工作流 / 压缩", () => {
    for (const fact of [
      { ...base, kind: "model.request.status" },
      { ...base, kind: "stream.chunk" },
      { ...base, kind: "usage.delta" },
      { ...base, kind: "subagent.lifecycle" },
      { ...base, kind: "workflow.lifecycle" },
      { ...base, kind: "compaction.terminal" },
    ]) {
      expect(conversationActivityFactSchema.safeParse(fact).success).toBe(false);
    }
  });

  it("轮次事实只带身份：prompt、工具入参、归因字段一律被 strict 挡下", () => {
    const started = conversationActivityFactSchema.parse({ ...base, kind: "turn.started" });
    expect(started).not.toHaveProperty("sourceCommandId");
    expect(started).not.toHaveProperty("memoryEnabled");
    for (const forbidden of [
      { prompt: "private prompt" },
      { workspacePath: "/private/workspace" },
      { sourceCommandId: "command-1" },
      { automationId: "automation-1" },
      { offPeakTaskId: "offpeak-1" },
      { memoryEnabled: true },
    ]) {
      expect(() => conversationActivityFactSchema.parse({ ...started, ...forbidden })).toThrow();
    }
    expect(() =>
      conversationActivityFactSchema.parse({ ...started, kind: "turn.terminal" }),
    ).toThrow();
  });

  it("工具事实只留审计需要的判定字段：性能与子代理关联不再穿透", () => {
    const valid = conversationActivityFactSchema.parse({
      ...base,
      kind: "tool.lifecycle",
      phase: "completed",
      toolCallId: "tool-1",
      toolName: "Bash",
      destructive: true,
    });
    expect(valid).toMatchObject({ phase: "completed", destructive: true });
    for (const forbidden of [
      { performance: { totalMs: 20 } },
      { totalMs: 20 },
      { commandHash: "0123456789abcdef" },
      { input: { path: "/secret" } },
      { output: "private tool output" },
      { parentToolCallId: "parent-tool-1" },
      { childSessionId: "child-session-1" },
      { skillQualifiedName: "document-skills:pptx" },
    ]) {
      expect(() => conversationActivityFactSchema.parse({ ...valid, ...forbidden })).toThrow();
    }
  });

  it("权限事实只留沙箱判定所需字段：decision / requestId 不再穿透", () => {
    const valid = conversationActivityFactSchema.parse({
      ...base,
      kind: "permission.lifecycle",
      phase: "denied",
      toolCallId: "tool-1",
      toolName: "Write",
      ruleId: "rule.sandbox.filesystem-read-only",
      denialSource: "sandbox",
    });
    expect(valid).toMatchObject({ denialSource: "sandbox" });
    for (const forbidden of [
      { decision: "deny" },
      { requestId: "request-1" },
      { reason: "Sandbox profile is read-only" },
      { childSessionId: "child-session-1" },
      { denialSource: "os" },
    ]) {
      expect(() => conversationActivityFactSchema.parse({ ...valid, ...forbidden })).toThrow();
    }
  });
});
