import { useCallback, useEffect, useState } from "react";
import type { ImportConflictMode, ImportReport } from "@quin/shared/legacy-import";
import { useQuinTaskService } from "@/hooks/useQuinTaskService.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { logger } from "@/logger.js";
import { clearAllTaskQueryCaches } from "@/store/taskQueryCacheStore.js";

export interface LegacyImportDefaults {
  sourceDir: string;
  targetDir: string;
  sourceIssue: string | null;
}

/**
 * 旧数据目录一次性导入（PRD-Quin-Work.md 3.8 入口①②）。
 *
 * 重活都在 `quinTaskService.runLegacyImport`（其实现复用 CLI 同一套核心），
 * 这里只做：探测默认路径与源可用性、承载表单状态、发起预演/正式导入/回滚，
 * 以及**导入之后把应用自己缓存的视图作废**——否则用户导入完还看到旧列表。
 */
export function useLegacyDataImport(params: {
  workspacePath: string | null;
  workspaceIdentity?: string;
}) {
  const quinTaskService = useQuinTaskService(
    params.workspacePath ?? undefined,
    undefined,
    params.workspaceIdentity,
  );
  const { refresh: refreshSettings } = useSettings();
  const [defaults, setDefaults] = useState<LegacyImportDefaults | null>(null);
  const [sourceDirInput, setSourceDirInput] = useState("");
  const [includeCredentials, setIncludeCredentials] = useState(false);
  const [conflictMode, setConflictMode] = useState<ImportConflictMode>("skip");
  const [isRunning, setIsRunning] = useState(false);
  const [isRollingBack, setIsRollingBack] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [rolledBackTargetDir, setRolledBackTargetDir] = useState<string | null>(null);

  /**
   * 导入落盘后让界面反映磁盘事实：
   * - 设置可能被合并过（导入范围含 `cli/config.json`），重读一次；
   * - 任务缓存整体作废——导入带来的是任意工作区的会话，按 scope 枚举既列不全也会漏。
   */
  const refreshAfterDiskChange = useCallback(async () => {
    clearAllTaskQueryCaches();
    await refreshSettings();
  }, [refreshSettings]);

  const inspect = useCallback(
    async (sourceDir?: string) => {
      setError(null);
      try {
        const next = await quinTaskService.resolveLegacyImportDefaults(
          sourceDir === undefined ? {} : { sourceDir },
        );
        setDefaults(next);
        setSourceDirInput(next.sourceDir);
        return next;
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
        return null;
      }
    },
    [quinTaskService],
  );

  useEffect(() => {
    void inspect();
  }, [inspect]);

  const run = useCallback(
    async (dryRun: boolean) => {
      setIsRunning(true);
      setError(null);
      try {
        logger.info(
          `[LegacyImport] ${dryRun ? "预演" : "开始导入"} source=${sourceDirInput} conflicts=${conflictMode} credentials=${includeCredentials ? "included" : "skipped"}`,
        );
        const next = await quinTaskService.runLegacyImport({
          sourceDir: sourceDirInput,
          includeCredentials,
          conflictMode,
          dryRun,
        });
        setReport(next);
        // 预演没有写盘，不必刷新任何视图。
        if (!next.dryRun) {
          setRolledBackTargetDir(null);
          await refreshAfterDiskChange();
        }
        return next;
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
        return null;
      } finally {
        setIsRunning(false);
      }
    },
    [conflictMode, includeCredentials, quinTaskService, refreshAfterDiskChange, sourceDirInput],
  );

  /** 回滚是破坏性操作，二次确认由调用方（组件，能拿到 i18n）负责。 */
  const rollback = useCallback(
    async (snapshotDir: string) => {
      setIsRollingBack(true);
      setError(null);
      try {
        const restored = await quinTaskService.restoreLegacyImportSnapshot({ snapshotDir });
        logger.info(`[LegacyImport] 已按快照回滚 target=${restored.targetDir}`);
        setRolledBackTargetDir(restored.targetDir);
        await refreshAfterDiskChange();
        return restored;
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
        return null;
      } finally {
        setIsRollingBack(false);
      }
    },
    [quinTaskService, refreshAfterDiskChange],
  );

  return {
    defaults,
    sourceDirInput,
    setSourceDirInput,
    includeCredentials,
    setIncludeCredentials,
    conflictMode,
    setConflictMode,
    isRunning,
    isRollingBack,
    error,
    report,
    rolledBackTargetDir,
    inspect,
    run,
    rollback,
  };
}
