import { describe, expect, it } from "vitest";
import {
  LIBRARY_FILE_TYPE_FILTERS,
  inferLibraryFileCategory,
} from "@/library/libraryFileCategory.js";

describe("library file category", () => {
  it("maps WorkBuddy UI categories", () => {
    expect(inferLibraryFileCategory("docx")).toBe("document");
    expect(inferLibraryFileCategory("xlsx")).toBe("spreadsheet");
    expect(inferLibraryFileCategory("pptx")).toBe("presentation");
    expect(inferLibraryFileCategory("pdf")).toBe("pdf");
    expect(inferLibraryFileCategory("png")).toBe("image");
    expect(inferLibraryFileCategory("mp4")).toBe("video");
    expect(inferLibraryFileCategory("mp3")).toBe("audio");
    expect(inferLibraryFileCategory("html")).toBe("website");
    expect(inferLibraryFileCategory("md")).toBe("markdown");
    expect(inferLibraryFileCategory("ts")).toBe("code");
    expect(inferLibraryFileCategory("zip")).toBe("archive");
    expect(inferLibraryFileCategory("unknown")).toBe("other");
  });

  it("keeps the 12 fixed filter options", () => {
    expect(LIBRARY_FILE_TYPE_FILTERS.map((item) => item.value)).toEqual([
      "all", "document", "spreadsheet", "presentation", "pdf", "image",
      "video", "audio", "website", "markdown", "code", "other",
    ]);
  });
});
