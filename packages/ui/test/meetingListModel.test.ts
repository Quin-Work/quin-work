import { describe, expect, it } from "vitest";
import type { MeetingGroup, MeetingListEntry, MeetingRecord } from "@quin/shared";
import {
  filterMeetingEntries,
  groupMeetingEntries,
  MEETING_LIST_FILTERS,
  MEETING_UNGROUPED_KEY,
} from "@/v4/meeting/meetingListModel.js";

function entry(
  id: string,
  startedAtMs: number,
  extra: Partial<MeetingRecord> = {},
): MeetingListEntry {
  return {
    meeting: {
      id,
      title: id,
      status: "ended",
      startedAtMs,
      durationMs: 0,
      createdAtMs: startedAtMs,
      updatedAtMs: startedAtMs,
      ...extra,
    },
    segmentCount: 0,
    hasSummary: false,
  };
}

const groups: MeetingGroup[] = [
  { id: "g1", name: "项目 A", createdAtMs: 1 },
  { id: "g2", name: "项目 B", createdAtMs: 2 },
];

describe("会议列表模型", () => {
  it("过滤顺序是 未归档/全部/已归档", () => {
    expect([...MEETING_LIST_FILTERS]).toEqual(["unarchived", "all", "archived"]);
  });

  it("按归档状态过滤", () => {
    const entries = [
      entry("a", 300),
      entry("b", 200, { archived: true }),
      entry("c", 100),
    ];
    expect(filterMeetingEntries(entries, "all").map((item) => item.meeting.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(filterMeetingEntries(entries, "unarchived").map((item) => item.meeting.id)).toEqual([
      "a",
      "c",
    ]);
    expect(filterMeetingEntries(entries, "archived").map((item) => item.meeting.id)).toEqual([
      "b",
    ]);
  });

  it("按分组归位：未知分组 id 落回未分组", () => {
    const entries = [
      entry("a", 300, { groupId: "g1" }),
      entry("b", 200, { groupId: "g2" }),
      entry("c", 100),
      entry("d", 50, { groupId: "missing" }),
    ];
    const sections = groupMeetingEntries(entries, groups);
    expect(sections.map((section) => section.key)).toEqual(["g1", "g2", MEETING_UNGROUPED_KEY]);
    expect(sections[0]?.entries.map((item) => item.meeting.id)).toEqual(["a"]);
    expect(sections[1]?.entries.map((item) => item.meeting.id)).toEqual(["b"]);
    expect(sections[2]?.entries.map((item) => item.meeting.id)).toEqual(["c", "d"]);
    expect(sections[2]?.name).toBeUndefined();
  });

  it("空分组保留在列表中（新建后即可往里放会议）", () => {
    const sections = groupMeetingEntries([], groups);
    expect(sections).toHaveLength(3);
    expect(sections[0]?.entries).toEqual([]);
    expect(sections[2]?.key).toBe(MEETING_UNGROUPED_KEY);
  });
});
