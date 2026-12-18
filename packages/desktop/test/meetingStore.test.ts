import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { createMeetingStore } from "../src/main/meeting/meetingStore.js";

const tempDirs: string[] = [];

function makeStore() {
  const dir = mkdtempSync(join(tmpdir(), "quin-meeting-store-"));
  tempDirs.push(dir);
  return createMeetingStore(dir);
}

afterAll(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe("会议存储", () => {
  it("创建会议、追加片段并按时间排序返回详情", () => {
    const store = makeStore();
    const meeting = store.create({
      id: "meeting-1",
      title: "项目周会",
      startedAtMs: 1_700_000_000_000,
      sourceApp: "腾讯会议",
    });

    store.appendSegment({
      id: "seg-2",
      meetingId: meeting.id,
      source: "remote",
      startMs: 3_000,
      endMs: 4_200,
      text: "远端：这周把接口联调完",
      createdAtMs: 1_700_000_003_000,
    });
    store.appendSegment({
      id: "seg-1",
      meetingId: meeting.id,
      source: "local",
      startMs: 1_000,
      endMs: 2_000,
      text: "本地：先过一下进度",
      createdAtMs: 1_700_000_001_000,
    });

    const list = store.list();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ segmentCount: 2, hasSummary: false });

    const detail = store.get(meeting.id);
    expect(detail?.segments.map((segment) => segment.id)).toEqual(["seg-1", "seg-2"]);
    expect(detail?.meeting.sourceApp).toBe("腾讯会议");
    store.close();
  });

  it("搜索命中标题与片段正文", () => {
    const store = makeStore();
    store.create({ id: "m1", title: "产品评审", startedAtMs: 1 });
    store.appendSegment({
      id: "s1",
      meetingId: "m1",
      source: "local",
      startMs: 0,
      endMs: 1_000,
      text: "下个版本做会议助手",
      createdAtMs: 1,
    });
    expect(store.list({ query: "评审" })).toHaveLength(1);
    expect(store.list({ query: "会议助手" })).toHaveLength(1);
    expect(store.list({ query: "不存在的词" })).toHaveLength(0);
    store.close();
  });

  it("纪要、待办与删除", () => {
    const store = makeStore();
    store.create({ id: "m1", title: "1:1", startedAtMs: 1 });
    store.saveSummary({
      meetingId: "m1",
      template: "one-on-one",
      content: "# 结论\n- 继续推进",
      generatedAtMs: 2,
      modelLabel: "openai/gpt-5",
    });
    store.saveTodos("m1", [
      {
        id: "t1",
        meetingId: "m1",
        text: "补充接口文档",
        owner: "张三",
        due: "周五",
        segmentId: "s1",
        done: false,
        createdAtMs: 3,
      },
    ]);

    const detail = store.get("m1");
    expect(detail?.summary?.template).toBe("one-on-one");
    expect(detail?.todos).toHaveLength(1);
    expect(detail?.todos[0]).toMatchObject({ text: "补充接口文档", owner: "张三", done: false });
    expect(store.list()[0]?.hasSummary).toBe(true);

    store.remove("m1");
    expect(store.list()).toHaveLength(0);
    expect(store.get("m1")).toBeNull();
    store.close();
  });

  it("启动收敛把遗留的进行中会议改为已结束", () => {
    const store = makeStore();
    store.create({ id: "m1", title: "崩溃前", startedAtMs: 1 });
    expect(store.endInterrupted()).toBe(1);
    expect(store.get("m1")?.meeting.status).toBe("ended");
    expect(store.endInterrupted()).toBe(0);
    store.close();
  });

  it("保留策略只清理已结束且早于截止的会议", () => {
    const store = makeStore();
    store.create({ id: "old", title: "很久以前", startedAtMs: 1_000 });
    store.setStatus("old", "ended", { endedAtMs: 2_000 });
    store.create({ id: "live", title: "进行中", startedAtMs: 1_000_000 });

    expect(store.pruneEndedBefore(500_000)).toBe(1);
    expect(store.list().map((entry) => entry.meeting.id)).toEqual(["live"]);
    store.close();
  });

  it("分组与归档：创建分组、移动、归档、改名、退回未分组", () => {
    const store = makeStore();
    const meeting = store.create({ id: "m1", title: "会议 1", startedAtMs: 1 });
    const group = store.createGroup("项目 A");
    expect(store.listGroups()).toEqual([group]);

    store.updateMeeting(meeting.id, { groupId: group.id });
    expect(store.get(meeting.id)?.meeting.groupId).toBe(group.id);

    store.updateMeeting(meeting.id, { title: "改名后", archived: true });
    const updated = store.get(meeting.id)?.meeting;
    expect(updated?.title).toBe("改名后");
    expect(updated?.archived).toBe(true);

    store.updateMeeting(meeting.id, { groupId: null });
    expect(store.get(meeting.id)?.meeting.groupId).toBeUndefined();
    expect(store.updateMeeting("missing", { title: "x" })).toBeNull();
    store.close();
  });
});
