// 判定纯函数表驱动测试：空输入 / 模板变量 / 前导结构化标签剥离 / @提及边界 / 内部结构化内容。
import { describe, expect, it } from "vitest";
import { analyzePromptPolishEligibility } from "../src/v4/composer/promptPolishEligibility.js";

describe("analyzePromptPolishEligibility", () => {
  it("空输入 → empty", () => {
    expect(analyzePromptPolishEligibility("", [])).toEqual({
      prefix: "",
      prompt: "",
      disabledReason: "empty",
    });
    expect(analyzePromptPolishEligibility("   \n ", [])).toMatchObject({
      disabledReason: "empty",
    });
  });

  it("全文命中模板变量 → template", () => {
    expect(analyzePromptPolishEligibility("生成 {{name}} 的周报", [])).toMatchObject({
      disabledReason: "template",
      prompt: "",
    });
    expect(analyzePromptPolishEligibility("{{变量}}", [])).toMatchObject({
      disabledReason: "template",
    });
  });

  it("普通正文 → 可优化（disabledReason: null）", () => {
    expect(analyzePromptPolishEligibility("帮我写周报", [])).toEqual({
      prefix: "",
      prompt: "帮我写周报",
      disabledReason: null,
    });
  });

  it("剥离前导 [[skill:xxx]] 标签（含尾随空白进 prefix）", () => {
    expect(analyzePromptPolishEligibility("[[skill:weekly]] 帮我写周报", [])).toEqual({
      prefix: "[[skill:weekly]] ",
      prompt: "帮我写周报",
      disabledReason: null,
    });
  });

  it("连续剥离多个前导标签（skill + quick_action）", () => {
    const result = analyzePromptPolishEligibility(
      "[[skill:a]] [[quick_action:b]]  正文",
      [],
    );
    expect(result.prefix).toBe("[[skill:a]] [[quick_action:b]]  ");
    expect(result.prompt).toBe("正文");
    expect(result.disabledReason).toBeNull();
  });

  it("前导 @提及：命中 mentionTokens 才剥离，含尾随空白", () => {
    expect(analyzePromptPolishEligibility("@张三 写周报", ["张三", "李四"])).toEqual({
      prefix: "@张三 ",
      prompt: "写周报",
      disabledReason: null,
    });
  });

  it("@提及按 token 长度降序尝试（@张三丰 优先于 @张三）", () => {
    const result = analyzePromptPolishEligibility("@张三丰 写字", ["张三", "张三丰"]);
    expect(result.prefix).toBe("@张三丰 ");
    expect(result.prompt).toBe("写字");
  });

  it("@提及后必须是空白/标点/串尾：@张三 写（后接「写」字不算）", () => {
    // token「张三」后面紧跟「丰」——不是空白或允许的标点 → 不剥离。
    expect(analyzePromptPolishEligibility("@张三丰写字", ["张三"])).toMatchObject({
      prefix: "",
      prompt: "@张三丰写字",
    });
    // 后接允许标点 → 剥离且标点保留在正文。
    expect(analyzePromptPolishEligibility("@张三，写周报", ["张三"])).toEqual({
      prefix: "@张三 ",
      prompt: "，写周报",
      disabledReason: null,
    });
  });

  it("未命中 mentionTokens 的 @xxx 不剥离", () => {
    expect(analyzePromptPolishEligibility("@路人甲 写周报", ["张三"])).toMatchObject({
      prefix: "",
      prompt: "@路人甲 写周报",
      disabledReason: null,
    });
  });

  it("只剩前导标签（正文空）→ empty", () => {
    expect(analyzePromptPolishEligibility("[[skill:a]] ", [])).toMatchObject({
      disabledReason: "empty",
    });
  });

  it("正文内部含结构化标签 → structured", () => {
    expect(
      analyzePromptPolishEligibility("[[skill:a]] 写 [[skill:b]] 周报", []),
    ).toMatchObject({ disabledReason: "structured" });
    expect(analyzePromptPolishEligibility("写 @张三 周报", ["张三"])).toMatchObject({
      disabledReason: "structured",
    });
  });

  it("正文含 {{变量}}（剥离前导后）→ template", () => {
    expect(analyzePromptPolishEligibility("[[skill:a]] 生成 {{name}}", [])).toMatchObject({
      disabledReason: "template",
    });
  });
});
