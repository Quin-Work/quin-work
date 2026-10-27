import { describe, expect, it } from "vitest";
import { GEN_UI_STYLE_CONTEXT_KEY, genUiStyleVariablesSchema } from "@quin/shared/gen-ui";

describe("Gen UI 样式变量扩展", () => {
  it("只接受 gen-ui 命名空间的字符串 CSS 变量", () => {
    expect(genUiStyleVariablesSchema.parse({ "--gen-ui-primary": "#000" })).toEqual({
      "--gen-ui-primary": "#000",
    });
    expect(genUiStyleVariablesSchema.safeParse({ "--color-primary": "#000" }).success).toBe(false);
    expect(genUiStyleVariablesSchema.safeParse({ "--gen-ui-input": 1 }).success).toBe(false);
  });

  it("使用独立的上下文键，不占用标准 MCP styles.variables", () => {
    expect(GEN_UI_STYLE_CONTEXT_KEY).toBe("quin/genUiStyles");
    expect(GEN_UI_STYLE_CONTEXT_KEY).not.toBe("styles");
  });
});
