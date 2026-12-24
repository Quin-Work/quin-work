import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { createMeetingStore } from "../src/main/meeting/meetingStore.js";
import { openMeetingDatabase } from "../src/main/meeting/meetingStoreDatabase.js";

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

function createStoreWithMeeting(id = "m1") {
  const store = makeStore();
  store.create({ id, title: "会议", startedAtMs: 1_000 });
  return store;
}

function appendRemote(
  store: ReturnType<typeof makeStore>,
  id: string,
  speaker: string,
  startMs: number,
  meetingId = "m1",
) {
  store.appendSegment({
    id,
    meetingId,
    source: "remote",
    startMs,
    endMs: startMs + 900,
    text: `发言 ${id}`,
    speaker,
    createdAtMs: 1_000 + startMs,
  });
}

describe("会议说话人、逐字稿编辑与撤销", () => {
  it("追加带 speaker 的片段自动登记说话人，且不记撤销", () => {
    const store = createStoreWithMeeting();
    appendRemote(store, "s1", "remote-1", 0);
    appendRemote(store, "s2", "remote-1", 1_000);

    const speakers = store.get("m1")?.speakers ?? [];
    expect(speakers).toHaveLength(1);
    expect(speakers[0]).toMatchObject({
      meetingId: "m1",
      speakerId: "remote-1",
      source: "remote",
      number: 1,
    });
    expect(speakers[0]?.name).toBeUndefined();
    // 自动登记不进撤销栈
    expect(store.undoLastSpeakerOp("m1")).toBe(false);
    // 解析不出编号的 speaker 用现有最大编号 + 1
    expect(store.ensureSpeaker("m1", "guest").number).toBe(2);
    expect(store.listSpeakers("m1")).toHaveLength(2);
    // 删除会议一并清掉说话人数据
    store.remove("m1");
    expect(store.listSpeakers("m1")).toEqual([]);
    store.close();
  });

  it("renameSpeaker 改名、空串清名与撤销", () => {
    const store = createStoreWithMeeting();
    appendRemote(store, "s1", "remote-1", 0);

    const renamed = store.renameSpeaker("m1", "remote-1", "张三");
    expect(renamed?.name).toBe("张三");
    expect(store.get("m1")?.speakers?.[0]?.name).toBe("张三");

    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.get("m1")?.speakers?.[0]?.name).toBeUndefined();
    expect(store.undoLastSpeakerOp("m1")).toBe(false);

    store.renameSpeaker("m1", "remote-1", "张三");
    store.renameSpeaker("m1", "remote-1", "   ");
    expect(store.listSpeakers("m1")[0]?.name).toBeUndefined();
    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.listSpeakers("m1")[0]?.name).toBe("张三");
    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.listSpeakers("m1")[0]?.name).toBeUndefined();

    expect(store.renameSpeaker("m1", "missing", "李四")).toBeNull();
    store.close();
  });

  it("mergeSpeakers 迁移名字、防环与撤销", () => {
    const store = createStoreWithMeeting();
    appendRemote(store, "s1", "remote-1", 0);
    appendRemote(store, "s2", "remote-2", 1_000);
    store.renameSpeaker("m1", "remote-1", "张三");

    expect(store.mergeSpeakers("m1", "remote-1", "remote-1")).toBe(false);
    expect(store.mergeSpeakers("m1", "missing", "remote-2")).toBe(false);
    expect(store.mergeSpeakers("m1", "remote-1", "missing")).toBe(false);

    expect(store.mergeSpeakers("m1", "remote-1", "remote-2")).toBe(true);
    let speakers = store.listSpeakers("m1");
    expect(speakers.find((item) => item.speakerId === "remote-1")).toMatchObject({
      mergedInto: "remote-2",
    });
    expect(speakers.find((item) => item.speakerId === "remote-1")?.name).toBeUndefined();
    expect(speakers.find((item) => item.speakerId === "remote-2")?.name).toBe("张三");
    // 反向合并构成环
    expect(store.mergeSpeakers("m1", "remote-2", "remote-1")).toBe(false);

    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    speakers = store.listSpeakers("m1");
    expect(speakers.find((item) => item.speakerId === "remote-1")?.name).toBe("张三");
    expect(speakers.find((item) => item.speakerId === "remote-1")?.mergedInto).toBeUndefined();
    expect(speakers.find((item) => item.speakerId === "remote-2")?.name).toBeUndefined();
    store.close();
  });

  it("mergeSpeakers 自动折叠只设 mergedInto、清空来源声纹，不迁移名字也不入撤销栈", () => {
    const store = createStoreWithMeeting();
    appendRemote(store, "s1", "remote-1", 0);
    appendRemote(store, "s2", "remote-2", 1_000);
    // 先写声纹再改名：撤销栈顺序为 [voice, rename]，后文撤销先回放改名
    expect(
      store.setSpeakerVoice("m1", "remote-1", "voice-1", {
        voiceId: "voice-1",
        name: "张三",
        similarity: 0.6,
      }),
    ).toBe(true);
    store.renameSpeaker("m1", "remote-1", "张三");

    expect(store.mergeSpeakers("m1", "remote-1", "remote-2", { recordUndo: false })).toBe(true);
    let speakers = store.listSpeakers("m1");
    expect(speakers.find((item) => item.speakerId === "remote-1")).toMatchObject({
      name: "张三",
      mergedInto: "remote-2",
    });
    // 自动折叠与用户合并一致：清空来源的声纹关联
    const foldedFrom = speakers.find((item) => item.speakerId === "remote-1");
    expect(foldedFrom?.voiceId).toBeUndefined();
    expect(foldedFrom?.voiceSuggestion).toBeUndefined();
    expect(speakers.find((item) => item.speakerId === "remote-2")?.name).toBeUndefined();

    // 撤销栈里没有折叠这一条：首次撤销回放改名，折叠保持不变
    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    speakers = store.listSpeakers("m1");
    expect(speakers.find((item) => item.speakerId === "remote-1")?.mergedInto).toBe("remote-2");
    expect(speakers.find((item) => item.speakerId === "remote-1")?.name).toBeUndefined();
    expect(speakers.find((item) => item.speakerId === "remote-1")?.voiceId).toBeUndefined();
    // 再撤销回放 setSpeakerVoice（恢复到写前值 null），折叠仍保持不变
    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    speakers = store.listSpeakers("m1");
    expect(speakers.find((item) => item.speakerId === "remote-1")?.voiceId).toBeUndefined();
    expect(speakers.find((item) => item.speakerId === "remote-1")?.mergedInto).toBe("remote-2");
    expect(store.undoLastSpeakerOp("m1")).toBe(false);
    store.close();
  });

  it("用户合并清空来源声纹关联，撤销恢复", () => {
    const store = createStoreWithMeeting();
    appendRemote(store, "s1", "remote-1", 0);
    appendRemote(store, "s2", "remote-2", 1_000);
    store.setSpeakerVoice("m1", "remote-1", "voice-1", {
      voiceId: "voice-1",
      name: "张三",
      similarity: 0.6,
    });

    expect(store.mergeSpeakers("m1", "remote-1", "remote-2")).toBe(true);
    let from = store.listSpeakers("m1").find((item) => item.speakerId === "remote-1");
    expect(from?.voiceId).toBeUndefined();
    expect(from?.voiceSuggestion).toBeUndefined();

    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    from = store.listSpeakers("m1").find((item) => item.speakerId === "remote-1");
    expect(from?.voiceId).toBe("voice-1");
    expect(from?.voiceSuggestion?.similarity).toBe(0.6);
    expect(from?.mergedInto).toBeUndefined();
    store.close();
  });

  it("setSpeakerVoice 写入、清空与撤销", () => {
    const store = createStoreWithMeeting();
    appendRemote(store, "s1", "remote-1", 0);
    expect(store.setSpeakerVoice("m1", "missing", "voice-1", null)).toBe(false);

    expect(
      store.setSpeakerVoice("m1", "remote-1", "voice-1", {
        voiceId: "voice-1",
        name: "张三",
        similarity: 0.58,
      }),
    ).toBe(true);
    let speaker = store.listSpeakers("m1")[0];
    expect(speaker?.voiceId).toBe("voice-1");
    expect(speaker?.voiceSuggestion).toEqual({ voiceId: "voice-1", name: "张三", similarity: 0.58 });

    expect(store.setSpeakerVoice("m1", "remote-1", "voice-2", null)).toBe(true);
    speaker = store.listSpeakers("m1")[0];
    expect(speaker?.voiceId).toBe("voice-2");
    expect(speaker?.voiceSuggestion).toBeUndefined();

    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    speaker = store.listSpeakers("m1")[0];
    expect(speaker?.voiceId).toBe("voice-1");
    expect(speaker?.voiceSuggestion?.name).toBe("张三");
    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.listSpeakers("m1")[0]?.voiceId).toBeUndefined();
    store.close();
  });

  it("assignSegmentSpeaker 解析到根说话人、清空与撤销", () => {
    const store = createStoreWithMeeting();
    appendRemote(store, "s1", "remote-1", 0);
    appendRemote(store, "s2", "remote-2", 1_000);
    expect(store.mergeSpeakers("m1", "remote-1", "remote-2", { recordUndo: false })).toBe(true);

    expect(store.assignSegmentSpeaker("m1", "missing", "remote-1")).toBe(false);
    expect(store.assignSegmentSpeaker("m1", "s1", "remote-1")).toBe(true);
    expect(store.get("m1")?.segments[0]?.speaker).toBe("remote-2");

    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.get("m1")?.segments[0]?.speaker).toBe("remote-1");

    expect(store.assignSegmentSpeaker("m1", "s1", null)).toBe(true);
    expect(store.get("m1")?.segments[0]?.speaker).toBeUndefined();
    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.get("m1")?.segments[0]?.speaker).toBe("remote-1");
    store.close();
  });

  it("saveSpeakerGuess 与 rejectSpeakerGuess 可撤销", () => {
    const store = createStoreWithMeeting();
    appendRemote(store, "s1", "remote-1", 0);
    const guess = { name: "张三", evidence: "我是张三", segmentId: "s1", guessedAtMs: 10 };

    expect(store.saveSpeakerGuess("m1", "missing", guess)).toBe(false);
    expect(store.saveSpeakerGuess("m1", "remote-1", guess)).toBe(true);
    expect(store.listSpeakers("m1")[0]?.guess).toEqual(guess);

    expect(store.rejectSpeakerGuess("m1", "remote-1")).toBe(true);
    expect(store.listSpeakers("m1")[0]?.guess?.rejectedAtMs).toBeTypeOf("number");

    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.listSpeakers("m1")[0]?.guess?.rejectedAtMs).toBeUndefined();
    expect(store.listSpeakers("m1")[0]?.guess?.name).toBe("张三");

    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.listSpeakers("m1")[0]?.guess).toBeUndefined();
    // 没有猜名时否决返回 false
    expect(store.rejectSpeakerGuess("m1", "remote-1")).toBe(false);
    store.close();
  });

  it("updateSegment 改正文与 removeSegment 删除均可撤销", () => {
    const store = createStoreWithMeeting();
    store.appendSegment({
      id: "s1",
      meetingId: "m1",
      source: "local",
      startMs: 0,
      endMs: 900,
      text: "原始正文",
      createdAtMs: 1_000,
    });
    store.appendSegment({
      id: "s2",
      meetingId: "m1",
      source: "remote",
      startMs: 1_000,
      endMs: 1_900,
      text: "第二句",
      createdAtMs: 2_000,
    });

    const edited = store.updateSegment("m1", "s1", { text: "改过的正文" });
    expect(edited?.text).toBe("改过的正文");
    expect(store.get("m1")?.segments[0]?.text).toBe("改过的正文");
    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.get("m1")?.segments[0]?.text).toBe("原始正文");

    expect(store.removeSegment("m1", "s2")).toBe(true);
    expect(store.get("m1")?.segments.map((segment) => segment.id)).toEqual(["s1"]);
    expect(store.undoLastSpeakerOp("m1")).toBe(true);
    expect(store.get("m1")?.segments.map((segment) => segment.id)).toEqual(["s1", "s2"]);
    expect(store.get("m1")?.segments[1]).toMatchObject({ text: "第二句", source: "remote" });

    expect(store.updateSegment("m1", "missing", { text: "x" })).toBeNull();
    expect(store.removeSegment("m1", "missing")).toBe(false);
    store.close();
  });

  it("声纹质心写入、读出与沿 mergedInto 解析到根", () => {
    const store = createStoreWithMeeting();
    store.ensureSpeaker("m1", "remote-1");
    store.ensureSpeaker("m1", "remote-2");

    expect(store.setSpeakerCentroid("m1", "missing", [1])).toBe(false);
    expect(store.getSpeakerCentroid("m1", "missing")).toBeNull();
    expect(store.setSpeakerCentroid("m1", "remote-1", [0.1, 0.2, 0.3])).toBe(true);
    expect(store.getSpeakerCentroid("m1", "remote-1")).toEqual([0.1, 0.2, 0.3]);

    expect(store.setSpeakerCentroid("m1", "remote-2", [1, 0, 0])).toBe(true);
    expect(store.mergeSpeakers("m1", "remote-1", "remote-2", { recordUndo: false })).toBe(true);
    // 来源沿 mergedInto 解析到根的质心
    expect(store.getSpeakerCentroid("m1", "remote-1")).toEqual([1, 0, 0]);
    // 写也落在根上，与读对称
    expect(store.setSpeakerCentroid("m1", "remote-1", [0, 1, 0])).toBe(true);
    expect(store.getSpeakerCentroid("m1", "remote-2")).toEqual([0, 1, 0]);
    expect(store.setSpeakerCentroid("m1", "remote-2", null)).toBe(true);
    expect(store.getSpeakerCentroid("m1", "remote-1")).toBeNull();
    store.close();
  });

  it("声纹质心与猜名 JSON 损坏时安全降级", () => {
    const dir = mkdtempSync(join(tmpdir(), "quin-meeting-store-"));
    tempDirs.push(dir);
    const first = createMeetingStore(dir);
    first.create({ id: "m1", title: "会议", startedAtMs: 1 });
    first.ensureSpeaker("m1", "remote-1");
    first.close();

    const db = openMeetingDatabase(join(dir, "meetings.sqlite"));
    if (!db) throw new Error("打开会议库失败");
    db.prepare(
      "UPDATE meeting_speakers SET centroid_json = ?, guess_json = ? WHERE meeting_id = ? AND speaker_id = ?",
    ).run("坏 JSON", "{坏JSON", "m1", "remote-1");
    db.close();

    const reopened = createMeetingStore(dir);
    expect(reopened.getSpeakerCentroid("m1", "remote-1")).toBeNull();
    expect(reopened.listSpeakers("m1")[0]?.guess).toBeUndefined();
    reopened.close();
  });

  it("updateMeeting 支持 speakerAnonymous，未提供时保持原值", () => {
    const store = createStoreWithMeeting();
    expect(store.get("m1")?.meeting.speakerAnonymous).toBeUndefined();

    store.updateMeeting("m1", { speakerAnonymous: true });
    expect(store.get("m1")?.meeting.speakerAnonymous).toBe(true);

    store.updateMeeting("m1", { title: "只改标题" });
    expect(store.get("m1")?.meeting.speakerAnonymous).toBe(true);

    store.updateMeeting("m1", { speakerAnonymous: false });
    expect(store.get("m1")?.meeting.speakerAnonymous).toBeUndefined();
    store.close();
  });

  it("撤销栈每会议最多保留 100 条，超出淘汰最旧", () => {
    const store = createStoreWithMeeting();
    appendRemote(store, "s1", "remote-1", 0);
    for (let index = 1; index <= 105; index += 1) {
      store.renameSpeaker("m1", "remote-1", `名字${index}`);
    }
    let undone = 0;
    while (store.undoLastSpeakerOp("m1")) undone += 1;
    expect(undone).toBe(100);
    // 最旧的 5 条改名被淘汰，撤销到第 6 条改名的前值「名字5」
    expect(store.listSpeakers("m1")[0]?.name).toBe("名字5");
    store.close();
  });

  it("新库建表含说话人表、撤销表与 speaker_anonymous 列", () => {
    const dir = mkdtempSync(join(tmpdir(), "quin-meeting-store-"));
    tempDirs.push(dir);
    const db = openMeetingDatabase(join(dir, "meetings.sqlite"));
    if (!db) throw new Error("打开会议库失败");
    const columnsOf = (table: string) =>
      (db.prepare(`PRAGMA table_info(${table})`).all() as unknown as Array<{ name: string }>).map(
        (column) => column.name,
      );
    expect(columnsOf("meetings")).toContain("speaker_anonymous");
    expect(columnsOf("meeting_speakers")).toEqual(
      expect.arrayContaining([
        "meeting_id",
        "speaker_id",
        "source",
        "number",
        "name",
        "merged_into",
        "guess_json",
        "voice_id",
        "voice_suggestion_json",
        "centroid_json",
        "created_at",
      ]),
    );
    const tables = (
      db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as unknown as Array<{
        name: string;
      }>
    ).map((row) => row.name);
    expect(tables).toEqual(expect.arrayContaining(["meeting_speakers", "meeting_speaker_ops"]));
    db.close();
  });

  it("旧库迁移补 speaker_anonymous 列并保留原数据", () => {
    const dir = mkdtempSync(join(tmpdir(), "quin-meeting-store-"));
    tempDirs.push(dir);
    const dbPath = join(dir, "meetings.sqlite");
    const require = createRequire(import.meta.url);
    const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
    const legacy = new DatabaseSync(dbPath);
    legacy.exec(`
      CREATE TABLE meetings (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        status TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        ended_at INTEGER,
        duration_ms INTEGER NOT NULL DEFAULT 0,
        source_app TEXT,
        language TEXT,
        group_id TEXT,
        archived INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    legacy
      .prepare(
        "INSERT INTO meetings (id, title, status, started_at, duration_ms, created_at, updated_at) VALUES (?, ?, 'ended', ?, 0, ?, ?)",
      )
      .run("old", "旧会议", 1, 1, 1);
    legacy.close();

    const store = createMeetingStore(dir);
    const detail = store.get("old");
    expect(detail?.meeting.title).toBe("旧会议");
    expect(detail?.meeting.speakerAnonymous).toBeUndefined();
    expect(detail?.speakers).toEqual([]);
    store.updateMeeting("old", { speakerAnonymous: true });
    expect(store.get("old")?.meeting.speakerAnonymous).toBe(true);
    store.close();
  });

  it("库打不开时空实现补齐新方法且不抛错", () => {
    const dir = mkdtempSync(join(tmpdir(), "quin-meeting-store-"));
    tempDirs.push(dir);
    // 用普通文件占位，令库目录无法创建
    const blocker = join(dir, "occupied");
    writeFileSync(blocker, "x");
    const store = createMeetingStore(blocker);

    expect(store.listSpeakers("m1")).toEqual([]);
    expect(store.ensureSpeaker("m1", "remote-1").number).toBe(1);
    expect(store.renameSpeaker("m1", "remote-1", "张三")).toBeNull();
    expect(store.mergeSpeakers("m1", "remote-1", "remote-2")).toBe(false);
    expect(store.assignSegmentSpeaker("m1", "s1", "remote-1")).toBe(false);
    expect(store.saveSpeakerGuess("m1", "remote-1", null)).toBe(false);
    expect(store.rejectSpeakerGuess("m1", "remote-1")).toBe(false);
    expect(store.setSpeakerVoice("m1", "remote-1", null, null)).toBe(false);
    expect(store.setSpeakerCentroid("m1", "remote-1", [1])).toBe(false);
    expect(store.getSpeakerCentroid("m1", "remote-1")).toBeNull();
    expect(store.updateSegment("m1", "s1", { text: "x" })).toBeNull();
    expect(store.removeSegment("m1", "s1")).toBe(false);
    expect(store.undoLastSpeakerOp("m1")).toBe(false);
    expect(() => appendRemote(store, "s1", "remote-1", 0)).not.toThrow();
    store.close();
  });
});
