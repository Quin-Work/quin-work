import { useCallback, useMemo, useState } from "react";
import {
  CopyIcon,
  DownloadIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  InfoIcon,
  Link2Icon,
  ListPlusIcon,
  MinusIcon,
  PlusIcon,
  RotateCcwIcon,
  Share2Icon,
  SparklesIcon,
  ZoomInIcon,
} from "lucide-react";
import type { LibraryItem } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { Button } from "@/components/ui/button.js";
import { toast } from "@/components/ui/toast.js";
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
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { writeLibraryClipboardText } from "@/library/libraryClipboard.js";
import { formatLibraryBytes } from "@/library/libraryViewModel.js";
import { LibraryHeader, type LibraryBreadcrumbItem } from "@/library/LibraryHeader.js";
import { LibraryPreviewProvider } from "@/library/preview/LibraryPreviewContext.js";
import { LibraryFileViewer } from "@/library/preview/LibraryFileViewer.js";

/** 缩放范围与步进：与 WorkBuddy 的 - / 100% / + / 重置保持一致。 */
const LIBRARY_PREVIEW_ZOOM_MIN = 50;
const LIBRARY_PREVIEW_ZOOM_MAX = 200;
const LIBRARY_PREVIEW_ZOOM_STEP = 10;

/** 支持「复制 / 导出 Markdown」的扩展名。 */
const MARKDOWN_EXTENSIONS: ReadonlySet<string> = new Set(["md", "markdown", "mdx"]);

/** 把文件名替换为目标扩展名（保留基础名，避免导出成 `a.md.md`）。 */
function replaceFileExtension(name: string, extension: string): string {
  return `${name.replace(/\.[^./\\]+$/u, "")}.${extension}`;
}

/**
 * 预览态容器（Task 11b）：
 * - 顶栏：收起侧栏、可点击面包屑（最后一级为文件名）、一键可视化与操作菜单；
 * - 内容：`LibraryPreviewProvider` + `LibraryFileViewer`，读取与渲染交给查看器；
 * - 菜单动作全部通过注入回调上抛，容器不直接接触服务或事件总线。
 */
export interface LibraryPreviewPaneProps {
  item: LibraryItem;
  /** 完整面包屑链（根 → 文件夹 → 文件名）；中间层级可点击跳转。 */
  breadcrumbs: readonly LibraryBreadcrumbItem[];
  /** 左侧资料库面板的收起状态；顶栏按钮与列表页保持一致。 */
  navCollapsed?: boolean;
  onToggleNav?(): void;
  onOpenExternal(item: LibraryItem): void;
  onCopyLink(item: LibraryItem): void;
  /** 分享：与复制链接共用本地能力，但使用「分享链接已复制」文案。 */
  onShare?(item: LibraryItem): void;
  onAddToTask(item: LibraryItem): void;
  /** 一键可视化：基于当前条目的固定修订创建可视化任务。 */
  onVisualize(item: LibraryItem): void;
  /** Markdown AI 编辑：选区文本 + 指令。 */
  onAiEdit(item: LibraryItem, text: string, instruction: string): void;
  onSaveText(itemId: string, content: string): Promise<void>;
  /** 读取条目稳定文本；用于复制 Markdown。 */
  onReadText?(itemId: string): Promise<string>;
  /** 导出 Markdown 包（md + assets 的 zip）；未提供时退回纯文本导出。 */
  onExportBundle?(itemId: string): Promise<{ dataBase64: string; fileName: string }>;
  /** 粘贴图片：写入当前条目附件并返回 `assets/<name>`。 */
  onWriteAsset?(itemId: string, base64: string, name: string): Promise<string>;
}

export function LibraryPreviewPane({
  item,
  breadcrumbs,
  navCollapsed = false,
  onToggleNav,
  onOpenExternal,
  onCopyLink,
  onShare,
  onAddToTask,
  onVisualize,
  onAiEdit,
  onSaveText,
  onReadText,
  onExportBundle,
  onWriteAsset,
}: LibraryPreviewPaneProps) {
  const { intl } = useQuinIntl();
  // 时间与日期跟随应用语言，不跟随系统区域。
  const formatters = useLocaleFormatters();
  const platform = useOptionalPlatform();
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [zoom, setZoom] = useState(100);

  const isMarkdown = MARKDOWN_EXTENSIONS.has(item.ext.toLowerCase());
  const canExportPdf = isMarkdown && Boolean(platform?.printPageToPdf && platform?.saveFile);
  const canExportMarkdown =
    isMarkdown && Boolean(platform?.saveFile && (onExportBundle || onReadText));
  const canCopyMarkdown = isMarkdown && Boolean(onReadText);

  /** 把当前条目 id 绑定到写入回调，供预览上下文直接使用。 */
  const writeAsset = useMemo(
    () =>
      onWriteAsset
        ? (base64: string, name: string) => onWriteAsset(item.id, base64, name)
        : undefined,
    [item.id, onWriteAsset],
  );

  /** 把当前条目绑定到 AI 编辑回调，供预览上下文直接使用。 */
  const aiEdit = useCallback(
    (text: string, instruction: string) => onAiEdit(item, text, instruction),
    [item, onAiEdit],
  );

  /** 保存成功后才更新顶栏状态；失败异常交由调用方（Task 12 编辑器）处理。 */
  const saveText = useCallback(
    async (content: string) => {
      await onSaveText(item.id, content);
      setSavedAt(new Date());
    },
    [item.id, onSaveText],
  );

  const changeZoom = useCallback((delta: number) => {
    setZoom((current) =>
      Math.min(
        LIBRARY_PREVIEW_ZOOM_MAX,
        Math.max(LIBRARY_PREVIEW_ZOOM_MIN, current + delta),
      ),
    );
  }, []);

  /** 复制 Markdown：读取稳定文本写入系统剪贴板。 */
  const copyMarkdown = useCallback(async () => {
    if (!onReadText) return;
    try {
      const text = await onReadText(item.id);
      const ok = await writeLibraryClipboardText(text);
      toast(intl.formatMessage({ id: ok ? "library.preview.copiedMarkdown" : "library.code.copyFailed" }));
    } catch {
      toast(intl.formatMessage({ id: "library.code.copyFailed" }));
    }
  }, [intl, item.id, onReadText]);

  /**
   * 导出 Markdown 包：优先把 `.md` 与 `assets/` 一起打成 zip（与 WorkBuddy 一致），
   * 宿主未提供打包能力时退回纯 `.md` 文本。
   */
  const exportMarkdown = useCallback(async () => {
    const saveFile = platform?.saveFile;
    if (!saveFile || (!onExportBundle && !onReadText)) {
      toast(intl.formatMessage({ id: "library.preview.exportUnavailable" }));
      return;
    }
    try {
      let data: ArrayBuffer;
      let suggestedName: string;
      if (onExportBundle) {
        const bundle = await onExportBundle(item.id);
        const binary = atob(bundle.dataBase64);
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index += 1) {
          bytes[index] = binary.charCodeAt(index);
        }
        data = bytes.buffer;
        suggestedName = bundle.fileName;
      } else {
        const text = await onReadText?.(item.id);
        if (text === undefined) throw new Error("read_failed");
        data = new TextEncoder().encode(text).buffer as ArrayBuffer;
        suggestedName = replaceFileExtension(item.name, "md");
      }
      const saved = await saveFile({ data, suggestedName });
      if (saved.canceled) return;
      if (!saved.success || !saved.path) {
        throw new Error(saved.error ?? "save_failed");
      }
      toast(
        intl.formatMessage(
          { id: "library.preview.exportMarkdownSuccess" },
          { path: saved.path },
        ),
      );
    } catch {
      toast(intl.formatMessage({ id: "library.preview.exportFailed" }));
    }
  }, [intl, item.id, item.name, onExportBundle, onReadText, platform]);

  /**
   * 导出 PDF：把当前 Markdown 渲染内容克隆到打印专用节点，
   * 交给 Chromium 的 print 媒体版面输出为 PDF（矢量文本），再走另存为对话框。
   */
  const exportPdf = useCallback(async () => {
    const printPageToPdf = platform?.printPageToPdf;
    const saveFile = platform?.saveFile;
    const source = document.querySelector<HTMLElement>(
      ".library-preview-content .library-markdown",
    );
    if (!printPageToPdf || !saveFile || !source) {
      toast(intl.formatMessage({ id: "library.preview.exportUnavailable" }));
      return;
    }
    const host = document.createElement("div");
    host.className = "library-print-host";
    const clone = source.cloneNode(true) as HTMLElement;
    clone
      .querySelectorAll(".library-markdown-block-gutter, .library-markdown-outline")
      .forEach((node) => node.remove());
    host.appendChild(clone);
    document.body.appendChild(host);
    try {
      const printResult = await printPageToPdf();
      if (!printResult.success || !printResult.data) {
        throw new Error(printResult.error ?? "print_failed");
      }
      const saved = await saveFile({
        data: printResult.data,
        suggestedName: replaceFileExtension(item.name, "pdf"),
      });
      if (saved.canceled) return;
      if (!saved.success || !saved.path) {
        throw new Error(saved.error ?? "save_failed");
      }
      toast(
        intl.formatMessage(
          { id: "library.preview.exportPdfSuccess" },
          { path: saved.path },
        ),
      );
    } catch {
      toast(intl.formatMessage({ id: "library.preview.exportFailed" }));
    } finally {
      host.remove();
    }
  }, [intl, item.name, platform]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <LibraryHeader
        crumbs={breadcrumbs}
        navCollapsed={navCollapsed}
        onToggleNav={onToggleNav ?? (() => undefined)}
      >
        {savedAt ? (
          <span className="shrink-0 text-ui-xs text-foreground-subtlest">
            {intl.formatMessage(
              { id: "library.autosavedAt" },
              { time: formatters.time(savedAt, { hour: "2-digit", minute: "2-digit" }) },
            )}
          </span>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "library.preview.visualize" })}
          title={intl.formatMessage({ id: "library.preview.visualize" })}
          onClick={() => onVisualize(item)}
        >
          <SparklesIcon className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "library.menu.share" })}
          title={intl.formatMessage({ id: "library.menu.share" })}
          onClick={() => (onShare ?? onCopyLink)(item)}
        >
          <Share2Icon className="size-4" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={intl.formatMessage({ id: "library.entryMenu" })}
            >
              <EllipsisIcon className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuItem onSelect={() => onAddToTask(item)}>
              <ListPlusIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.addToTask" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onOpenExternal(item)}>
              <ExternalLinkIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.preview.openExternal" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onCopyLink(item)}>
              <Link2Icon className="size-3.5" />
              {intl.formatMessage({ id: "library.preview.copyLink" })}
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <DownloadIcon className="size-3.5" />
                {intl.formatMessage({ id: "library.preview.export" })}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem disabled={!canExportPdf} onSelect={() => void exportPdf()}>
                  {intl.formatMessage({ id: "library.preview.exportPdf" })}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={!canExportMarkdown}
                  onSelect={() => void exportMarkdown()}
                >
                  {intl.formatMessage({ id: "library.preview.exportMarkdown" })}
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={!canCopyMarkdown} onSelect={() => void copyMarkdown()}>
              <CopyIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.preview.copyMarkdown" })}
            </DropdownMenuItem>
            <div
              className="flex items-center justify-between gap-2 px-2 py-1.5 text-ui-base"
              onPointerDown={(event) => event.stopPropagation()}
            >
              <span className="flex items-center gap-1.5 text-foreground-subtle">
                <ZoomInIcon className="size-3.5" />
                {intl.formatMessage({ id: "library.preview.zoom" })}
              </span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={intl.formatMessage({ id: "library.preview.zoomOut" })}
                  disabled={zoom <= LIBRARY_PREVIEW_ZOOM_MIN}
                  className="grid size-5 place-items-center rounded text-foreground-subtle hover:bg-surface-hover hover:text-foreground disabled:opacity-40"
                  onClick={() => changeZoom(-LIBRARY_PREVIEW_ZOOM_STEP)}
                >
                  <MinusIcon className="size-3" />
                </button>
                <span className="w-10 text-center tabular-nums text-ui-sm text-foreground">
                  {zoom}%
                </span>
                <button
                  type="button"
                  aria-label={intl.formatMessage({ id: "library.preview.zoomIn" })}
                  disabled={zoom >= LIBRARY_PREVIEW_ZOOM_MAX}
                  className="grid size-5 place-items-center rounded text-foreground-subtle hover:bg-surface-hover hover:text-foreground disabled:opacity-40"
                  onClick={() => changeZoom(LIBRARY_PREVIEW_ZOOM_STEP)}
                >
                  <PlusIcon className="size-3" />
                </button>
                <button
                  type="button"
                  aria-label={intl.formatMessage({ id: "library.preview.zoomReset" })}
                  title={intl.formatMessage({ id: "library.preview.zoomReset" })}
                  className="grid size-5 place-items-center rounded text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
                  onClick={() => setZoom(100)}
                >
                  <RotateCcwIcon className="size-3" />
                </button>
              </span>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setInfoOpen(true)}>
              <InfoIcon className="size-3.5" />
              {intl.formatMessage({ id: "library.preview.docInfo" })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </LibraryHeader>
      <div
        className="library-preview-content min-h-0 flex-1 overflow-hidden"
        style={{ zoom: zoom / 100 }}
      >
        <LibraryPreviewProvider
          item={item}
          saveText={saveText}
          copyLink={() => onCopyLink(item)}
          toast={(message) => toast(message)}
          aiEdit={aiEdit}
          {...(writeAsset ? { writeAsset } : {})}
        >
          <LibraryFileViewer />
        </LibraryPreviewProvider>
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
              <dd>{formatters.preciseDateTime(item.updatedAt)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-subtle">
                {intl.formatMessage({ id: "library.info.created" })}
              </dt>
              <dd>{formatters.preciseDateTime(item.createdAt)}</dd>
            </div>
          </dl>
        </DialogContent>
      </Dialog>
    </div>
  );
}
