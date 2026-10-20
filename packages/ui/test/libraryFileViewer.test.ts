// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IServiceAccessor, LibraryItem } from "@quin/services";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";

const mocks = vi.hoisted(() => {
  const prepareFile = vi.fn();
  const prepare = vi.fn();
  const readBinaryPreview = vi.fn();
  const readMediaPreview = vi.fn();
  const services = {
    mediaPreviewService: { prepare, prepareFile },
    fileService: { readBinaryPreview, readMediaPreview },
  };
  return {
    prepareFile,
    prepare,
    readBinaryPreview,
    readMediaPreview,
    services,
  };
});

const fetchMock = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/useServices.js", () => ({
  useServices: () => mocks.services,
  useOptionalServices: () => mocks.services,
}));

vi.stubGlobal("fetch", fetchMock);

import { LibraryPreviewProvider } from "@/library/preview/LibraryPreviewContext.js";
import {
  LibraryFileViewer,
  resolveLibraryViewerKind,
} from "@/library/preview/LibraryFileViewer.js";
import { detectFileType } from "@/library/preview/fileTypeDetector.js";
import { useLibraryResource } from "@/library/preview/useLibraryResource.js";

const PREVIEW_URL = "quin-media://local/preview?path=/library/a.txt";

function createItem(overrides: Partial<LibraryItem> = {}): LibraryItem {
  return {
    id: "itm_1",
    parentId: "fld_root",
    name: "a.txt",
    ext: "txt",
    originalPath: "/library/a.txt",
    originalFileName: "a.txt",
    size: 5,
    createdAt: 1,
    updatedAt: 1,
    lastOpenedAt: null,
    textBytes: 5,
    textTruncated: false,
    favorite: false,
    ...overrides,
  };
}

function localUrlPreparation(path = "/library/a.txt") {
  return {
    kind: "local-url" as const,
    mediaType: "application/octet-stream",
    path,
    size: 5,
    url: PREVIEW_URL,
  };
}

function inlinePreparation(data: string, mediaType = "application/octet-stream") {
  return {
    kind: "inline" as const,
    dataBase64: btoa(data),
    mediaType,
    path: "/library/a.txt",
    size: data.length,
  };
}

function renderViewer(
  target: LibraryItem,
  options: { saveText?: (content: string) => Promise<void> } = {},
) {
  return render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(
        LibraryPreviewProvider,
        { item: target, ...(options.saveText ? { saveText: options.saveText } : {}) },
        createElement(LibraryFileViewer),
      ),
    ),
  );
}

function renderResource(target: LibraryItem, services = mocks.services) {
  return renderHook(() =>
    useLibraryResource(target, services as unknown as IServiceAccessor),
  );
}

beforeEach(() => {
  mocks.prepareFile.mockReset();
  mocks.prepare.mockReset();
  mocks.readBinaryPreview.mockReset();
  mocks.readMediaPreview.mockReset();
  fetchMock.mockReset();
  mocks.prepareFile.mockResolvedValue(localUrlPreparation());
  fetchMock.mockResolvedValue(new Response("hello", { status: 200 }));
});

afterEach(cleanup);

describe("LibraryFileViewer", () => {
  it("renders text content for txt", async () => {
    renderViewer(createItem());

    expect(await screen.findByText("hello")).toBeTruthy();
    expect(mocks.prepareFile).toHaveBeenCalledWith({ path: "/library/a.txt" });
    expect(fetchMock).toHaveBeenCalledWith(PREVIEW_URL, expect.anything());
  });

  it("无扩展名文本文件（README）按文本读取并进入 TextViewer", async () => {
    const readmeItem = createItem({
      id: "itm_readme",
      name: "README",
      ext: "",
      originalPath: "/library/README",
      originalFileName: "README",
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(readmeItem.originalPath));
    fetchMock.mockResolvedValue(new Response("readme content", { status: 200 }));

    renderViewer(readmeItem);

    expect(await screen.findByText("readme content")).toBeTruthy();
    expect(screen.queryByText("该格式暂不支持内置预览。")).toBeNull();
    expect(fetchMock).toHaveBeenCalled();
  });

  it("按扩展名优先把 html 交给沙箱 iframe（读取仍走文本通道）", async () => {
    const htmlItem = createItem({
      id: "itm_html",
      name: "index.html",
      ext: "html",
      originalPath: "/library/index.html",
      originalFileName: "index.html",
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(htmlItem.originalPath));

    renderViewer(htmlItem);

    const frame = (await screen.findByTitle("index.html")) as HTMLIFrameElement;
    expect(frame.tagName).toBe("IFRAME");
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.srcdoc).toBe("hello");
    expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(mocks.prepareFile).toHaveBeenCalledWith({ path: "/library/index.html" });
  });

  it("md 走 Markdown 渲染管线而不是纯文本", async () => {
    const markdownItem = createItem({
      id: "itm_md_view",
      name: "a.md",
      ext: "md",
      originalPath: "/library/a.md",
      originalFileName: "a.md",
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(markdownItem.originalPath));
    fetchMock.mockResolvedValue(new Response("# 标题\n\n**加粗**", { status: 200 }));

    renderViewer(markdownItem);

    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.getByText("加粗").tagName).toBe("STRONG");
    expect(mocks.prepareFile).toHaveBeenCalledWith({ path: "/library/a.md" });
  });

  it("fetch 失败时回退 readBinaryPreview 并解码为文本", async () => {
    fetchMock.mockRejectedValue(new Error("protocol unavailable"));
    mocks.readBinaryPreview.mockResolvedValue({
      path: "/library/a.txt",
      dataBase64: btoa("fallback text"),
      totalBytes: 13,
    });

    renderViewer(createItem());

    expect(await screen.findByText("fallback text")).toBeTruthy();
    expect(mocks.readBinaryPreview).toHaveBeenCalledWith({ path: "/library/a.txt" });
  });

  it("空文件不发起任何读取", async () => {
    renderViewer(createItem({ size: 0 }));

    expect(await screen.findByText("文件为空")).toBeTruthy();
    expect(mocks.prepareFile).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.readBinaryPreview).not.toHaveBeenCalled();
  });

  it("空 Markdown 不显示空态，直接进入 Lexical 编辑态", async () => {
    renderViewer(
      createItem({
        id: "itm_empty_md",
        name: "new.md",
        ext: "md",
        originalPath: "/library/new.md",
        originalFileName: "new.md",
        size: 0,
      }),
      { saveText: vi.fn(async () => undefined) },
    );

    await waitFor(() => {
      expect(document.querySelector('[contenteditable="true"]')).toBeTruthy();
    });
    expect(screen.queryByText("文件为空")).toBeNull();
  });

  it("超限文件不发起任何读取", async () => {
    const largeItem = createItem({
      id: "itm_md",
      name: "big.md",
      ext: "md",
      originalPath: "/library/big.md",
      originalFileName: "big.md",
      size: 30 * 1024 * 1024,
    });

    renderViewer(largeItem);

    expect(await screen.findByText(/文件超过内置预览上限/u)).toBeTruthy();
    expect(mocks.prepareFile).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.readBinaryPreview).not.toHaveBeenCalled();
  });

  it("不支持的扩展名不发起任何读取", async () => {
    const unknownItem = createItem({
      id: "itm_unknown",
      name: "a.xyz",
      ext: "xyz",
      originalPath: "/library/a.xyz",
      originalFileName: "a.xyz",
    });

    renderViewer(unknownItem);

    expect(await screen.findByText("该格式暂不支持内置预览。")).toBeTruthy();
    expect(mocks.prepareFile).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.readBinaryPreview).not.toHaveBeenCalled();
  });

  it("读取进行中显示 loading 态", async () => {
    // 让 fetch 永不 resolve，确保断言时仍处于 loading。
    fetchMock.mockImplementation(() => new Promise(() => {}));

    renderViewer(createItem());

    expect(screen.getByText("加载中…")).toBeTruthy();
    expect(mocks.prepareFile).toHaveBeenCalledWith({ path: "/library/a.txt" });
  });

  it("HTML 内容伪装成 spreadsheet 时纠正为 HTML 预览", async () => {
    const fakeSheet = createItem({
      id: "itm_fake_html",
      name: "伪装.xls",
      ext: "xls",
      originalPath: "/library/伪装.xls",
      originalFileName: "伪装.xls",
      size: 40,
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(fakeSheet.originalPath));
    fetchMock.mockResolvedValue(
      new Response("<html><body>伪装内容</body></html>", { status: 200 }),
    );

    renderViewer(fakeSheet);

    const frame = (await screen.findByTitle("伪装.xls")) as HTMLIFrameElement;
    expect(frame.tagName).toBe("IFRAME");
    expect(frame.srcdoc).toContain("伪装内容");
  });

  it("SVG 内容伪装成 spreadsheet 时按图片地址渲染", async () => {
    const fakeSheet = createItem({
      id: "itm_fake_svg",
      name: "图形.xls",
      ext: "xls",
      originalPath: "/library/图形.xls",
      originalFileName: "图形.xls",
      size: 60,
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(fakeSheet.originalPath));
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>';
    fetchMock.mockResolvedValue(new Response(svg, { status: 200 }));

    const { container } = renderViewer(fakeSheet);

    await waitFor(() => {
      expect(container.querySelector("img")?.getAttribute("src")).toMatch(
        /^data:image\/svg\+xml;base64,/u,
      );
    });
  });

  it("wasm 按二进制分发，不渲染空白 TextViewer", async () => {
    const wasmItem = createItem({
      id: "itm_wasm_view",
      name: "a.wasm",
      ext: "wasm",
      originalPath: "/library/a.wasm",
      originalFileName: "a.wasm",
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(wasmItem.originalPath));
    fetchMock.mockResolvedValue(new Response(new Uint8Array([0, 97, 115, 109]), { status: 200 }));

    expect(resolveLibraryViewerKind(detectFileType("a.wasm"), false, true, false)).toBe(
      "unsupported",
    );

    const { container } = renderViewer(wasmItem);

    expect(await screen.findByText("该二进制文件暂不支持内置预览。")).toBeTruthy();
    expect(container.querySelector("pre")).toBeNull();
    expect(fetchMock).toHaveBeenCalled();
  });
});

describe("useLibraryResource", () => {
  it("PDF 只把本地 URL 交给查看器，不整档读取", async () => {
    const pdfItem = createItem({
      id: "itm_pdf",
      name: "a.pdf",
      ext: "pdf",
      originalPath: "/library/a.pdf",
      originalFileName: "a.pdf",
    });
    mocks.prepareFile.mockResolvedValue({
      ...localUrlPreparation(pdfItem.originalPath),
      mediaType: "application/pdf",
    });

    const { result } = renderResource(pdfItem);

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.url).toBe(PREVIEW_URL);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("PDF 的 inline 结果转成 data URL，不产生 bytes", async () => {
    const pdfItem = createItem({
      id: "itm_pdf_inline",
      name: "a.pdf",
      ext: "pdf",
      originalPath: "/library/a.pdf",
      originalFileName: "a.pdf",
    });
    const pdfBase64 = btoa("%PDF-1.4 inline");
    mocks.prepareFile.mockResolvedValue({
      kind: "inline" as const,
      dataBase64: pdfBase64,
      mediaType: "application/pdf",
      path: pdfItem.originalPath,
      size: 13,
    });

    const { result } = renderResource(pdfItem);

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.url).toBe(`data:application/pdf;base64,${pdfBase64}`);
    expect(result.current.bytes).toBeNull();
    expect(result.current.text).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.readBinaryPreview).not.toHaveBeenCalled();
  });

  it("图片 prepareFile 失败时不回退二进制读取", async () => {
    const imageItem = createItem({
      id: "itm_png_fail",
      name: "a.png",
      ext: "png",
      originalPath: "/library/a.png",
      originalFileName: "a.png",
    });
    mocks.prepareFile.mockRejectedValue(new Error("preview not allowed"));

    const { result } = renderResource(imageItem);

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.bytes).toBeNull();
    expect(result.current.url).toBeNull();
    expect(mocks.readBinaryPreview).not.toHaveBeenCalled();
  });

  it("图片走 prepareFile 拿到本地 URL，并只读取头部做伪装嗅探", async () => {
    const imageItem = createItem({
      id: "itm_png",
      name: "a.png",
      ext: "png",
      originalPath: "/library/a.png",
      originalFileName: "a.png",
    });
    mocks.prepareFile.mockResolvedValue({
      ...localUrlPreparation(imageItem.originalPath),
      mediaType: "image/png",
    });

    const { result } = renderResource(imageItem);

    await waitFor(() => expect(result.current.status).toBe("ready"));
    // 普通图片保持原 URL，内容只用于头部嗅探。
    expect(result.current.url).toBe(PREVIEW_URL);
    expect(mocks.prepareFile).toHaveBeenCalledWith({ path: "/library/a.png" });
    expect(fetchMock).toHaveBeenCalledWith(
      PREVIEW_URL,
      expect.objectContaining({ headers: { Range: "bytes=0-2047" } }),
    );
  });

  it("HTML 内容伪装成 .csv 时按文本嗅探纠正为 code/html", async () => {
    const fakeCsv = createItem({
      id: "itm_fake_csv",
      name: "伪装.csv",
      ext: "csv",
      originalPath: "/library/伪装.csv",
      originalFileName: "伪装.csv",
      size: 40,
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(fakeCsv.originalPath));
    fetchMock.mockResolvedValue(
      new Response("<!doctype html><html><body>伪装内容</body></html>", { status: 200 }),
    );

    const { result } = renderResource(fakeCsv);

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.detected.contentType).toBe("code");
    expect(result.current.detected.extension).toBe("html");
    expect(result.current.detected.mimeContentType).toBe("text/html");
    expect(result.current.text).toContain("伪装内容");
    expect(result.current.url).toBeNull();
    expect(result.current.bytes).toBeNull();
  });

  it("SVG 内容伪装成 .png 时纠正为 snapshot/svg 并使用 SVG data URL", async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>';
    const fakePng = createItem({
      id: "itm_fake_png",
      name: "图形.png",
      ext: "png",
      originalPath: "/library/图形.png",
      originalFileName: "图形.png",
      size: svg.length,
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(fakePng.originalPath));
    fetchMock.mockResolvedValue(new Response(svg, { status: 200 }));

    const { result } = renderResource(fakePng);

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.detected.contentType).toBe("snapshot");
    expect(result.current.detected.extension).toBe("svg");
    expect(result.current.detected.mimeContentType).toBe("image/svg+xml");
    expect(result.current.url).toBe(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    );
    expect(result.current.text).toBeNull();
    expect(result.current.bytes).toBeNull();
  });

  it("音视频走 prepare，inline 结果转成 data URL", async () => {
    const videoItem = createItem({
      id: "itm_mp4",
      name: "a.mp4",
      ext: "mp4",
      originalPath: "/library/a.mp4",
      originalFileName: "a.mp4",
    });
    mocks.prepare.mockResolvedValue({
      kind: "inline",
      dataBase64: btoa("video-bytes"),
      mediaType: "video/mp4",
      path: videoItem.originalPath,
      size: 11,
    });

    const { result } = renderResource(videoItem);

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(mocks.prepare).toHaveBeenCalledWith({
      path: "/library/a.mp4",
      expectedKind: "video",
    });
    expect(result.current.url).toBe(`data:video/mp4;base64,${btoa("video-bytes")}`);
    expect(result.current.mediaType).toBe("video/mp4");
  });

  it("prepareFile 的 inline 结果按文本解码", async () => {
    mocks.prepareFile.mockResolvedValue(inlinePreparation("inline hello"));

    const { result } = renderResource(createItem());

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.text).toBe("inline hello");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("二进制文件用 arrayBuffer 读取", async () => {
    // wasm 可预览但必须按二进制读取（不能当作文本）。
    const wasmItem = createItem({
      id: "itm_wasm",
      name: "a.wasm",
      ext: "wasm",
      originalPath: "/library/a.wasm",
      originalFileName: "a.wasm",
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(wasmItem.originalPath));
    fetchMock.mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { status: 200 }));

    const { result } = renderResource(wasmItem);

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.bytes).toBeInstanceOf(ArrayBuffer);
    expect(new Uint8Array(result.current.bytes ?? new ArrayBuffer(0))).toEqual(
      new Uint8Array([1, 2, 3]),
    );
    expect(result.current.text).toBeNull();
  });

  it("fetch 失败且回退也失败时进入 error 态", async () => {
    fetchMock.mockRejectedValue(new Error("protocol unavailable"));
    mocks.readBinaryPreview.mockRejectedValue(new Error("fallback failed"));

    const { result } = renderResource(createItem());

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe("fallback failed");
    expect(result.current.bytes).toBeNull();
    expect(result.current.text).toBeNull();
  });

  it("预览服务缺失时进入 error 态", async () => {
    const { result } = renderResource(createItem(), {
      fileService: mocks.services.fileService,
    } as unknown as IServiceAccessor);

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("魔数/文本嗅探命中时更新 detected 并保留纠正后的内容形态", async () => {
    const fakeSheet = createItem({
      id: "itm_fake_sniff",
      name: "伪装.xls",
      ext: "xls",
      originalPath: "/library/伪装.xls",
      originalFileName: "伪装.xls",
      size: 40,
    });
    mocks.prepareFile.mockResolvedValue(localUrlPreparation(fakeSheet.originalPath));
    fetchMock.mockResolvedValue(new Response('{"a":1}', { status: 200 }));

    const { result } = renderResource(fakeSheet);

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.detected.contentType).toBe("code");
    expect(result.current.detected.extension).toBe("json");
    expect(result.current.text).toBe('{"a":1}');
    expect(result.current.bytes).toBeNull();
  });

  it("卸载中止读取且不再触发回退读取", async () => {
    fetchMock.mockImplementation(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );

    const { result, unmount } = renderResource(createItem());
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    unmount();

    expect(result.current.status).toBe("loading");
    await Promise.resolve();
    expect(mocks.readBinaryPreview).not.toHaveBeenCalled();
  });
});
