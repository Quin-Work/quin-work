import { open as yauzlOpen, type Entry, type ZipFile } from "yauzl";

/**
 * OOXML（docx/pptx）→ 纯文本。DOCX 取 `word/document.xml` 的 `<w:t>`（段落分隔），
 * PPTX 取 `ppt/slides/slideN.xml` 的 `<a:t>`（按页号排序，页间空行）。
 * 实现刻意保持最小：只解压读取，不解析完整 XML 树。
 */

export async function extractOoxmlText(
  absolutePath: string,
  ext: "docx" | "pptx",
): Promise<string> {
  const zipfile = await openZip(absolutePath);
  try {
    if (ext === "docx") {
      const entry = await findEntry(zipfile, "word/document.xml");
      if (!entry) return "";
      const xml = await readEntryBuffer(zipfile, entry);
      return documentXmlToText(xml.toString("utf8"));
    }
    const entries = await listEntries(zipfile);
    const slideEntries = entries
      .filter((entry) => /^ppt\/slides\/slide\d+\.xml$/u.test(entry.fileName))
      .sort(compareSlideNames);
    const pages: string[] = [];
    for (const entry of slideEntries) {
      const xml = await readEntryBuffer(zipfile, entry);
      pages.push(slideXmlToText(xml.toString("utf8")));
    }
    return pages.join("\n\n");
  } finally {
    zipfile.close();
  }
}

function compareSlideNames(left: Entry, right: Entry): number {
  const leftNumber = Number(left.fileName.replace(/\D/gu, ""));
  const rightNumber = Number(right.fileName.replace(/\D/gu, ""));
  return leftNumber - rightNumber;
}

function openZip(absolutePath: string): Promise<ZipFile> {
  return new Promise((resolve, reject) => {
    yauzlOpen(absolutePath, { lazyEntries: true, validateEntrySizes: true }, (error, zipfile) => {
      if (error || !zipfile) {
        reject(error ?? new Error("failed to open zip"));
        return;
      }
      resolve(zipfile);
    });
  });
}

/** lazyEntries 模式下用 readEntries 驱动事件流，收集全部条目。 */
function listEntries(zipfile: ZipFile): Promise<Entry[]> {
  return new Promise((resolve, reject) => {
    const entries: Entry[] = [];
    zipfile.once("error", reject);
    zipfile.once("end", () => resolve(entries));
    zipfile.on("entry", (entry: Entry) => {
      entries.push(entry);
      zipfile.readEntry();
    });
    zipfile.readEntry();
  });
}

function findEntry(zipfile: ZipFile, fileName: string): Promise<Entry | null> {
  return listEntries(zipfile).then(
    (entries) => entries.find((entry) => entry.fileName === fileName) ?? null,
  );
}

function readEntryBuffer(zipfile: ZipFile, entry: Entry): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    zipfile.openReadStream(entry, (error, stream) => {
      if (error || !stream) {
        reject(error ?? new Error(`failed to open zip entry ${entry.fileName}`));
        return;
      }
      const chunks: Buffer[] = [];
      stream.on("data", (chunk: Buffer | string) =>
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)),
      );
      stream.on("end", () => resolve(Buffer.concat(chunks)));
      stream.on("error", reject);
    });
  });
}

/** `<w:t>` 提取 + `</w:p>` 断段：文本抽取够用，不引入 XML 依赖。 */
function documentXmlToText(xml: string): string {
  return xml
    .replace(/<w:p[ >]/gu, "\n<w:p ")
    .replace(/<w:tab[^>]*\/>/gu, "\t")
    .replace(/<w:br[^>]*\/>/gu, "\n")
    .replace(/<w:t[^>]*>([^<]*)<\/w:t>/gu, (_match, text: string) => text)
    .replace(/<[^>]+>/gu, "")
    .replace(/&amp;/gu, "&")
    .replace(/&lt;/gu, "<")
    .replace(/&gt;/gu, ">")
    .replace(/&quot;/gu, '"')
    .replace(/[ \t]+\n/gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();
}

function slideXmlToText(xml: string): string {
  const runs: string[] = [];
  const pattern = /<a:t>([^<]*)<\/a:t>/gu;
  let match = pattern.exec(xml);
  while (match) {
    runs.push(unescapeXml(match[1] ?? ""));
    match = pattern.exec(xml);
  }
  return runs.join("").replace(/[ \t]+/gu, " ").trim();
}

function unescapeXml(value: string): string {
  return value
    .replace(/&amp;/gu, "&")
    .replace(/&lt;/gu, "<")
    .replace(/&gt;/gu, ">")
    .replace(/&quot;/gu, '"')
    .replace(/&apos;/gu, "'");
}
