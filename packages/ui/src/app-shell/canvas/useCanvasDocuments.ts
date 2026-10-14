import { useCallback, useEffect, useState } from "react";
import type { CanvasDocument, CanvasDocumentSummary, ICanvasService } from "@luan/services";
import { logger } from "@/logger.js";
import { canvasIdFromScopeKey, canvasWorkspaceLabelFromPath } from "@/app-shell/canvas/canvasId.js";
import {
  readActiveCanvasId,
  writeActiveCanvasId,
  type ActiveCanvasStorage,
} from "@/app-shell/canvas/canvasActiveDocument.js";
import {
  applyCreatedSummary,
  applyDeletedSummary,
  applyRenamedSummary,
  nextCanvasName,
  sortCanvasSummaries,
} from "@/app-shell/canvas/canvasDocuments.js";

/**
 * 画布列表（PRD-Luan-Work.md FR-20.3）：列表 / 新建 / 重命名 / 删除。
 *
 * 四条刻意的取舍：
 *
 * 1. **服务不在就不渲染这一块**（`available: false`）：Web 与远端没有这个服务，
 *    显示一个空列表会让用户以为"画布全没了"，而不是"这台宿主没有文档存储"；
 * 2. **改完用服务返回的文档更新本地那一条**（见 `canvasDocuments.ts`），不重新拉整表——
 *    省一次往返，也避免中间那一下界面是旧的；
 * 3. **失败要能被用户看到**：每个操作都把失败原因放进 `error`，由界面显示，
 *    而不是只在控制台留一行（"点了没反应"是最难查的形态）；
 * 4. **删掉当前这张之后由调用方决定去哪**：这里不擅自切换当前画布——
 *    那属于"当前选中"这件事的归属，画布自己更清楚（它有默认那张可用）。
 */

export interface CanvasDocumentsState {
  readonly available: boolean;
  readonly busy: boolean;
  readonly documents: readonly CanvasDocumentSummary[];
  readonly error: string | null;
  readonly create: (name?: string) => Promise<CanvasDocument | null>;
  readonly refresh: () => Promise<void>;
  readonly remove: (canvasId: string) => Promise<boolean>;
  readonly rename: (canvasId: string, name: string) => Promise<CanvasDocument | null>;
}

export function useCanvasDocuments(input: {
  readonly canvasService?: ICanvasService | undefined;
  readonly workspaceId?: string | undefined;
}): CanvasDocumentsState {
  const { canvasService, workspaceId } = input;
  const [documents, setDocuments] = useState<readonly CanvasDocumentSummary[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!canvasService || workspaceId === undefined) return;
    try {
      const listed = await canvasService.listCanvases({ workspaceId });
      setDocuments(sortCanvasSummaries(listed));
      setError(null);
    } catch (caught) {
      // 失败不静默：列表读不到时界面要说"读不到"，而不是显示空列表（那会被当成"没有画布"）。
      logger.warn("[canvas] 读取画布列表失败", caught);
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  }, [canvasService, workspaceId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const create = useCallback(
    async (name?: string) => {
      if (!canvasService || workspaceId === undefined) return null;
      setBusy(true);
      try {
        const created = await canvasService.createCanvas({
          name: name ?? nextCanvasName(documents.map((entry) => entry.name), "画布"),
          workspaceId,
        });
        setDocuments((current) => applyCreatedSummary(current, created));
        setError(null);
        return created;
      } catch (caught) {
        logger.warn("[canvas] 新建画布失败", caught);
        setError(caught instanceof Error ? caught.message : String(caught));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [canvasService, documents, workspaceId],
  );

  const rename = useCallback(
    async (canvasId: string, name: string) => {
      if (!canvasService || workspaceId === undefined) return null;
      const trimmed = name.trim();
      if (trimmed === "") return null;
      setBusy(true);
      try {
        const renamed = await canvasService.renameCanvas({ canvasId, name: trimmed, workspaceId });
        setDocuments((current) => applyRenamedSummary(current, renamed));
        setError(null);
        return renamed;
      } catch (caught) {
        logger.warn("[canvas] 重命名画布失败", caught);
        setError(caught instanceof Error ? caught.message : String(caught));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [canvasService, workspaceId],
  );

  const remove = useCallback(
    async (canvasId: string) => {
      if (!canvasService || workspaceId === undefined) return false;
      setBusy(true);
      try {
        const result = await canvasService.deleteCanvas({ canvasId, workspaceId });
        if (result.deleted) setDocuments((current) => applyDeletedSummary(current, canvasId));
        setError(null);
        return result.deleted;
      } catch (caught) {
        logger.warn("[canvas] 删除画布失败", caught);
        setError(caught instanceof Error ? caught.message : String(caught));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [canvasService, workspaceId],
  );

  return {
    available: canvasService !== undefined && workspaceId !== undefined,
    busy,
    create,
    documents,
    error,
    refresh,
    remove,
    rename,
  };
}

/**
 * "当前画布 + 画布列表"一次取好。
 *
 * 收成一个 hook 的理由与文档绑定那次相同：两者必须**同时**成立——列表读不到时仍然要能看当前这张，
 * 而当前这张的存在正是列表里那一项。分开调很容易只接一半（能切换但没有列表，或反过来）。
 */
export function useCanvasSelection(input: {
  readonly canvasService?: ICanvasService | undefined;
  readonly scopeKey: string;
  /** 注入存储（测试用）；缺省用 localStorage。 */
  readonly storage?: ActiveCanvasStorage | undefined;
  readonly workspacePath?: string | undefined;
}): {
  readonly activeCanvasId: string;
  readonly documents: CanvasDocumentsState;
  readonly selectCanvas: (canvasId: string) => void;
} {
  const { canvasService, scopeKey, storage, workspacePath } = input;
  const targetStorage =
    storage ?? (typeof localStorage === "undefined" ? undefined : localStorage);
  /**
   * 默认是"上次看的那张"（本机记住，见 `canvasActiveDocument.ts`），
   * 没记住就回到按 scopeKey 推导的那张——与单画布时代的 id 完全一致，老画布因此不受影响。
   */
  const [activeCanvasId, setActiveCanvasId] = useState(
    () => readActiveCanvasId(targetStorage, scopeKey) ?? canvasIdFromScopeKey(scopeKey),
  );
  const documents = useCanvasDocuments({
    ...(canvasService === undefined ? {} : { canvasService }),
    // 标识必须过白名单（见 `canvasWorkspaceLabelFromPath`）：直接传路径会被服务拒，
    // 界面上就是一行"标识不合法"的红字。
    ...(workspacePath === undefined
      ? {}
      : { workspaceId: canvasWorkspaceLabelFromPath(workspacePath) }),
  });
  const selectCanvas = useCallback(
    (canvasId: string) => {
      setActiveCanvasId(canvasId);
      writeActiveCanvasId(targetStorage, scopeKey, canvasId);
    },
    [scopeKey, targetStorage],
  );
  return { activeCanvasId, documents, selectCanvas };
}
