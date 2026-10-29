// @vitest-environment jsdom

import { createElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import inkMarkUrl from "@/assets/quin-mark-ink.svg?inline";
import paperMarkUrl from "@/assets/quin-mark-paper.svg?inline";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ConversationDraftEmptyState } from "@/v4/ConversationDraftEmptyState.js";

afterEach(() => {
  cleanup();
});

describe("ConversationDraftEmptyState logo", () => {
  it("按主题二选一渲染静态品牌标", () => {
    const { container } = render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(ConversationDraftEmptyState),
      ),
    );

    const inkLogo = container.querySelector('[data-v4-draft-logo="ink"]');
    const paperLogo = container.querySelector('[data-v4-draft-logo="paper"]');

    // 两张图同名同源，靠 dark: 工具类切换：亮色用墨 Q，暗色用白 Q。
    expect(inkLogo?.getAttribute("src")).toBe(inkMarkUrl);
    expect(paperLogo?.getAttribute("src")).toBe(paperMarkUrl);

    const inkClassName = inkLogo?.getAttribute("class") ?? "";
    const paperClassName = paperLogo?.getAttribute("class") ?? "";
    expect(inkClassName).toContain("dark:hidden");
    expect(paperClassName).toContain("dark:block");

    // 必须内联成 data URI：走 HTTP 时切换会话会让图反复挂载、先渲染出一个空白盒。
    expect(inkMarkUrl.startsWith("data:")).toBe(true);
    expect(paperMarkUrl.startsWith("data:")).toBe(true);

    // 空态不再播动画：没有 canvas，也不会去请求 WebP 帧数据。
    expect(container.querySelector("canvas")).toBeNull();
  });
});
