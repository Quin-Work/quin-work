// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { MarkdownViewer } from "@/library/preview/viewers/MarkdownViewer.js";
import { MarkdownCodeBlock } from "@/library/preview/viewers/MarkdownCodeBlock.js";

const writeText = vi.fn();

beforeEach(() => {
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

afterEach(cleanup);

function renderCode(text: string) {
  return render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(MarkdownViewer, {
        text,
        fileName: "a.md",
      }),
    ),
  );
}

/** 代码 `<pre>`：行号列带 aria-hidden，代码列没有。 */
function getCodePre(container: HTMLElement): HTMLPreElement {
  const pre = [...container.querySelectorAll("pre")].find(
    (candidate) => !candidate.hasAttribute("aria-hidden"),
  );
  if (!pre) throw new Error("未渲染代码 pre");
  return pre;
}

describe("MarkdownCodeBlock", () => {
  it("renders language, line numbers, wrap and copy controls", () => {
    renderCode("```java\nint a = 1;\nint b = 2;\n```");
    expect(screen.getByText("java")).toBeTruthy();
    expect(screen.getByRole("button", { name: "行号" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "自动换行" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "复制代码" })).toBeTruthy();
  });

  it("keeps c++ as the language name instead of truncating at +", () => {
    renderCode("```c++\nint a = 1;\n```");
    expect(screen.getByText("c++")).toBeTruthy();
  });

  it("toggles the line number column on and off", () => {
    const { container } = renderCode("```java\nint a = 1;\nint b = 2;\n```");
    const toggle = screen.getByRole("button", { name: "行号" });

    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector('pre[aria-hidden="true"]')).not.toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(container.querySelector('pre[aria-hidden="true"]')).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector('pre[aria-hidden="true"]')).not.toBeNull();
  });

  it("toggles wrapping classes without shrinking the code column", () => {
    const { container } = renderCode("```java\nint a = 1;\n```");
    const codePre = getCodePre(container);

    // 横向溢出的修复：代码列必须可收缩并占满剩余宽度。
    expect(codePre.className).toContain("min-w-0");
    expect(codePre.className).toContain("flex-1");
    expect(codePre.className).toContain("whitespace-pre");
    expect(codePre.className).not.toContain("whitespace-pre-wrap");

    fireEvent.click(screen.getByRole("button", { name: "自动换行" }));

    expect(codePre.className).toContain("whitespace-pre-wrap");
    expect(codePre.className).toContain("break-words");
  });

  it("copies the highlighted code text through navigator.clipboard", async () => {
    renderCode("```java\nint a = 1;\nint b = 2;\n```");

    fireEvent.click(screen.getByRole("button", { name: "复制代码" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith("int a = 1;\nint b = 2;"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "复制代码" }).getAttribute("title")).toBe(
        "已复制",
      ),
    );
  });

  it("renders AI edit and comment buttons and forwards primitive code text", () => {
    const onAiEdit = vi.fn();
    const onComment = vi.fn();
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(
          MarkdownCodeBlock,
          { onAiEdit, onComment },
          createElement("code", { className: "language-ts" }, "const a = 1;"),
        ),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "AI 编辑" }));
    expect(onAiEdit).toHaveBeenCalledWith("const a = 1;");

    fireEvent.click(screen.getByRole("button", { name: "评论" }));
    expect(onComment).toHaveBeenCalledWith("const a = 1;");
  });

  it("AI edit copies the whole code block through the clipboard", async () => {
    renderCode("```java\nint a = 1;\n```");

    fireEvent.click(screen.getByRole("button", { name: "AI 编辑" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith("int a = 1;"));
  });

  it("shows a failure state instead of copied when the clipboard rejects", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    renderCode("```java\nint a = 1;\n```");

    fireEvent.click(screen.getByRole("button", { name: "复制代码" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "复制代码" }).getAttribute("title")).toBe(
        "复制失败",
      ),
    );
    expect(screen.getByRole("button", { name: "复制代码" }).getAttribute("title")).not.toBe(
      "已复制",
    );
  });
});
