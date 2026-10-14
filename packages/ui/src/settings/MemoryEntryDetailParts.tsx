import {
  TID_SETTINGS_MEMORY_DELETE,
  TID_SETTINGS_MEMORY_DELETE_CONFIRM,
  TID_SETTINGS_MEMORY_EDITOR,
  TID_SETTINGS_MEMORY_JUMP_BLOCKED,
  TID_SETTINGS_MEMORY_JUMP_SESSION,
  TID_SETTINGS_MEMORY_MERGE_INTO,
  TID_SETTINGS_MEMORY_ORIGIN_SESSION,
  TID_SETTINGS_MEMORY_PREVIEW,
  TID_SETTINGS_MEMORY_REVERT,
  TID_SETTINGS_MEMORY_SAVE,
} from "@quin/shared";
import { Alert, AlertDescription } from "@/components/ui/alert.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { Textarea } from "@/components/ui/textarea.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import type { MemorySessionJumpDecision } from "@/settings/memorySessionJump.js";

/**
 * 记忆条目详情里被拆出来的几块（PRD-Quin-Work.md FR-18.M4）。
 *
 * 拆出来只有一个原因：`MemoryEntryDetail` 贴着行数上限。
 * 前三块是**纯呈现**——输入输出全是值 + 回调，读哪个文件、写哪里、失败怎么提示
 * 都属于容器的职责，它们不持有任何状态。`MemoryEntryMergeMenu` 是例外：
 * 「合并到…」的确认与失败日志留在容器里就会让容器再次超限，
 * 所以这一个交互连同它的确认框一起收在这里；真正的合并语义仍在服务层。
 */

export function MemoryEntryEditorSection({
  draft,
  dirty,
  saving,
  conflict,
  stale,
  onDraftChange,
  onRevert,
  onSave,
}: {
  draft: string;
  dirty: boolean;
  saving: boolean;
  conflict: boolean;
  stale: boolean;
  onDraftChange: (next: string) => void;
  onRevert: () => void;
  onSave: () => void;
}) {
  const { intl } = useQuinIntl();

  return (
    <>
      <Textarea
        aria-label={intl.formatMessage({ id: "settings.memory.editor.content" })}
        className="min-h-64 font-mono text-ui-sm"
        data-testid={TID_SETTINGS_MEMORY_EDITOR}
        spellCheck={false}
        value={draft}
        onChange={(event) => onDraftChange(event.target.value)}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {stale && !dirty ? (
          <Badge variant="secondary">
            {intl.formatMessage({ id: "settings.memory.editor.stale" })}
          </Badge>
        ) : null}
        <Button
          data-testid={TID_SETTINGS_MEMORY_REVERT}
          disabled={!dirty || saving}
          size="sm"
          type="button"
          variant="ghost"
          onClick={onRevert}
        >
          {intl.formatMessage({ id: "settings.memory.editor.revert" })}
        </Button>
        <Button
          data-testid={TID_SETTINGS_MEMORY_SAVE}
          disabled={!dirty || saving || conflict}
          size="sm"
          type="button"
          onClick={onSave}
        >
          {saving
            ? intl.formatMessage({ id: "settings.memory.editor.saving" })
            : intl.formatMessage({ id: "common.save" })}
        </Button>
      </div>
    </>
  );
}

/** 索引 `MEMORY.md` 由抽取流程维护，这里只读：先说清为什么不能改，再给出全文。 */
export function MemoryEntryIndexPreview({ content }: { content: string }) {
  const { intl } = useQuinIntl();

  return (
    <>
      <Alert>
        <AlertDescription>
          {intl.formatMessage({ id: "settings.memory.editor.indexReadOnly" })}
        </AlertDescription>
      </Alert>
      <pre
        className="max-h-96 overflow-auto rounded-xl bg-surface px-4 py-3 text-ui-sm whitespace-pre-wrap"
        data-testid={TID_SETTINGS_MEMORY_PREVIEW}
      >
        {content}
      </pre>
    </>
  );
}

/** 删除：先确认再删，确认态由容器持有，避免两个地方各记一份。 */
export function MemoryEntryDeleteRow({
  confirming,
  onRequestConfirm,
  onConfirm,
  onCancel,
}: {
  confirming: boolean;
  onRequestConfirm: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { intl } = useQuinIntl();

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {confirming ? (
        <>
          <span className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "settings.memory.editor.deleteConfirm" })}
          </span>
          <Button
            data-testid={TID_SETTINGS_MEMORY_DELETE_CONFIRM}
            size="sm"
            type="button"
            variant="destructive"
            onClick={onConfirm}
          >
            {intl.formatMessage({ id: "common.confirm" })}
          </Button>
          <Button size="sm" type="button" variant="ghost" onClick={onCancel}>
            {intl.formatMessage({ id: "common.cancel" })}
          </Button>
        </>
      ) : (
        <Button
          data-testid={TID_SETTINGS_MEMORY_DELETE}
          size="sm"
          type="button"
          variant="destructive"
          onClick={onRequestConfirm}
        >
          {intl.formatMessage({ id: "common.delete" })}
        </Button>
      )}
    </div>
  );
}

/**
 * 来源会话行（FR-18.M4：「`originSessionId` 可点击跳回原会话」）。
 *
 * 复制按钮**保留**：会话可能已不在当前工作区（或已被清理），那时复制 ID 仍然是用户唯一的抓手。
 * 跳转只在 `decision.kind === "jump"` 时给出；跨工作区时把原因写在行内，
 * 而不是给一个点了没反应（或跳到别处）的按钮。
 */
export function MemoryEntryOriginSessionRow({
  copied,
  decision,
  onCopy,
  onJump,
  sessionId,
}: {
  copied: boolean;
  decision: MemorySessionJumpDecision;
  onCopy: () => void;
  onJump?: (taskId: string) => void;
  sessionId?: string | undefined;
}) {
  const { intl } = useQuinIntl();

  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-2"
      data-testid={TID_SETTINGS_MEMORY_ORIGIN_SESSION}
    >
      <span className="shrink-0 text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "settings.memory.editor.originSession" })}
      </span>
      <code className="min-w-0 truncate rounded-md bg-surface px-2 py-1 text-ui-sm">
        {sessionId}
      </code>
      <Button size="sm" type="button" variant="ghost" onClick={onCopy}>
        {copied
          ? intl.formatMessage({ id: "settings.memory.editor.sessionCopied" })
          : intl.formatMessage({ id: "settings.memory.editor.copySessionId" })}
      </Button>
      {decision.kind === "jump" && onJump ? (
        <Button
          data-testid={TID_SETTINGS_MEMORY_JUMP_SESSION}
          size="sm"
          type="button"
          variant="outline"
          onClick={() => onJump(decision.taskId)}
        >
          {intl.formatMessage({ id: "settings.memory.editor.jumpSession" })}
        </Button>
      ) : null}
      {decision.kind === "other-workspace" ? (
        <span
          className="min-w-0 text-ui-sm text-foreground-subtle"
          data-testid={TID_SETTINGS_MEMORY_JUMP_BLOCKED}
        >
          {intl.formatMessage({ id: "settings.memory.editor.jumpOtherWorkspace" })}
        </span>
      ) : null}
    </div>
  );
}

export function MemoryEntryMergeMenu({
  candidates,
  sourceFileName,
  onMergeInto,
}: {
  /** 「除自己以外」的条目名；由容器给，组件不自己列表。 */
  candidates: readonly { fileName: string }[];
  sourceFileName: string;
  onMergeInto: (targetFileName: string) => Promise<void>;
}) {
  const { intl } = useQuinIntl();
  const confirmDialog = useConfirmDialog();
  const label = intl.formatMessage({ id: "settings.memory.mergeInto" });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          data-testid={TID_SETTINGS_MEMORY_MERGE_INTO}
          size="sm"
          type="button"
          variant="ghost"
        >
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {candidates.map((candidate) => (
          <DropdownMenuItem
            key={candidate.fileName}
            onSelect={() => {
              void (async () => {
                const confirmed = await confirmDialog({
                  confirmLabel: label,
                  description: intl.formatMessage(
                    { id: "settings.memory.mergeConfirm" },
                    { source: sourceFileName, target: candidate.fileName },
                  ),
                  title: label,
                });
                if (!confirmed) return;
                try {
                  await onMergeInto(candidate.fileName);
                } catch (error) {
                  // 失败要说出来：合并失败后两边都还在，但用户需要知道「没合」。
                  logger.warn("[memory] 合并记忆失败", error);
                }
              })();
            }}
          >
            {candidate.fileName}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
