// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IServiceAccessor, LibraryItem } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";

/**
 * 资料库预览「误扩展名修正」的渲染级验收：
 * - 文本读取通道：HTML 伪装成 .csv；
 * - 快照读取通道：SVG 伪装成 .png。
 *
 * 这里不直接测 hook，而是走 LibraryPreviewProvider + LibraryFileViewer
 * 的完整分发链路，确保修正结果真的落到对应查看器上。
 */
const mocks = vi.hoisted(() => {
  const prepareFile = vi.fn();
  const prepare = vi.fn();
  const readBinaryPreview = vi.fn();
  const readMediaPreview = vi.fn();
  return {
    prepareFile,
    prepare,
    readBinaryPreview,
    readMediaPreview,
    services: {
      mediaPreviewService: { prepare, prepareFile },
      fileService: { readBinaryPreview, readMediaPreview },
    },
  };
});

const fetchMock = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/useServices.js", () => ({
  useServices: () => mocks.services,
}));

vi.stubGlobal("fetch", fetchMock);

import { LibraryPreviewProvider } from "@/library/preview/LibraryPreviewContext.js";
import { LibraryFileViewer } from "@/library/preview/LibraryFileViewer.js";

const PREVIEW_URL = "quin-media://local/preview";

function createItem(overrides: Partial<LibraryItem> = {}): LibraryItem {
  return {
    id: "itm_1",
    parentId: "fld_root",
    name: "a.txt",
    ext: "txt",
    originalPath: "/library/a.txt",
    originalFileName: "a.txt",
    size: 10,
    createdAt: 1,
    updatedAt: 1,
    lastOpenedAt: null,
    textBytes: 10,
    textTruncated: false,
    favorite: false,
    ...overrides,
  };
}

function localUrlPreparation(item: LibraryItem, mediaType: string) {
  return {
    kind: "local-url" as const,
    mediaType,
    path: item.originalPath,
    size: item.size,
    url: PREVIEW_URL,
  };
}

function renderViewer(item: LibraryItem) {
  return render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(
        LibraryPreviewProvider,
        { item },
        createElement(LibraryFileViewer),
      ),
    ),
  );
}

beforeEach(() => {
  mocks.prepareFile.mockReset();
  mocks.prepare.mockReset();
  mocks.readBinaryPreview.mockReset();
  mocks.readMediaPreview.mockReset();
  fetchMock.mockReset();
});

afterEach(cleanup);

describe("资料库资源嗅探的渲染级验收", () => {
  it("文本通道：HTML 内容伪装成 .csv 时渲染为沙箱 iframe", async () => {
    const html = "<!doctype html><html><body>伪装成表格的 HTML</body></html>";
    const item = createItem({
      id: "itm_fake_csv",
      name: "伪装.csv",
      ext: "csv",
      originalPath: "/library/伪装.csv",
      originalFileName: "伪装.csv",
      size: html.length,
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(item, "text/csv"));
    fetchMock.mockResolvedValue(new Response(html, { status: 200 }));

    renderViewer(item);

    const frame = (await screen.findByTitle("伪装.csv")) as HTMLIFrameElement;
    expect(frame.tagName).toBe("IFRAME");
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(frame.srcdoc).toContain("伪装成表格的 HTML");
  });

  it("Markdown 以 [链接](https://x) 开头时不会被误判为 JSON，仍渲染 Markdown 链接", async () => {
    const markdown = "[链接](https://x)";
    const item = createItem({
      id: "itm_md_link",
      name: "链接.md",
      ext: "md",
      originalPath: "/library/链接.md",
      originalFileName: "链接.md",
      size: markdown.length,
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(item, "text/markdown"));
    fetchMock.mockResolvedValue(new Response(markdown, { status: 200 }));

    const { container } = renderViewer(item);

    await waitFor(() => {
      expect(container.querySelector(".library-markdown a")).not.toBeNull();
    });
    const link = container.querySelector(".library-markdown a") as HTMLAnchorElement;
    expect(link.textContent).toBe("链接");
    expect(link.getAttribute("href")).toBe("https://x");
    // 不能落到 HTML iframe 或代码查看器。
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("Markdown 前 512 字符含 <table> 时仍按 Markdown 渲染", async () => {
    const markdown = "# 标题\n\n<table><tr><td>表格</td></tr></table>\n\n正文";
    const item = createItem({
      id: "itm_md_table",
      name: "表格.md",
      ext: "md",
      originalPath: "/library/表格.md",
      originalFileName: "表格.md",
      size: markdown.length,
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(item, "text/markdown"));
    fetchMock.mockResolvedValue(new Response(markdown, { status: 200 }));

    const { container } = renderViewer(item);

    const heading = await screen.findByRole("heading", { level: 1 });
    expect(heading.textContent).toBe("标题");
    expect(container.querySelector(".library-markdown")).not.toBeNull();
    // 旧逻辑会把 `<table>` 当作 HTML 证据，渲染成 sandbox iframe。
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("快照通道：SVG 内容伪装成 .png 时渲染 data:image/svg+xml 图片", async () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>';
    const item = createItem({
      id: "itm_fake_png",
      name: "图形.png",
      ext: "png",
      originalPath: "/library/图形.png",
      originalFileName: "图形.png",
      size: svg.length,
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(item, "image/png"));
    // 头部 Range 读取与整档读取都返回同一份 SVG 文本。
    fetchMock.mockImplementation(async () => new Response(svg, { status: 200 }));

    const { container } = renderViewer(item);

    await waitFor(() => {
      const image = container.querySelector("img");
      expect(image).not.toBeNull();
      expect(image?.getAttribute("src")).toMatch(/^data:image\/svg\+xml/u);
    });
    // 快照通道必须先做头部 Range 嗅探，而不是直接把原 URL 交给图片查看器。
    expect(fetchMock).toHaveBeenCalledWith(
      PREVIEW_URL,
      expect.objectContaining({ headers: { Range: "bytes=0-2047" } }),
    );
  });
});
