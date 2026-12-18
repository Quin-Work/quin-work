import { useRef, type ReactNode } from "react";
import {
  FilePlusIcon,
  FolderInputIcon,
  FolderPlusIcon,
  Link2Icon,
  ListPlusIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Share2Icon,
  TableIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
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
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import type {
  LibraryEntryMenuAction,
  LibraryFolderOption,
} from "@/library/LibraryEntryContextMenu.js";
import { cn } from "@/components/lib/utils.js";

/** 左栏导航行：统一高度、圆角与选中态，图标与文字间距对齐左侧主导航。 */
export function NavRow({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-ui-base transition-colors",
        active
          ? "bg-selected font-medium text-foreground"
          : "text-foreground-subtle hover:bg-surface-hover hover:text-foreground",
      )}
      onClick={onClick}
    >
      {icon}
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

/** 行尾「…」菜单：主点击区域之外的唯一操作入口，替代旧的右键菜单。 */
export function EntryActionsMenu({
  entryKind,
  folderOptions,
  onAction,
}: {
  entryKind: "item" | "folder";
  folderOptions: readonly LibraryFolderOption[];
  onAction(action: LibraryEntryMenuAction, targetFolderId?: string): void;
}) {
  const { intl } = useQuinIntl();
  // 重命名要等菜单真正卸载后再执行：菜单退场动画期间 Radix FocusScope 仍挂着，
  // 结束后还会把焦点还给触发按钮；若提前挂载输入框，会被 blur 提交冲掉。
  const pendingRenameRef = useRef<(() => void) | null>(null);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={intl.formatMessage({ id: "library.entryMenu" })}
          className="grid size-6 shrink-0 place-items-center rounded text-foreground-subtle opacity-0 hover:bg-surface-hover hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring group-hover:opacity-100 data-[state=open]:opacity-100"
        >
          <MoreHorizontalIcon className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          const runRename = pendingRenameRef.current;
          pendingRenameRef.current = null;
          if (!runRename) return;
          // 不让焦点回到触发按钮，改由刚挂载的内联重命名输入框接管。
          event.preventDefault();
          runRename();
        }}
      >
        <DropdownMenuItem onSelect={() => onAction("addToTask")}>
          <ListPlusIcon />
          {intl.formatMessage({ id: "library.addToTask" })}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            pendingRenameRef.current = () => onAction("rename");
          }}
        >
          <PencilIcon />
          {intl.formatMessage({ id: "library.menu.rename" })}
        </DropdownMenuItem>
        {entryKind === "folder" ? (
          <DropdownMenuItem onSelect={() => onAction("newSubfolder")}>
            <FolderPlusIcon />
            {intl.formatMessage({ id: "library.menu.newSubfolder" })}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={() => onAction("share")}>
          <Share2Icon />
          {intl.formatMessage({ id: "library.menu.share" })}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onAction("copyLink")}>
          <Link2Icon />
          {intl.formatMessage({ id: "library.preview.copyLink" })}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <FolderInputIcon />
            {intl.formatMessage({ id: "library.menu.moveTo" })}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
            {folderOptions.map((folder) => (
              <DropdownMenuItem
                key={folder.id}
                // 按目录层级缩进，避免多级文件夹在子菜单里被拍平成同一层。
                style={{ paddingInlineStart: `${8 + folder.depth * 12}px` }}
                onSelect={() => onAction("move", folder.id)}
              >
                {folder.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onAction("delete")}>
          <Trash2Icon />
          {intl.formatMessage({ id: "library.menu.delete" })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** 左栏「+」菜单的文案与图标（「我的资料」可执行，团队空间全部禁用）。 */
export function CreateMenu({
  ariaLabel,
  disabled = false,
  revealOnHover = false,
  rootAvailable,
  rootFolderId,
  onCreateDoc,
  onCreateCsv,
  onCreateFolder,
  onUploadFiles,
  onUploadFolder,
  onAddLink,
}: {
  ariaLabel: string;
  disabled?: boolean;
  /** 文件夹行尾的加号与「…」一致：仅在行 hover / 聚焦时显示。 */
  revealOnHover?: boolean;
  rootAvailable: boolean;
  rootFolderId: string | null;
  onCreateDoc?(): void;
  onCreateCsv?(): void;
  onCreateFolder?(parentId: string): void;
  onUploadFiles?(): void;
  onUploadFolder?(): void;
  onAddLink?(): void;
}) {
  const { intl } = useQuinIntl();
  const labels = {
    doc: intl.formatMessage({ id: "library.create.doc" }),
    csv: intl.formatMessage({ id: "library.create.csv" }),
    folder: intl.formatMessage({ id: "library.newFolder" }),
    upload: intl.formatMessage({ id: "library.uploadAndImport" }),
    files: intl.formatMessage({ id: "library.upload.files" }),
    folderUpload: intl.formatMessage({ id: "library.upload.folder" }),
    link: intl.formatMessage({ id: "library.addLink" }),
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          className={cn(
            "grid size-5 place-items-center rounded text-foreground-subtle hover:bg-surface-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
            revealOnHover &&
              "opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100",
          )}
        >
          <PlusIcon className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled={disabled || !rootAvailable} onSelect={() => onCreateDoc?.()}>
          <FilePlusIcon />
          {labels.doc}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={disabled || !rootAvailable} onSelect={() => onCreateCsv?.()}>
          <TableIcon />
          {labels.csv}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={disabled || !rootFolderId}
          onSelect={() => {
            if (rootFolderId) onCreateFolder?.(rootFolderId);
          }}
        >
          <FolderPlusIcon />
          {labels.folder}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {disabled ? (
          <DropdownMenuItem disabled>
            <UploadIcon />
            {labels.upload}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <UploadIcon />
              {labels.upload}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onSelect={() => onUploadFiles?.()}>{labels.files}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onUploadFolder?.()}>
                {labels.folderUpload}
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        <DropdownMenuItem disabled={disabled || !rootAvailable} onSelect={() => onAddLink?.()}>
          <Link2Icon />
          {labels.link}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
