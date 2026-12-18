import { useRef, type ReactNode } from "react";
import {
  FolderInputIcon,
  FolderPlusIcon,
  Link2Icon,
  ListPlusIcon,
  PencilIcon,
  Share2Icon,
  Trash2Icon,
} from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu.js";

/**
 * 资料库条目右键菜单（WorkBuddy 对齐）：
 * 添加到任务 / 重命名 / 分享 / 复制链接 / 移动到（子菜单）/ 删除。
 *
 * 组件只负责渲染与动作上抛；具体服务调用由调用方（主视图命令集）编排。
 */
export type LibraryEntryMenuAction =
  | "addToTask"
  | "rename"
  | "newSubfolder"
  | "share"
  | "copyLink"
  | "move"
  | "delete";

export interface LibraryFolderOption {
  readonly id: string;
  readonly label: string;
  readonly depth: number;
}

export interface LibraryEntryContextMenuProps {
  children: ReactNode;
  folderOptions: readonly LibraryFolderOption[];
  /** 文件夹行额外提供「新建子文件夹」；条目行保持原菜单。 */
  entryKind?: "item" | "folder";
  onAction(action: LibraryEntryMenuAction, targetFolderId?: string): void;
}

/** 整个条目（左栏文件 / 列表行）的右键菜单。 */
export function LibraryEntryContextMenu({
  children,
  folderOptions,
  entryKind = "item",
  onAction,
}: LibraryEntryContextMenuProps) {
  const { intl } = useQuinIntl();
  // 与左栏「…」菜单同理：重命名延后到菜单卸载后的 onCloseAutoFocus，
  // 并阻止焦点归还触发元素，否则内联输入框会被立刻 blur 提交。
  const pendingRenameRef = useRef<(() => void) | null>(null);
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent
        onCloseAutoFocus={(event) => {
          const runRename = pendingRenameRef.current;
          pendingRenameRef.current = null;
          if (!runRename) return;
          event.preventDefault();
          runRename();
        }}
      >
        <ContextMenuItem onSelect={() => onAction("addToTask")}>
          <ListPlusIcon />
          {intl.formatMessage({ id: "library.addToTask" })}
        </ContextMenuItem>
        <ContextMenuItem
          onSelect={() => {
            pendingRenameRef.current = () => onAction("rename");
          }}
        >
          <PencilIcon />
          {intl.formatMessage({ id: "library.menu.rename" })}
        </ContextMenuItem>
        {entryKind === "folder" ? (
          <ContextMenuItem onSelect={() => onAction("newSubfolder")}>
            <FolderPlusIcon />
            {intl.formatMessage({ id: "library.menu.newSubfolder" })}
          </ContextMenuItem>
        ) : null}
        <ContextMenuItem onSelect={() => onAction("share")}>
          <Share2Icon />
          {intl.formatMessage({ id: "library.menu.share" })}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => onAction("copyLink")}>
          <Link2Icon />
          {intl.formatMessage({ id: "library.preview.copyLink" })}
        </ContextMenuItem>
        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <FolderInputIcon />
            {intl.formatMessage({ id: "library.menu.moveTo" })}
          </ContextMenuSubTrigger>
          <ContextMenuSubContent className="max-h-72 overflow-y-auto">
            {folderOptions.map((folder) => (
              <ContextMenuItem
                key={folder.id}
                // 按目录层级缩进，避免多级文件夹在子菜单里被拍平成同一层。
                style={{ paddingInlineStart: `${8 + folder.depth * 12}px` }}
                onSelect={() => onAction("move", folder.id)}
              >
                {folder.label}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive" onSelect={() => onAction("delete")}>
          <Trash2Icon />
          {intl.formatMessage({ id: "library.menu.delete" })}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
