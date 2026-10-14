import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { IMemoryService, ProjectMemoryFileSummary } from "@luan/services";
import {
  TID_SETTINGS_MEMORY_BACK_MEMORIES,
  TID_SETTINGS_MEMORY_IGNORE_SWITCH,
  TID_SETTINGS_MEMORY_PIN_SWITCH,
  TID_SETTINGS_MEMORY_RELOAD,
} from "@luan/shared";
import { Alert, AlertDescription } from "@/components/ui/alert.js";
import { Button } from "@/components/ui/button.js";
import { Separator } from "@/components/ui/separator.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Switch } from "@/components/ui/switch.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import {
  MemoryEntryDeleteRow,
  MemoryEntryEditorSection,
  MemoryEntryIndexPreview,
  MemoryEntryMergeMenu,
  MemoryEntryOriginSessionRow,
} from "@/settings/MemoryEntryDetailParts.js";
import {
  MemoryEntryLifecycleRows,
  type MemoryLifecyclePatch,
} from "@/settings/MemoryEntryLifecycleRows.js";
import {
  isMemoryDraftDirty,
  isMemoryEntryEditable,
  isMemoryFileChangedError,
  isMemoryIndexProtectedError,
  isMemoryPreviewLimitError,
  isMemorySnapshotStale,
  mergeMemoryFlagsIntoDraft,
  type MemoryEditorSnapshot,
} from "@/settings/memoryEditing.js";
import type { MemorySessionJumpDecision } from "@/settings/memorySessionJump.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";

/**
 * 记忆条目的详情（PRD-Luan-Work.md FR-18.M4：查看 / 编辑 / 删除 / 固定 / 忽略 / 跳回原会话）。
 *
 * 三件事必须在这里做对，否则用户会失去对记忆的信任：
 *
 * 1. **保存失败要说清是哪一种失败**：磁盘上被抽取子代理改过（可重新加载后重试）、
 *    超出预览上限（读都读不了）、还是索引保护（本来就不该改）。三类混成一句「保存失败」，
 *    用户只会反复点保存。
 * 2. **冲突时先重新加载，不写「强制覆盖」**：把抽取器刚写的内容覆盖掉，等于用旧版本杀死新记忆。
 * 3. **固定 / 忽略 / 生命周期三个字段立刻落盘并刷新目录**：列表上的徽标与详情里的开关必须同时变，
 *    否则用户不知道这次点击到底生效了没有。
 */

export type MemoryEntryDetailService = Pick<
  IMemoryService,
  | "readProjectMemoryFile"
  | "writeProjectMemoryFile"
  | "deleteProjectMemoryFile"
  | "setProjectMemoryFlags"
  | "setProjectMemoryLifecycle"
  // FR-18 验收的「一键导出 / 清空 / 合并」入口也在同一个服务面上：
  // 记忆区的操作只依赖这一个窄接口，免得再引第二个 service 形状。
  | "exportProjectMemories"
  | "clearProjectMemories"
  | "mergeProjectMemories"
>;

type LoadState = "idle" | "loading" | "ready" | "error";

export function MemoryEntryDetail({
  file,
  service,
  workspaceId,
  onCatalogRefresh,
  onBack,
  mergeCandidates = [],
  onMergeInto,
  onDeleted,
  originSessionJump,
  onJumpToOriginSession,
}: {
  file: ProjectMemoryFileSummary;
  service: MemoryEntryDetailService;
  workspaceId: string;
  onCatalogRefresh: () => Promise<void>;
  onBack: () => void;
  /**
   * 「合并到…」的候选：**除自己以外**的条目（FR-18.M4）。
   * 由调用方给（它才有整份列表）；本组件不自己列表，免得出现第二个列表真相源。
   */
  mergeCandidates?: readonly { fileName: string }[];
  onMergeInto?: (targetFileName: string) => Promise<void>;
  onDeleted: () => void;
  /**
   * 「跳回原会话」的结论（FR-18.M4）。由调用方算：它才知道当前打开的是哪个工作区。
   * 本组件只按结论渲染——`other-workspace` 时把原因写在行内，不给一个点了没反应的按钮。
   */
  originSessionJump: MemorySessionJumpDecision;
  onJumpToOriginSession?: (taskId: string) => void;
}) {
  const { intl } = useLuanIntl();
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [snapshot, setSnapshot] = useState<MemoryEditorSnapshot | undefined>(undefined);
  const [draft, setDraft] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);
  const [flagBusy, setFlagBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [copiedSession, setCopiedSession] = useState(false);
  const requestIdRef = useRef(0);

  const editable = isMemoryEntryEditable(file);
  const dirty = useMemo(() => isMemoryDraftDirty(snapshot, draft), [draft, snapshot]);
  const stale = useMemo(() => isMemorySnapshotStale({ file, snapshot }), [file, snapshot]);

  const load = useCallback(
    async (options?: { preserveDraft?: boolean }): Promise<void> => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setLoadState("loading");
      setErrorMessage(null);
      setConflict(false);
      try {
        const result = await service.readProjectMemoryFile({
          workspaceId,
          fileName: file.name,
        });
        if (requestIdRef.current !== requestId) return;
        setSnapshot({ content: result.content, updatedAt: result.updatedAt });
        setDraft((previous) =>
          options?.preserveDraft
            ? mergeMemoryFlagsIntoDraft({ draft: previous, freshContent: result.content })
            : result.content,
        );
        setLoadState("ready");
      } catch (error) {
        if (requestIdRef.current !== requestId) return;
        setSnapshot(undefined);
        setDraft("");
        setLoadState("error");
        setErrorMessage(
          isMemoryPreviewLimitError(error)
            ? intl.formatMessage({ id: "settings.memory.viewer.fileTooLarge" })
            : intl.formatMessage({ id: "settings.memory.viewer.fileChanged" }),
        );
      }
    },
    [file.name, intl, service, workspaceId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(async (): Promise<void> => {
    if (!snapshot || saving) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      const result = await service.writeProjectMemoryFile({
        workspaceId,
        fileName: file.name,
        content: draft,
        expectedUpdatedAt: snapshot.updatedAt,
      });
      setSnapshot({ content: draft, updatedAt: result.updatedAt });
      setConflict(false);
      await onCatalogRefresh();
    } catch (error) {
      if (isMemoryFileChangedError(error)) {
        setConflict(true);
      } else if (isMemoryIndexProtectedError(error)) {
        setErrorMessage(intl.formatMessage({ id: "settings.memory.editor.indexReadOnly" }));
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : intl.formatMessage({ id: "common.retry" }),
        );
      }
    } finally {
      setSaving(false);
    }
  }, [draft, file.name, intl, onCatalogRefresh, saving, service, snapshot, workspaceId]);

  const applyFlags = useCallback(
    async (flags: { pinned?: boolean; ignored?: boolean }): Promise<void> => {
      if (flagBusy) return;
      setFlagBusy(true);
      setErrorMessage(null);
      try {
        await service.setProjectMemoryFlags({ workspaceId, fileName: file.name, ...flags });
        // 标记写入会改 mtime，编辑器里的快照因此过期——这里立刻把它拉回来，
        // 否则用户紧接着点保存必然被乐观并发拒绝（见 mergeMemoryFlagsIntoDraft 的注释）。
        await load({ preserveDraft: true });
        await onCatalogRefresh();
      } catch (error) {
        setErrorMessage(
          isMemoryIndexProtectedError(error)
            ? intl.formatMessage({ id: "settings.memory.editor.indexReadOnly" })
            : error instanceof Error
              ? error.message
              : null,
        );
      } finally {
        setFlagBusy(false);
      }
    },
    [file.name, flagBusy, intl, load, onCatalogRefresh, service, workspaceId],
  );

  /**
   * 写生命周期字段（FR-18.M3）：置信度、过期时间、失效标记。
   *
   * 与 `applyFlags` 同一套"写后立刻重载"的处理：写入会改 mtime，编辑器里的快照因此过期，
   * 不重载的话用户紧接着点保存必然被乐观并发拒绝。
   */
  const applyLifecycle = useCallback(
    async (lifecycle: {
      confidence?: number | null;
      expiresAt?: string | null;
      invalidated?: boolean;
    }): Promise<void> => {
      if (flagBusy) return;
      setFlagBusy(true);
      setErrorMessage(null);
      try {
        await service.setProjectMemoryLifecycle({
          fileName: file.name,
          workspaceId,
          ...lifecycle,
        });
        await load({ preserveDraft: true });
        await onCatalogRefresh();
      } catch (error) {
        setErrorMessage(
          isMemoryIndexProtectedError(error)
            ? intl.formatMessage({ id: "settings.memory.editor.indexReadOnly" })
            : error instanceof Error
              ? error.message
              : null,
        );
      } finally {
        setFlagBusy(false);
      }
    },
    [file.name, flagBusy, intl, load, onCatalogRefresh, service, workspaceId],
  );

  const confirmDelete = useCallback(async (): Promise<void> => {
    setErrorMessage(null);
    try {
      await service.deleteProjectMemoryFile({ workspaceId, fileName: file.name });
      setConfirmingDelete(false);
      await onCatalogRefresh();
      onDeleted();
    } catch (error) {
      setConfirmingDelete(false);
      setErrorMessage(
        isMemoryIndexProtectedError(error)
          ? intl.formatMessage({ id: "settings.memory.editor.indexReadOnly" })
          : error instanceof Error
            ? error.message
            : null,
      );
    }
  }, [file.name, intl, onCatalogRefresh, onDeleted, service, workspaceId]);

  const copySessionId = useCallback(async (): Promise<void> => {
    const sessionId = file.originSessionId;
    if (!sessionId) return;
    try {
      await navigator.clipboard.writeText(sessionId);
      setCopiedSession(true);
    } catch {
      // 剪贴板不可用时不假装成功：会话 ID 仍以文本形式在页面上，用户可以自己选。
      setCopiedSession(false);
    }
  }, [file.originSessionId]);

  return (
    <section className="space-y-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <Button
          data-testid={TID_SETTINGS_MEMORY_BACK_MEMORIES}
          size="sm"
          type="button"
          variant="ghost"
          onClick={onBack}
        >
          {intl.formatMessage({ id: "settings.memory.editor.back" })}
        </Button>
        {onMergeInto && mergeCandidates.length > 0 ? (
          <MemoryEntryMergeMenu
            candidates={mergeCandidates}
            onMergeInto={onMergeInto}
            sourceFileName={file.name}
          />
        ) : null}
        <span className="min-w-0 flex-1 truncate text-ui-sm text-foreground-subtle">
          {file.name}
        </span>
      </div>

      {file.description ? (
        <p className="text-ui-sm text-foreground-subtle">{file.description}</p>
      ) : null}

      {originSessionJump.kind === "missing" ? null : (
        <MemoryEntryOriginSessionRow
          copied={copiedSession}
          decision={originSessionJump}
          onCopy={() => void copySessionId()}
          onJump={onJumpToOriginSession}
          sessionId={file.originSessionId}
        />
      )}

      {editable ? (
        <div className="rounded-xl bg-surface px-4 py-2">
          <SettingsRow
            label={intl.formatMessage({ id: "settings.memory.editor.pin" })}
            description={intl.formatMessage({ id: "settings.memory.editor.pinDescription" })}
            control={
              <Switch
                aria-label={intl.formatMessage({ id: "settings.memory.editor.pin" })}
                checked={file.pinned}
                data-testid={TID_SETTINGS_MEMORY_PIN_SWITCH}
                disabled={flagBusy}
                onCheckedChange={(checked) => void applyFlags({ pinned: checked })}
              />
            }
          />
          <Separator />
          <SettingsRow
            label={intl.formatMessage({ id: "settings.memory.editor.ignore" })}
            description={intl.formatMessage({ id: "settings.memory.editor.ignoreDescription" })}
            control={
              <Switch
                aria-label={intl.formatMessage({ id: "settings.memory.editor.ignore" })}
                checked={file.ignored}
                data-testid={TID_SETTINGS_MEMORY_IGNORE_SWITCH}
                disabled={flagBusy}
                onCheckedChange={(checked) => void applyFlags({ ignored: checked })}
              />
            }
          />
          <MemoryEntryLifecycleRows
            disabled={flagBusy}
            file={file}
            onApplyLifecycle={(patch: MemoryLifecyclePatch) => void applyLifecycle(patch)}
          />
        </div>
      ) : null}

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {conflict ? (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            <span>{intl.formatMessage({ id: "settings.memory.editor.conflict" })}</span>
            <Button
              data-testid={TID_SETTINGS_MEMORY_RELOAD}
              size="sm"
              type="button"
              variant="outline"
              onClick={() => void load({ preserveDraft: true })}
            >
              {intl.formatMessage({ id: "settings.memory.editor.reload" })}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {loadState === "loading" && !snapshot ? (
        <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
          <Spinner />
          {intl.formatMessage({ id: "settings.memory.viewer.fileLoading" })}
        </div>
      ) : null}

      {snapshot && editable ? (
        <MemoryEntryEditorSection
          conflict={conflict}
          dirty={dirty}
          draft={draft}
          saving={saving}
          stale={stale}
          onDraftChange={setDraft}
          onRevert={() => setDraft(snapshot.content)}
          onSave={() => void save()}
        />
      ) : null}

      {snapshot && !editable ? <MemoryEntryIndexPreview content={snapshot.content} /> : null}

      {editable ? (
        <MemoryEntryDeleteRow
          confirming={confirmingDelete}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => void confirmDelete()}
          onRequestConfirm={() => setConfirmingDelete(true)}
        />
      ) : null}
    </section>
  );
}
