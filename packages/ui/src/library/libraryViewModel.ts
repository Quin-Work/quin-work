import type { LibraryFolder, LibraryItem, LibraryTree } from "@quin/services";
import { inferLibraryFileCategory, type LibraryFileCategory } from "@/library/libraryFileCategory.js";

/** 资料库列表排序字段。 */
export type LibrarySortField = "name" | "type" | "size" | "updatedAt";
/** 资料库列表排序方向。 */
export type LibrarySortOrder = "asc" | "desc";
export interface LibrarySort {
  readonly field: LibrarySortField;
  readonly order: LibrarySortOrder;
}

/** 按文件夹分组后的列表片段。 */
export interface LibraryFileGroup {
  readonly key: string;
  readonly label: string;
  readonly items: readonly LibraryItem[];
}

/**
 * 格式化「更新时间」：同一天显示时分（HH:mm），其他日期显示本地化日期。
 * 日期必须跟随应用语言（FR-9.7），因此 locale 由调用方传入，禁止使用 `toLocaleDateString()`。
 */
export function formatLibraryUpdatedAt(
  timestamp: number,
  locale: string,
  now: number = Date.now(),
): string {
  if (!Number.isFinite(timestamp)) return "";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const reference = new Date(now);
  const sameDay =
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate();
  if (sameDay) {
    return new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  }
  return new Intl.DateTimeFormat(locale).format(date);
}

/** 格式化文件体积：B / KB / MB，非法值统一显示 0 KB。 */
export function formatLibraryBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * 解析条目所在位置：根标签 + 祖先文件夹链（根 → 直接父目录）。
 * 顶层文件夹的 parentId 是虚拟 rootFolderId，因此遍历到根即停。
 */
export function resolveLibraryItemLocation(
  tree: LibraryTree | null,
  item: LibraryItem,
  rootLabel: string,
): string {
  if (!tree) return rootLabel;
  const byId = new Map(tree.folders.map((folder) => [folder.id, folder]));
  const names: string[] = [];
  const visited = new Set<string>();
  let parentId: string | null = item.parentId;
  while (parentId && parentId !== tree.rootFolderId && !visited.has(parentId)) {
    visited.add(parentId);
    const folder = byId.get(parentId);
    if (!folder) break;
    names.unshift(folder.name);
    parentId = folder.parentId;
  }
  return [rootLabel, ...names].join(" / ");
}

/** 按最近打开时间倒序；从未打开过的条目回退到更新时间。 */
export function sortLibraryItemsByRecent(items: readonly LibraryItem[]): LibraryItem[] {
  return [...items].sort(
    (left, right) => (right.lastOpenedAt ?? right.updatedAt) - (left.lastOpenedAt ?? left.updatedAt),
  );
}

/**
 * 分类命中判断。
 * 筛选下拉不提供 archive 项，压缩包在「其他」筛选下应与 other 一并命中。
 */
function matchesLibraryCategory(extension: string, category: LibraryFileCategory): boolean {
  const inferred = inferLibraryFileCategory(extension);
  if (inferred === category) return true;
  return category === "other" && inferred === "archive";
}

/** 按分类、收藏与名称关键字过滤条目（关键字大小写不敏感）。 */
export function filterLibraryItems(
  items: readonly LibraryItem[],
  options: {
    category: LibraryFileCategory | "all";
    favoritesOnly: boolean;
    query: string;
  },
): LibraryItem[] {
  const query = options.query.trim().toLowerCase();
  return items.filter((item) => {
    if (options.favoritesOnly && !item.favorite) return false;
    if (options.category !== "all" && !matchesLibraryCategory(item.ext, options.category)) {
      return false;
    }
    if (query && !item.name.toLowerCase().includes(query)) return false;
    return true;
  });
}

/** 按字段与方向排序，返回新数组，不修改入参。 */
export function sortLibraryItems(items: readonly LibraryItem[], sort: LibrarySort): LibraryItem[] {
  const direction = sort.order === "asc" ? 1 : -1;
  return [...items].sort((left, right) => {
    switch (sort.field) {
      case "name":
        return left.name.localeCompare(right.name, "zh-Hans-CN") * direction;
      case "type":
        return inferLibraryFileCategory(left.ext).localeCompare(inferLibraryFileCategory(right.ext)) * direction;
      case "size":
        return (left.size - right.size) * direction;
      case "updatedAt":
        return (left.updatedAt - right.updatedAt) * direction;
      default:
        return 0;
    }
  });
}

/** 在树中查找文件夹。 */
function findFolder(tree: LibraryTree, folderId: string): LibraryFolder | undefined {
  return tree.folders.find((folder) => folder.id === folderId);
}

/**
 * 按文件夹分组。
 * `folderId` 为 null 时按条目的实际父文件夹分组；
 * 指定文件夹时，直接子项归入该文件夹，其余条目归入根组。
 * 根/兜底组的显示文案由调用方通过 `options.rootLabel` 按当前语言注入。
 */
export function groupLibraryItems(
  tree: LibraryTree,
  items: readonly LibraryItem[],
  folderId: string | null,
  options?: { rootLabel?: string },
): LibraryFileGroup[] {
  const rootLabel = options?.rootLabel ?? "我的资料";
  const rootItems: LibraryItem[] = [];
  const groups = new Map<string, LibraryItem[]>();
  for (const item of items) {
    if (!folderId || item.parentId === folderId) {
      const groupKey = folderId ?? item.parentId;
      const list = groups.get(groupKey) ?? [];
      list.push(item);
      groups.set(groupKey, list);
    } else {
      rootItems.push(item);
    }
  }
  const result: LibraryFileGroup[] = [];
  for (const [key, groupItems] of groups) {
    const folder = findFolder(tree, key);
    result.push({
      key,
      label: folder?.name ?? rootLabel,
      items: groupItems,
    });
  }
  if (rootItems.length > 0) {
    result.push({ key: "root", label: rootLabel, items: rootItems });
  }
  // 显式文件夹按名称排序，根/兜底组固定排在最后，避免各平台 ICU 排序差异。
  return result.sort((left, right) => {
    const leftIsRoot = findFolder(tree, left.key) === undefined;
    const rightIsRoot = findFolder(tree, right.key) === undefined;
    if (leftIsRoot !== rightIsRoot) return leftIsRoot ? 1 : -1;
    return left.label.localeCompare(right.label, "zh-Hans-CN");
  });
}

/** 统计某文件夹（含所有子文件夹）下的条目总数。 */
export function countLibraryTreeItems(tree: LibraryTree, folderId: string): number {
  const folderIds = new Set<string>([folderId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const folder of tree.folders) {
      if (folder.parentId !== null && folderIds.has(folder.parentId) && !folderIds.has(folder.id)) {
        folderIds.add(folder.id);
        grew = true;
      }
    }
  }
  return tree.items.filter((item) => folderIds.has(item.parentId)).length;
}
