import { useState } from "react";
import { Folder, Mic, Plus, Square } from "lucide-react";
import type { MeetingGroup, MeetingListEntry } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Input } from "@/components/ui/input.js";
import { cn } from "@/components/lib/utils.js";
import { MeetingListItem } from "./MeetingListItem.js";
import {
  filterMeetingEntries,
  groupMeetingEntries,
  MEETING_LIST_FILTERS,
  type MeetingListFilter,
} from "./meetingListModel.js";

/**
 * 会议助手左列表（对齐 huiyi）：开始收听、搜索、归档范围过滤、分组（含「未分组」）、
 * 每项「…」菜单（移动到分组 / 新建分组 / 重命名 / 归档 / 删除）。
 *
 * 列表项本身在 `MeetingListItem`（自己管理改名与菜单状态）；这里只负责分组与新建分组。
 */
export function MeetingListView({
  label,
  entries,
  groups,
  selectedId,
  query,
  onQueryChange,
  onSelect,
  onDelete,
  liveMeetingId,
  listError,
  startDisabled,
  onStart,
  listening,
  onStop,
  filter,
  onFilterChange,
  engineReady,
  onRename,
  onCreateGroup,
  onMoveToGroup,
  onArchive,
}: {
  label: (id: string, values?: Record<string, string>) => string;
  entries: readonly MeetingListEntry[];
  groups: readonly MeetingGroup[];
  selectedId: string | null;
  query: string;
  onQueryChange: (value: string) => void;
  onSelect: (meetingId: string) => void;
  onDelete: (meetingId: string) => void;
  liveMeetingId: string | null;
  listError: string | null;
  startDisabled: boolean;
  onStart: () => void;
  /** 正在收听（录制/暂停中）：主按钮变红「收听中」，点击结束。 */
  listening: boolean;
  onStop: () => void;
  filter: MeetingListFilter;
  onFilterChange: (filter: MeetingListFilter) => void;
  engineReady: boolean | null;
  onRename: (meetingId: string, title: string) => void;
  onCreateGroup: (name: string) => void;
  onMoveToGroup: (meetingId: string, groupId: string | null) => void;
  onArchive: (meetingId: string, archived: boolean) => void;
}) {
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupDraft, setGroupDraft] = useState("");

  const sections = groupMeetingEntries(filterMeetingEntries(entries, filter), groups);
  const totalVisible = sections.reduce((sum, section) => sum + section.entries.length, 0);

  const createGroup = (): void => {
    const name = groupDraft.trim();
    if (name.length === 0) return;
    onCreateGroup(name);
    setGroupDraft("");
    setCreatingGroup(false);
  };

  return (
    <aside className="flex w-72 shrink-0 flex-col border-e border-border bg-workspace-surface">
      <div className="shrink-0 px-4 pt-4 pb-3">
        <h1 className="text-ui-lg font-semibold text-foreground">{label("meeting.title")}</h1>
        <p className="mt-1 text-ui-sm text-foreground-subtle">{label("meeting.description")}</p>
      </div>
      <div className="flex flex-col gap-2 px-3 pb-3">
        <Button
          type="button"
          variant="default"
          size="lg"
          className={cn(
            "w-full rounded-lg border-transparent",
            listening
              ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
              : "bg-success text-success-foreground hover:bg-success/80",
          )}
          disabled={listening ? false : startDisabled}
          onClick={listening ? onStop : onStart}
          data-testid="meeting-start"
          data-listening={listening || undefined}
        >
          {listening ? (
            <Square data-icon="inline-start" className="size-4" />
          ) : (
            <Mic data-icon="inline-start" className="size-4" />
          )}
          {listening ? label("meeting.listening") : label("meeting.start")}
        </Button>
        <Input
          size="lg"
          aria-label={label("meeting.search.placeholder")}
          placeholder={label("meeting.search.placeholder")}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        <div
          className="flex h-8 items-center rounded-lg bg-input p-0.5"
          role="tablist"
          aria-label={label("meeting.filter.label")}
        >
          {MEETING_LIST_FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => onFilterChange(value)}
              className={cn(
                "flex h-7 flex-1 items-center justify-center rounded-md px-2 text-ui-sm text-foreground-subtle transition-colors hover:text-foreground",
                filter === value && "bg-selected text-foreground",
              )}
            >
              {label(`meeting.filter.${value}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {listError ? (
          <p className="px-2 py-1 text-ui-sm text-destructive" role="alert">
            {listError}
          </p>
        ) : null}
        <div className="flex items-center justify-between px-2 pb-1 pt-1 text-ui-xs font-medium text-foreground-subtle">
          <span>{label("meeting.groups.title")}</span>
          <button
            type="button"
            aria-label={label("meeting.groups.create")}
            className="rounded p-0.5 hover:bg-hover"
            onClick={() => setCreatingGroup(true)}
          >
            <Plus className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        {totalVisible === 0 && groups.length === 0 ? (
          <p className="px-2 py-4 text-ui-sm text-foreground-subtle">
            {label("meeting.list.empty")}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {sections.map((section) => (
              <section key={section.key}>
                <h3 className="m-0 flex items-center gap-1.5 px-2 py-1 text-ui-xs font-medium text-foreground-subtle">
                  {section.groupId ? <Folder className="size-3.5" aria-hidden="true" /> : null}
                  <span className="truncate">
                    {section.groupId ? section.name : label("meeting.groups.ungrouped")}
                  </span>
                  <span className="text-foreground-subtlest">{section.entries.length}</span>
                </h3>
                {section.entries.length === 0 ? null : (
                  <ul className="m-0 flex list-none flex-col gap-0.5 ps-3">
                    {section.entries.map((entry) => (
                      <MeetingListItem
                        key={entry.meeting.id}
                        entry={entry}
                        groups={groups}
                        active={entry.meeting.id === selectedId}
                        live={entry.meeting.id === liveMeetingId}
                        label={label}
                        onSelect={onSelect}
                        onDelete={onDelete}
                        onRename={onRename}
                        onMoveToGroup={onMoveToGroup}
                        onArchive={onArchive}
                        onCreateGroupRequested={() => setCreatingGroup(true)}
                      />
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={creatingGroup}
        onOpenChange={(open) => {
          setCreatingGroup(open);
          if (!open) setGroupDraft("");
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{label("meeting.groups.create")}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <label className="text-ui-sm text-foreground-subtle" htmlFor="meeting-group-name">
              {label("meeting.groups.namePlaceholder")}
            </label>
            <Input
              id="meeting-group-name"
              size="lg"
              autoFocus
              placeholder={label("meeting.groups.namePlaceholder")}
              value={groupDraft}
              onChange={(event) => setGroupDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  if (groupDraft.trim().length > 0) createGroup();
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCreatingGroup(false);
                setGroupDraft("");
              }}
            >
              {label("common.cancel")}
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={groupDraft.trim().length === 0}
              onClick={createGroup}
            >
              {label("meeting.groups.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="flex h-[49px] shrink-0 items-center gap-2 border-t border-border px-3 text-ui-sm text-foreground-subtle">
        <span
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            engineReady ? "bg-success" : "bg-warning",
          )}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 truncate">
          {engineReady === null
            ? label("meeting.engine.checking")
            : engineReady
              ? label("meeting.engine.ready")
              : label("meeting.engine.missing")}
        </span>
      </div>
    </aside>
  );
}
