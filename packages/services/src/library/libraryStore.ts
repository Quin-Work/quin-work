/* eslint-disable max-lines -- 资料库索引/CRUD/迁移保持单一所有者，拆分会让原子写与迁移逻辑分散。 */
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
import { buildMarkdownBundle, readMarkdownBundle } from "./libraryBundle.js";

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
const INDEX_VERSION = 3;

/** 自动收录源文件映射：同一工作区相对路径只对应一个资料库条目。 */
export interface LibraryAutoImportRecord {
  readonly itemId: string;
  readonly mtimeMs: number;
  readonly size: number;
}

interface LibraryIndex {
  readonly version: number;
  readonly rootFolderId: string;
  folders: LibraryFolder[];
  items: LibraryItem[];
  /** index v3：工作区源文件 key → 已导入条目（见 SPEC「自动收录任务产物」）。 */
  autoImports: Record<string, LibraryAutoImportRecord>;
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
  /**
   * 自动收录的单个源文件：按 sourceKey 幂等导入 / 跟随源文件改写刷新；
   * 源文件未变化时返回 unchanged（用户删除的条目不会被复活）。
   */
  syncGeneratedFile(input: {
    parentId: string;
    sourceKey: string;
    mtimeMs: number;
    size: number;
    /** 本地工作区源文件路径；与 sourceBytes 二选一。 */
    sourcePath?: string;
    /** 直接提供内容（如 CLI 工具产物字节）；与 sourcePath 二选一。 */
    sourceBytes?: Uint8Array;
    /** 无 sourcePath 时的展示文件名。 */
    originalFileName?: string;
  }): Promise<{
    status: "imported" | "updated" | "unchanged";
    item: LibraryItem | null;
  }>;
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
    favorite?: boolean;
  }): Promise<void>;
  /** 预览打开后更新最近使用时间（与读文本解耦，供 UI 显式调用）。 */
  recordOpened(input: { itemId: string }): Promise<void>;
  writeItemAsset(input: {
    itemId: string;
    name: string;
    base64: string;
  }): Promise<{ relativePath: string }>;
  readItemAsset(input: { itemId: string; name: string }): Promise<{ base64: string; mimeType: string }>;
  /** 导出 Markdown 包：`<doc>.md` + `assets/`，返回 base64 供宿主另存为。 */
  exportItemBundle(input: {
    itemId: string;
  }): Promise<{ dataBase64: string; fileName: string }>;
  /** 导入 Markdown 包；不是 `md + assets/` 布局的 zip 返回 null，由调用方回落为普通 zip。 */
  importItemBundle(input: {
    parentId: string;
    sourcePath: string;
  }): Promise<LibraryItem | null>;
  deleteEntry(input: { entryId: string }): Promise<void>;
  readItemText(input: { itemId: string }): Promise<{ text: string; truncated: boolean }>;
  /** 编辑保存：写回原始文件与稳定文本（仅文本类条目）。 */
  writeItemText(input: { itemId: string; content: string }): Promise<LibraryItem>;
  /** 固化修订并回带内容（App 直接用返回值构造任务初稿，不再需要独立读取）。 */
  snapshotRevision(input: { itemId: string }): Promise<{ revisionId: string; text: string }>;
}

/**
 * 解析资料库根目录：`QUIN_LIBRARY_DIR` 优先，否则 `<dataRoot>/library`。
 * 装配层（如本地文件预览白名单）也复用它，保证与 store 的落盘位置一致。
 */
export function resolveLibraryDir(options: LibraryStoreOptions = {}): string {
  const rootDir = options.dataRootDir ?? getQuinDataRootDir();
  const env = options.env ?? process.env;
  return env[LIBRARY_DIR_ENV]?.trim() || join(rootDir, "library");
}

export function createLibraryStore(options: LibraryStoreOptions = {}): LibraryStore {
  const libraryDir = resolveLibraryDir(options);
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

    // 只把「索引文件不存在」视为首次运行；其它读取错误原样上抛。
    let raw: string;
    try {
      raw = await readFile(indexPath, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException | undefined)?.code !== "ENOENT") throw error;
      const seeded: LibraryIndex = {
        version: INDEX_VERSION,
        rootFolderId: `fld_${randomUUID().replace(/-/gu, "").slice(0, 16)}`,
        folders: [],
        items: [],
        autoImports: {},
      };
      cachedIndex = seeded;
      await saveIndex(seeded);
      return seeded;
    }

    // 损坏的索引必须 fail closed：保留原文件，绝不静默用空索引覆盖。
    let parsed: LibraryIndex & { version?: number };
    try {
      parsed = JSON.parse(raw) as LibraryIndex & { version?: number };
    } catch {
      throw new LibraryError(`资料库索引损坏: ${indexPath}`);
    }

    // v1/v2 → v3：条目补 favorite=false（已有值保留），新增自动收录映射表；目录与条目全部保留。
    if (
      (parsed?.version === 1 || parsed?.version === 2) &&
      Array.isArray(parsed.folders) &&
      Array.isArray(parsed.items)
    ) {
      const migrated: LibraryIndex = {
        version: INDEX_VERSION,
        rootFolderId: parsed.rootFolderId,
        folders: parsed.folders,
        items: parsed.items.map((item) => ({
          ...item,
          favorite: (item as Partial<LibraryItem>).favorite === true,
        })),
        autoImports: {},
      };
      // 迁移写盘在错误兜底之外：写失败直接抛出，不能被当成「首次运行」清空旧索引。
      await saveIndex(migrated);
      return migrated;
    }

    if (
      parsed?.version !== INDEX_VERSION ||
      !Array.isArray(parsed.folders) ||
      !Array.isArray(parsed.items)
    ) {
      throw new LibraryError("资料库索引版本不识别");
    }
    const index = parsed as LibraryIndex;
    if (typeof index.autoImports !== "object" || index.autoImports === null) {
      index.autoImports = {};
    }
    cachedIndex = index;
    return index;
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
        favorite: false,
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

    async syncGeneratedFile(input) {
      const index = await loadIndex();
      await requireFolder(index, input.parentId);
      const existing = index.autoImports[input.sourceKey];
      const writeSource = async (destination: string): Promise<void> => {
        if (input.sourceBytes) {
          await writeFile(destination, input.sourceBytes);
          return;
        }
        if (input.sourcePath) {
          await copyFile(input.sourcePath, destination);
          return;
        }
        throw new LibraryError("自动收录缺少源文件内容");
      };

      if (existing) {
        const existingItemIndex = index.items.findIndex(
          (candidate) => candidate.id === existing.itemId,
        );
        const existingItem =
          existingItemIndex >= 0 ? index.items[existingItemIndex] : undefined;
        const sourceUnchanged =
          existing.mtimeMs === input.mtimeMs && existing.size === input.size;
        // 源文件没变化直接跳过：用户删掉的自动收录条目不会被复活。
        if (sourceUnchanged) return { status: "unchanged", item: existingItem ?? null };

        if (existingItem) {
          requireSafeId(existingItem.id, "条目");
          const itemDir = join(itemsDir, existingItem.id);
          await mkdir(itemDir, { recursive: true });
          const originalPath = join(itemDir, `original.${existingItem.ext}`);
          await writeSource(originalPath);
          const extracted = await extractLibraryText(originalPath, existingItem.ext);
          await writeFile(join(itemDir, "text.txt"), extracted.text, "utf8");
          const updated: LibraryItem = {
            ...existingItem,
            size: input.size,
            updatedAt: Date.now(),
            textBytes: Buffer.byteLength(extracted.text, "utf8"),
            textTruncated: extracted.truncated,
          };
          index.items[existingItemIndex] = updated;
          index.autoImports[input.sourceKey] = {
            itemId: updated.id,
            mtimeMs: input.mtimeMs,
            size: input.size,
          };
          await saveIndex(index);
          return { status: "updated", item: updated };
        }
        // 用户已删除旧条目，但源文件又变了：按新产物重新导入。
      }

      const originalFileName =
        input.originalFileName ?? (input.sourcePath ? basename(input.sourcePath) : "");
      if (!originalFileName) throw new LibraryError("导入路径缺少文件名");
      const ext = normalizeLibraryExtension(originalFileName);
      const id = `itm_${randomUUID().replace(/-/gu, "").slice(0, 16)}`;
      requireSafeId(id, "条目");

      const itemDir = join(itemsDir, id);
      await mkdir(itemDir, { recursive: true });
      const originalPath = join(itemDir, `original.${ext}`);
      await writeSource(originalPath);
      const extracted = await extractLibraryText(originalPath, ext);
      await writeFile(join(itemDir, "text.txt"), extracted.text, "utf8");

      const now = Date.now();
      const item: LibraryItem = {
        id,
        parentId: input.parentId,
        name: originalFileName.slice(0, 120),
        ext,
        originalPath,
        originalFileName,
        size: input.size,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
        favorite: false,
        textBytes: Buffer.byteLength(extracted.text, "utf8"),
        textTruncated: extracted.truncated,
      };
      index.items.push(item);
      index.autoImports[input.sourceKey] = {
        itemId: id,
        mtimeMs: input.mtimeMs,
        size: input.size,
      };
      await saveIndex(index);
      return { status: "imported", item };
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
        favorite: false,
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

      // 收藏目标先校验：避免 name/newParentId 已写入内存后才因 entryId 非法抛错。
      if (input.favorite !== undefined) {
        if (
          input.entryId === index.rootFolderId ||
          index.folders.some((candidate) => candidate.id === input.entryId)
        ) {
          throw new LibraryError(`目录不支持收藏: ${input.entryId}`);
        }
        if (!index.items.some((candidate) => candidate.id === input.entryId)) {
          throw new LibraryError(`条目不存在: ${input.entryId}`);
        }
      }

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

      // 收藏标记：只作用于条目（目录无「我的收藏」语义），放在最后统一落盘。
      if (input.favorite !== undefined) {
        const itemIndex = index.items.findIndex((candidate) => candidate.id === input.entryId);
        const item = itemIndex >= 0 ? index.items[itemIndex] : undefined;
        if (!item) throw new LibraryError(`条目不存在: ${input.entryId}`);
        index.items[itemIndex] = { ...item, favorite: input.favorite };
      }

      await saveIndex(index);
    },

    async recordOpened(input) {
      const index = await loadIndex();
      const itemIndex = index.items.findIndex((item) => item.id === input.itemId);
      if (itemIndex < 0) throw new LibraryError(`条目不存在: ${input.itemId}`);
      index.items[itemIndex] = {
        ...index.items[itemIndex]!,
        lastOpenedAt: Date.now(),
      };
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

    async exportItemBundle(input) {
      const index = await loadIndex();
      const item = index.items.find((candidate) => candidate.id === input.itemId);
      if (!item) throw new LibraryError(`条目不存在: ${input.itemId}`);
      requireSafeId(item.id, "条目");

      // Markdown 条目优先导出原始文件，避免稳定文本的 2MB 截断影响内容完整性。
      const isMarkdown = item.ext === "md" || item.ext === "markdown";
      const markdown = isMarkdown
        ? await readFile(join(itemsDir, item.id, `original.${item.ext}`), "utf8")
        : (await this.readItemText({ itemId: item.id })).text;

      const assetsDir = join(itemsDir, item.id, "assets");
      let assetNames: string[] = [];
      try {
        assetNames = (await readdir(assetsDir, { withFileTypes: true }))
          .filter((entry) => entry.isFile())
          .map((entry) => entry.name);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
      const assets = await Promise.all(
        assetNames.map(async (name) => ({
          name,
          data: await readFile(join(assetsDir, name)),
        })),
      );

      const baseName = item.name.replace(/\.[^./\\]+$/u, "") || "document";
      const markdownFileName = isMarkdown ? item.name : `${baseName}.md`;
      const data = await buildMarkdownBundle(markdownFileName, markdown, assets);
      return {
        dataBase64: data.toString("base64"),
        fileName: `${baseName}.zip`,
      };
    },

    async importItemBundle(input) {
      const bundle = await readMarkdownBundle(input.sourcePath);
      if (!bundle) return null;

      const index = await loadIndex();
      await requireFolder(index, input.parentId);
      const id = `itm_${randomUUID().replace(/-/gu, "").slice(0, 16)}`;
      requireSafeId(id, "条目");
      const itemDir = join(itemsDir, id);
      try {
        await mkdir(itemDir, { recursive: true });
        await writeFile(join(itemDir, "original.md"), bundle.markdown, "utf8");
        await writeFile(join(itemDir, "text.txt"), bundle.markdown, "utf8");
        if (bundle.assets.length > 0) {
          const assetsDir = join(itemDir, "assets");
          await mkdir(assetsDir, { recursive: true });
          for (const asset of bundle.assets) {
            await writeFile(join(assetsDir, asset.name), asset.data);
          }
        }

        const now = Date.now();
        const item: LibraryItem = {
          id,
          parentId: input.parentId,
          name: bundle.markdownFileName.slice(0, 120),
          ext: "md",
          originalPath: join(itemDir, "original.md"),
          originalFileName: bundle.markdownFileName,
          size: Buffer.byteLength(bundle.markdown, "utf8"),
          createdAt: now,
          updatedAt: now,
          lastOpenedAt: null,
          favorite: false,
          textBytes: Buffer.byteLength(bundle.markdown, "utf8"),
          textTruncated: false,
        };
        index.items.push(item);
        await saveIndex(index);
        return item;
      } catch (error) {
        await rm(itemDir, { recursive: true, force: true });
        throw error;
      }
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
      // 纯读取：内容检索也走这里，不能把「搜索」污染成「最近打开」。
      // 最近打开时间只由 `recordOpened` 显式更新。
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
