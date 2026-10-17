import { describe, expect, it } from "vitest";
import {
  KIMI_CONTINUATION_REMINDER_BODY,
  KIMI_SUMMARY_PREFIX,
  buildElisionNotice,
  buildKimiCompactionInstruction,
  buildRecoveryFooter,
} from "../src/compact/kimi-prompt.js";
import { buildCompactPrompt } from "../src/compact/prompt.js";

describe("Kimi 压缩指令", () => {
  it("包含交接摘要的核心要求与 text-only 约束", () => {
    const prompt = buildKimiCompactionInstruction(undefined);
    expect(prompt).toContain("Create a handoff summary");
    expect(prompt).toContain("Do not call any tools");
    expect(prompt).toContain("same language the conversation has been using");
  });

  it("包含 TODO 禁止转录条款（TODO 由活版本重挂）", () => {
    expect(buildKimiCompactionInstruction(undefined)).toContain("do not transcribe it");
  });

  it("带自定义指令时追加 Optional user instruction 段", () => {
    const prompt = buildKimiCompactionInstruction("保留所有文件路径");
    expect(prompt).toContain("Optional user instruction:");
    expect(prompt).toContain("保留所有文件路径");
  });

  it("buildCompactPrompt 已切换到 Kimi 模板（保留函数名兼容调用方）", () => {
    expect(buildCompactPrompt(undefined)).toContain("Create a handoff summary");
  });
});

describe("Kimi 摘要前缀与注入正文", () => {
  it("摘要前缀说明压缩事实与验证要求", () => {
    expect(KIMI_SUMMARY_PREFIX).toContain("has been compacted");
    expect(KIMI_SUMMARY_PREFIX).toContain("verify that yourself");
  });

  // Task 9（A1）审查移交：三处方向性文案中性化——不假设 preserved 消息/摘要/脚注
  // 相对彼此的位置（live 与冷恢复布局顺序不同），以下断言锁定中性表述防回退。
  it("摘要前缀对用户消息保留的表述布局中性", () => {
    expect(KIMI_SUMMARY_PREFIX).toContain(
      "The user messages preserved in this context are verbatim from the compacted conversation",
    );
    expect(KIMI_SUMMARY_PREFIX).not.toContain("earlier in this context");
  });

  it("elision 注记包含省略 token 数且不含嵌套 system-reminder 标签", () => {
    const body = buildElisionNotice(1234);
    expect(body).toContain("1234");
    expect(body).toContain("oldest user input");
    expect(body).toContain("covered by the compaction summary in this context");
    expect(body).not.toContain("at the end of the conversation");
    expect(body).not.toContain("<system-reminder>"); // 正文裸体，由 attachment 入口统一包裹
  });

  it("continuation 提醒为固定正文", () => {
    expect(KIMI_CONTINUATION_REMINDER_BODY).toContain(
      "Context compaction is complete",
    );
  });
});

describe("Kimi 恢复脚注", () => {
  it("给出路径、窗口区间与读取方法", () => {
    const footer = buildRecoveryFooter("C:\\data\\compactions\\s1\\c1.jsonl", [
      { index: 1, startLine: 1, endLine: 40, summarized: false },
      { index: 2, startLine: 41, endLine: 120, summarized: true },
    ]);
    expect(footer).toContain("## Context Recovery");
    expect(footer).toContain("C:\\data\\compactions\\s1\\c1.jsonl");
    expect(footer).toContain("window 2: lines 41-120");
    expect(footer).toContain("← the conversation this note summarizes");
    expect(footer).toContain("Grep");
    // Task 9（A1）：恢复脚注首句不再假设"脚注之前"即是全部原文（布局中性）。
    expect(footer).toContain("The compacted conversation is still on disk");
    expect(footer).not.toContain("Everything before this note");
  });

  it("省略号行为可单窗口渲染", () => {
    const footer = buildRecoveryFooter("/tmp/x.jsonl", [
      { index: 1, startLine: 1, endLine: 88, summarized: true },
    ]);
    expect(footer).toContain("window 1: lines 1-88");
  });
});
