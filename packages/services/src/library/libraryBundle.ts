import { basename } from "node:path";
import { open as yauzlOpen, type Entry, type ZipFile } from "yauzl";
import { ZipFile as ZipWriter } from "yazl";

/**
 * Markdown 导入/导出包。
 *
 * WorkBuddy 导出的 Markdown 是 zip：根目录放 `.md`，图片等附件放在
 * `assets/`。这里只实现这一种固定布局，避免把任意 zip 都当成资料库包。
 */

const MAX_ENTRY_BYTES = 100 * 1024 * 1024;
const MAX_TOTAL_BYTES = 250 * 1024 * 1024;
const MAX_ENTRIES = 2000;

export interface MarkdownBundleAsset {
  readonly name: string;
  readonly data: Buffer;
}

export interface MarkdownBundleReadResult {
  readonly markdownFileName: string;
  readonly markdown: string;
  readonly assets: ReadonlyArray<MarkdownBundleAsset>;
}

/** 去除路径分隔符与控制字符，防止 zip 条目逃逸到目标目录。 */
export function sanitizeBundleEntryName(name: string): string {
  const base = name
    .replace(/[\\/]+/gu, "_")
    .replace(/\p{Cc}/gu, "")
    .trim();
  return base.slice(0, 120) || "document.md";
}

/** 资产名沿用资料库的 ASCII 白名单，和 `writeItemAsset` 保持一致。 */
function sanitizeAssetName(name: string): string | null {
  const safe = name.replace(/[^A-Za-z0-9._-]/gu, "_").slice(0, 80);
  if (!safe || safe === "." || safe === "..") return null;
  return safe;
}

/** 构造 `<doc>.zip`：Markdown 放根目录，附件放 `assets/<name>`。 */
export async function buildMarkdownBundle(
  markdownFileName: string,
  markdown: string,
  assets: ReadonlyArray<MarkdownBundleAsset>,
): Promise<Buffer> {
  const zip = new ZipWriter();
  const chunks: Buffer[] = [];
  const completed = new Promise<void>((resolve, reject) => {
    zip.outputStream.on("data", (chunk: Buffer | string) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    zip.outputStream.once("end", resolve);
    zip.outputStream.once("error", reject);
  });

  zip.addBuffer(Buffer.from(markdown, "utf8"), sanitizeBundleEntryName(markdownFileName));
  for (const asset of assets) {
    const safeName = sanitizeAssetName(asset.name);
    if (!safeName) continue;
    zip.addBuffer(asset.data, `assets/${safeName}`);
  }
  zip.end();
  await completed;
  return Buffer.concat(chunks);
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

function readEntryBuffer(zipfile: ZipFile, entry: Entry): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    zipfile.openReadStream(entry, (error, stream) => {
      if (error || !stream) {
        reject(error ?? new Error(`failed to open zip entry ${entry.fileName}`));
        return;
      }
      const chunks: Buffer[] = [];
      let total = 0;
      stream.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        total += buffer.byteLength;
        if (total > MAX_ENTRY_BYTES) {
          stream.destroy(new Error(`zip entry too large: ${entry.fileName}`));
          return;
        }
        chunks.push(buffer);
      });
      stream.once("end", () => resolve(Buffer.concat(chunks)));
      stream.once("error", reject);
    });
  });
}

/** 顺序读取所有文件条目；超过条目数/总大小上限时直接失败。 */
async function readAllEntries(zipfile: ZipFile): Promise<Map<string, Buffer>> {
  const files = new Map<string, Buffer>();
  let totalBytes = 0;
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    zipfile.once("error", fail);
    zipfile.once("end", () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    });
    zipfile.on("entry", (entry: Entry) => {
      void (async () => {
        try {
          if (entry.fileName.endsWith("/")) {
            zipfile.readEntry();
            return;
          }
          if (files.size >= MAX_ENTRIES) {
            throw new Error("zip has too many entries");
          }
          if (entry.uncompressedSize > MAX_ENTRY_BYTES) {
            throw new Error(`zip entry too large: ${entry.fileName}`);
          }
          totalBytes += entry.uncompressedSize;
          if (totalBytes > MAX_TOTAL_BYTES) {
            throw new Error("zip is too large");
          }
          const data = await readEntryBuffer(zipfile, entry);
          files.set(entry.fileName.replace(/\\/gu, "/"), data);
          zipfile.readEntry();
        } catch (error) {
          fail(error);
        }
      })();
    });
    zipfile.readEntry();
  });
  return files;
}

function isMarkdownEntry(entryName: string): boolean {
  return /\.(?:md|markdown)$/iu.test(entryName) && !entryName.includes("/");
}

/**
 * 读取 Markdown 包。不是 WorkBuddy 布局（没有根级 `.md`）时返回 null，
 * 让调用方回落到普通 zip 导入。
 */
export async function readMarkdownBundle(
  absolutePath: string,
): Promise<MarkdownBundleReadResult | null> {
  let zipfile: ZipFile | null = null;
  try {
    zipfile = await openZip(absolutePath);
    const files = await readAllEntries(zipfile);
    const markdownEntry = [...files.keys()].find(isMarkdownEntry);
    if (!markdownEntry) return null;
    const markdownBuffer = files.get(markdownEntry);
    if (!markdownBuffer) return null;

    const assets: MarkdownBundleAsset[] = [];
    for (const [entryName, data] of files) {
      if (entryName === markdownEntry) continue;
      const match = /(?:^|\/)assets\/([^/]+)$/iu.exec(entryName);
      if (!match) continue;
      const safeName = sanitizeAssetName(match[1] ?? "");
      if (!safeName) continue;
      assets.push({ name: safeName, data });
    }

    return {
      markdownFileName: sanitizeBundleEntryName(basename(markdownEntry)),
      markdown: markdownBuffer.toString("utf8"),
      assets,
    };
  } finally {
    zipfile?.close();
  }
}
