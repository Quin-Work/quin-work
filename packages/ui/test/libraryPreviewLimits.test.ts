import { describe, expect, it } from "vitest";
import {
  PREVIEW_HARD_CAP,
  PREVIEW_SIZE_LIMITS,
  resolveOversized,
  resolvePreviewSizeLimit,
} from "@/library/preview/previewLimits.js";

const MB = 1024 * 1024;

describe("preview size limits", () => {
  it("uses WorkBuddy thresholds", () => {
    expect(PREVIEW_SIZE_LIMITS.doc).toBe(100 * MB);
    expect(PREVIEW_SIZE_LIMITS.sheet).toBe(100 * MB);
    expect(PREVIEW_SIZE_LIMITS.slide).toBe(500 * MB);
    expect(PREVIEW_SIZE_LIMITS.pdf).toBe(500 * MB);
    expect(PREVIEW_SIZE_LIMITS.md).toBe(30 * MB);
    expect(PREVIEW_SIZE_LIMITS.html).toBe(50 * MB);
    expect(PREVIEW_SIZE_LIMITS.txt).toBe(50 * MB);
    expect(PREVIEW_SIZE_LIMITS.image).toBe(50 * MB);
    expect(PREVIEW_SIZE_LIMITS.audio).toBe(200 * MB);
    expect(PREVIEW_SIZE_LIMITS.video).toBe(1024 * MB);
    expect(PREVIEW_HARD_CAP).toBe(1024 * MB);
  });

  it("treats size === limit as oversized", () => {
    expect(
      resolveOversized({ extension: "md", contentType: "document", size: 30 * MB }).isOversized,
    ).toBe(true);
    expect(
      resolveOversized({ extension: "md", contentType: "document", size: 30 * MB - 1 }).isOversized,
    ).toBe(false);
  });

  it("maps each preview category through resolveOversized", () => {
    const cases = [
      { extension: "docx", contentType: "document", limit: 100 * MB },
      { extension: "xls", contentType: "spreadsheet", limit: 100 * MB },
      { extension: "pptx", contentType: "presentation", limit: 500 * MB },
      { extension: "pdf", contentType: "document", limit: 500 * MB },
      { extension: "md", contentType: "document", limit: 30 * MB },
      { extension: "html", contentType: "code", limit: 50 * MB },
      { extension: "txt", contentType: "document", limit: 50 * MB },
      { extension: "png", contentType: "snapshot", limit: 50 * MB },
      { extension: "mp3", contentType: "audio", limit: 200 * MB },
      { extension: "mp4", contentType: "video", limit: 1024 * MB },
    ] as const;

    for (const { extension, contentType, limit } of cases) {
      expect(resolvePreviewSizeLimit({ extension, contentType })).toBe(limit);
      expect(resolveOversized({ extension, contentType, size: limit })).toEqual({
        isOversized: true,
        limit,
      });
      expect(resolveOversized({ extension, contentType, size: limit - 1 }).isOversized).toBe(
        false,
      );
    }
  });

  it("treats WPS spreadsheets et/ett/ets as sheet-limited", () => {
    for (const extension of ["et", "ett", "ets"]) {
      expect(resolvePreviewSizeLimit({ extension, contentType: "spreadsheet" })).toBe(100 * MB);
      expect(
        resolveOversized({ extension, contentType: "spreadsheet", size: 150 * MB }).isOversized,
      ).toBe(true);
      expect(
        resolveOversized({ extension, contentType: "spreadsheet", size: 99 * MB }).isOversized,
      ).toBe(false);
    }
  });

  it("honors explicit override via resolveOversized", () => {
    expect(resolvePreviewSizeLimit({ extension: "md", contentType: "document", limit: 10 })).toBe(
      10,
    );
    expect(
      resolveOversized({ extension: "md", contentType: "document", size: 10, limit: 10 }).isOversized,
    ).toBe(true);
    expect(
      resolveOversized({ extension: "md", contentType: "document", size: 9, limit: 10 }).isOversized,
    ).toBe(false);
  });

  it("scopes diagram oversize checks and ignores unscoped types", () => {
    expect(
      resolveOversized({ extension: "drawio", contentType: "diagram", size: 2 * 1024 * MB })
        .isOversized,
    ).toBe(true);
    expect(
      resolveOversized({ extension: "drawio", contentType: "diagram", size: 1 * MB }).isOversized,
    ).toBe(false);
    expect(
      resolveOversized({ extension: "canvas", contentType: "miora", size: 2 * 1024 * MB })
        .isOversized,
    ).toBe(false);
  });

  it("falls back to the 1 GiB hard cap for unscoped extensions", () => {
    expect(
      resolvePreviewSizeLimit({ extension: "unknown-ext", contentType: "document" }),
    ).toBe(PREVIEW_HARD_CAP);
  });
});
