/**
 * Reasonix 根路径解析单测：验证 config.toml 的 [storage].state 轻量解析边界。
 */
import { describe, expect, it } from "vitest";
import { parseReasonixStorageStateFromToml } from "../src/main/externalImport/reasonixPaths.js";

describe("Reasonix 根路径解析", () => {
  it("只读取 [storage] 段的 state，忽略其它段与注释", () => {
    const text = [
      "[other]",
      'state = "wrong"',
      "[storage]",
      'cache = "c" # comment',
      'state = "D:/reasonix-state" # 自定义',
      "[storage.extra]",
      'state = "nested"',
    ].join("\n");
    expect(parseReasonixStorageStateFromToml(text)).toBe("D:/reasonix-state");
  });
  it("没有 state 或只有其它段时返回 undefined", () => {
    expect(parseReasonixStorageStateFromToml('[theme]\nstate = "x"')).toBeUndefined();
  });
});
