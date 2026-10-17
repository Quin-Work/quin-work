import { describe, expect, it } from "vitest";
import { estimateTokensByScript } from "../src/compact/token-estimate.js";

describe("estimateTokensByScript（Kimi 口径）", () => {
  it("ASCII 按 4 字符 ≈ 1 token 计", () => {
    expect(estimateTokensByScript("abcdefgh")).toBe(2);
    expect(estimateTokensByScript("abcdefghi")).toBe(3); // 9/4 向上取整
  });

  it("非 ASCII（中文）每字符 1 token", () => {
    expect(estimateTokensByScript("你好世界")).toBe(4);
  });

  it("混合文本分语种累计后求和", () => {
    // 8 个 ASCII = 2 tokens；4 个中文 = 4 tokens
    expect(estimateTokensByScript("你好世界hello!!")).toBe(6);
  });

  it("emoji 按 Unicode 码点计数，不按 UTF-16 编码单元", () => {
    expect(estimateTokensByScript("👍")).toBe(1);
  });

  it("空文本为 0", () => {
    expect(estimateTokensByScript("")).toBe(0);
  });

  it("对比旧口径：中文文本估算值放大（复刻动机回归）", () => {
    // 旧口径 60 字符 ÷ 3 = 20 tokens；新口径中文 1:1 = 60 tokens
    const chinese = "压".repeat(60);
    expect(estimateTokensByScript(chinese)).toBe(60);
  });
});
