// @vitest-environment jsdom
/**
 * 上下文面板「压缩上下文」入口的可见性、禁用态与点击回调验证。
 * 面板内容依赖 Radix HoverCard Portal，测试里替换为直接渲染子节点的轻量实现。
 */
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QuinIntlProvider, useQuinIntl } from "@/i18n/IntlProvider.js";
import { ChatContextUsage } from "@/chat-input-toolbar/contextUsage.js";

const COMPRESS_TEST_ID = "context-usage-compress";

vi.mock("@/components/ai-elements/context.js", () => ({
  Context: ({ children }: { children?: ReactNode }) =>
    createElement("div", null, children),
  ContextContent: ({ children }: { children?: ReactNode }) =>
    createElement("div", null, children),
  ContextContentBody: ({ children }: { children?: ReactNode }) =>
    createElement("div", null, children),
  ContextTrigger: (props: Record<string, unknown>) =>
    createElement("button", props),
}));

vi.mock("@/ControlHintTooltip.js", () => ({
  ControlHintTooltip: ({ children }: { children?: ReactNode }) =>
    createElement("span", null, children),
}));

vi.mock("@/chat-input-toolbar/CodingPlanContextUsage.js", () => ({
  ChatCodingPlanUsageRemainingPanel: () => null,
  hasChatCodingPlanUsageRemaining: () => false,
}));

vi.mock("@/chat-input-toolbar/StartPlanContextBalance.js", () => ({
  ChatStartPlanBalancePanel: () => null,
  hasChatStartPlanBalance: () => false,
}));

interface UsageProps {
  compressionDisabled?: boolean;
  onSendCompressionCommand?: (command: string) => void;
  cacheHitRate?: number | null;
}

/** Provider 内取真实 intl/locale，再补齐 ChatContextUsage 的必填 props。 */
function UsageUnderIntl(props: UsageProps) {
  const { intl, locale } = useQuinIntl();
  return createElement(ChatContextUsage, {
    compressionDisabled: props.compressionDisabled,
    intl,
    locale,
    onSendCompressionCommand: props.onSendCompressionCommand,
    selectedProvider: "glm",
    taskUsage: {
      used: 17_000,
      size: 1_000_000,
      ...(props.cacheHitRate != null ? { cache: { hitRate: props.cacheHitRate } } : {}),
    },
  });
}

function renderStaticMarkup(props: UsageProps = {}): string {
  return renderToStaticMarkup(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(UsageUnderIntl, props),
    ),
  );
}

function parseMarkup(html: string): HTMLDivElement {
  const container = document.createElement("div");
  container.innerHTML = html;
  return container;
}

describe("ChatContextUsage 压缩上下文入口", () => {
  afterEach(() => {
    cleanup();
  });

  it("传入回调时渲染压缩按钮并使用本地化文案", () => {
    const html = renderStaticMarkup({ onSendCompressionCommand: () => {} });

    const button = parseMarkup(html).querySelector<HTMLButtonElement>(
      `[data-testid="${COMPRESS_TEST_ID}"]`,
    );
    expect(button).not.toBeNull();
    expect(button?.textContent).toBe("压缩上下文");
    expect(button?.hasAttribute("disabled")).toBe(false);
    // 插件规格：全宽、正常按钮高度（h-8），不是行内小链接。
    expect(button?.className).toContain("h-8");
    expect(button?.className).toContain("w-full");
  });

  it("只渲染上下文容量区块，不包含「剩余额度」区块", () => {
    const html = renderStaticMarkup({ onSendCompressionCommand: () => {} });

    expect(html).toContain("上下文容量");
    expect(html).toContain("1.7万/100万 (1.7%)");
    // 产品要求：5 小时/每周/工具调用/重置徽章等额度内容不再进入上下文面板。
    expect(html).not.toContain("剩余额度");
    expect(html).not.toContain("sidebar.usage.plan.fiveHour");
  });

  it("有缓存命中率时渲染「平均缓存命中率」行，无数据时不渲染", () => {
    const withHitRate = renderStaticMarkup({
      onSendCompressionCommand: () => {},
      cacheHitRate: 0.8,
    });
    expect(withHitRate).toContain("平均缓存命中率");
    expect(withHitRate).toContain("80%");

    const withoutHitRate = renderStaticMarkup({ onSendCompressionCommand: () => {} });
    expect(withoutHitRate).not.toContain("平均缓存命中率");
  });

  it("未传回调时不渲染压缩按钮", () => {
    const html = renderStaticMarkup();

    expect(html).not.toContain(`data-testid="${COMPRESS_TEST_ID}"`);
  });

  it("compressionDisabled 时按钮带 disabled 属性", () => {
    const html = renderStaticMarkup({
      compressionDisabled: true,
      onSendCompressionCommand: () => {},
    });

    const button = parseMarkup(html).querySelector<HTMLButtonElement>(
      `[data-testid="${COMPRESS_TEST_ID}"]`,
    );
    expect(button?.hasAttribute("disabled")).toBe(true);
  });

  it("点击按钮以 /compact 调用回调", () => {
    const onSendCompressionCommand = vi.fn();

    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(UsageUnderIntl, { onSendCompressionCommand }),
      ),
    );

    fireEvent.click(screen.getByTestId(COMPRESS_TEST_ID));

    expect(onSendCompressionCommand).toHaveBeenCalledTimes(1);
    expect(onSendCompressionCommand).toHaveBeenCalledWith("/compact");
  });
});
