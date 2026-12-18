import { describe, expect, it } from "vitest";
import {
  buildMeetingSummaryPrompt,
  buildMeetingTranscript,
  parseMeetingSummaryOutput,
  parseMeetingTodoLine,
} from "@quin/shared";
import type { MeetingRecord, MeetingSegment } from "@quin/shared";

const meeting: MeetingRecord = {
  id: "m1",
  title: "项目周会",
  status: "ended",
  startedAtMs: 1_700_000_000_000,
  durationMs: 600_000,
  createdAtMs: 1_700_000_000_000,
  updatedAtMs: 1_700_000_600_000,
};

const segments: MeetingSegment[] = [
  {
    id: "s1",
    meetingId: "m1",
    source: "local",
    startMs: 1_000,
    endMs: 3_000,
    text: "先过一下这周进度",
    createdAtMs: 1,
  },
  {
    id: "s2",
    meetingId: "m1",
    source: "remote",
    startMs: 62_000,
    endMs: 65_000,
    text: "接口周三联调完",
    createdAtMs: 2,
  },
];

describe("会议纪要提示词与解析", () => {
  it("转写行带时间与来源", () => {
    expect(buildMeetingTranscript(segments)).toBe(
      "[00:01][本机] 先过一下这周进度\n[01:02][远端] 接口周三联调完",
    );
  });

  it("提示词包含模板名、输出格式与完整转写", () => {
    const prompt = buildMeetingSummaryPrompt({ meeting, segments, template: "weekly" });
    expect(prompt).toContain("纪要模板：项目周会");
    expect(prompt).toContain("## 待办");
    expect(prompt).toContain("[01:02][远端] 接口周三联调完");
  });

  it("解析标准待办行：文本、负责人、截止与时间锚点", () => {
    expect(parseMeetingTodoLine("- [ ] 补充接口文档（负责人：张三；截止：周五）[01:02]")).toEqual({
      text: "补充接口文档",
      owner: "张三",
      due: "周五",
      startMs: 62_000,
    });
  });

  it("缺元信息时仍解析文本，不当成失败", () => {
    expect(parseMeetingTodoLine("- [ ] 确认发布窗口")).toEqual({ text: "确认发布窗口" });
  });

  it("非待办行返回 null", () => {
    expect(parseMeetingTodoLine("## 待办")).toBeNull();
    expect(parseMeetingTodoLine("- 普通要点")).toBeNull();
  });

  it("整体解析：正文原样保留，待办逐行提取", () => {
    const parsed = parseMeetingSummaryOutput(
      [
        "## 会议信息",
        "- 项目周会",
        "## 关键结论",
        "- 接口按期联调 [01:02]",
        "## 待办",
        "- [ ] 补充接口文档（负责人：张三；截止：周五）[01:02]",
        "- [ ] 确认发布窗口",
      ].join("\n"),
    );
    expect(parsed.content).toContain("## 会议信息");
    expect(parsed.todos).toHaveLength(2);
    expect(parsed.todos[0]).toMatchObject({ text: "补充接口文档", owner: "张三", startMs: 62_000 });
    expect(parsed.todos[1]).toEqual({ text: "确认发布窗口" });
  });
});
