// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import {
  applyFontSmoothing,
  loadFontSmoothingEnabled,
  persistFontSmoothingEnabled,
} from "@/lib/fontSmoothing.js";

afterEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("font-smoothing-enabled");
});

describe("macOS 字体平滑", () => {
  it("缺省关闭：升级后不改变既有字形渲染", () => {
    expect(loadFontSmoothingEnabled()).toBe(false);
    persistFontSmoothingEnabled(true);
    expect(loadFontSmoothingEnabled()).toBe(true);
  });

  it("开启/关闭只切换根节点标记", () => {
    applyFontSmoothing(true);
    expect(document.documentElement.classList.contains("font-smoothing-enabled")).toBe(true);

    applyFontSmoothing(false);
    expect(document.documentElement.classList.contains("font-smoothing-enabled")).toBe(false);
  });

  it("CSS 规则以 .platform-mac-desktop 为边界，Web 与远控不继承桌面渲染策略", () => {
    const styles = readFileSync("packages/ui/src/styles.css", "utf8");

    expect(styles).toContain(":root.platform-mac-desktop.font-smoothing-enabled");
    expect(styles).toContain("-webkit-font-smoothing: antialiased;");
  });

  it("设置页只在 macOS 桌面渲染该开关", () => {
    const source = readFileSync("packages/ui/src/settingsCodePreview.tsx", "utf8");

    expect(source).toContain('searchId="settings.fontSmoothing"');
    expect(source).toContain("{isMacDesktop ? (");
  });

  it("开关跨窗口同步，并在 store 挂载时按持久化值生效", () => {
    const store = readFileSync("packages/ui/src/store/index.ts", "utf8");

    expect(store).toContain('"fontSmoothingEnabled"');
    expect(store).toContain("applyFontSmoothing(useStore.getState().fontSmoothingEnabled)");
  });
});
