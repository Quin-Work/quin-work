import { readdir, readFile, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { atomicWriteText } from "../fs/atomicFileUtils.js";
import { getQuinDataRootDir } from "../paths.js";
import { resolveWorkspaceLabel } from "../memory/memoryFileAccess.js";
import {
  CANVAS_DOCUMENT_VERSION,
  CANVAS_ID_PATTERN,
  CANVAS_MAX_DOCUMENTS_PER_WORKSPACE,
  CanvasDocumentError,
  canvasDocumentSchema,
  createEmptyCanvasDocument,
  summarizeCanvasDocument,
  type CanvasDocument,
  type CanvasDocumentSummary,
} from "./canvas.js";

/**
 * 画布文档的落盘（PRD-Quin-Work.md FR-20.3 / FR-20.4 / FR-20.5）。
 *
 * 位置：`<dataRoot>/canvas/<workspaceLabel>/<canvasId>.json`，可用 `QUIN_CANVAS_DIR` 覆盖根目录。
 *
 * 三条纪律：
 *
 * 1. **一个画布一个文件**：整张画布是一份文档，拆细只会引入跨文件一致性问题。
 *    写盘用原子写（既有 `atomicWriteText`：临时文件 + 改名 + 进程间锁），
 *    外部读到的永远是完整版本。
 * 2. **读不到 ≠ 空画布**：文件不存在返回 `null`（"没有这张画布"），内容坏掉抛错
 *    （"这张画布坏了"）。把两种情况都变成空画布，用户会以为画布被清空了。
 * 3. **路径从源头白名单**：`workspaceLabel` 与 `canvasId` 都过 `CANVAS_ID_PATTERN`，
 *    `..`、绝对路径、路径分隔符根本进不来——不靠"拼完再检查"。
 */

export const CANVAS_DIR_ENV = "QUIN_CANVAS_DIR";

export interface CanvasStoreOptions {
  /** Quin 数据根目录；默认 `getQuinDataRootDir()`（即 `~/.quin`）。 */
  readonly dataRootDir?: string;
  readonly env?: NodeJS.ProcessEnv;
}

export interface CanvasStore {
  /** 某个工作区的画布目录（列表/调试用）。 */
  directoryFor(workspaceId: string): string;
  list(workspaceId: string): Promise<CanvasDocumentSummary[]>;
  /** 不存在返回 `null`；内容坏掉抛 `CanvasDocumentError`。 */
  read(workspaceId: string, canvasId: string): Promise<CanvasDocument | null>;
  /** 新建一张空画布并落盘。id 冲突时抛错（不静默覆盖别人的画布）。 */
  create(input: { workspaceId: string; id: string; name: string }): Promise<CanvasDocument>;
  /** 整份写回。用于渲染层的保存与协同落盘。 */
  write(document: CanvasDocument): Promise<CanvasDocument>;
  /** 只改名字，不动节点与视口（列表里的重命名）。 */
  rename(workspaceId: string, canvasId: string, name: string): Promise<CanvasDocument>;
  /** 幂等删除：不存在返回 `false`。 */
  remove(workspaceId: string, canvasId: string): Promise<boolean>;
}

export function createCanvasStore(options: CanvasStoreOptions = {}): CanvasStore {
  const rootDir = resolveCanvasRootDir(options);

  function directoryFor(workspaceId: string): string {
    const label = requireSafeSegment(workspaceId, "工作区");
    return join(rootDir, label);
  }

  function pathFor(workspaceId: string, canvasId: string): string {
    const safeId = requireSafeSegment(canvasId, "画布");
    return join(directoryFor(workspaceId), `${safeId}.json`);
  }

  return {
    directoryFor,
    async list(workspaceId) {
      const directory = directoryFor(workspaceId);
      let entries: string[];
      try {
        entries = await readdir(directory);
      } catch {
        // 目录还没建：没有画布，不是错误。
        return [];
      }
      const summaries: CanvasDocumentSummary[] = [];
      for (const entry of entries) {
        if (!entry.endsWith(".json")) continue;
        const id = entry.slice(0, -".json".length);
        if (!isSafeSegment(id)) continue;
        const document = await readDocument(join(directory, entry));
        // 坏文件不参与列表，但也不静默消失：跳过即可，详情页打开时会给出明确错误。
        if (document) summaries.push(summarizeCanvasDocument(document));
      }
      return summaries.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    },
    async read(workspaceId, canvasId) {
      return readDocument(pathFor(workspaceId, canvasId));
    },
    async create(input) {
      const directory = directoryFor(input.workspaceId);
      const existing = await readdir(directory).catch(() => [] as string[]);
      if (
        existing.filter((entry) => entry.endsWith(".json")).length >=
        CANVAS_MAX_DOCUMENTS_PER_WORKSPACE
      ) {
        throw new CanvasDocumentError(
          `这个工作区的画布数量已达上限（${CANVAS_MAX_DOCUMENTS_PER_WORKSPACE}）。`,
        );
      }
      const target = pathFor(input.workspaceId, input.id);
      if (await readDocument(target)) {
        throw new CanvasDocumentError(`画布 id 已存在：${input.id}`);
      }
      const document = createEmptyCanvasDocument({
        id: input.id,
        name: input.name,
        workspaceId: input.workspaceId,
      });
      await persist(target, document);
      return document;
    },
    async write(document) {
      const parsed = canvasDocumentSchema.safeParse({
        ...document,
        version: CANVAS_DOCUMENT_VERSION,
        updatedAt: new Date().toISOString(),
      });
      if (!parsed.success) {
        throw new CanvasDocumentError(
          `画布文档不合法：${parsed.error.issues[0]?.path.join(".") || "未知字段"} — ${
            parsed.error.issues[0]?.message ?? ""
          }`,
        );
      }
      await persist(pathFor(document.workspaceId, document.id), parsed.data);
      return parsed.data;
    },
    async rename(workspaceId, canvasId, name) {
      const current = await readDocument(pathFor(workspaceId, canvasId));
      if (!current) throw new CanvasDocumentError(`画布不存在：${canvasId}`);
      return this.write({ ...current, name });
    },
    async remove(workspaceId, canvasId) {
      const target = pathFor(workspaceId, canvasId);
      try {
        await rm(target);
        return true;
      } catch (error) {
        if (isNotFoundError(error)) return false;
        throw error;
      }
    },
  };
}

export function resolveCanvasRootDir(options: CanvasStoreOptions = {}): string {
  const override = options.env?.[CANVAS_DIR_ENV]?.trim();
  if (override) return override;
  return join(options.dataRootDir ?? getQuinDataRootDir(), "canvas");
}

async function persist(path: string, document: CanvasDocument): Promise<void> {
  await atomicWriteText(path, `${JSON.stringify(document, null, 2)}\n`);
}

async function readDocument(path: string): Promise<CanvasDocument | null> {
  let content: string;
  try {
    const metadata = await stat(path);
    if (!metadata.isFile()) return null;
    content = await readFile(path, "utf8");
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    throw new CanvasDocumentError(
      `画布文件不是合法 JSON：${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const result = canvasDocumentSchema.safeParse(parsed);
  if (!result.success) {
    throw new CanvasDocumentError(
      `画布文档格式不对：${result.error.issues[0]?.path.join(".") || "root"} — ${
        result.error.issues[0]?.message ?? ""
      }`,
    );
  }
  if (result.data.id !== pathSegmentOf(path)) {
    throw new CanvasDocumentError(
      `画布文档里的 id（${result.data.id}）与文件名（${pathSegmentOf(path)}）不一致。`,
    );
  }
  return result.data;
}

function pathSegmentOf(path: string): string {
  const name = path.slice(path.lastIndexOf("/") + 1).slice(path.lastIndexOf("\\") + 1);
  return name.endsWith(".json") ? name.slice(0, -".json".length) : name;
}

export function isSafeSegment(value: string): boolean {
  return CANVAS_ID_PATTERN.test(value);
}

function requireSafeSegment(value: string, label: string): string {
  const trimmed = value.trim();
  const label1 = trimToLabel(trimmed);
  if (!isSafeSegment(label1)) {
    throw new CanvasDocumentError(`${label}标识不合法（只允许字母数字与 . _ -）：${value}`);
  }
  return label1;
}

/** 工作区标识映射到目录名（与记忆同一套规则：可读前缀 + 短哈希）。 */
function trimToLabel(workspaceId: string): string {
  const label = resolveWorkspaceLabel(workspaceId);
  return label.trim();
}

function isNotFoundError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "ENOENT"
  );
}
