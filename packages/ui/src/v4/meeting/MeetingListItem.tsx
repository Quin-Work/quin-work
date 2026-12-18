import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  Circle,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { MeetingGroup, MeetingListEntry } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { cn } from "@/components/lib/utils.js";
import { formatMeetingClock } from "./meetingFormat.js";

/**
 * 会议列表项：标题（点击选中并改名）+ 元信息 +「…」菜单。
 *
 * 菜单是受控浮层（透明遮罩收起），不依赖 Popover/Dropdown——桌面端那类浮层点击不稳。
 */
export function MeetingListItem({
  entry,
  groups,
  active,
  live,
  label,
  onSelect,
  onDelete,
  onRename,
  onMoveToGroup,
  onArchive,
  onCreateGroupRequested,
}: {
  entry: MeetingListEntry;
  groups: readonly MeetingGroup[];
  active: boolean;
  live: boolean;
  label: (id: string, values?: Record<string, string>) => string;
  onSelect: (meetingId: string) => void;
  onDelete: (meetingId: string) => void;
  onRename: (meetingId: string, title: string) => void;
  onMoveToGroup: (meetingId: string, groupId: string | null) => void;
  onArchive: (meetingId: string, archived: boolean) => void;
  onCreateGroupRequested: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(entry.meeting.title);

  const startEditing = (): void => {
    // 点标题 = 选中这场会议并进入改名（huiyi 的交互顺序）。
    onSelect(entry.meeting.id);
    setDraft(entry.meeting.title);
    setEditing(true);
    setMenuOpen(false);
  };
  const commitEditing = (): void => {
    const title = draft.trim();
    if (title.length > 0) onRename(entry.meeting.id, title);
    setEditing(false);
  };

  return (
    <li className="relative">
      <div
        className={cn(
          "group flex items-center gap-1 rounded-lg transition-colors",
          active ? "bg-selected" : "hover:bg-hover",
        )}
      >
        <div
          className="min-w-0 flex-1 cursor-pointer px-2 py-1.5"
          onClick={() => {
            if (!editing) onSelect(entry.meeting.id);
          }}
        >
          {editing ? (
            <Input
              size="sm"
              autoFocus
              aria-label={label("meeting.renamePlaceholder")}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onClick={(event) => event.stopPropagation()}
              onBlur={commitEditing}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  commitEditing();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  setEditing(false);
                }
              }}
            />
          ) : (
            <span className="flex w-full min-w-0 items-center gap-1.5">
              {live || entry.meeting.status !== "ended" ? (
                <Circle className="size-2 shrink-0 fill-destructive text-destructive" aria-hidden="true" />
              ) : null}
              <span className="min-w-0 flex-1 truncate text-ui-base text-foreground">
                {entry.meeting.title}
              </span>
            </span>
          )}
          <span className="mt-0.5 flex items-center gap-2 text-ui-xs text-foreground-subtlest">
            <span>
              {new Date(entry.meeting.startedAtMs).toLocaleString([], {
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            {entry.meeting.durationMs > 0 ? (
              <span className="tabular-nums">{formatMeetingClock(entry.meeting.durationMs)}</span>
            ) : null}
            <span>
              {label("meeting.list.segmentCount", { count: String(entry.segmentCount) })}
            </span>
            {entry.hasSummary ? <span>{label("meeting.list.hasSummary")}</span> : null}
            {entry.meeting.archived ? <span>{label("meeting.filter.archived")}</span> : null}
          </span>
        </div>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className={cn(
            "me-1 shrink-0 text-foreground-subtlest transition-colors hover:text-foreground",
            menuOpen && "text-foreground",
          )}
          aria-label={label("meeting.action.more")}
          aria-expanded={menuOpen}
          data-testid="meeting-item-menu-trigger"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </Button>
      </div>

      {menuOpen ? (
        <>
          <div
            className="fixed inset-0 z-40"
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
          />
          <div
            role="menu"
            className="absolute end-1 top-full z-50 mt-1 w-48 rounded-lg border border-popover-border bg-menu p-1 text-ui-sm shadow-md"
          >
            <p className="m-0 px-2 pb-0.5 pt-1 text-ui-sm text-foreground-subtle">
              {label("meeting.action.moveToGroup")}
            </p>
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-start hover:bg-hover"
              onClick={() => {
                onMoveToGroup(entry.meeting.id, null);
                setMenuOpen(false);
              }}
            >
              <span className="flex w-3 justify-center">
                {entry.meeting.groupId == null ? (
                  <Check className="size-3" aria-hidden="true" />
                ) : null}
              </span>
              {label("meeting.groups.ungrouped")}
            </button>
            {groups.map((group) => (
              <button
                key={group.id}
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded px-2 py-1 text-start hover:bg-hover"
                onClick={() => {
                  onMoveToGroup(entry.meeting.id, group.id);
                  setMenuOpen(false);
                }}
              >
                <span className="flex w-3 justify-center">
                  {entry.meeting.groupId === group.id ? (
                    <Check className="size-3" aria-hidden="true" />
                  ) : null}
                </span>
                <span className="truncate">{group.name}</span>
              </button>
            ))}
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-start text-foreground-subtle hover:bg-hover"
              onClick={() => {
                setMenuOpen(false);
                onCreateGroupRequested();
              }}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {label("meeting.groups.create")}
            </button>
            <div className="my-1 h-px bg-border" />
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-start hover:bg-hover"
              onClick={startEditing}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              {label("meeting.action.rename")}
            </button>
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-start hover:bg-hover"
              onClick={() => {
                onArchive(entry.meeting.id, entry.meeting.archived !== true);
                setMenuOpen(false);
              }}
            >
              {entry.meeting.archived ? (
                <ArchiveRestore className="size-3.5" aria-hidden="true" />
              ) : (
                <Archive className="size-3.5" aria-hidden="true" />
              )}
              {entry.meeting.archived
                ? label("meeting.action.unarchive")
                : label("meeting.action.archive")}
            </button>
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-start text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => {
                onDelete(entry.meeting.id);
                setMenuOpen(false);
              }}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              {label("meeting.delete")}
            </button>
          </div>
        </>
      ) : null}
    </li>
  );
}
