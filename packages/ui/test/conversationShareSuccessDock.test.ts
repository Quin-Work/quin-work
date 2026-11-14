// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ConversationShareSuccessDock } from "@/v4/ConversationShareSuccessDock.js";

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: {
      formatMessage: ({ id }: { id: string }, values?: Record<string, string | number>) =>
        values ? `${id}:${JSON.stringify(values)}` : id,
    },
    locale: "zh-CN",
  }),
}));

afterEach(() => cleanup());

describe("ConversationShareSuccessDock", () => {
  it("成功态展示只读链接与打开/复制两个业务操作", async () => {
    const onOpen = vi.fn();
    const onCopy = vi.fn(async () => true);
    const onDismiss = vi.fn();

    render(
      createElement(ConversationShareSuccessDock, {
        url: "https://example.com/s/abc",
        title: "每日 AI 新闻汇总",
        onOpen,
        onCopy,
        onDismiss,
      }),
    );

    const dock = screen.getByTestId("conversation-share-success-dock");
    expect(dock.className).toContain("bg-popover");
    expect(dock.className).not.toContain("border-input-border");
    expect(screen.getByTestId("conversation-share-success-status").textContent).toContain(
      "conversationShare.result.title",
    );
    expect(screen.getByTestId("conversation-share-result-title").textContent).toBe(
      "每日 AI 新闻汇总",
    );
    const linkInput = screen.getByRole("textbox") as HTMLInputElement;
    expect(linkInput.value).toBe("https://example.com/s/abc");
    expect(linkInput.readOnly).toBe(true);

    const actions = screen
      .getByTestId("conversation-share-success-actions")
      .querySelectorAll("button");
    expect(actions).toHaveLength(2);
    expect(screen.getByTestId("conversation-share-open-browser").getAttribute("data-variant")).toBe(
      "outline",
    );
    fireEvent.click(screen.getByTestId("conversation-share-open-browser"));
    expect(onOpen).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId("conversation-share-copy-link"));
    expect(onCopy).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.getByTestId("conversation-share-copy-link").textContent).toContain(
        "conversationShare.copySucceeded",
      );
    });

    fireEvent.click(screen.getByTestId("conversation-share-success-dismiss"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("复制失败时保留「复制链接」文案，且部分成功时展示被跳过文件提示", async () => {
    render(
      createElement(ConversationShareSuccessDock, {
        title: "Share",
        onOpen: vi.fn(),
        onCopy: vi.fn(async () => false),
        onDismiss: vi.fn(),
        warnings: {
          issueCount: 2,
          issues: [
            {
              code: "artifact_read_failed",
              scope: "artifact",
              artifactDisplayName: "报告.pdf",
            },
          ],
        },
      }),
    );

    fireEvent.click(screen.getByTestId("conversation-share-copy-link"));
    await Promise.resolve();
    expect(screen.getByTestId("conversation-share-copy-link").textContent).toContain(
      "conversationShare.copyLink",
    );
    expect(screen.getByTestId("conversation-share-success-warning").textContent).toContain("2");
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});
