import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LibraryError } from "../src/library/library.js";
import { createLibraryService } from "../src/library/libraryService.js";

/** 同一 dataRootDir 上新建 service：用来绕过内存缓存、验证真实落盘。 */
function createServiceFor(root: string) {
  return createLibraryService({
    storeOptions: { dataRootDir: root, env: {} as NodeJS.ProcessEnv },
  });
}

async function makeService() {
  const root = await mkdtemp(join(tmpdir(), "quin-library-favorites-"));
  return { root, service: createServiceFor(root) };
}

describe("library favorites and recent", () => {
  it("defaults favorite to false and persists updates across instances", async () => {
    const { root, service } = await makeService();
    try {
      const tree = await service.getTree();
      const filePath = join(root, "a.md");
      await writeFile(filePath, "# a", "utf8");
      const [item] = (
        await service.importFromPaths({ parentId: tree.rootFolderId, paths: [filePath] })
      ).items;
      expect(item.favorite).toBe(false);
      await service.updateEntry({ entryId: item.id, favorite: true });

      // 第二个实例没有内存缓存，读回成功才说明 favorite 已落盘。
      const persisted = createServiceFor(root);
      const next = await persisted.getTree();
      expect(next.items.find((entry) => entry.id === item.id)?.favorite).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("records lastOpenedAt and persists it across instances", async () => {
    const { root, service } = await makeService();
    try {
      const tree = await service.getTree();
      const filePath = join(root, "b.txt");
      await writeFile(filePath, "b", "utf8");
      const [item] = (
        await service.importFromPaths({ parentId: tree.rootFolderId, paths: [filePath] })
      ).items;
      expect(item.lastOpenedAt).toBeNull();
      await service.recordOpened({ itemId: item.id });

      const persisted = createServiceFor(root);
      const next = await persisted.getTree();
      expect(typeof next.items.find((entry) => entry.id === item.id)?.lastOpenedAt).toBe("number");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("does not mark items as recently opened when reading text for search", async () => {
    const { root, service } = await makeService();
    try {
      const tree = await service.getTree();
      const filePath = join(root, "searchable.md");
      await writeFile(filePath, "# needle content", "utf8");
      const [item] = (
        await service.importFromPaths({ parentId: tree.rootFolderId, paths: [filePath] })
      ).items;

      // 搜索命中会内部调用 readItemText；它必须是纯读取，不能污染最近打开。
      const hits = await service.searchLibrary({ query: "needle" });
      expect(hits.map((hit) => hit.item.id)).toContain(item.id);
      await service.readItemText({ itemId: item.id });

      const afterRead = (await service.getTree()).items.find((entry) => entry.id === item.id);
      expect(afterRead?.lastOpenedAt).toBeNull();

      // 只有显式 recordOpened 才更新最近打开时间。
      await service.recordOpened({ itemId: item.id });
      const afterOpen = (await service.getTree()).items.find((entry) => entry.id === item.id);
      expect(typeof afterOpen?.lastOpenedAt).toBe("number");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects recordOpened for an unknown item", async () => {
    const { root, service } = await makeService();
    try {
      await expect(service.recordOpened({ itemId: "itm_missing" })).rejects.toThrow(
        /条目不存在/u,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("does not overwrite a corrupt index and throws", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-library-corrupt-"));
    try {
      const libraryDir = join(root, "library");
      await mkdir(libraryDir, { recursive: true });
      const indexPath = join(libraryDir, "index.json");
      const corrupt = "{ this is not valid json";
      await writeFile(indexPath, corrupt, "utf8");

      const service = createServiceFor(root);
      await expect(service.getTree()).rejects.toBeInstanceOf(LibraryError);
      await expect(service.getTree()).rejects.toThrow(/资料库索引损坏/u);
      // 损坏文件必须原样保留，不能被播种的空索引覆盖。
      expect(await readFile(indexPath, "utf8")).toBe(corrupt);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("migrates version 1 index to current version while preserving folders and item fields", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-library-migrate-"));
    try {
      const libraryDir = join(root, "library");
      await mkdir(libraryDir, { recursive: true });
      const folder = {
        id: "fld_child",
        parentId: "fld_root",
        name: "旧目录",
        createdAt: 2,
        updatedAt: 3,
      };
      const oldItem = {
        id: "itm_old",
        parentId: "fld_child",
        name: "old.md",
        ext: "md",
        originalPath: join(libraryDir, "items/itm_old/original.md"),
        originalFileName: "old.md",
        size: 7,
        createdAt: 10,
        updatedAt: 11,
        lastOpenedAt: 123,
        textBytes: 42,
        textTruncated: true,
      };
      await writeFile(
        join(libraryDir, "index.json"),
        JSON.stringify({
          version: 1,
          rootFolderId: "fld_root",
          folders: [folder],
          items: [oldItem],
        }),
        "utf8",
      );

      const service = createServiceFor(root);
      const tree = await service.getTree();
      expect(tree.rootFolderId).toBe("fld_root");
      expect(tree.folders).toEqual([folder]);
      expect(tree.items).toHaveLength(1);
      expect(tree.items[0]).toMatchObject({ ...oldItem, favorite: false });

      const raw = JSON.parse(await readFile(join(libraryDir, "index.json"), "utf8")) as {
        version: number;
        folders: unknown[];
        items: Array<Record<string, unknown>>;
        autoImports: Record<string, unknown>;
      };
      expect(raw.version).toBe(3);
      expect(raw.folders).toEqual([folder]);
      expect(raw.items[0]).toMatchObject({ ...oldItem, favorite: false });
      expect(raw.autoImports).toEqual({});
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects writeItemText for pdf/docx/pptx", async () => {
    const { root, service } = await makeService();
    try {
      const tree = await service.getTree();
      for (const ext of ["pdf", "docx", "pptx"] as const) {
        const item = await service.createTextItem({
          parentId: tree.rootFolderId,
          name: `sample.${ext}`,
          ext,
          content: "binary placeholder",
        });
        await expect(
          service.writeItemText({ itemId: item.id, content: "edited" }),
        ).rejects.toThrow(new RegExp(`该格式不支持编辑: ${ext}`, "u"));
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps favorite after writeItemText", async () => {
    const { root, service } = await makeService();
    try {
      const tree = await service.getTree();
      const item = await service.createTextItem({
        parentId: tree.rootFolderId,
        name: "note.md",
        ext: "md",
        content: "before",
      });
      await service.updateEntry({ entryId: item.id, favorite: true });
      const updated = await service.writeItemText({ itemId: item.id, content: "after" });
      expect(updated.favorite).toBe(true);

      const persisted = createServiceFor(root);
      const persistedItem = (await persisted.getTree()).items.find(
        (entry) => entry.id === item.id,
      );
      expect(persistedItem?.favorite).toBe(true);
      expect(await persisted.readItemText({ itemId: item.id })).toEqual({
        text: "after",
        truncated: false,
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("applies name, newParentId and favorite in a single updateEntry call", async () => {
    const { root, service } = await makeService();
    try {
      const tree = await service.getTree();
      const folder = await service.createFolder({ parentId: tree.rootFolderId, name: "目标目录" });
      const item = await service.createTextItem({
        parentId: tree.rootFolderId,
        name: "before.md",
        ext: "md",
        content: "x",
      });

      await service.updateEntry({
        entryId: item.id,
        name: "renamed.md",
        newParentId: folder.id,
        favorite: true,
      });

      const updated = (await service.getTree()).items.find((entry) => entry.id === item.id);
      expect(updated).toMatchObject({
        name: "renamed.md",
        parentId: folder.id,
        favorite: true,
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects favorite for folders and unknown entry ids", async () => {
    const { root, service } = await makeService();
    try {
      const tree = await service.getTree();
      const folder = await service.createFolder({ parentId: tree.rootFolderId, name: "目录" });
      await expect(
        service.updateEntry({ entryId: folder.id, favorite: true }),
      ).rejects.toThrow(/目录不支持收藏/u);
      await expect(
        service.updateEntry({ entryId: "itm_missing", favorite: true }),
      ).rejects.toThrow(/条目不存在/u);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
