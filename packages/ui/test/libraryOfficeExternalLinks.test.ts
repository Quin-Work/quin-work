// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  docx: vi.fn(),
  xlsx: vi.fn(),
  pptx: vi.fn(),
}));

type OfficePreviewProps = {
  onOpenBrowserUrl?: (url: string) => void;
  [key: string]: unknown;
};

vi.mock("@/previewPaneOfficeDocxContent.js", () => ({
  PreviewPaneOfficeDocxContent: (props: OfficePreviewProps) => {
    mocks.docx(props);
    return null;
  },
}));

vi.mock("@/previewPaneOfficeXlsxContent.js", () => ({
  PreviewPaneOfficeXlsxContent: (props: OfficePreviewProps) => {
    mocks.xlsx(props);
    return null;
  },
}));

vi.mock("@/previewPanePptxContent.js", () => ({
  PptxPreviewContent: (props: OfficePreviewProps) => {
    mocks.pptx(props);
    return null;
  },
}));

vi.mock("@/hooks/usePreviewViewerLabels.js", () => ({
  usePptxViewerLabels: () => ({ loading: "加载中" }),
}));

import { DocxViewer } from "@/library/preview/viewers/DocxViewer.js";
import { SheetViewer } from "@/library/preview/viewers/SheetViewer.js";
import { PptxViewer } from "@/library/preview/viewers/PptxViewer.js";

const bytes = new Uint8Array([1, 2, 3]).buffer;

afterEach(() => {
  cleanup();
  mocks.docx.mockReset();
  mocks.xlsx.mockReset();
  mocks.pptx.mockReset();
});

describe("Office 查看器外链透传", () => {
  it("DocxViewer 把 onOpenExternal 透传为 onOpenBrowserUrl", () => {
    const onOpenExternal = vi.fn();
    render(
      createElement(DocxViewer, {
        bytes,
        fileName: "a.docx",
        onOpenExternal,
      }),
    );

    expect(mocks.docx).toHaveBeenCalledOnce();
    const props = mocks.docx.mock.calls[0]![0] as OfficePreviewProps;
    expect(props.onOpenBrowserUrl).toBe(onOpenExternal);
    expect(props.sourcePath).toBe("a.docx");
    props.onOpenBrowserUrl?.("https://example.com/docx");
    expect(onOpenExternal).toHaveBeenCalledWith("https://example.com/docx");
  });

  it("SheetViewer 把 onOpenExternal 透传为 onOpenBrowserUrl", () => {
    const onOpenExternal = vi.fn();
    render(
      createElement(SheetViewer, {
        bytes,
        fileName: "a.xlsx",
        isDark: false,
        onOpenExternal,
      }),
    );

    expect(mocks.xlsx).toHaveBeenCalledOnce();
    const props = mocks.xlsx.mock.calls[0]![0] as OfficePreviewProps;
    expect(props.onOpenBrowserUrl).toBe(onOpenExternal);
    expect(props.sourcePath).toBe("a.xlsx");
    props.onOpenBrowserUrl?.("https://example.com/sheet");
    expect(onOpenExternal).toHaveBeenCalledWith("https://example.com/sheet");
  });

  it("PptxViewer 把 onOpenExternal 透传为 onOpenBrowserUrl", () => {
    const onOpenExternal = vi.fn();
    render(
      createElement(PptxViewer, {
        bytes,
        fileName: "a.pptx",
        onOpenExternal,
      }),
    );

    expect(mocks.pptx).toHaveBeenCalledOnce();
    const props = mocks.pptx.mock.calls[0]![0] as OfficePreviewProps;
    expect(props.onOpenBrowserUrl).toBe(onOpenExternal);
    expect(props.fileName).toBe("a.pptx");
    props.onOpenBrowserUrl?.("https://example.com/pptx");
    expect(onOpenExternal).toHaveBeenCalledWith("https://example.com/pptx");
  });
});
