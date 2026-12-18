import { describe, expect, it } from "vitest";
import {
  parseV4VisibleSlashCommand,
  resolveConversationSubmission,
  resolveReplacementSubmission,
} from "../src/quin-protocol-v4/submission.js";

describe("resolveReplacementSubmission", () => {
  it("旧客户端不传 replacementKind 时按原消息 kind 解码", () => {
    expect(
      resolveReplacementSubmission({ text: "普通问题", originalKind: "sendText" }),
    ).toEqual({ kind: "sendText", text: "普通问题" });
    expect(
      resolveReplacementSubmission({ text: "新的目标", originalKind: "sendGoalCommand" }),
    ).toEqual({
      kind: "sendGoalCommand",
      objective: "新的目标",
      displayText: "新的目标",
    });
  });

  it("旧客户端把消息编辑成 /compact 时仍被识别为 compact", () => {
    expect(
      resolveReplacementSubmission({ text: "/compact", originalKind: "sendText" }),
    ).toEqual({ kind: "compact", displayText: "/compact" });
  });

  it("新客户端显式声明 replacementKind 时按本次输入重新解析", () => {
    expect(
      resolveReplacementSubmission({
        text: "/side 帮我看下这个函数",
        replacementKind: "createSelectionSideSession",
        originalKind: "sendText",
      }),
    ).toEqual({
      kind: "createSelectionSideSession",
      command: "side",
      text: "帮我看下这个函数",
      displayText: "/side 帮我看下这个函数",
    });
  });

  it("附件与结构化上下文会让 slash 解析失效，回落到纯文本", () => {
    expect(
      resolveReplacementSubmission({
        text: "/goal 目标",
        replacementKind: "sendText",
        originalKind: "sendText",
        attachments: [{ ref: "/tmp/a.txt" }],
      }),
    ).toEqual({ kind: "sendText", text: "/goal 目标" });
    expect(
      resolveReplacementSubmission({
        text: "/compact",
        replacementKind: "compact",
        originalKind: "sendText",
        contextAttachmentCount: 1,
      }),
    ).toEqual({ kind: "sendText", text: "/compact" });
  });
});

describe("resolveConversationSubmission", () => {
  it("未启用副会话命令时 /side 不是命令", () => {
    expect(resolveConversationSubmission("/side hi")).toEqual({ kind: "sendText", text: "/side hi" });
  });

  it("启用后 /btw 变成选择副会话", () => {
    expect(
      resolveConversationSubmission("/btw hi", [], { enabledCommandNames: ["side", "btw"] }),
    ).toEqual({
      kind: "createSelectionSideSession",
      command: "btw",
      text: "hi",
      displayText: "/btw hi",
    });
  });
});

describe("parseV4VisibleSlashCommand", () => {
  it("goal 的 action 与 replace 前缀", () => {
    expect(parseV4VisibleSlashCommand("/goal replace 新目标")).toEqual({
      kind: "sendGoalCommand",
      objective: "新目标",
      displayText: "/goal replace 新目标",
    });
    expect(parseV4VisibleSlashCommand("/goal resume")).toEqual({
      kind: "resumeGoal",
      displayText: "/goal resume",
    });
    expect(parseV4VisibleSlashCommand("/goal pause")).toEqual({
      kind: "unsupportedGoal",
      action: "pause",
      displayText: "/goal pause",
    });
    expect(parseV4VisibleSlashCommand("/goal")).toEqual({
      kind: "emptyGoal",
      displayText: "/goal",
    });
  });
});
