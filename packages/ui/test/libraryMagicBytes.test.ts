import { describe, expect, it } from "vitest";
import {
  detectContentTypeFromMagicBytes,
  detectMagicSignature,
  isProbablyTextBytes,
  sniffBlobForTextContent,
} from "@/library/preview/magicBytes.js";

describe("magic bytes", () => {
  it("detects common signatures", () => {
    expect(detectContentTypeFromMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBe(
      "document",
    );
    expect(detectContentTypeFromMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(
      "snapshot",
    );
    expect(detectContentTypeFromMagicBytes(new Uint8Array([0xff, 0xd8, 0xff]))).toBe("snapshot");
    expect(detectContentTypeFromMagicBytes(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBe(
      "snapshot",
    );
  });

  it("detects WEBP signatures", () => {
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(detectContentTypeFromMagicBytes(webp)).toBe("snapshot");
    expect(detectMagicSignature(webp)).toMatchObject({
      actualMime: "image/webp",
      actualExtension: "webp",
    });
  });

  it("rejects binary-looking text", () => {
    expect(isProbablyTextBytes(new Uint8Array([0, 1, 2, 3]))).toBe(false);
    expect(isProbablyTextBytes(new TextEncoder().encode("hello\nworld"))).toBe(true);
  });

  it("corrects HTML masquerading as a spreadsheet", async () => {
    const blob = new Blob(["<!doctype html><html><body>x</body></html>"], { type: "text/csv" });
    await expect(sniffBlobForTextContent(blob, "spreadsheet")).resolves.toMatchObject({
      actualType: "code",
      actualExtension: "html",
    });
  });

  it("corrects SVG/XML/JSON masquerading file types", async () => {
    const svg = new Blob(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], {
      type: "text/plain",
    });
    await expect(sniffBlobForTextContent(svg, "document")).resolves.toMatchObject({
      actualType: "snapshot",
      actualExtension: "svg",
    });

    const xml = new Blob(['<?xml version="1.0"?><root/>'], { type: "text/plain" });
    await expect(sniffBlobForTextContent(xml, "document")).resolves.toMatchObject({
      actualType: "code",
      actualExtension: "xml",
    });

    const json = new Blob(['{"a":1}'], { type: "text/plain" });
    await expect(sniffBlobForTextContent(json, "spreadsheet")).resolves.toMatchObject({
      actualType: "code",
      actualExtension: "json",
    });
  });

  it("reports the matched magic signature's MIME and extension", async () => {
    const blob = new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46])], { type: "text/csv" });
    await expect(sniffBlobForTextContent(blob, "spreadsheet")).resolves.toEqual({
      actualType: "document",
      actualMime: "application/pdf",
      actualExtension: "pdf",
    });
  });

  it("returns undefined when the magic matches the declared type", async () => {
    const blob = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])]);
    await expect(sniffBlobForTextContent(blob, "snapshot")).resolves.toBeUndefined();
  });

  it("does not downgrade ZIP containers", async () => {
    const blob = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0])]);
    await expect(sniffBlobForTextContent(blob, "spreadsheet")).resolves.toBeUndefined();
  });

  it("does not downgrade OLE2 containers", async () => {
    const blob = new Blob([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0, 0, 0])]);
    await expect(sniffBlobForTextContent(blob, "spreadsheet")).resolves.toBeUndefined();
  });
});
