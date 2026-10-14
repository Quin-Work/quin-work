import { Fragment, useEffect, useMemo, useState } from "react";
import type { ProjectMemoryWorkspaceSummary } from "@luan/services";
import {
  TID_SETTINGS_MEMORY_COUNT,
  TID_SETTINGS_MEMORY_FILE,
  TID_SETTINGS_MEMORY_FILE_BADGE,
  TID_SETTINGS_MEMORY_FILE_EDITOR_ACTIONS,
  TID_SETTINGS_MEMORY_FILE_ICON,
  TID_SETTINGS_MEMORY_FILE_MATCH,
  TID_SETTINGS_MEMORY_FILE_NAME,
  TID_SETTINGS_MEMORY_FILE_UPDATED_AT,
  TID_SETTINGS_MEMORY_CLEAR,
  TID_SETTINGS_MEMORY_REFRESH,
  TID_SETTINGS_MEMORY_SCOPE_ICON,
  TID_SETTINGS_MEMORY_SCOPE_TRIGGER,
  TID_SETTINGS_MEMORY_SEARCH_CLEAR,
  TID_SETTINGS_MEMORY_SEARCH_INPUT,
  TID_SETTINGS_MEMORY_SEARCH_SKIPPED,
  TID_SETTINGS_MEMORY_WORKSPACE,
  testId,
} from "@luan/shared";
import { Alert, AlertDescription } from "@/components/ui/alert.js";
import { Button } from "@/components/ui/button.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { logger } from "@/logger.js";
import { Badge } from "@/components/ui/badge.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { FileDisplayIcon, resolveFileDisplayDescriptor } from "@/lib/fileDisplay.js";
import { MemoryEntryDetail, type MemoryEntryDetailService } from "@/settings/MemoryEntryDetail.js";
import { MemoryLifecycleSweep } from "@/settings/MemoryLifecycleSweep.js";
import { PluginScopeMenu } from "@/settings/PluginScopeMenu.js";
import { PluginSearchEmptyState } from "@/settings/PluginInstallEmptyState.js";
import { SettingsSearchInput } from "@/settings/SettingsSearchInput.js";
import { SettingsResourceHeaderActions } from "@/settings/SettingsResourceHeaderActions.js";
import { formatMemoryMatchReason } from "@/settings/memorySearch.js";
import { resolveMemorySessionJump } from "@/settings/memorySessionJump.js";
import { formatMemoryUpdatedAt } from "@/settings/memoryUpdatedAt.js";
import { useMemoryContentSearch } from "@/settings/useMemoryContentSearch.js";
import { WorkspaceEditorButtonGroup } from "@/WorkspaceEditorButtonGroup.js";

export type MemoryViewerLoadingState = "idle" | "loading" | "ready" | "error";

export function MemorySettingsViewer({
  catalogError,
  catalogState,
  selectedWorkspace,
  workspaces,
  service,
  onRefresh,
  onScopeKeyChange,
  activeMemoryWorkspaceId,
  onJumpToOriginSession,
}: {
  catalogError: string | null;
  catalogState: MemoryViewerLoadingState;
  selectedWorkspace: ProjectMemoryWorkspaceSummary | undefined;
  workspaces: ProjectMemoryWorkspaceSummary[];
  service: MemoryEntryDetailService;
  onRefresh: () => Promise<void>;
  onScopeKeyChange: (workspaceId: string) => void;
  /**
   * **当前打开的工作区**在记忆目录里的 id（拿不到唯一结论时为 `null`）。
   * 「跳回原会话」靠它判断条目属不属于当前工作区，见 `memorySessionJump.ts`。
   */
  activeMemoryWorkspaceId?: string | null;
  onJumpToOriginSession?: (taskId: string) => void;
}) {
  const { intl, locale } = useLuanIntl();
  const platform = usePlatform();
  const confirmDialog = useConfirmDialog();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(interval);
  }, []);
  const formatMemoryCount = (count: number) =>
    intl.formatMessage(
      {
        id: `settings.memory.viewer.memoryCount.${count === 1 ? "one" : "other"}`,
      },
      { count },
    );
  // 搜索范围 = 名称 + 描述 + 正文（FR-18.M4）。正文要读文件，读多少、什么时候读、
  // 读不出来的怎么算，全在 useMemoryContentSearch / memorySearch 里，组件只消费结果。
  const { results, searching, skipped, reading } = useMemoryContentSearch({
    files: selectedWorkspace?.files ?? [],
    query: searchQuery,
    service,
    workspaceId: selectedWorkspace?.id ?? "",
  });
  // 详情跟着选中的条目；刷新后条目消失（被抽取器或别处删掉）就自动退回列表，不留一个空详情。
  const selectedFile = useMemo(
    () => selectedWorkspace?.files.find((file) => file.name === selectedFileName),
    [selectedFileName, selectedWorkspace],
  );
  useEffect(() => {
    setSelectedFileName(null);
  }, [selectedWorkspace?.id]);

  if (catalogError) {
    return (
      <Alert>
        <AlertDescription>{catalogError}</AlertDescription>
      </Alert>
    );
  }

  if (catalogState === "loading" && workspaces.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-transparent px-4 py-8 text-center text-ui-base text-foreground-subtle">
        {intl.formatMessage({ id: "settings.memory.viewer.loading" })}
      </div>
    );
  }

  if (!selectedWorkspace) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-transparent px-4 py-8 text-center text-ui-base text-foreground-subtle">
        {intl.formatMessage({ id: "settings.memory.viewer.empty" })}
      </div>
    );
  }

  if (selectedFile) {
    return (
      <MemoryEntryDetail
        file={selectedFile}
        service={service}
        workspaceId={selectedWorkspace.id}
        onBack={() => setSelectedFileName(null)}
        onCatalogRefresh={onRefresh}
        onDeleted={() => setSelectedFileName(null)}
        // 「跳回原会话」的结论在这里算：详情只知道条目，工作区坐标由本层给（FR-18.M4）。
        originSessionJump={resolveMemorySessionJump({
          originSessionId: selectedFile.originSessionId,
          currentWorkspaceId: activeMemoryWorkspaceId,
          fileWorkspaceId: selectedWorkspace.id,
        })}
        onJumpToOriginSession={onJumpToOriginSession}
        mergeCandidates={selectedWorkspace.files
          .filter((candidate) => candidate.name !== selectedFile.name)
          .map((candidate) => ({ fileName: candidate.name }))}
        onMergeInto={async (targetFileName: string) => {
          await service.mergeProjectMemories({
            sourceFileName: selectedFile.name,
            targetFileName,
            workspaceId: selectedWorkspace.id,
          });
          // 合并后来源已不存在，详情必须退回列表——否则会停在一个被删掉的条目上。
          setSelectedFileName(null);
          await onRefresh();
        }}
      />
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <PluginScopeMenu
            includeUser={false}
            selectedScopeKey={selectedWorkspace.id}
            workspaceOptions={workspaces.map((workspace) => ({
              key: workspace.id,
              label: workspace.label,
            }))}
            onScopeKeyChange={onScopeKeyChange}
            triggerIconTestId={TID_SETTINGS_MEMORY_SCOPE_ICON}
            triggerTestId={TID_SETTINGS_MEMORY_SCOPE_TRIGGER}
            workspaceOptionTestIdPrefix={TID_SETTINGS_MEMORY_WORKSPACE}
          />
          <div className="h-4 w-px bg-border" aria-hidden="true" />
          <span
            data-testid={TID_SETTINGS_MEMORY_COUNT}
            className="shrink-0 text-ui-sm text-foreground-subtle"
          >
            {formatMemoryCount(selectedWorkspace.files.length)}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
          <SettingsSearchInput
            containerClassName="w-full sm:w-64"
            clearLabel={intl.formatMessage({ id: "settings.search.clear" })}
            clearTestId={TID_SETTINGS_MEMORY_SEARCH_CLEAR}
            data-testid={TID_SETTINGS_MEMORY_SEARCH_INPUT}
            value={searchQuery}
            onClear={() => setSearchQuery("")}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={intl.formatMessage({
              id: "settings.memory.viewer.searchPlaceholder",
            })}
          />
        </div>
      </div>

      {/* 生命周期建议（FR-18.M3）：只呈现元数据可判定的两类（失效 / 过期），
          重复项检测要读正文，留给 CLI 的 memory sweep——界面上假装能判重复会更糟。 */}
      <MemoryLifecycleSweep
        files={selectedWorkspace.files}
        onDeleteFile={async (fileName: string) => {
          await service.deleteProjectMemoryFile({ fileName, workspaceId: selectedWorkspace.id });
        }}
        onDone={onRefresh}
      />

      {/* 两种"没有内容"必须分开：**没条目**（工作区里就没记忆）与**没命中**（有关键词但过滤掉了）。
          合成一句用户会以为记忆丢了；反过来把"没命中"说成"没条目"会让人以为可以清空重建。 */}
      {searching && results.length === 0 ? (
        <PluginSearchEmptyState
          label={intl.formatMessage({
            id: "settings.memory.viewer.searchEmpty",
          })}
        />
      ) : !searching && selectedWorkspace.files.length === 0 ? (
        <PluginSearchEmptyState
          label={intl.formatMessage({
            id: "settings.memory.viewer.filesEmpty",
          })}
        />
      ) : (
        <>
          <div className="flex min-h-7 flex-wrap items-center justify-between gap-3">
            <h3 className="text-ui-base font-medium text-foreground">
              {intl.formatMessage({ id: "settings.memory.viewer.files" })}
            </h3>
            <div className="flex items-center gap-2">
              {/* FR-18 验收：「一键导出/清空可用」。清空是破坏性的，走确认弹窗。 */}
              <Button
                data-testid={TID_SETTINGS_MEMORY_CLEAR}
                disabled={catalogState === "loading" || selectedWorkspace.files.length === 0}
                size="sm"
                variant="ghost"
                onClick={() => {
                  void (async () => {
                    const confirmed = await confirmDialog({
                      confirmLabel: intl.formatMessage({ id: "settings.memory.clear" }),
                      confirmVariant: "destructive",
                      description: intl.formatMessage(
                        { id: "settings.memory.clearConfirm" },
                        { count: selectedWorkspace.files.length },
                      ),
                      title: intl.formatMessage({ id: "settings.memory.clear" }),
                    });
                    if (!confirmed) return;
                    try {
                      const result = await service.clearProjectMemories({
                        workspaceId: selectedWorkspace.id,
                      });
                      logger.info("[memory] 清空记忆", { deletedCount: result.deletedCount });
                      await onRefresh();
                    } catch (error) {
                      // 失败要说出来：静默吞掉会让用户以为清干净了，而实际还留着。
                      logger.warn("[memory] 清空记忆失败", error);
                    }
                  })();
                }}
              >
                {intl.formatMessage({ id: "settings.memory.clear" })}
              </Button>
              <SettingsResourceHeaderActions
                onExport={() => {
                  void (async () => {
                    try {
                      const saveFile = platform?.saveFile;
                      if (!saveFile) {
                        // 宿主没有保存文件能力（Web / 远端）时如实说，不假装导出成功。
                        logger.warn("[memory] 当前宿主不支持保存文件，导出未完成");
                        return;
                      }
                      const bundle = await service.exportProjectMemories({
                        workspaceId: selectedWorkspace.id,
                      });
                      const saved = await saveFile({
                        data: new TextEncoder().encode(bundle.content).buffer as ArrayBuffer,
                        suggestedName: bundle.fileName,
                      });
                      logger.info("[memory] 导出记忆", {
                        canceled: saved.canceled === true,
                        entryCount: bundle.entryCount,
                        error: saved.error,
                      });
                    } catch (error) {
                      logger.warn("[memory] 导出记忆失败", error);
                    }
                  })();
                }}
                onRefresh={() => void onRefresh()}
                refreshing={catalogState === "loading"}
                refreshTestId={TID_SETTINGS_MEMORY_REFRESH}
                refreshLabel={intl.formatMessage({
                  id: "settings.memory.viewer.refresh",
                })}
              />
            </div>
          </div>
          {/* 搜索的代价要说出来：正文没参与匹配的条目数（读失败）与"还在读"都不能藏着，
              否则用户会把"少搜了几条"读成"记忆里没有这条"。 */}
          {searching && (skipped > 0 || reading) ? (
            <p
              className="text-ui-sm text-foreground-subtle"
              data-testid={TID_SETTINGS_MEMORY_SEARCH_SKIPPED}
            >
              {reading
                ? intl.formatMessage({ id: "settings.memory.viewer.searchReading" })
                : intl.formatMessage(
                    { id: "settings.memory.viewer.searchSkipped" },
                    { count: skipped },
                  )}
            </p>
          ) : null}
          <div className="overflow-hidden rounded-xl bg-surface">
            {results.map(({ file, matches }, index) => {
              const matchReason = formatMemoryMatchReason({
                formatMessage: intl.formatMessage,
                matches,
              });
              return (
                <Fragment key={file.name}>
                  {index > 0 ? <div className="h-px bg-border/50" aria-hidden="true" /> : null}
                  <div className="flex min-w-0 items-center hover:bg-hover">
                    <button
                      data-testid={testId(TID_SETTINGS_MEMORY_FILE, file.name)}
                      className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-start"
                      type="button"
                      onClick={() => setSelectedFileName(file.name)}
                    >
                      <span
                        data-testid={testId(TID_SETTINGS_MEMORY_FILE_ICON, file.name)}
                        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background"
                      >
                        <FileDisplayIcon
                          src={resolveFileDisplayDescriptor(file.path).fileIconSrc}
                          size={16}
                          className="size-4 shrink-0"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            data-testid={testId(TID_SETTINGS_MEMORY_FILE_NAME, file.name)}
                            className="block truncate text-ui-base font-medium text-foreground"
                          >
                            {file.name}
                          </span>
                          {file.pinned ? (
                            <Badge
                              data-testid={testId(TID_SETTINGS_MEMORY_FILE_BADGE, file.name)}
                              variant="secondary"
                            >
                              {intl.formatMessage({ id: "settings.memory.badge.pinned" })}
                            </Badge>
                          ) : null}
                          {file.ignored ? (
                            <Badge
                              data-testid={testId(TID_SETTINGS_MEMORY_FILE_BADGE, file.name)}
                              variant="outline"
                            >
                              {intl.formatMessage({ id: "settings.memory.badge.ignored" })}
                            </Badge>
                          ) : null}
                          {/* 命中理由：只按名字过滤时用户能猜到原因，范围扩到正文就猜不到了。 */}
                          {matchReason ? (
                            <Badge
                              data-testid={testId(TID_SETTINGS_MEMORY_FILE_MATCH, file.name)}
                              variant="outline"
                            >
                              {matchReason}
                            </Badge>
                          ) : null}
                        </span>
                        <span
                          data-testid={testId(TID_SETTINGS_MEMORY_FILE_UPDATED_AT, file.name)}
                          className="mt-0.5 block truncate text-ui-sm text-foreground-subtle"
                        >
                          {file.description ? `${file.description} · ` : ""}
                          {formatMemoryUpdatedAt({
                            formatMessage: intl.formatMessage,
                            locale,
                            now,
                            updatedAt: file.updatedAt,
                          })}
                        </span>
                      </span>
                    </button>
                    <span
                      data-testid={testId(TID_SETTINGS_MEMORY_FILE_EDITOR_ACTIONS, file.name)}
                      className="me-3 shrink-0"
                    >
                      <WorkspaceEditorButtonGroup workspaceAbsPath={file.path} />
                    </span>
                  </div>
                </Fragment>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
