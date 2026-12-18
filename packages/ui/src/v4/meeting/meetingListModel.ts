import type { MeetingGroup, MeetingListEntry } from "@quin/shared";

/**
 * 会议列表的筛选与分组（左侧栏）。
 *
 * 筛选 = 归档范围（未归档 / 全部 / 已归档，与 huiyi 一致）；
 * 分组 = 用户自建分组 + 「未分组」兜底。空分组也保留在列表里（新建后即可往里放会议）。
 */
export type MeetingListFilter = "unarchived" | "all" | "archived";

export const MEETING_LIST_FILTERS = ["unarchived", "all", "archived"] as const;

export function filterMeetingEntries(
  entries: readonly MeetingListEntry[],
  filter: MeetingListFilter,
): MeetingListEntry[] {
  if (filter === "archived") return entries.filter((entry) => entry.meeting.archived === true);
  if (filter === "unarchived") return entries.filter((entry) => entry.meeting.archived !== true);
  return [...entries];
}

export interface MeetingGroupSection {
  /** `__ungrouped__` 或分组 id。 */
  key: string;
  groupId: string | null;
  /** 分组名；未分组为 undefined，由界面按 i18n 显示。 */
  name?: string;
  entries: MeetingListEntry[];
}

export const MEETING_UNGROUPED_KEY = "__ungrouped__";

export function groupMeetingEntries(
  entries: readonly MeetingListEntry[],
  groups: readonly MeetingGroup[],
): MeetingGroupSection[] {
  const knownGroupIds = new Set(groups.map((group) => group.id));
  const buckets = new Map<string, MeetingListEntry[]>();
  const ungrouped: MeetingListEntry[] = [];
  for (const entry of entries) {
    const groupId = entry.meeting.groupId;
    if (groupId && knownGroupIds.has(groupId)) {
      const bucket = buckets.get(groupId) ?? [];
      bucket.push(entry);
      buckets.set(groupId, bucket);
    } else {
      ungrouped.push(entry);
    }
  }
  const sections: MeetingGroupSection[] = groups.map((group) => ({
    key: group.id,
    groupId: group.id,
    name: group.name,
    entries: buckets.get(group.id) ?? [],
  }));
  sections.push({ key: MEETING_UNGROUPED_KEY, groupId: null, entries: ungrouped });
  return sections;
}
