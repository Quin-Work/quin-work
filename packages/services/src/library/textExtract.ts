import { readFile } from "node:fs/promises";
import { LIBRARY_TEXT_MAX_BYTES } from "./library.js";
import { extractOoxmlText } from "./ooxmlText.js";

/**
 * 稳定文本抽取（SPEC「稳定文本」）。纯文本/HTML 直接读；docx/pptx 走 OOXML；
 * pdf 动态加载 pdfjs legacy（纯 Node getTextContent，不需要 canvas/DOM）。
 * 任何抽取失败都降级为空文本而不是抛错——预览仍可用，检索只是少一条。
 */
export interface ExtractedLibraryText {
  readonly text: string;
  readonly truncated: boolean;
}

export async function extractLibraryText(
  absolutePath: string,
  ext: string,
): Promise<ExtractedLibraryText> {
  try {
    if (ext === "pdf") return await extractPdfText(absolutePath);
    if (ext === "docx" || ext === "pptx") {
      const text = await extractOoxmlText(absolutePath, ext);
      return truncateToLimit(text);
    }
    if (ext === "html" || ext === "htm") {
      const raw = await readFile(absolutePath, "utf8");
      return truncateToLimit(htmlToText(raw));
    }
    // md / markdown / txt / log / csv / json 与其余一律按 utf8 文本读。
    const raw = await readFile(absolutePath, "utf8");
    return truncateToLimit(raw);
  } catch {
    return { text: "", truncated: false };
  }
}

function truncateToLimit(text: string): ExtractedLibraryText {
  if (Buffer.byteLength(text, "utf8") <= LIBRARY_TEXT_MAX_BYTES) {
    return { text, truncated: false };
  }
  // 按字符截断后再验证字节数，保证落盘的稳定文本不超上限。
  let cut = text;
  while (cut.length > 0 && Buffer.byteLength(cut, "utf8") > LIBRARY_TEXT_MAX_BYTES) {
    cut = cut.slice(0, Math.floor(cut.length * 0.9));
  }
  return { text: cut, truncated: true };
}

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/giu, " ")
    .replace(/<style[\s\S]*?<\/style>/giu, " ")
    .replace(/<br\s*\/?>/giu, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/giu, "\n")
    .replace(/<[^>]+>/gu, " ")
    .replace(/&nbsp;/gu, " ")
    .replace(/&amp;/gu, "&")
    .replace(/&lt;/gu, "<")
    .replace(/&gt;/gu, ">")
    .replace(/&quot;/gu, '"')
    .replace(/[ \t]+/gu, " ")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();
}

async function extractPdfText(absolutePath: string): Promise<ExtractedLibraryText> {
  // 动态加载：pdfjs 体积大且多数会话用不到；加载失败（打包环境差异）降级空文本。
  const data = await readFile(absolutePath);
  const pdfjs = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as {
    getDocument: (options: { data: Uint8Array; isEvalSupported: boolean }) => {
      promise: Promise<PdfJsDocument>;
    };
  };
  const doc = await pdfjs.getDocument({ data: new Uint8Array(data), isEvalSupported: false })
    .promise;
  const pages: string[] = [];
  const pageTexts: string[] = [];
  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
    const page = await doc.getPage(pageNumber);
    const content = await page.getTextContent();
    const line = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/[ \t]+/gu, " ")
      .trim();
    pageTexts.push(line);
    pages.push(line);
    if (Buffer.byteLength(pages.join("\n\n"), "utf8") > LIBRARY_TEXT_MAX_BYTES) break;
  }
  await doc.destroy();
  return truncateToLimit(pageTexts.join("\n\n"));
}

interface PdfJsDocument {
  readonly numPages: number;
  getPage(pageNumber: number): Promise<{
    getTextContent(): Promise<{ items: ReadonlyArray<Record<string, unknown>> }>;
  }>;
  destroy(): Promise<void>;
}
