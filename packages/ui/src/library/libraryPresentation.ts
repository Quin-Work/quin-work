import {
  FileCodeIcon,
  FileIcon,
  FolderIcon,
  FileType2Icon,
  PresentationIcon,
  type LucideIcon,
} from "lucide-react";
import type { LibraryEntry, LibraryFolder, LibraryItem, LibraryTree } from "@quin/services";

/**
 * 资料库展示层的纯函数（图标、排序、分组）。不发 IO、不持状态——
 * 面板组件保持为渲染投影，事实始终在 LibraryService（见 services/src/library/SPEC.md）。
 */

export type LibraryPreviewKind = "markdown" | "html" | "text" | "external";

export function resolveLibraryPreviewKind(ext: string): LibraryPreviewKind {
  if (ext === "md" || ext === "markdown") return "markdown";
  if (ext === "html" || ext === "htm") return "html";
  if (ext === "pdf" || ext === "docx" || ext === "pptx") return "external";
  return "text";
}

/**
 * 文件类型 → 图标颜色（对齐 WorkBuddy 的彩色文件图标）：
 * Markdown 蓝 / 纯文本绿 / CSV 青 / JSON 黄 / HTML 橙 / PDF 红 / Word 蓝 / PPT 橙。
 */
export function resolveLibraryEntryIconColor(entry: {
  kind: "folder" | "item";
  ext?: string;
}): string {
  if (entry.kind === "folder") return "text-foreground-subtle";
  switch (entry.ext) {
    case "md":
    case "markdown":
      return "text-[#4ba3f5]";
    case "txt":
    case "log":
      return "text-[#66bb6a]";
    case "csv":
      return "text-[#26c6da]";
    case "json":
      return "text-[#fdd835]";
    case "html":
    case "htm":
      return "text-[#ff7043]";
    case "pdf":
      return "text-[#ef5350]";
    case "docx":
      return "text-[#42a5f5]";
    case "pptx":
      return "text-[#ffa726]";
    default:
      return "text-foreground-subtle";
  }
}

export function resolveLibraryEntryIcon(entry: {
  kind: "folder" | "item";
  ext?: string;
}): LucideIcon {
  if (entry.kind === "folder") return FolderIcon;
  switch (entry.ext) {
    case "md":
    case "markdown":
      return FileType2Icon;
    case "html":
    case "htm":
      return FileCodeIcon;
    case "pptx":
      return PresentationIcon;
    default:
      return FileIcon;
  }
}

/** 目录视图：按父展开为有序行（深度缩进），目录在前、条目按名称排。 */
export interface LibraryTreeRow {
  readonly entry: LibraryEntry;
  readonly depth: number;
}

export function buildLibraryTreeRows(tree: LibraryTree): LibraryTreeRow[] {
  const childrenOf = new Map<string | null, LibraryEntry[]>();
  const push = (parentId: string | null, entry: LibraryEntry): void => {
    const list = childrenOf.get(parentId) ?? [];
    list.push(entry);
    childrenOf.set(parentId, list);
  };  for (const folder of tree.folders) {
    push(folder.parentId, { kind: "folder", ...folder });
  }
  for (const item of tree.items) {
    push(item.parentId, { kind: "item", ...item });
  }
  const compare = (left: LibraryEntry, right: LibraryEntry): number => {
    if (left.kind !== right.kind) return left.kind === "folder" ? -1 : 1;
    return left.name.localeCompare(right.name, "zh-Hans-CN");
  };
  const rows: LibraryTreeRow[] = [];
  const walk = (parentId: string | null, depth: number): void => {
    const list = [...(childrenOf.get(parentId) ?? [])].sort(compare);
    for (const entry of list) {
      rows.push({ entry, depth });
      if (entry.kind === "folder") walk(entry.id, depth + 1);
    }
  };
  walk(null, 0);
  return rows;
}

/** 最近视图：lastOpenedAt 优先，未打开过的按 updatedAt 兜底。 */
export function sortLibraryItemsByRecent(items: readonly LibraryItem[]): LibraryItem[] {
  return [...items].sort((left, right) => {
    const leftTime = left.lastOpenedAt ?? left.updatedAt;
    const rightTime = right.lastOpenedAt ?? right.updatedAt;
    return rightTime - leftTime;
  });
}

export function flattenLibraryFolders(
  tree: LibraryTree,
): Array<{ id: string; label: string; depth: number }> {
  const childrenOf = new Map<string | null, LibraryFolder[]>();
  for (const folder of tree.folders) {
    const list = childrenOf.get(folder.parentId) ?? [];
    list.push(folder);
    childrenOf.set(folder.parentId, list);
  }
  const rows: Array<{ id: string; label: string; depth: number }> = [];
  const walk = (parentId: string | null, depth: number): void => {
    for (const folder of [...(childrenOf.get(parentId) ?? [])].sort((a, b) =>
      a.name.localeCompare(b.name, "zh-Hans-CN"),
    )) {
      rows.push({ id: folder.id, label: folder.name, depth });
      walk(folder.id, depth + 1);
    }
  };
  walk(null, 0);
  return rows;
}

/** 文件夹子树内的条目数（「添加到任务」对空文件夹给明确提示用）。 */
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

export function formatLibraryBytes(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
