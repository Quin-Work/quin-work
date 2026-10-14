import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ClipboardIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  GlobeIcon,
  InfoIcon,
  Link2Icon,
  ListPlus,
} from "lucide-react";
import type { LibraryItem } from "@quin/services";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { toast } from "@/components/ui/toast.js";
import { dispatchLibraryAddToTask } from "@/library/libraryTaskBridge.js";
import { LibraryMarkdownEditor } from "@/library/LibraryMarkdownEditor.js";
import type { LibraryAssetBridge } from "@/library/LibraryTiptapImage.js";
import { formatLibraryBytes, resolveLibraryPreviewKind } from "@/library/libraryPresentation.js";

/**
 * 资料库条目视图（对齐 WorkBuddy）：
 * - 顶部：栏收起插槽 + 面包屑「我的资料 / 条目名」，**⋯ 菜单贴最右侧**；
 * - Markdown 条目为**常驻所见即所得编辑器**（Notion-like，边看边改，自动保存）；
 * - 纯文本只读、HTML 沙箱渲染、PDF/DOCX/PPTX 交文档预览器。
 */

export interface LibraryPreviewPaneProps {
  item: LibraryItem;
  /** 最前导插槽（主视图注入侧栏收起/展开按钮）。 */
  leadingSlot?: ReactNode;
  loadText: (itemId: string) => Promise<string>;
  onOpenExternal: (item: LibraryItem) => void;
  /** 自动保存（Markdown 条目的所见即所得编辑）。 */
  onSaveText: (itemId: string, content: string) => Promise<void>;
  /** 复制外部可访问地址（file:// 原件 URI）。 */
  onCopyLink: (item: LibraryItem) => void;
  /** 用系统浏览器打开 http/https 地址。 */
  onOpenInBrowser: (url: string) => void;
  /** 图片资产桥（粘贴图片落盘 / 重新打开时解析显示）。 */
  assetBridge?: LibraryAssetBridge;
}

const AUTOSAVE_DEBOUNCE_MS = 800;

export function LibraryPreviewPane({
  item,
  leadingSlot,
  loadText,
  onOpenExternal,
  onSaveText,
  onCopyLink,
  onOpenInBrowser,
  assetBridge,
}: LibraryPreviewPaneProps) {
  const { intl } = useQuinIntl();
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [autoSavedAt, setAutoSavedAt] = useState<Date | null>(null);
  const kind = resolveLibraryPreviewKind(item.ext);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setText("");
    setLoaded(false);
    setFailed(false);
    void loadText(item.id)
      .then((loadedText) => {
        if (cancelled) return;
        setText(loadedText);
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [item, loadText]);

  const flushSave = useCallback(
    async (content: string) => {
      try {
        await onSaveText(item.id, content);
        pendingSaveRef.current = null;
        setAutoSavedAt(new Date());
      } catch {
        toast(intl.formatMessage({ id: "library.saveFailed" }));
      }
    },
    [intl, item.id, onSaveText],
  );

  /** 所见即所得编辑：变更防抖后自动保存（WorkBuddy 无感保存）。 */
  const handleEditorChange = useCallback(
    (markdown: string) => {
      pendingSaveRef.current = markdown;
      setAutoSavedAt(null);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        const pending = pendingSaveRef.current;
        if (pending !== null) void flushSave(pending);
      }, AUTOSAVE_DEBOUNCE_MS);
    },
    [flushSave],
  );

  /** 离开条目时把未落盘的编辑立刻保存，避免丢改动。 */
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      const pending = pendingSaveRef.current;
      if (pending !== null) void flushSave(pending);
    };
  }, [flushSave]);

  const copyToClipboard = async (value: string, okMessageId: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
      toast(intl.formatMessage({ id: okMessageId }));
    } catch {
      toast(intl.formatMessage({ id: "chat.error.copyFailed" }, { error: "clipboard" }));
    }
  };

  const handleAddToTask = (): void => {
    dispatchLibraryAddToTask({ entryId: item.id, kind: "item", name: item.name });
    toast(intl.formatMessage({ id: "library.addToTask.started" }));
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2 px-5 py-3">
        {leadingSlot}
        <span className="min-w-0 truncate text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "library.rootName" })} / {item.name}
        </span>
        {autoSavedAt ? (
          <span className="shrink-0 text-ui-xs text-foreground-subtlest">
            {intl.formatMessage(
              { id: "library.autosavedAt" },
              { time: autoSavedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
            )}
          </span>
        ) : null}
        <div className="ms-auto flex shrink-0 items-center gap-1">
          {kind === "external" ? (
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenExternal(item)}>
              <ExternalLinkIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.preview.openExternal" })}
            </Button>
          ) : null}
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={intl.formatMessage({ id: "library.entryMenu" })}
              className="inline-grid size-7 place-items-center rounded-md text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
            >
              <EllipsisIcon className="size-4" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem className="gap-2" onSelect={handleAddToTask}>
                <ListPlus className="size-3.5" />
                {intl.formatMessage({ id: "library.addToTask" })}
              </DropdownMenuItem>
              {item.ext === "html" || item.ext === "htm" ? (
                <DropdownMenuItem
                  className="gap-2"
                  onSelect={() => {
                    const match = text.match(/https?:\/\/\S+/u);
                    if (match?.[0]) onOpenInBrowser(match[0]);
                  }}
                >
                  <GlobeIcon className="size-3.5" />
                  {intl.formatMessage({ id: "library.preview.openInBrowser" })}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem
                className="gap-2"
                onSelect={() => {
                  void copyToClipboard(`file://${item.originalPath}`, "library.copiedLink");
                }}
              >
                <Link2Icon className="size-3.5" />
                {intl.formatMessage({ id: "library.preview.copyLink" })}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="gap-2"
                onSelect={() => {
                  void copyToClipboard(text, "library.preview.copiedMarkdown");
                }}
              >
                <ClipboardIcon className="size-3.5" />
                {intl.formatMessage({ id: "library.preview.copyMarkdown" })}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="gap-2" onSelect={() => setInfoOpen(true)}>
                <InfoIcon className="size-3.5" />
                {intl.formatMessage({ id: "library.preview.docInfo" })}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden px-5 pb-5">
        {failed ? (
          <p className="text-ui-sm text-destructive">
            {intl.formatMessage({ id: "library.preview.loadFailed" })}
          </p>
        ) : !loaded ? null : kind === "markdown" ? (
          <div className="h-full overflow-hidden rounded-lg border border-border bg-surface px-6 py-5">
            <LibraryMarkdownEditor
              initialMarkdown={text}
              onChange={handleEditorChange}
              {...(assetBridge ? { assetBridge } : {})}
            />
          </div>
        ) : kind === "html" ? (
          <iframe
            title={item.name}
            sandbox=""
            srcDoc={text}
            className="h-full w-full rounded-lg border border-border bg-white"
          />
        ) : kind === "text" ? (
          <pre className="mx-auto h-full w-full max-w-2xl overflow-auto rounded-lg border border-border bg-surface px-6 py-5 text-ui-base whitespace-pre-wrap">
            {text}
          </pre>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border px-6">
            <p className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "library.preview.externalHint" })}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenExternal(item)}>
              <ExternalLinkIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.preview.openExternal" })}
            </Button>
          </div>
        )}
      </div>

      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <DialogContent className="w-[min(24rem,90vw)] max-w-none">
          <DialogHeader>
            <DialogTitle className="truncate pr-6">{item.name}</DialogTitle>
            <DialogDescription>
              {intl.formatMessage({ id: "library.preview.docInfo" })}
            </DialogDescription>
          </DialogHeader>
          <dl className="space-y-2 text-ui-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-subtle">
                {intl.formatMessage({ id: "library.info.type" })}
              </dt>
              <dd>{item.ext.toUpperCase()}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-subtle">
                {intl.formatMessage({ id: "library.info.size" })}
              </dt>
              <dd>{formatLibraryBytes(item.size)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-subtle">
                {intl.formatMessage({ id: "library.info.updated" })}
              </dt>
              <dd>{new Date(item.updatedAt).toLocaleString()}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-subtle">
                {intl.formatMessage({ id: "library.info.created" })}
              </dt>
              <dd>{new Date(item.createdAt).toLocaleString()}</dd>
            </div>
          </dl>
        </DialogContent>
      </Dialog>
    </div>
  );
}
