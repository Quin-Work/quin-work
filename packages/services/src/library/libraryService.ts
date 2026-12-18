import { basename } from "node:path";
import { resolveWorkspaceKey } from "@quin/shared";
import {
  LIBRARY_AUTO_IMPORT_MAX_FILE_BYTES,
  LIBRARY_AUTO_IMPORT_MAX_FILES,
  LIBRARY_EDITABLE_EXTENSIONS,
  LibraryError,
  normalizeLibraryExtension,
  type ImportFailure,
  type LibraryItem,
  type LibrarySearchHit,
  type LibraryTree,
  type ILibraryService,
} from "./library.js";
import { collectWorkspaceArtifactFiles } from "./libraryAutoImport.js";
import type { IToolArtifactsService } from "../session/toolArtifacts.js";
import { createLibraryStore, type LibraryStoreOptions } from "./libraryStore.js";

/**
 * 资料库服务实现：store 之上的业务语义（搜索、批量导入、失败归集）。
 * 状态仍归 store（唯一落盘所有者），这里只编排与派生。
 */

export interface CreateLibraryServiceOptions {
  readonly storeOptions?: LibraryStoreOptions;
  /**
   * 工具产物清单（图像生成 / 视频生成等二进制产物只落 CLI artifact store，不写工作区）。
   * 可选：纯测试或未装配时跳过工具产物自动收录。
   */
  readonly toolArtifactsService?: Pick<IToolArtifactsService, "list" | "read">;
}

/** 工具产物里值得进资料库的媒体 / 文档 MIME；文本 / JSON（含 checkpoint）不收录。 */
const TOOL_ARTIFACT_MEDIA_TYPES: Readonly<Record<string, { ext: string; prefix: string }>> = {
  "image/png": { ext: "png", prefix: "image" },
  "image/jpeg": { ext: "jpg", prefix: "image" },
  "image/webp": { ext: "webp", prefix: "image" },
  "image/gif": { ext: "gif", prefix: "image" },
  "image/svg+xml": { ext: "svg", prefix: "image" },
  "image/bmp": { ext: "bmp", prefix: "image" },
  "image/avif": { ext: "avif", prefix: "image" },
  "video/mp4": { ext: "mp4", prefix: "video" },
  "video/webm": { ext: "webm", prefix: "video" },
  "video/quicktime": { ext: "mov", prefix: "video" },
  "audio/mpeg": { ext: "mp3", prefix: "audio" },
  "audio/wav": { ext: "wav", prefix: "audio" },
  "audio/x-wav": { ext: "wav", prefix: "audio" },
  "audio/mp4": { ext: "m4a", prefix: "audio" },
  "audio/ogg": { ext: "ogg", prefix: "audio" },
  "audio/flac": { ext: "flac", prefix: "audio" },
  "application/pdf": { ext: "pdf", prefix: "document" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
    ext: "docx",
    prefix: "document",
  },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": {
    ext: "pptx",
    prefix: "presentation",
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
    ext: "xlsx",
    prefix: "spreadsheet",
  },
};

function resolveToolArtifactMedia(
  contentType: string,
): { ext: string; prefix: string } | null {
  const mime = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  return TOOL_ARTIFACT_MEDIA_TYPES[mime] ?? null;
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

    async syncWorkspaceArtifacts(input) {
      const tree = await store.tree();
      const candidates = await collectWorkspaceArtifactFiles({
        workspacePath: input.workspacePath,
        sinceMs: input.sinceMs,
      });
      const workspaceKey = resolveWorkspaceKey({
        workspacePath: input.workspacePath,
        ...(input.workspaceIdentity ? { workspaceIdentity: input.workspaceIdentity } : {}),
      });
      const imported: LibraryItem[] = [];
      const updated: LibraryItem[] = [];
      const failures: ImportFailure[] = [];
      let changed = 0;
      for (const candidate of candidates) {
        if (changed >= LIBRARY_AUTO_IMPORT_MAX_FILES) break;
        try {
          const outcome = await store.syncGeneratedFile({
            parentId: tree.rootFolderId,
            sourcePath: candidate.path,
            sourceKey: JSON.stringify([workspaceKey, candidate.relativePath]),
            mtimeMs: candidate.mtimeMs,
            size: candidate.size,
          });
          if (outcome.status === "imported" && outcome.item) {
            imported.push(outcome.item);
            changed += 1;
          } else if (outcome.status === "updated" && outcome.item) {
            updated.push(outcome.item);
            changed += 1;
          }
        } catch (error) {
          failures.push({
            path: candidate.path,
            reason: error instanceof Error ? error.message : String(error),
          });
        }
      }

      const toolArtifacts = options.toolArtifactsService;
      if (toolArtifacts && changed < LIBRARY_AUTO_IMPORT_MAX_FILES) {
        try {
          const artifacts = await toolArtifacts.list({
            workspacePath: input.workspacePath,
            ...(input.workspaceIdentity ? { workspaceIdentity: input.workspaceIdentity } : {}),
          });
          for (const artifact of artifacts) {
            if (changed >= LIBRARY_AUTO_IMPORT_MAX_FILES) break;
            if (artifact.mtimeMs < input.sinceMs) continue;
            if (artifact.bytes <= 0 || artifact.bytes > LIBRARY_AUTO_IMPORT_MAX_FILE_BYTES) {
              continue;
            }
            const media = resolveToolArtifactMedia(artifact.contentType);
            if (!media) continue;
            try {
              const bytes = await toolArtifacts.read({ item: artifact });
              if (!bytes || bytes.byteLength === 0) continue;
              const suffix =
                artifact.id.slice(-8).replace(/[^A-Za-z0-9]/gu, "") || "artifact";
              const outcome = await store.syncGeneratedFile({
                parentId: tree.rootFolderId,
                sourceKey: JSON.stringify(["tool-artifact", workspaceKey, artifact.uri]),
                mtimeMs: artifact.mtimeMs,
                size: bytes.byteLength,
                sourceBytes: bytes,
                originalFileName: `${media.prefix}-${suffix}.${media.ext}`,
              });
              if (outcome.status === "imported" && outcome.item) {
                imported.push(outcome.item);
                changed += 1;
              } else if (outcome.status === "updated" && outcome.item) {
                updated.push(outcome.item);
                changed += 1;
              }
            } catch (error) {
              failures.push({
                path: artifact.uri,
                reason: error instanceof Error ? error.message : String(error),
              });
            }
          }
        } catch {
          // 清单服务缺席 / 读不到 workspace 任务：跳过工具产物，不影响工作区文件收录。
        }
      }

      return { imported, updated, failures };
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

