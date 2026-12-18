import { ServiceChannels } from "@quin/shared";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * 资料库数据模型（领域规格见 ./SPEC.md）。
 *
 * 条目是「一个原始文件 + 一份稳定文本」；目录是无根树（parentId=null 即
 * 「我的资料」根）。检索与模型上下文只用稳定文本——这是「多次使用内容一致」的根基。
 */

export const LIBRARY_ITEM_ID_MAX_LENGTH = 64;
export const LIBRARY_NAME_MAX_LENGTH = 120;
/** 单条目稳定文本上限：超出截断并标记，避免一个巨型 PDF 拖垮检索与上下文。 */
export const LIBRARY_TEXT_MAX_BYTES = 2 * 1024 * 1024;

/** 支持生成稳定文本的扩展名（小写、无点）。 */
export const LIBRARY_EXTRACTABLE_EXTENSIONS = [
  "md",
  "markdown",
  "txt",
  "log",
  "csv",
  "json",
  "htm",
  "html",
  "pdf",
  "docx",
  "pptx",
] as const;

export type LibraryExtension = (typeof LIBRARY_EXTRACTABLE_EXTENSIONS)[number];

/** 允许写回原文的文本类扩展名（Office / PDF / 媒体不可编辑）。 */
export const LIBRARY_EDITABLE_EXTENSIONS = [
  "md", "markdown", "txt", "log", "csv", "tsv", "json", "jsonl", "yaml", "yml",
  "xml", "toml", "ini", "env", "html", "htm", "css", "scss", "less", "js", "mjs",
  "cjs", "ts", "jsx", "tsx", "vue", "py", "java", "go", "php", "rb", "rs", "cs",
  "kt", "swift", "dart", "lua", "r", "sh", "bash", "zsh", "fish", "bat", "cmd",
  "ps1", "sql",
] as const;

export interface LibraryFolder {
  readonly id: string;
  /** null = 「我的资料」根目录。 */
  readonly parentId: string | null;
  readonly name: string;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface LibraryItem {
  readonly id: string;
  readonly parentId: string;
  readonly name: string;
  /** 小写无点扩展名；无扩展名导入为 txt 语义。 */
  readonly ext: string;
  /** 原始文件入库后的绝对路径（预览器 / 交给模型时读原件用）。 */
  readonly originalPath: string;
  /** 导入时的原始文件名（重命名不改它，保证可溯源）。 */
  readonly originalFileName: string;
  readonly size: number;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly lastOpenedAt: number | null;
  /** 是否收藏（WorkBuddy「我的收藏」过滤）。 */
  readonly favorite: boolean;
  /** 稳定文本字节数（0 = 抽取失败或空文档）。 */
  readonly textBytes: number;
  /** 稳定文本是否因超上限被截断。 */
  readonly textTruncated: boolean;
}

export type LibraryEntry =
  | ({ kind: "folder" } & LibraryFolder)
  | ({ kind: "item" } & LibraryItem);

export interface LibraryTree {
  /** 「我的资料」根目录 id（新建/移动用它作 parentId）。 */
  readonly rootFolderId: string;
  readonly folders: readonly LibraryFolder[];
  readonly items: readonly LibraryItem[];
}

export interface LibrarySearchHit {
  readonly item: LibraryItem;
  readonly matchedIn: "name" | "content";
  /** 命中词上下文片段（前后各约 60 字符）。 */
  readonly snippet: string;
}

export interface ReadItemTextResult {
  readonly text: string;
  readonly truncated: boolean;
}

export interface ImportFailure {
  readonly path: string;
  readonly reason: string;
}

export interface ImportFromPathsResult {
  readonly items: readonly LibraryItem[];
  readonly failures: readonly ImportFailure[];
}

/** 自动收录任务产物：扩展名白名单（用户可消费的文档 / 图片 / 媒体 / 数据）。 */
export const LIBRARY_AUTO_IMPORT_EXTENSIONS = [
  // 文档 / 办公
  "doc", "docx", "xls", "xlsx", "ppt", "pptx", "pdf", "odt", "ods", "odp", "rtf",
  "md", "markdown", "txt", "log", "csv", "tsv", "json", "xml", "yaml", "yml",
  "html", "htm", "drawio", "excalidraw",
  // 图片 / 设计
  "png", "jpg", "jpeg", "gif", "webp", "bmp", "avif", "svg",
  // 音视频
  "mp4", "webm", "mov", "m4v", "mp3", "wav", "m4a", "aac", "ogg", "opus", "flac",
] as const;

/** 单个自动收录产物的体积上限（超过则不复制入库，避免文档库被巨型媒体拖慢）。 */
export const LIBRARY_AUTO_IMPORT_MAX_FILE_BYTES = 200 * 1024 * 1024;

/** 一次同步最多处理的文件数；超出部分留待下一次同步。 */
export const LIBRARY_AUTO_IMPORT_MAX_FILES = 200;

export interface SyncWorkspaceArtifactsInput {
  /** 任务所在工作区根目录（绝对路径）。 */
  workspacePath: string;
  workspaceIdentity?: string;
  /** 只收录 mtime ≥ sinceMs 的文件（调用方按任务起始时间 / 资料库上次同步时间给出）。 */
  sinceMs: number;
}

export interface SyncWorkspaceArtifactsResult {
  readonly imported: readonly LibraryItem[];
  readonly updated: readonly LibraryItem[];
  readonly failures: readonly ImportFailure[];
}

/**
 * 资料库服务：目录树 / 导入 / 稳定文本 / 修订 / 检索的唯一所有者。
 * UI 只通过该契约读写，不落第二份事实（见 SPEC「状态所有者」）。
 */
export interface ILibraryService {
  getTree(): Promise<LibraryTree>;
  createFolder(input: { parentId: string; name: string }): Promise<LibraryFolder>;
  importFromPaths(input: {
    parentId: string;
    paths: readonly string[];
  }): Promise<ImportFromPathsResult>;
  /** 新建空文本条目（新建文档 .md / 表格 .csv / 添加链接）。 */
  createTextItem(input: {
    parentId: string;
    name: string;
    ext: string;
    content: string;
  }): Promise<LibraryItem>;
  /** 重命名 / 移动 / 收藏三合一（都是条目元数据更新，合并以控制公开方法数上限）。 */
  updateEntry(input: {
    entryId: string;
    name?: string;
    newParentId?: string;
    favorite?: boolean;
  }): Promise<void>;
  /** 预览打开后更新最近使用时间。 */
  recordOpened(input: { itemId: string }): Promise<void>;
  /** 目录递归删除；条目连原始文件、稳定文本与修订一起删除。 */
  deleteEntry(input: { entryId: string }): Promise<void>;
  readItemText(input: { itemId: string }): Promise<ReadItemTextResult>;
  /** 编辑保存：写回原始文件与稳定文本（仅文本类条目；pdf/docx/pptx 不可编辑）。 */
  writeItemText(input: { itemId: string; content: string }): Promise<LibraryItem>;
  /** 把当前稳定文本固化为不可变修订；内容未变时返回同一 revId（幂等），并回带内容。 */
  snapshotRevision(input: {
    itemId: string;
  }): Promise<{ revisionId: string; text: string }>;
  /** 写入条目附件（粘贴的图片等），Markdown 以 `assets/<name>` 相对路径引用。 */
  writeItemAsset(input: {
    itemId: string;
    name: string;
    base64: string;
  }): Promise<{ relativePath: string }>;
  /** 读回条目附件（base64），供编辑器把相对路径解析成可显示图片。 */
  readItemAsset(input: { itemId: string; name: string }): Promise<{ base64: string; mimeType: string }>;
  /** 导出 Markdown 包：`<doc>.md` + `assets/` 打成 zip（base64 返回给宿主另存为）。 */
  exportItemBundle(input: {
    itemId: string;
  }): Promise<{ dataBase64: string; fileName: string }>;
  searchLibrary(input: { query: string; limit?: number }): Promise<LibrarySearchHit[]>;
  /** 自动收录工作区中生成的任务产物（文档 / 图片 / PPT 等；按源路径去重并跟随改写）。 */
  syncWorkspaceArtifacts(
    input: SyncWorkspaceArtifactsInput,
  ): Promise<SyncWorkspaceArtifactsResult>;
}

export class LibraryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LibraryError";
  }
}

/** id / 名称的白名单校验：从源头挡 `..`、分隔符与绝对路径（对齐 canvas 的做法）。 */
export function isSafeLibrarySegment(value: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u.test(value);
}

export function normalizeLibraryExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  if (dot <= 0 || dot === fileName.length - 1) return "txt";
  return fileName.slice(dot + 1).toLowerCase();
}

export const ILibraryService = createServiceDescriptor<ILibraryService>(
  ServiceChannels.Library,
);
