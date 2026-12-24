// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    locale: "zh-CN",
    intl: { formatMessage: ({ id }: { id: string }) => id },
  }),
}));

import { ConversationDraftSuggestedPrompts } from "@/v4/ConversationDraftSuggestedPrompts.js";
import type { DraftSuggestedPromptItem } from "@/v4/draftSuggestedPromptItems.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const item: DraftSuggestedPromptItem = {
  id: "list-icon-fallback",
  iconUrl: "/assets/plugin-icons/browser-use.png",
  label: { cn: "测试推荐" },
  prompt: { cn: "测试提示词" },
};

describe("主动任务推荐列表布局图标兜底", () => {
  it("iconUrl 图片加载失败后回退通用图标而不是保留破图", () => {
    const view = render(
      createElement(ConversationDraftSuggestedPrompts, { layout: "list", items: [item] }),
    );
    const img = view.container.querySelector("img");
    expect(img).not.toBeNull();
    fireEvent.error(img!);
    expect(view.container.querySelector("img")).toBeNull();
    expect(view.container.querySelector("svg")).not.toBeNull();
  });

  it("缺少 iconUrl 时直接渲染通用图标（无 img）", () => {
    const view = render(
      createElement(ConversationDraftSuggestedPrompts, {
        layout: "list",
        items: [{ ...item, id: "no-icon", iconUrl: undefined }],
      }),
    );
    expect(view.container.querySelector("img")).toBeNull();
    expect(view.container.querySelector("svg")).not.toBeNull();
  });
});
