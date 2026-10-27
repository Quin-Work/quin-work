// @vitest-environment jsdom

// 草稿推荐提示的可见性：
// ① 判定本身（浮窗 / 完整视图停靠都不渲染，普通视图与侧栏辅助对话照旧渲染）；
// ② 判定输入来自哪：完整视图宿主按 mode !== "normal" 提供 fullViewActive。
import { createElement, useContext } from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { SidePaneFullViewConversationHost } from "@/side-pane-full-view/ConversationHost.js";
import { ConversationPanePresentationContext } from "@/side-pane-full-view/conversationPanePresentation.js";
import type {
  ConversationPanePresentationValue,
  FloatingAnchor,
  SidePaneFullViewFloating,
  SidePaneFullViewHostMode,
} from "@/side-pane-full-view/contract.js";
import { shouldRenderConversationDraftSuggestedPrompts } from "@/v4/conversationDraftPromptsVisibility.js";

function presentation(
  overrides: Partial<ConversationPanePresentationValue> = {},
): ConversationPanePresentationValue {
  return {
    presentation: "docked",
    fullViewActive: false,
    reportFloatingStatus: () => {},
    reportComposerDockHeight: () => {},
    ...overrides,
  };
}

describe("shouldRenderConversationDraftSuggestedPrompts", () => {
  it("renders in the normal view and in the side pane's auxiliary conversation", () => {
    expect(shouldRenderConversationDraftSuggestedPrompts(presentation())).toBe(true);
    // 侧栏辅助对话也是 docked + fullViewActive=false——不能被这次改动波及。
    expect(
      shouldRenderConversationDraftSuggestedPrompts(
        presentation({ presentation: "docked", fullViewActive: false }),
      ),
    ).toBe(true);
  });

  it("hides in the full view floating shell", () => {
    expect(
      shouldRenderConversationDraftSuggestedPrompts(
        presentation({ presentation: "floating", fullViewActive: true }),
      ),
    ).toBe(false);
  });

  it("hides in the full view docked mode, which presentation alone cannot distinguish", () => {
    expect(
      shouldRenderConversationDraftSuggestedPrompts(
        presentation({ presentation: "docked", fullViewActive: true }),
      ),
    ).toBe(false);
  });
});

const ANCHOR: FloatingAnchor = "bottom-right";
const FLOATING: SidePaneFullViewFloating = "collapsed";
const noop = () => {};

afterEach(() => cleanup());

/** 渲染完整视图宿主（或裸 context）并在子节点里把 presentation 值抄出来。 */
function capturePresentation(
  hostMode: SidePaneFullViewHostMode | null,
): ConversationPanePresentationValue {
  let captured: ConversationPanePresentationValue | null = null;
  const Probe = () => {
    captured = useContext(ConversationPanePresentationContext);
    return null;
  };
  const child = createElement(Probe);
  const tree =
    hostMode === null
      ? child
      : createElement(
          SidePaneFullViewConversationHost,
          {
            mode: hostMode,
            floating: FLOATING,
            anchor: ANCHOR,
            slotElement: null,
            onFloatingChange: noop,
            onAnchorChange: noop,
            onOpenConversation: noop,
          },
          child,
        );

  render(createElement(QuinIntlProvider, { initialLocale: "zh-CN" }, tree));

  if (captured === null) throw new Error("presentation context 没有被渲染");
  return captured;
}

describe("ConversationPanePresentationContext", () => {
  it("defaults to docked and not-in-full-view outside the full view host", () => {
    const value = capturePresentation(null);
    expect(value.presentation).toBe("docked");
    expect(value.fullViewActive).toBe(false);
  });

  it("reports fullViewActive for both full view host modes", () => {
    for (const mode of ["conversation", "floating"] as const) {
      cleanup();
      const value = capturePresentation(mode);
      expect(value.fullViewActive).toBe(true);
    }
  });

  it("keeps fullViewActive false for the host's normal mode", () => {
    const value = capturePresentation("normal");
    expect(value.presentation).toBe("docked");
    expect(value.fullViewActive).toBe(false);
  });
});

describe("composer quick task chips", () => {
  it("uses the same full-view gate as suggested prompts", () => {
    const source = readFileSync(
      resolve(process.cwd(), "packages/ui/src/v4/ConversationComposer.tsx"),
      "utf8",
    );
    const chipsIndex = source.indexOf('data-testid="composer-quick-tasks"');
    expect(chipsIndex).toBeGreaterThan(-1);
    // 完整视图下必须由同一个 presentation 判定拦住四枚快捷任务胶囊；
    // 之前只改了 ConversationDraftSuggestedPrompts，漏掉了 ConversationComposer。
    const gateIndex = source.lastIndexOf(
      "shouldRenderConversationDraftSuggestedPrompts(panePresentation)",
      chipsIndex,
    );
    expect(gateIndex).toBeGreaterThan(-1);
    expect(chipsIndex - gateIndex).toBeLessThan(2000);
  });
});
