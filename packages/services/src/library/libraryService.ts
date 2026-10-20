import { basename } from "node:path";
import {
  LIBRARY_EDITABLE_EXTENSIONS,
  LibraryError,
  normalizeLibraryExtension,
  type ImportFailure,
  type LibraryItem,
  type LibrarySearchHit,
  type LibraryTree,
  type ILibraryService,
} from "./library.js";
import { createLibraryStore, type LibraryStoreOptions } from "./libraryStore.js";

/**
 * 资料库服务实现：store 之上的业务语义（搜索、批量导入、失败归集）。
 * 状态仍归 store（唯一落盘所有者），这里只编排与派生。
 */

export interface CreateLibraryServiceOptions {
  readonly storeOptions?: LibraryStoreOptions;
}

export function createLibraryService(
  options: CreateLibraryServiceOptions = {},
): ILibraryService {
  const store = createLibraryStore(options.storeOptions ?? {});

  async function requireItem(itemId: string): Promise<LibraryItem> {
    const tree = await store.tree();
    const item = tree.items.find((candidate) => candidate.id === itemId);
    if (!item) throw new LibraryError(`条目不存在: ${itemId}`);
    return item;
  }

  return {
    async getTree() {
      return store.tree();
    },

    async createFolder(input) {
      return store.createFolder(input);
    },

    async importFromPaths(input) {
      const items: LibraryItem[] = [];
      const failures: ImportFailure[] = [];
      for (const sourcePath of input.paths) {
        try {
          // 目录 → 递归建结构导入；文件 → 单条目导入（对齐 WorkBuddy「上传文件夹」）。
          const { stat } = await import("node:fs/promises");
          const directory = (await stat(sourcePath)).isDirectory();
          if (directory) {
            await store.importDirectory({ parentId: input.parentId, sourcePath });
          } else {
            // WorkBuddy 的 Markdown 导出包是 `<doc>.md + assets/` 的 zip；
            // 能识别成包时还原为带附件的 md 条目，否则仍按普通压缩包导入。
            const ext = normalizeLibraryExtension(basename(sourcePath));
            const bundle =
              ext === "zip"
                ? await store.importItemBundle({ parentId: input.parentId, sourcePath })
                : null;
            items.push(
              bundle ?? (await store.importFile({ parentId: input.parentId, sourcePath })),
            );
          }
        } catch (error) {
          failures.push({
            path: sourcePath,
            reason: error instanceof Error ? error.message : String(error),
          });
        }
      }
      return { items, failures };
    },

    async createTextItem(input) {
      return store.createTextItem(input);
    },

    async updateEntry(input) {
      await store.updateEntry(input);
    },

    async recordOpened(input) {
      await requireItem(input.itemId);
      return store.recordOpened(input);
    },

    async writeItemAsset(input) {
      await requireItem(input.itemId);
      return store.writeItemAsset(input);
    },

    async readItemAsset(input) {
      await requireItem(input.itemId);
      return store.readItemAsset(input);
    },

    async exportItemBundle(input) {
      await requireItem(input.itemId);
      return store.exportItemBundle(input);
    },

    async deleteEntry(input) {
      await store.deleteEntry(input);
    },

    async readItemText(input) {
      await requireItem(input.itemId);
      return store.readItemText(input);
    },

    async writeItemText(input) {
      const item = await requireItem(input.itemId);
      if (!(LIBRARY_EDITABLE_EXTENSIONS as readonly string[]).includes(item.ext)) {
        throw new LibraryError(`该格式不支持编辑: ${item.ext}`);
      }
      return store.writeItemText(input);
    },

    async snapshotRevision(input) {
      await requireItem(input.itemId);
      return store.snapshotRevision(input);
    },

    async searchLibrary(input) {
      const query = input.query.trim().toLowerCase();
      if (!query) return [];
      const limit = input.limit ?? 50;
      const tree: LibraryTree = await store.tree();
      const hits: LibrarySearchHit[] = [];
      for (const item of tree.items) {
        if (hits.length >= limit) break;
        const nameIndex = item.name.toLowerCase().indexOf(query);
        if (nameIndex >= 0) {
          hits.push({ item, matchedIn: "name", snippet: buildSnippet(item.name, nameIndex, query.length) });
          continue;
        }
        if (item.textBytes === 0) continue;
        const { text } = await store.readItemText({ itemId: item.id });
        const contentIndex = text.toLowerCase().indexOf(query);
        if (contentIndex >= 0) {
          hits.push({ item, matchedIn: "content", snippet: buildSnippet(text, contentIndex, query.length) });
        }
      }
      return hits;
    },
  };
}

/** 命中词前后各取约 60 字符，压掉换行便于列表展示。 */
function buildSnippet(text: string, hitIndex: number, queryLength: number): string {
  const start = Math.max(0, hitIndex - 60);
  const end = Math.min(text.length, hitIndex + queryLength + 60);
  const raw = text.slice(start, end).replace(/\s+/gu, " ").trim();
  return `${start > 0 ? "…" : ""}${raw}${end < text.length ? "…" : ""}`;
}

