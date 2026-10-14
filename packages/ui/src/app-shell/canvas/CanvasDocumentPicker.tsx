import { useState } from "react";
import {
  ChevronDownIcon,
  FolderOpenIcon,
  PenLineIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import type { CanvasDocumentsState } from "@/app-shell/canvas/useCanvasDocuments.js";
import { resolveCanvasEntryLabel } from "@/app-shell/canvas/canvasNaming.js";

/**
 * 画布切换条（PRD-Quin-Work.md FR-20.3）——**行模式逐字对齐 Quickdraw 官方**
 * （apps/app 的文档切换：[📁 列表][+ 新建][名称 pill ▾]，列表行 = 圆点 + 名称 + 删除 ×）。
 *
 * 刻意的选择：
 * - **名称 pill 点开下拉、双击进入就地重命名**（官方 m3 的 pill 编辑形态）；
 * - **删除 × 藏在行尾**：当前画布的 × 常显（红），其余画布的 × 悬停才出现——误触代价不同；
 * - **重命名是"就地两态"**：Electron 渲染层里 `prompt`/`confirm` 不可用，弹窗会遮住正在看的画布；
 * - **服务不可用时整条不渲染**：显示空列表会被当成"画布全没了"（Web / 远端）。
 */

export interface CanvasDocumentPickerProps {
  readonly documents: CanvasDocumentsState;
  readonly activeCanvasId: string;
  /**
   * `row`（默认）是官方样式的浮动胶囊簇；`inline` 嵌进行内（丢掉自己的分隔线与内边距）。
   */
  readonly layout?: "row" | "inline";
  readonly onSelect: (canvasId: string) => void;
}

export function CanvasDocumentPicker({
  activeCanvasId,
  documents,
  layout = "row",
  onSelect,
}: CanvasDocumentPickerProps) {
  const { intl } = useQuinIntl();
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [listOpen, setListOpen] = useState(false);

  if (!documents.available) return null;
  const active = documents.documents.find((entry) => entry.id === activeCanvasId);
  const activeName =
    active === undefined
      ? intl.formatMessage({ id: "canvas.documents.current" })
      : resolveCanvasEntryLabel(active);

  const commitRename = (): void => {
    void documents.rename(activeCanvasId, draftName).then((renamed) => {
      if (renamed !== null) setRenaming(false);
    });
  };

  const renameInput = (
    <Input
      autoFocus
      className="h-7 w-44 rounded-full"
      data-canvas-document-rename-input="true"
      maxLength={120}
      value={draftName}
      onChange={(event) => setDraftName(event.target.value)}
      onBlur={() => setRenaming(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setRenaming(false);
          return;
        }
        if (event.key !== "Enter") return;
        event.preventDefault();
        commitRename();
      }}
    />
  );

  // 行模式：官方样式胶囊簇 [📁][+][名称 ▾]。
  if (layout !== "inline") {
    return (
      <div
        className="flex items-center gap-1 rounded-full border border-border bg-surface-raised p-1 shadow-lg"
        data-canvas-documents="true"
      >
        <Button
          aria-label={intl.formatMessage({ id: "canvas.documents.pick" })}
          data-canvas-document-select="true"
          disabled={documents.busy}
          size="icon-sm"
          title={intl.formatMessage({ id: "canvas.documents.pick" })}
          type="button"
          variant="ghost"
          onClick={() => setListOpen((open) => !open)}
        >
          <FolderOpenIcon aria-hidden="true" className="size-4" />
        </Button>
        <Button
          aria-label={intl.formatMessage({ id: "canvas.documents.create" })}
          data-canvas-document-create="true"
          disabled={documents.busy}
          size="icon-sm"
          title={intl.formatMessage({ id: "canvas.documents.create" })}
          type="button"
          variant="ghost"
          onClick={() => {
            void documents.create().then((created) => {
              if (created !== null) onSelect(created.id);
            });
          }}
        >
          <PlusIcon aria-hidden="true" className="size-4" />
        </Button>
        {renaming ? (
          renameInput
        ) : (
          <Popover onOpenChange={setListOpen} open={listOpen}>
            <PopoverTrigger asChild>
              <button
                className="flex h-7 items-center gap-1 rounded-full bg-surface px-3 text-ui-sm font-medium text-foreground hover:bg-surface-pressed"
                data-canvas-document-select="true"
                title={activeName}
                type="button"
                onDoubleClick={() => {
                  setDraftName(activeName);
                  setRenaming(true);
                }}
              >
                <span className="max-w-40 truncate">{activeName}</span>
                <ChevronDownIcon aria-hidden="true" className="size-3 text-foreground-subtle" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="center" className="w-64 p-1.5">
              {documents.documents.map((entry) => {
                const entryLabel = resolveCanvasEntryLabel(entry);
                const isActive = entry.id === activeCanvasId;
                return (
                  <div
                    className={cn(
                      "group flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface",
                      isActive && "bg-surface",
                    )}
                    key={entry.id}
                    onClick={() => {
                      onSelect(entry.id);
                      setListOpen(false);
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        isActive ? "bg-brand" : "bg-transparent",
                      )}
                    />
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-ui-sm",
                        isActive ? "font-medium text-foreground" : "text-foreground-subtle",
                      )}
                    >
                      {entryLabel}
                    </span>
                    <button
                      aria-label={intl.formatMessage({ id: "canvas.documents.delete" })}
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded text-destructive hover:bg-destructive/10",
                        isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                      )}
                      title={intl.formatMessage({ id: "canvas.documents.delete" })}
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void documents.remove(entry.id);
                      }}
                    >
                      <XIcon aria-hidden="true" className="size-3.5" />
                    </button>
                  </div>
                );
              })}
              <div className="my-1 h-px bg-border" />
              <button
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-ui-sm text-foreground-subtle hover:bg-surface hover:text-foreground"
                type="button"
                onClick={() => {
                  setDraftName(activeName);
                  setRenaming(true);
                  setListOpen(false);
                }}
              >
                <PenLineIcon aria-hidden="true" className="size-3.5" />
                {intl.formatMessage({ id: "canvas.documents.rename" })}
              </button>
            </PopoverContent>
          </Popover>
        )}
        {documents.error === null ? null : (
          <span className="text-ui-sm text-destructive" data-canvas-documents-error="true">
            {documents.error}
          </span>
        )}
      </div>
    );
  }

  // inline 模式（历史布局）：与设置页同一套 Select，供嵌入其它容器使用。
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" data-canvas-documents="true">
      {renaming ? (
        renameInput
      ) : (
        <Select
          onValueChange={(value) => {
            setConfirmDelete(false);
            onSelect(value);
          }}
          value={activeCanvasId}
        >
          <SelectTrigger
            className="h-7 w-44 rounded-md text-ui-sm"
            data-canvas-document-select="true"
            size="sm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {active === undefined ? (
              <SelectItem value={activeCanvasId}>
                {intl.formatMessage({ id: "canvas.documents.current" })}
              </SelectItem>
            ) : null}
            {documents.documents.map((entry) => (
              <SelectItem key={entry.id} value={entry.id}>
                {`${resolveCanvasEntryLabel(entry)} · ${entry.nodeCount}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Button
        aria-label={intl.formatMessage({ id: "canvas.documents.create" })}
        disabled={documents.busy}
        size="icon-sm"
        title={intl.formatMessage({ id: "canvas.documents.create" })}
        type="button"
        variant="ghost"
        data-canvas-document-create="true"
        onClick={() => {
          void documents.create().then((created) => {
            if (created !== null) onSelect(created.id);
          });
        }}
      >
        <PlusIcon aria-hidden="true" className="size-4" />
      </Button>
      {renaming ? (
        <Button
          aria-label={intl.formatMessage({ id: "canvas.documents.cancel" })}
          size="icon-sm"
          type="button"
          variant="ghost"
          onClick={() => setRenaming(false)}
        >
          <XIcon aria-hidden="true" className="size-4" />
        </Button>
      ) : (
        <Button
          aria-label={intl.formatMessage({ id: "canvas.documents.rename" })}
          disabled={documents.busy}
          size="icon-sm"
          title={intl.formatMessage({ id: "canvas.documents.rename" })}
          type="button"
          variant="ghost"
          data-canvas-document-rename="true"
          onClick={() => {
            setDraftName(activeName);
            setRenaming(true);
          }}
        >
          <PenLineIcon aria-hidden="true" className="size-4" />
        </Button>
      )}
      <Button
        aria-label={intl.formatMessage({
          id: confirmDelete ? "canvas.documents.deleteConfirm" : "canvas.documents.delete",
        })}
        data-canvas-document-delete={confirmDelete ? "confirm" : "idle"}
        disabled={documents.busy}
        size="icon-sm"
        title={intl.formatMessage({
          id: confirmDelete ? "canvas.documents.deleteConfirm" : "canvas.documents.delete",
        })}
        type="button"
        variant={confirmDelete ? "destructive" : "ghost"}
        onClick={() => {
          if (!confirmDelete) {
            setConfirmDelete(true);
            return;
          }
          setConfirmDelete(false);
          void documents.remove(activeCanvasId);
        }}
      >
        <Trash2Icon aria-hidden="true" className="size-4" />
      </Button>
      {documents.error === null ? null : (
        <span className="text-ui-sm text-destructive" data-canvas-documents-error="true">
          {documents.error}
        </span>
      )}
    </div>
  );
}
