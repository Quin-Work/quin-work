import { createHash, randomUUID } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { atomicWriteText } from "../fs/atomicFileUtils.js";
import { getQuinDataRootDir } from "../paths.js";
import {
  isSafeLibrarySegment,
  normalizeLibraryExtension,
  LibraryError,
  type LibraryFolder,
  type LibraryItem,
  type LibraryTree,
} from "./library.js";
import { extractLibraryText } from "./textExtract.js";

/**
 * 资料库落盘（SPEC「状态所有者」）：
 *
 *   <dataRoot>/library/index.json                    目录与条目元数据（原子写）
 *   <dataRoot>/library/items/<id>/original.<ext>     原始文件（导入时复制）
 *   <dataRoot>/library/items/<id>/text.txt           最新稳定文本
 *   <dataRoot>/library/revisions/<id>/<revId>.txt    不可变修订
 *
 * id 一律过 `isSafeLibrarySegment` 白名单，`..` 与分隔符从源头挡掉。
 * 修订写入即不可变：内容哈希进文件名，重复快照同内容幂等。
 */

export const LIBRARY_DIR_ENV = "QUIN_LIBRARY_DIR";
const INDEX_VERSION = 1;

interface LibraryIndex {
  readonly version: number;
  readonly rootFolderId: string;
  folders: LibraryFolder[];
  items: LibraryItem[];
}

export interface LibraryStoreOptions {
  readonly dataRootDir?: string;
  readonly env?: NodeJS.ProcessEnv;
}

export interface LibraryStore {
  rootFolderId(): Promise<string>;
  tree(): Promise<LibraryTree>;
  createFolder(input: { parentId: string; name: string }): Promise<LibraryFolder>;
  importFile(input: {
    parentId: string;
    sourcePath: string;
    displayName?: string;
  }): Promise<LibraryItem>;
  /** 目录导入：递归复制目录结构（子目录→资料库文件夹，文件→条目）。 */
  importDirectory(input: {
    parentId: string;
    sourcePath: string;
  }): Promise<LibraryFolder>;
  /** 新建空文本条目（新建文档/表格/添加链接）：内容直接写入，不经抽取。 */
  createTextItem(input: {
    parentId: string;
    name: string;
    ext: string;
    content: string;
  }): Promise<LibraryItem>;
  updateEntry(input: {
    entryId: string;
    name?: string;
    newParentId?: string;
  }): Promise<void>;
  writeItemAsset(input: {
    itemId: string;
    name: string;
    base64: string;
  }): Promise<{ relativePath: string }>;
  readItemAsset(input: { itemId: string; name: string }): Promise<{ base64: string; mimeType: string }>;
  deleteEntry(input: { entryId: string }): Promise<void>;
  readItemText(input: { itemId: string }): Promise<{ text: string; truncated: boolean }>;
  /** 编辑保存：写回原始文件与稳定文本（仅文本类条目）。 */
  writeItemText(input: { itemId: string; content: string }): Promise<LibraryItem>;
  /** 固化修订并回带内容（App 直接用返回值构造任务初稿，不再需要独立读取）。 */
  snapshotRevision(input: { itemId: string }): Promise<{ revisionId: string; text: string }>;
}

export function createLibraryStore(options: LibraryStoreOptions = {}): LibraryStore {
  const rootDir = options.dataRootDir ?? getQuinDataRootDir();
  const env = options.env ?? process.env;
  const libraryDir =
    env[LIBRARY_DIR_ENV]?.trim() || join(rootDir, "library");
  const itemsDir = join(libraryDir, "items");
  const revisionsDir = join(libraryDir, "revisions");
  const indexPath = join(libraryDir, "index.json");

  let cachedIndex: LibraryIndex | null = null;

  function requireSafeId(value: string, label: string): string {
    if (!isSafeLibrarySegment(value)) {
      throw new LibraryError(`资料库 ${label} id 非法: ${value}`);
    }
    return value;
  }

  async function loadIndex(): Promise<LibraryIndex> {
    if (cachedIndex) return cachedIndex;
    try {
      const parsed = JSON.parse(await readFile(indexPath, "utf8")) as LibraryIndex;
      if (parsed?.version !== INDEX_VERSION || !Array.isArray(parsed.folders)) {
        throw new LibraryError("资料库索引版本不识别");
      }
      cachedIndex = parsed;
      return parsed;
    } catch (error) {
      if (error instanceof LibraryError) throw error;
      // 首次运行（索引不存在）：播种根目录「我的资料」。
      const seeded: LibraryIndex = {
        version: INDEX_VERSION,
        rootFolderId: `fld_${randomUUID().replace(/-/gu, "").slice(0, 16)}`,
        folders: [],
        items: [],
      };
      cachedIndex = seeded;
      await saveIndex(seeded);
      return seeded;
    }
  }

  async function saveIndex(index: LibraryIndex): Promise<void> {
    await mkdir(libraryDir, { recursive: true });
    await atomicWriteText(indexPath, `${JSON.stringify(index, null, 2)}\n`);
    cachedIndex = index;
  }

  async function requireFolder(index: LibraryIndex, folderId: string): Promise<void> {
    if (folderId === index.rootFolderId) return;
    if (!index.folders.some((folder) => folder.id === folderId)) {
      throw new LibraryError(`目标目录不存在: ${folderId}`);
    }
  }

  return {
    async rootFolderId() {
      return (await loadIndex()).rootFolderId;
    },

    async tree() {
      const index = await loadIndex();
      return { rootFolderId: index.rootFolderId, folders: index.folders, items: index.items };
    },

    async createFolder(input) {
      const index = await loadIndex();
      await requireFolder(index, input.parentId);
      const now = Date.now();
      const folder: LibraryFolder = {
        id: `fld_${randomUUID().replace(/-/gu, "").slice(0, 16)}`,
        parentId: input.parentId,
        name: input.name.trim().slice(0, 120) || "新建文件夹",
        createdAt: now,
        updatedAt: now,
      };
      index.folders.push(folder);
      await saveIndex(index);
      return folder;
    },

    async importFile(input) {
      const index = await loadIndex();
      await requireFolder(index, input.parentId);
      const originalFileName = basename(input.sourcePath);
      if (!originalFileName) throw new LibraryError("导入路径缺少文件名");
      const ext = normalizeLibraryExtension(input.displayName ?? originalFileName);
      const id = `itm_${randomUUID().replace(/-/gu, "").slice(0, 16)}`;
      requireSafeId(id, "条目");

      const itemDir = join(itemsDir, id);
      await mkdir(itemDir, { recursive: true });
      await copyFile(input.sourcePath, join(itemDir, `original.${ext}`));

      const extracted = await extractLibraryText(
        join(itemDir, `original.${ext}`),
        ext,
      );
      await writeFile(join(itemDir, "text.txt"), extracted.text, "utf8");

      const now = Date.now();
      const item: LibraryItem = {
        id,
        parentId: input.parentId,
        name: (input.displayName ?? originalFileName).slice(0, 120),
        ext,
        originalPath: join(itemDir, `original.${ext}`),
        originalFileName,
        size: (await readFile(join(itemDir, `original.${ext}`))).byteLength,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
        textBytes: Buffer.byteLength(extracted.text, "utf8"),
        textTruncated: extracted.truncated,
      };
      index.items.push(item);
      await saveIndex(index);
      return item;
    },

    async importDirectory(input): Promise<LibraryFolder> {
      const index = await loadIndex();
      await requireFolder(index, input.parentId);
      const statResult = await readdir(input.sourcePath, { withFileTypes: true });
      // 目录本身映射为一个同名文件夹（语义与 WorkBuddy 上传文件夹一致）。
      const createdFolder = await this.createFolder({
        parentId: input.parentId,
        name: basename(input.sourcePath),
      });
      for (const dirent of statResult) {
        const childPath = join(input.sourcePath, dirent.name);
        if (dirent.isDirectory()) {
          await this.importDirectory({ parentId: createdFolder.id, sourcePath: childPath });
        } else if (dirent.isFile()) {
          await this.importFile({ parentId: createdFolder.id, sourcePath: childPath });
        }
      }
      return createdFolder;
    },

    async createTextItem(input) {
      const index = await loadIndex();
      await requireFolder(index, input.parentId);
      const id = `itm_${randomUUID().replace(/-/gu, "").slice(0, 16)}`;
      requireSafeId(id, "条目");
      const ext = input.ext.replace(/^\./u, "").toLowerCase();
      const itemDir = join(itemsDir, id);
      await mkdir(itemDir, { recursive: true });
      await writeFile(join(itemDir, `original.${ext}`), input.content, "utf8");
      await writeFile(join(itemDir, "text.txt"), input.content, "utf8");
      const now = Date.now();
      const item: LibraryItem = {
        id,
        parentId: input.parentId,
        name: input.name.slice(0, 120),
        ext,
        originalPath: join(itemDir, `original.${ext}`),
        originalFileName: input.name,
        size: Buffer.byteLength(input.content, "utf8"),
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
        textBytes: Buffer.byteLength(input.content, "utf8"),
        textTruncated: false,
      };
      index.items.push(item);
      await saveIndex(index);
      return item;
    },

    async updateEntry(input) {
      const index = await loadIndex();
      const now = Date.now();

      if (input.name !== undefined) {
        const name = input.name.trim().slice(0, 120);
        if (!name) throw new LibraryError("名称不能为空");
        const folderIndex = index.folders.findIndex((f) => f.id === input.entryId);
        if (folderIndex >= 0) {
          const folder = index.folders[folderIndex];
          if (!folder) throw new LibraryError(`目录不存在: ${input.entryId}`);
          index.folders[folderIndex] = { ...folder, name, updatedAt: now };
        } else {
          const itemIndex = index.items.findIndex((c) => c.id === input.entryId);
          const item = itemIndex >= 0 ? index.items[itemIndex] : undefined;
          if (!item) throw new LibraryError(`条目不存在: ${input.entryId}`);
          index.items[itemIndex] = { ...item, name, updatedAt: now };
        }
      }

      if (input.newParentId !== undefined) {
        await requireFolder(index, input.newParentId);
        if (input.entryId === input.newParentId) throw new LibraryError("不能移动到自身");
        // 环检查：不能把目录移动到它自己的子目录里。
        let cursor: string | null = input.newParentId;
        while (cursor) {
          if (cursor === input.entryId) {
            throw new LibraryError("不能把目录移动到它自己的子目录");
          }
          cursor = index.folders.find((folder) => folder.id === cursor)?.parentId ?? null;
        }
        const folderIndex = index.folders.findIndex((f) => f.id === input.entryId);
        if (folderIndex >= 0) {
          const folder = index.folders[folderIndex];
          if (!folder) throw new LibraryError(`目录不存在: ${input.entryId}`);
          index.folders[folderIndex] = { ...folder, parentId: input.newParentId, updatedAt: now };
        } else {
          const itemIndex = index.items.findIndex((c) => c.id === input.entryId);
          const item = itemIndex >= 0 ? index.items[itemIndex] : undefined;
          if (!item) throw new LibraryError(`条目不存在: ${input.entryId}`);
          index.items[itemIndex] = { ...item, parentId: input.newParentId, updatedAt: now };
        }
      }

      await saveIndex(index);
    },

    async writeItemAsset(input) {
      const index = await loadIndex();
      const item = index.items.find((candidate) => candidate.id === input.itemId);
      if (!item) throw new LibraryError(`条目不存在: ${input.itemId}`);
      requireSafeId(item.id, "条目");
      // 文件名白名单：只允许字母数字与 ._-（从源头挡路径穿越）。
      const safeName = input.name.replace(/[^A-Za-z0-9._-]/gu, "_").slice(0, 80);
      if (!safeName) throw new LibraryError("附件名非法");
      const assetsDir = join(itemsDir, item.id, "assets");
      await mkdir(assetsDir, { recursive: true });
      await writeFile(join(assetsDir, safeName), Buffer.from(input.base64, "base64"));
      return { relativePath: `assets/${safeName}` };
    },

    async readItemAsset(input) {
      requireSafeId(input.itemId, "条目");
      const safeName = input.name.replace(/[^A-Za-z0-9._-]/gu, "_").slice(0, 80);
      const filePath = join(itemsDir, input.itemId, "assets", safeName);
      const buffer = await readFile(filePath).catch(() => null);
      if (!buffer) throw new LibraryError(`附件不存在: ${input.name}`);
      const ext = safeName.split(".").pop()?.toLowerCase() ?? "";
      const mimeType =
        ext === "png"
          ? "image/png"
          : ext === "jpg" || ext === "jpeg"
            ? "image/jpeg"
            : ext === "gif"
              ? "image/gif"
              : ext === "webp"
                ? "image/webp"
                : "application/octet-stream";
      return { base64: buffer.toString("base64"), mimeType };
    },

    async deleteEntry(input) {
      const index = await loadIndex();
      const collectFolderIds = (folderId: string): string[] => [
        folderId,
        ...index.folders
          .filter((folder) => folder.parentId === folderId)
          .flatMap((folder) => collectFolderIds(folder.id)),
      ];
      const folder = index.folders.find((candidate) => candidate.id === input.entryId);
      if (folder) {
        const doomedFolders = new Set(collectFolderIds(folder.id));
        const doomedItems = index.items.filter((item) => doomedFolders.has(item.parentId));
        index.folders = index.folders.filter((candidate) => !doomedFolders.has(candidate.id));
        index.items = index.items.filter((item) => !doomedFolders.has(item.parentId));
        await saveIndex(index);
        await Promise.all(
          doomedItems.map(async (item) => {
            requireSafeId(item.id, "条目");
            await rm(join(itemsDir, item.id), { recursive: true, force: true });
            await rm(join(revisionsDir, item.id), { recursive: true, force: true });
          }),
        );
        return;
      }
      const item = index.items.find((candidate) => candidate.id === input.entryId);
      if (!item) throw new LibraryError(`条目不存在: ${input.entryId}`);
      index.items = index.items.filter((candidate) => candidate.id !== item.id);
      await saveIndex(index);
      requireSafeId(item.id, "条目");
      await rm(join(itemsDir, item.id), { recursive: true, force: true });
      await rm(join(revisionsDir, item.id), { recursive: true, force: true });
    },

    async readItemText(input) {
      const index = await loadIndex();
      const item = index.items.find((candidate) => candidate.id === input.itemId);
      if (!item) throw new LibraryError(`条目不存在: ${input.itemId}`);
      // 预览即「打开」：顺带记录 lastOpenedAt（最近使用排序依据），省一次独立写入。
      if (item.lastOpenedAt === null) {
        index.items = index.items.map((candidate) =>
          candidate.id === item.id ? { ...candidate, lastOpenedAt: Date.now() } : candidate,
        );
        await saveIndex(index);
      }
      try {
        return {
          text: await readFile(join(itemsDir, item.id, "text.txt"), "utf8"),
          truncated: item.textTruncated,
        };
      } catch {
        return { text: "", truncated: false };
      }
    },

    /** 编辑保存：写回原始文件与稳定文本（仅文本类条目；更新 lastOpenedAt 语义外的时间戳）。 */
    async writeItemText(input: { itemId: string; content: string }): Promise<LibraryItem> {
      const index = await loadIndex();
      const itemIndex = index.items.findIndex(
        (candidate) => candidate.id === input.itemId,
      );
      if (itemIndex < 0) throw new LibraryError(`条目不存在: ${input.itemId}`);
      const item = index.items[itemIndex];
      if (!item) throw new LibraryError(`条目不存在: ${input.itemId}`);
      await mkdir(join(itemsDir, item.id), { recursive: true });
      await writeFile(join(itemsDir, item.id, `original.${item.ext}`), input.content, "utf8");
      await writeFile(join(itemsDir, item.id, "text.txt"), input.content, "utf8");
      const updated: LibraryItem = {
        ...item,
        size: Buffer.byteLength(input.content, "utf8"),
        updatedAt: Date.now(),
        lastOpenedAt: Date.now(),
        textBytes: Buffer.byteLength(input.content, "utf8"),
        textTruncated: false,
      };
      index.items[itemIndex] = updated;
      await saveIndex(index);
      return updated;
    },

    async snapshotRevision(input) {
      const index = await loadIndex();
      const item = index.items.find((candidate) => candidate.id === input.itemId);
      if (!item) throw new LibraryError(`条目不存在: ${input.itemId}`);
      const text = await readFile(join(itemsDir, item.id, "text.txt"), "utf8").catch(
        () => "",
      );
      const revisionId = await revisionIdForText(text);
      await mkdir(join(revisionsDir, item.id), { recursive: true });
      // 修订不可变：同名（同内容哈希）直接覆盖等值内容，天然幂等。
      await atomicWriteText(join(revisionsDir, item.id, `${revisionId}.txt`), text);
      return { revisionId, text };
    },
  };

  async function revisionIdForText(text: string): Promise<string> {
    const hash = createHash("sha256").update(text).digest("hex").slice(0, 16);
    return `rev_${hash}`;
  }
}
