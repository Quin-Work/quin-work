import { describe, expect, it } from "vitest";
import type { MeetingSegment, MeetingSpeaker } from "../src/meeting.js";
import {
  buildSpeakerNameGuessPrompt,
  formatMeetingSegmentSpeaker,
  formatMeetingSpeakerName,
  isSubstantiveSpeechText,
  parseSpeakerNameGuessOutput,
  resolveSpeakerRoot,
} from "../src/meeting-speakers.js";
import { defaultMeetingSettings, normalizeMeetingSettings } from "../src/meeting-settings.js";

function speaker(partial: Partial<MeetingSpeaker> & { speakerId: string; number: number }): MeetingSpeaker {
  return { meetingId: "m1", source: "remote", createdAtMs: 1, ...partial };
}

function segment(partial: Partial<MeetingSegment> & { id: string }): MeetingSegment {
  return {
    meetingId: "m1",
    source: "remote",
    startMs: 0,
    endMs: 1_000,
    text: "大家好我是张三",
    createdAtMs: 1,
    ...partial,
  };
}

describe("会议说话人标签", () => {
  it("实质句判定：≥3 个英文词或 ≥4 个 CJK 字符", () => {
    expect(isSubstantiveSpeechText("好")).toBe(false);
    expect(isSubstantiveSpeechText("嗯 好的")).toBe(false);
    expect(isSubstantiveSpeechText("今天下午三点开会")).toBe(true);
    expect(isSubstantiveSpeechText("follow the agenda please")).toBe(true);
  });

  it("合并链解析到根；显示名支持三种模式与匿名", () => {
    const speakers = [
      speaker({ speakerId: "remote-1", number: 1, mergedInto: "remote-2" }),
      speaker({ speakerId: "remote-2", number: 2, name: "张三" }),
      speaker({ speakerId: "remote-3", number: 3 }),
    ];
    expect(resolveSpeakerRoot(speakers, "remote-1")).toBe("remote-2");
    expect(formatMeetingSpeakerName(speakers, "remote-1", "name")).toBe("张三");
    expect(formatMeetingSpeakerName(speakers, "remote-2", "name-number")).toBe("张三（发言人 2）");
    expect(formatMeetingSpeakerName(speakers, "remote-2", "number")).toBe("发言人 2");
    expect(formatMeetingSpeakerName(speakers, "remote-2", "name", true)).toBe("发言人 2");
    expect(formatMeetingSpeakerName(speakers, "remote-3", "name")).toBe("发言人 3");
    expect(formatMeetingSpeakerName(undefined, "remote-4", "name")).toBe("发言人 4");
  });

  it("猜名在未被否决时生效，被否决后退回编号", () => {
    const speakers = [
      speaker({
        speakerId: "remote-1",
        number: 1,
        guess: { name: "李四", evidence: "我是李四", guessedAtMs: 1 },
      }),
      speaker({
        speakerId: "remote-2",
        number: 2,
        guess: { name: "王五", evidence: "我是王五", guessedAtMs: 1, rejectedAtMs: 2 },
      }),
    ];
    expect(formatMeetingSpeakerName(speakers, "remote-1")).toBe("李四");
    expect(formatMeetingSpeakerName(speakers, "remote-2")).toBe("发言人 2");
  });

  it("片段标签：本机 / 远端 / 远端 · 姓名", () => {
    const speakers = [speaker({ speakerId: "remote-1", number: 1, name: "张三" })];
    expect(formatMeetingSegmentSpeaker({ source: "local" }, { speakers })).toBe("本机");
    expect(formatMeetingSegmentSpeaker({ source: "remote" }, { speakers })).toBe("远端");
    expect(formatMeetingSegmentSpeaker({ source: "remote", speaker: "remote-1" }, { speakers })).toBe(
      "远端 · 张三",
    );
  });

  it("猜名解析：容错围栏、验证证据行与实质句、不覆盖手填名、不重名", () => {
    const segments = [
      segment({ id: "s1", startMs: 0, text: "大家好" }),
      segment({ id: "s2", startMs: 2_000, text: "我是张三，今天由我主持", speaker: "remote-1" }),
      segment({ id: "s3", startMs: 4_000, text: "嗯", speaker: "remote-2" }),
    ];
    const speakers = [
      speaker({ speakerId: "remote-1", number: 1 }),
      speaker({ speakerId: "remote-2", number: 2 }),
      speaker({ speakerId: "remote-3", number: 3, name: "王五" }),
    ];
    const prompt = buildSpeakerNameGuessPrompt({ segments, speakers });
    expect(prompt).toContain("L2 [00:02] 发言人 1: 我是张三，今天由我主持");
    expect(prompt).toContain("- 3：王五");
    const parsed = parseSpeakerNameGuessOutput(
      '```json\n{"guesses":[{"speaker":1,"name":"张三","evidenceLine":2},{"speaker":2,"name":"赵六","evidenceLine":3},{"speaker":3,"name":"钱七","evidenceLine":2},{"speaker":1,"name":"孙八","evidenceLine":2}]}\n```',
      { segments, speakers },
    );
    expect(parsed).toEqual([
      { speakerId: "remote-1", name: "张三", evidence: "我是张三，今天由我主持", segmentId: "s2" },
    ]);
  });
});

describe("会议设置新字段", () => {
  it("默认值与归一化", () => {
    const defaults = defaultMeetingSettings();
    expect(defaults.speakerGuessEnabled).toBe(true);
    expect(defaults.speakerDisplayMode).toBe("name");
    expect(defaults.echoDedupeEnabled).toBe(true);
    expect(defaults.incrementalSummaryEnabled).toBe(false);
    expect(defaults.autoEndEnabled).toBe(true);
    const normalized = normalizeMeetingSettings({
      speakerDisplayMode: "bogus",
      language: "  zh  ",
      autoEndEnabled: false,
    });
    expect(normalized.speakerDisplayMode).toBe("name");
    expect(normalized.language).toBe("zh");
    expect(normalized.autoEndEnabled).toBe(false);
  });
});
