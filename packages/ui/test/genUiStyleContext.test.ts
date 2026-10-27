// @vitest-environment jsdom
// 批次 2 Task 2.5：Gen UI 主题投影。控件色走 `quin/genUiStyles` 扩展上下文，
// 标准 styles.variables 只放 SDK 枚举键，避免 SDK 严格握手失败。
import { afterEach, describe, expect, it } from "vitest";
import { GEN_UI_STYLE_CONTEXT_KEY, genUiStyleVariablesSchema } from "@quin/shared/gen-ui";
import { readGenUiStyleContext } from "@/gen-ui/adapters/theme.js";

afterEach(() => {
  const root = document.documentElement;
  for (const name of ["--ui-font-size", "--color-primary", "--color-card", "--color-card-border"]) {
    root.style.removeProperty(name);
  }
});

describe("Gen UI 主题投影", () => {
  it("把主题 --color-* 投影为受 schema 约束的 --gen-ui-* 变量", () => {
    const root = document.documentElement;
    root.style.setProperty("--ui-font-size", "16px");
    root.style.setProperty("--color-primary", "#ff5b1f");
    root.style.setProperty("--color-card", "#ffffff");

    const context = readGenUiStyleContext();
    const controls = genUiStyleVariablesSchema.parse(context[GEN_UI_STYLE_CONTEXT_KEY]);

    expect(controls).toEqual({ "--gen-ui-primary": "#ff5b1f", "--gen-ui-card": "#ffffff" });
    // 缺失 token 不投影空值，沙箱侧仍用自带兜底。
    expect(controls).not.toHaveProperty("--gen-ui-card-border");
  });

  it("标准 styles.variables 只有 SDK 枚举键，并按字号投影正文与标题层级", () => {
    const root = document.documentElement;
    root.style.setProperty("--ui-font-size", "16px");

    const { styles } = readGenUiStyleContext();

    expect(styles.variables["--font-text-md-size"]).toBe("16px");
    expect(styles.variables["--font-text-sm-size"]).toBe("14px");
    expect(styles.variables["--font-heading-md-size"]).toBe("20px");
    expect(styles.variables["--color-background-primary"]).toEqual(expect.any(String));
    expect(Object.keys(styles.variables).some((key) => key.startsWith("--gen-ui-"))).toBe(false);
  });
});
