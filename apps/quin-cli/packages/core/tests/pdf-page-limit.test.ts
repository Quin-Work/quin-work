import { describe, expect, it, vi } from "vitest";
import type { ModelInputFormat, ModelInputMessage } from "../src/runtime/deps.js";
import {
  isPdfPageLimitReference,
  projectMessagesForInputFormat,
} from "../src/runtime/helpers/media-capability.js";
import {
  pdfPageCountField,
  readPdfAttachmentPageCount,
} from "../src/runtime/helpers/attachment-pdf.js";
import { PdfDocumentPortError } from "../src/runtime/deps.js";

const inputFormat = (overrides: Partial<ModelInputFormat> = {}): ModelInputFormat =>
  ({
    supportsImage: true,
    supportsPdf: true,
    supportsVideo: false,
    ...overrides,
  }) as ModelInputFormat;

function pdfBlock(pageCount: number | undefined, path?: string) {
  return {
    type: "file" as const,
    mediaType: "application/pdf",
    name: "report.pdf",
    dataUrl: `data:application/pdf;base64,${Buffer.from("pdf").toString("base64")}`,
    ...(path === undefined
      ? {}
      : { source: { id: "a1", kind: "local_file" as const, path, pageCount } }),
  };
}

function userMessage(content: ModelInputMessage["content"]): ModelInputMessage {
  return { role: "user", content } as ModelInputMessage;
}

describe("PDF 页数上限的请求投影", () => {
  it("超过整份上限时换成引用文字，并计入 page-limit 计数", () => {
    const projection = projectMessagesForInputFormat(
      [userMessage([pdfBlock(11, "/w/report.pdf")])],
      inputFormat(),
    );
    expect(projection.omittedPdfCount).toBe(1);
    expect(projection.omittedPdfPageLimitCount).toBe(1);
    const [block] = projection.messages[0]!.content as Array<{ type: string; text: string }>;
    expect(block?.type).toBe("text");
    expect(block?.text).toContain("PDF file: /w/report.pdf (11 pages");
    expect(block?.text).toContain("You MUST use the Read tool with the pages parameter");
  });

  it("未超过上限或没有页数时整份发送", () => {
    for (const block of [pdfBlock(10, "/w/report.pdf"), pdfBlock(undefined, "/w/report.pdf")]) {
      const projection = projectMessagesForInputFormat([userMessage([block])], inputFormat());
      expect(projection.omittedPdfCount).toBe(0);
      expect(projection.messages[0]!.content).toEqual(
        expect.arrayContaining([expect.objectContaining({ type: "file" })]),
      );
    }
  });

  it("模型不能按页读（不支持图片）时保持整份发送", () => {
    const projection = projectMessagesForInputFormat(
      [userMessage([pdfBlock(11, "/w/report.pdf")])],
      inputFormat({ supportsImage: false }),
    );
    expect(projection.omittedPdfPageLimitCount).toBe(0);
    expect(projection.messages[0]!.content).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: "file" })]),
    );
  });

  it("引用路径不是 Read 认的 PDF 路径时不替换", () => {
    const block = pdfBlock(11, "/w/report.bin");
    expect(isPdfPageLimitReference(block, inputFormat())).toBe(false);
    const projection = projectMessagesForInputFormat([userMessage([block])], inputFormat());
    expect(projection.omittedPdfPageLimitCount).toBe(0);
  });
});

describe("readPdfAttachmentPageCount", () => {
  const traceContext = { traceId: "t", spanId: "s" } as never;

  it("没有端口时返回 undefined（fail-open）", async () => {
    await expect(
      readPdfAttachmentPageCount({ kind: "local_path", filePath: "/w/a.pdf" }, { traceContext }),
    ).resolves.toBeUndefined();
  });

  it("端口返回非法页数或抛错时按未知处理", async () => {
    const undefinedCount = await readPdfAttachmentPageCount(
      { kind: "local_path", filePath: "/w/a.pdf" },
      { traceContext, pdfDocumentPort: { getPageCount: vi.fn().mockResolvedValue(undefined) } as never },
    );
    expect(undefinedCount).toBeUndefined();

    const failed = await readPdfAttachmentPageCount(
      { kind: "local_path", filePath: "/w/a.pdf" },
      {
        traceContext,
        pdfDocumentPort: {
          getPageCount: vi.fn().mockRejectedValue(new Error("pdfinfo missing")),
        } as never,
      },
    );
    expect(failed).toBeUndefined();
  });

  it("取消按取消上抛，不吞成页数未知", async () => {
    const cancelled = new PdfDocumentPortError("cancelled", "cancelled");
    await expect(
      readPdfAttachmentPageCount(
        { kind: "local_path", filePath: "/w/a.pdf" },
        { traceContext, pdfDocumentPort: { getPageCount: vi.fn().mockRejectedValue(cancelled) } as never },
      ),
    ).rejects.toBe(cancelled);
  });

  it("正常取到页数", async () => {
    await expect(
      readPdfAttachmentPageCount(
        { kind: "local_path", filePath: "/w/a.pdf" },
        { traceContext, pdfDocumentPort: { getPageCount: vi.fn().mockResolvedValue(42) } as never },
      ),
    ).resolves.toBe(42);
  });

  it("页数未知时不写字段", () => {
    expect(pdfPageCountField(undefined)).toEqual({});
    expect(pdfPageCountField(3)).toEqual({ pageCount: 3 });
  });
});
