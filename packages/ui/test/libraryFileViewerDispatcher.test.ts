import { describe, expect, it } from "vitest";
import { detectFileType } from "@/library/preview/fileTypeDetector.js";
import { resolveLibraryViewerKind } from "@/library/preview/LibraryFileViewer.js";

interface ResourceFlags {
  readonly text?: boolean;
  readonly bytes?: boolean;
  readonly url?: boolean;
}

/** 用文件名推导 detected，再按资源形态调用纯分发函数。 */
function resolveKind(name: string, flags: ResourceFlags = {}) {
  return resolveLibraryViewerKind(
    detectFileType(name),
    flags.text ?? false,
    flags.bytes ?? false,
    flags.url ?? false,
  );
}

describe("resolveLibraryViewerKind", () => {
  it("Markdown 走 markdown（扩展名优先于 document 分类）", () => {
    expect(resolveKind("readme.md", { text: true })).toBe("markdown");
    expect(resolveKind("readme.markdown", { text: true })).toBe("markdown");
    expect(resolveKind("readme.mdx", { text: true })).toBe("markdown");
  });

  it("HTML 走沙箱 html（扩展名优先于 code 分类）", () => {
    expect(resolveKind("index.html", { text: true })).toBe("html");
    expect(resolveKind("index.htm", { text: true })).toBe("html");
  });

  it("图片需要 URL", () => {
    expect(resolveKind("photo.png", { url: true })).toBe("image");
    expect(resolveKind("photo.png", { bytes: true })).toBe("unsupported");
  });

  it("视频需要 URL", () => {
    expect(resolveKind("clip.mp4", { url: true })).toBe("video");
    expect(resolveKind("clip.mp4")).toBe("unsupported");
  });

  it("音频需要 URL", () => {
    expect(resolveKind("song.mp3", { url: true })).toBe("audio");
  });

  it("PDF 只接受 URL、不整档读取 bytes", () => {
    expect(resolveKind("doc.pdf", { url: true })).toBe("pdf");
    expect(resolveKind("doc.pdf", { bytes: true })).toBe("unsupported");
  });

  it("docx 需要 bytes", () => {
    expect(resolveKind("letter.docx", { bytes: true })).toBe("docx");
    expect(resolveKind("letter.docx", { text: true })).toBe("unsupported");
  });

  it("xlsx / xls 走表格查看器", () => {
    expect(resolveKind("book.xlsx", { bytes: true })).toBe("sheet");
    expect(resolveKind("book.xls", { bytes: true })).toBe("sheet");
    expect(resolveKind("book.xlsx")).toBe("unsupported");
  });

  it("csv / tsv 走解析后的表格渲染", () => {
    expect(resolveKind("data.csv", { text: true })).toBe("csv");
    expect(resolveKind("data.tsv", { text: true })).toBe("csv");
    expect(resolveKind("data.csv", { bytes: true })).toBe("unsupported");
  });

  it("pptx 需要 bytes", () => {
    expect(resolveKind("deck.pptx", { bytes: true })).toBe("pptx");
  });

  it("代码文件走 code 查看器", () => {
    expect(resolveKind("main.ts", { text: true })).toBe("code");
    expect(resolveKind("app.tsx", { text: true })).toBe("code");
    expect(resolveKind("app.log", { text: true })).toBe("code");
  });

  it("txt 等纯文档走 text 查看器", () => {
    expect(resolveKind("notes.txt", { text: true })).toBe("text");
  });

  it("未知格式与未接入的二进制格式回落 unsupported", () => {
    expect(resolveKind("mystery.xyz")).toBe("unsupported");
    expect(resolveKind("module.wasm", { bytes: true })).toBe("unsupported");
    expect(resolveKind("archive.zip")).toBe("unsupported");
  });
});
