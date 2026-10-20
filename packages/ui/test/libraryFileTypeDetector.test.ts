import { describe, expect, it } from "vitest";
import {
  EXTENSION_TO_CONTENT_TYPE,
  detectFileType,
  getFileExtension,
  getReadFileFormat,
} from "@/library/preview/fileTypeDetector.js";

describe("getFileExtension", () => {
  it("strips query/hash and lowercases", () => {
    expect(getFileExtension("C:\\Users\\x\\Report.MD?raw=1")).toBe("md");
    expect(getFileExtension("/tmp/a.tar.gz#x")).toBe("gz");
    expect(getFileExtension(".gitignore")).toBe("");
    expect(getFileExtension("README")).toBe("");
    expect(getFileExtension("a.")).toBe("");
  });

  it("handles UNC paths and dotted names", () => {
    expect(getFileExtension("\\\\server\\share\\docs\\Report.PDF")).toBe("pdf");
    expect(getFileExtension("/mnt/library/archive.tar.gz")).toBe("gz");
  });
});

describe("detectFileType", () => {
  it("maps WorkBuddy preview content types", () => {
    expect(detectFileType("report.md")).toMatchObject({
      contentType: "document",
      extension: "md",
      mimeContentType: "text/markdown",
      isPreviewable: true,
    });
    expect(detectFileType("C:\\x\\a.PNG")).toMatchObject({
      contentType: "snapshot",
      extension: "png",
    });
    expect(detectFileType("slides.pptx")).toMatchObject({ contentType: "presentation" });
    expect(detectFileType("data.csv")).toMatchObject({ contentType: "spreadsheet" });
    expect(detectFileType("main.ts")).toMatchObject({ contentType: "code" });
    expect(detectFileType("page.html")).toMatchObject({ contentType: "code" });
    expect(detectFileType("board.drawio")).toMatchObject({ contentType: "diagram" });
  });

  it("maps at least 130 extensions", () => {
    expect(Object.keys(EXTENSION_TO_CONTENT_TYPE).length).toBeGreaterThanOrEqual(130);
  });

  it("maps the extended WorkBuddy extension set", () => {
    expect(detectFileType("photo.tiff")).toMatchObject({
      contentType: "snapshot",
      mimeContentType: "image/tiff",
      isPreviewable: true,
    });
    expect(detectFileType("photo.heic")).toMatchObject({
      contentType: "snapshot",
      mimeContentType: "image/heic",
    });
    expect(detectFileType("sound.aiff")).toMatchObject({
      contentType: "audio",
      mimeContentType: "audio/aiff",
    });
    expect(detectFileType("track.midi")).toMatchObject({
      contentType: "audio",
      mimeContentType: "audio/midi",
    });
    expect(detectFileType("letter.rtf")).toMatchObject({
      contentType: "document",
      mimeContentType: "application/rtf",
    });
    expect(detectFileType("letter.odt")).toMatchObject({
      contentType: "document",
      mimeContentType: "application/vnd.oasis.opendocument.text",
    });
    expect(detectFileType("notes.mdx")).toMatchObject({
      contentType: "document",
      mimeContentType: "text/markdown",
    });
    expect(detectFileType("book.ods")).toMatchObject({
      contentType: "spreadsheet",
      mimeContentType: "application/vnd.oasis.opendocument.spreadsheet",
    });
    expect(detectFileType("book.xlsb")).toMatchObject({
      contentType: "spreadsheet",
      mimeContentType: "application/vnd.ms-excel.sheet.binary.macroEnabled.12",
    });
    expect(detectFileType("deck.key")).toMatchObject({
      contentType: "presentation",
      mimeContentType: "application/vnd.apple.keynote",
    });
    expect(detectFileType("deck.odp")).toMatchObject({ contentType: "presentation" });
    expect(detectFileType("mind.xmind")).toMatchObject({ contentType: "diagram" });
    expect(detectFileType("page.xhtml")).toMatchObject({
      contentType: "code",
      mimeContentType: "application/xhtml+xml",
    });
    expect(detectFileType("module.wasm")).toMatchObject({
      contentType: "code",
      mimeContentType: "application/wasm",
    });
    expect(detectFileType("App.svelte")).toMatchObject({ contentType: "code" });
  });

  it("provides MIME types for common binary extensions", () => {
    expect(detectFileType("a.doc").mimeContentType).toBe("application/msword");
    expect(detectFileType("a.xls").mimeContentType).toBe("application/vnd.ms-excel");
    expect(detectFileType("a.ppt").mimeContentType).toBe("application/vnd.ms-powerpoint");
    expect(detectFileType("a.avi").mimeContentType).toBe("video/x-msvideo");
    expect(detectFileType("a.wmv").mimeContentType).toBe("video/x-ms-wmv");
    expect(detectFileType("a.mkv").mimeContentType).toBe("video/x-matroska");
    expect(detectFileType("a.rtf").mimeContentType).toBe("application/rtf");
    expect(detectFileType("a.odt").mimeContentType).toBe(
      "application/vnd.oasis.opendocument.text",
    );
    expect(detectFileType("a.ods").mimeContentType).toBe(
      "application/vnd.oasis.opendocument.spreadsheet",
    );
    expect(detectFileType("a.odp").mimeContentType).toBe(
      "application/vnd.oasis.opendocument.presentation",
    );
    expect(detectFileType("a.key").mimeContentType).toBe("application/vnd.apple.keynote");
  });

  it("uses MIME hints when no extension exists", () => {
    expect(detectFileType("README", { mimeType: "text/markdown" })).toMatchObject({
      contentType: "document",
      extension: "md",
      mimeContentType: "text/markdown",
      isPreviewable: true,
    });
    expect(detectFileType("noext", { mimeType: "application/xml" })).toMatchObject({
      contentType: "code",
      extension: "xml",
      mimeContentType: "application/xml",
    });
    expect(detectFileType("noext", { mimeType: "text/plain" })).toMatchObject({
      contentType: "document",
      extension: "txt",
      mimeContentType: "text/plain",
    });
    expect(detectFileType("noext", { mimeType: "text/html" })).toMatchObject({
      contentType: "code",
      extension: "html",
    });
    expect(detectFileType("noext", { mimeType: "application/json" })).toMatchObject({
      contentType: "code",
      extension: "json",
    });
    expect(
      detectFileType("README", { mimeType: "text/markdown; charset=utf-8" }),
    ).toMatchObject({ extension: "md", contentType: "document" });
  });

  it("falls back to document/text for unknown and empty extensions", () => {
    expect(detectFileType("archive.unknown-ext")).toMatchObject({
      contentType: "document",
      extension: "unknown-ext",
      mimeContentType: "text/plain",
      isPreviewable: false,
    });
    expect(detectFileType("README")).toMatchObject({
      contentType: "document",
      extension: "",
      isPreviewable: true,
    });
  });
});

describe("getReadFileFormat", () => {
  it("returns blob for media/office and text for text-like files", () => {
    expect(getReadFileFormat("snapshot", "png")).toBe("blob");
    expect(getReadFileFormat("document", "pdf")).toBe("blob");
    expect(getReadFileFormat("presentation", "pptx")).toBe("blob");
    expect(getReadFileFormat("document", "odt")).toBe("blob");
    expect(getReadFileFormat("document", "pages")).toBe("blob");
    expect(getReadFileFormat("diagram", "xmind")).toBe("blob");
    expect(getReadFileFormat("code", "wasm")).toBe("blob");
    expect(getReadFileFormat("document", "md")).toBe("text");
    expect(getReadFileFormat("code", "ts")).toBe("text");
  });
});
