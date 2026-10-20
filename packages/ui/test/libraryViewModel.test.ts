import { describe, expect, it } from "vitest";
import type { LibraryItem, LibraryTree } from "@quin/services";
import {
  countLibraryTreeItems,
  filterLibraryItems,
  formatLibraryBytes,
  formatLibraryUpdatedAt,
  groupLibraryItems,
  sortLibraryItems,
  sortLibraryItemsByRecent,
} from "@/library/libraryViewModel.js";

/** 构造资料库条目测试数据，避免每个用例重复填写全部字段。 */
function item(overrides: Partial<LibraryItem>): LibraryItem {
  return {
    id: "itm_1",
    parentId: "fld_root",
    name: "a.md",
    ext: "md",
    originalPath: "/tmp/a.md",
    originalFileName: "a.md",
    size: 1024,
    createdAt: 1,
    updatedAt: 1,
    lastOpenedAt: null,
    textBytes: 1,
    textTruncated: false,
    favorite: false,
    ...overrides,
  };
}

const tree: LibraryTree = {
  rootFolderId: "fld_root",
  folders: [
    { id: "fld_a", parentId: "fld_root", name: "A", createdAt: 1, updatedAt: 1 },
  ],
  items: [
    item({ id: "itm_1", name: "b.md", parentId: "fld_root", updatedAt: 2 }),
    item({ id: "itm_2", name: "a.png", ext: "png", parentId: "fld_a", favorite: true, size: 2048 }),
  ],
};

describe("library view model", () => {
  it("formats bytes", () => {
    expect(formatLibraryBytes(512)).toBe("512 B");
    expect(formatLibraryBytes(1536)).toBe("2 KB");
    expect(formatLibraryBytes(2 * 1024 * 1024)).toBe("2.0 MB");
    expect(formatLibraryBytes(0)).toBe("0 KB");
    expect(formatLibraryBytes(-1)).toBe("0 KB");
    expect(formatLibraryBytes(1024)).toBe("1 KB");
  });

  it("formats same-day timestamps as HH:mm and other days as a localised date", () => {
    const now = new Date(2026, 0, 15, 18, 0, 0).getTime();
    const today = new Date(2026, 0, 15, 9, 5, 0).getTime();
    const earlier = new Date(2026, 0, 14, 9, 5, 0).getTime();

    expect(formatLibraryUpdatedAt(today, "zh-CN", now)).toBe("09:05");
    expect(formatLibraryUpdatedAt(today, "en-US", now)).toBe("09:05");
    expect(formatLibraryUpdatedAt(earlier, "zh-CN", now)).toBe(
      new Intl.DateTimeFormat("zh-CN").format(earlier),
    );
    expect(formatLibraryUpdatedAt(earlier, "en-US", now)).toBe(
      new Intl.DateTimeFormat("en-US").format(earlier),
    );
    expect(formatLibraryUpdatedAt(earlier, "zh-CN", now)).not.toContain(":");
  });

  it("returns an empty string for invalid timestamps", () => {
    expect(formatLibraryUpdatedAt(Number.NaN, "zh-CN", 0)).toBe("");
  });

  it("filters by category and favorites", () => {
    expect(filterLibraryItems(tree.items, { category: "image", favoritesOnly: false, query: "" }).map((entry) => entry.id)).toEqual(["itm_2"]);
    expect(filterLibraryItems(tree.items, { category: "all", favoritesOnly: true, query: "" }).map((entry) => entry.id)).toEqual(["itm_2"]);
    expect(filterLibraryItems(tree.items, { category: "all", favoritesOnly: false, query: "b" }).map((entry) => entry.id)).toEqual(["itm_1"]);
  });

  it("filters case-insensitively and trims the query", () => {
    const items = [item({ id: "itm_upper", name: "Report.MD", ext: "md" })];
    expect(filterLibraryItems(items, { category: "all", favoritesOnly: false, query: "  report  " }).map((entry) => entry.id)).toEqual(["itm_upper"]);
  });

  it("combines category, favorites, and query filters", () => {
    const items = [
      item({ id: "itm_fav_image", name: "Sunset.png", ext: "png", favorite: true }),
      item({ id: "itm_plain_image", name: "sunrise.png", ext: "png", favorite: false }),
      item({ id: "itm_fav_doc", name: "sunset.docx", ext: "docx", favorite: true }),
    ];
    expect(
      filterLibraryItems(items, { category: "image", favoritesOnly: true, query: "sun" }).map((entry) => entry.id),
    ).toEqual(["itm_fav_image"]);
    expect(filterLibraryItems(items, { category: "image", favoritesOnly: true, query: "missing" })).toEqual([]);
  });

  it("returns an empty array when the query matches nothing", () => {
    expect(filterLibraryItems(tree.items, { category: "all", favoritesOnly: false, query: "no-such-file" })).toEqual([]);
    expect(filterLibraryItems(tree.items, { category: "spreadsheet", favoritesOnly: false, query: "" })).toEqual([]);
  });

  it("treats archives as other when filtering by other", () => {
    const items = [
      item({ id: "itm_zip", name: "bundle.zip", ext: "zip" }),
      item({ id: "itm_unknown", name: "bundle.bin", ext: "bin" }),
      item({ id: "itm_doc", name: "bundle.docx", ext: "docx" }),
    ];
    expect(filterLibraryItems(items, { category: "other", favoritesOnly: false, query: "" }).map((entry) => entry.id)).toEqual([
      "itm_zip",
      "itm_unknown",
    ]);
  });

  it("sorts by name and updatedAt in both directions", () => {
    expect(sortLibraryItems(tree.items, { field: "name", order: "asc" }).map((entry) => entry.name)).toEqual(["a.png", "b.md"]);
    expect(sortLibraryItems(tree.items, { field: "name", order: "desc" }).map((entry) => entry.name)).toEqual(["b.md", "a.png"]);
    expect(sortLibraryItems(tree.items, { field: "updatedAt", order: "desc" }).map((entry) => entry.name)).toEqual(["b.md", "a.png"]);
    expect(sortLibraryItems(tree.items, { field: "updatedAt", order: "asc" }).map((entry) => entry.name)).toEqual(["a.png", "b.md"]);
  });

  it("sorts by size and type in both directions", () => {
    expect(sortLibraryItems(tree.items, { field: "size", order: "asc" }).map((entry) => entry.id)).toEqual(["itm_1", "itm_2"]);
    expect(sortLibraryItems(tree.items, { field: "size", order: "desc" }).map((entry) => entry.id)).toEqual(["itm_2", "itm_1"]);
    expect(sortLibraryItems(tree.items, { field: "type", order: "asc" }).map((entry) => entry.ext)).toEqual(["png", "md"]);
    expect(sortLibraryItems(tree.items, { field: "type", order: "desc" }).map((entry) => entry.ext)).toEqual(["md", "png"]);
  });

  it("sorts recent items by lastOpenedAt falling back to updatedAt", () => {
    const items = [
      item({ id: "itm_old", lastOpenedAt: 5, updatedAt: 100 }),
      item({ id: "itm_new", lastOpenedAt: 20, updatedAt: 1 }),
      item({ id: "itm_unopened", lastOpenedAt: null, updatedAt: 10 }),
    ];
    expect(sortLibraryItemsByRecent(items).map((entry) => entry.id)).toEqual([
      "itm_new",
      "itm_unopened",
      "itm_old",
    ]);
  });

  it("does not mutate the input array when sorting", () => {
    const items = [item({ id: "itm_b", name: "b.md" }), item({ id: "itm_a", name: "a.md" })];
    sortLibraryItems(items, { field: "name", order: "asc" });
    expect(items.map((entry) => entry.id)).toEqual(["itm_b", "itm_a"]);
  });

  it("groups by folder", () => {
    const groups = groupLibraryItems(tree, tree.items, null, { rootLabel: "我的资料" });
    expect(groups.map((group) => group.label)).toEqual(["A", "我的资料"]);
    expect(groups[0]?.items.map((entry) => entry.id)).toEqual(["itm_2"]);
    expect(groups[1]?.key).toBe(tree.rootFolderId);
    expect(groups[1]?.items.map((entry) => entry.id)).toEqual(["itm_1"]);
  });

  it("groups direct children and falls back to the root group", () => {
    const groups = groupLibraryItems(tree, tree.items, "fld_a", { rootLabel: "我的资料" });
    expect(groups.map((group) => group.label)).toEqual(["A", "我的资料"]);
    expect(groups[0]?.key).toBe("fld_a");
    expect(groups[0]?.items.map((entry) => entry.id)).toEqual(["itm_2"]);
    expect(groups[1]?.key).toBe("root");
    expect(groups[1]?.items.map((entry) => entry.id)).toEqual(["itm_1"]);
  });

  it("uses the injected root label for the root and fallback groups", () => {
    const byParent = groupLibraryItems(tree, tree.items, null, { rootLabel: "My Files" });
    expect(byParent.map((group) => group.label)).toEqual(["A", "My Files"]);
    const inFolder = groupLibraryItems(tree, tree.items, "fld_a", { rootLabel: "My Files" });
    expect(inFolder.map((group) => group.label)).toEqual(["A", "My Files"]);
  });

  it("orders multiple folder groups by name with stable ties", () => {
    const manyFolders: LibraryTree = {
      rootFolderId: "fld_root",
      folders: [
        { id: "fld_z", parentId: "fld_root", name: "Zeta", createdAt: 1, updatedAt: 1 },
        { id: "fld_m", parentId: "fld_root", name: "Alpha", createdAt: 1, updatedAt: 1 },
        { id: "fld_a", parentId: "fld_root", name: "Alpha", createdAt: 1, updatedAt: 1 },
      ],
      items: [
        item({ id: "itm_z", parentId: "fld_z" }),
        item({ id: "itm_m", parentId: "fld_m" }),
        item({ id: "itm_a", parentId: "fld_a" }),
        item({ id: "itm_root", parentId: "fld_root" }),
      ],
    };
    const groups = groupLibraryItems(manyFolders, manyFolders.items, null, { rootLabel: "我的资料" });
    expect(groups.map((group) => group.key)).toEqual(["fld_m", "fld_a", "fld_z", "fld_root"]);
    expect(groups.map((group) => group.label)).toEqual(["Alpha", "Alpha", "Zeta", "我的资料"]);
  });

  it("returns no groups for empty input", () => {
    expect(groupLibraryItems(tree, [], null, { rootLabel: "我的资料" })).toEqual([]);
    expect(groupLibraryItems(tree, [], "fld_a", { rootLabel: "我的资料" })).toEqual([]);
  });

  it("counts items in a folder recursively", () => {
    const nested: LibraryTree = {
      rootFolderId: "fld_root",
      folders: [
        { id: "fld_a", parentId: "fld_root", name: "A", createdAt: 1, updatedAt: 1 },
        { id: "fld_b", parentId: "fld_a", name: "B", createdAt: 1, updatedAt: 1 },
      ],
      items: [
        item({ id: "itm_root", parentId: "fld_root" }),
        item({ id: "itm_a", parentId: "fld_a" }),
        item({ id: "itm_b", parentId: "fld_b" }),
      ],
    };
    expect(countLibraryTreeItems(nested, "fld_a")).toBe(2);
    expect(countLibraryTreeItems(nested, "fld_root")).toBe(3);
    expect(countLibraryTreeItems(nested, "fld_missing")).toBe(0);
  });
});
