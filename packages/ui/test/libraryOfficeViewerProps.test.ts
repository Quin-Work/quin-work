// @vitest-environment jsdom
import { createElement, type ReactElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";

/**
 * Office 查看器外链的点击级验收：
 * 三个底层渲染管线都通过 `onOpenBrowserUrl` 回调外链，
 * 资料库查看器必须把 `onOpenExternal` 原样透传过去。
 *
 * 桩组件会渲染一个真实按钮，点击按钮即调用收到的 `onOpenBrowserUrl`，
 * 从而覆盖「用户点击文档内链接 → 平台打开」的接线，而不是只检查 props 相等。
 */
const mocks = vi.hoisted(() => ({
  docxProps: vi.fn(),
  xlsxProps: vi.fn(),
  pptxProps: vi.fn(),
}));

type OfficePreviewProps = {
  onOpenBrowserUrl?: (url: string) => void;
  [key: string]: unknown;
};

vi.mock("@/previewPaneOfficeDocxContent.js", () => ({
  PreviewPaneOfficeDocxContent: (props: OfficePreviewProps) => {
    mocks.docxProps(props);
    return createElement(
      "button",
      {
        type: "button",
        onClick: () => props.onOpenBrowserUrl?.("https://example.com/docx"),
      },
      "open-docx-link",
    );
  },
}));

vi.mock("@/previewPaneOfficeXlsxContent.js", () => ({
  PreviewPaneOfficeXlsxContent: (props: OfficePreviewProps) => {
    mocks.xlsxProps(props);
    return createElement(
      "button",
      {
        type: "button",
        onClick: () => props.onOpenBrowserUrl?.("https://example.com/xlsx"),
      },
      "open-xlsx-link",
    );
  },
}));

vi.mock("@/previewPanePptxContent.js", () => ({
  PptxPreviewContent: (props: OfficePreviewProps) => {
    mocks.pptxProps(props);
    return createElement(
      "button",
      {
        type: "button",
        onClick: () => props.onOpenBrowserUrl?.("https://example.com/pptx"),
      },
      "open-pptx-link",
    );
  },
}));

import { DocxViewer } from "@/library/preview/viewers/DocxViewer.js";
import { SheetViewer } from "@/library/preview/viewers/SheetViewer.js";
import { PptxViewer } from "@/library/preview/viewers/PptxViewer.js";

const bytes = new Uint8Array([1, 2, 3]).buffer;

function renderWithIntl(element: ReactElement) {
  return render(
    createElement(QuinIntlProvider, { initialLocale: "zh-CN" }, element),
  );
}

afterEach(() => {
  cleanup();
  mocks.docxProps.mockReset();
  mocks.xlsxProps.mockReset();
  mocks.pptxProps.mockReset();
});

describe("Office 查看器外链按钮接线", () => {
  it("DocxViewer：点击文档内链接回调 onOpenExternal", () => {
    const onOpenExternal = vi.fn();
    renderWithIntl(
      createElement(DocxViewer, { bytes, fileName: "a.docx", onOpenExternal }),
    );

    expect(mocks.docxProps).toHaveBeenCalledOnce();
    const props = mocks.docxProps.mock.calls[0]![0] as OfficePreviewProps;
    expect(props.onOpenBrowserUrl).toBe(onOpenExternal);

    fireEvent.click(screen.getByRole("button", { name: "open-docx-link" }));
    expect(onOpenExternal).toHaveBeenCalledTimes(1);
    expect(onOpenExternal).toHaveBeenCalledWith("https://example.com/docx");
  });

  it("SheetViewer：点击文档内链接回调 onOpenExternal", () => {
    const onOpenExternal = vi.fn();
    renderWithIntl(
      createElement(SheetViewer, {
        bytes,
        fileName: "a.xlsx",
        isDark: false,
        onOpenExternal,
      }),
    );

    expect(mocks.xlsxProps).toHaveBeenCalledOnce();
    const props = mocks.xlsxProps.mock.calls[0]![0] as OfficePreviewProps;
    expect(props.onOpenBrowserUrl).toBe(onOpenExternal);

    fireEvent.click(screen.getByRole("button", { name: "open-xlsx-link" }));
    expect(onOpenExternal).toHaveBeenCalledTimes(1);
    expect(onOpenExternal).toHaveBeenCalledWith("https://example.com/xlsx");
  });

  it("PptxViewer：点击文档内链接回调 onOpenExternal", () => {
    const onOpenExternal = vi.fn();
    // PptxViewer 内部使用 usePptxViewerLabels（依赖 QuinIntlProvider）。
    renderWithIntl(
      createElement(PptxViewer, { bytes, fileName: "a.pptx", onOpenExternal }),
    );

    expect(mocks.pptxProps).toHaveBeenCalledOnce();
    const props = mocks.pptxProps.mock.calls[0]![0] as OfficePreviewProps;
    expect(props.onOpenBrowserUrl).toBe(onOpenExternal);

    fireEvent.click(screen.getByRole("button", { name: "open-pptx-link" }));
    expect(onOpenExternal).toHaveBeenCalledTimes(1);
    expect(onOpenExternal).toHaveBeenCalledWith("https://example.com/pptx");
  });
});
