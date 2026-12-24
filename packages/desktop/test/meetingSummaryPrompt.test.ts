import { describe, expect, it } from "vitest";
import {
  buildMeetingIncrementalSummaryPrompt,
  buildMeetingSummaryPrompt,
  buildMeetingTranscript,
  parseMeetingSummaryOutput,
  parseMeetingTodoLine,
} from "@quin/shared";
import type { MeetingRecord, MeetingSegment, MeetingSpeaker } from "@quin/shared";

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

const speakers: MeetingSpeaker[] = [
  {
    meetingId: "m1",
    speakerId: "remote-1",
    source: "remote",
    number: 1,
    name: "张三",
    createdAtMs: 1,
  },
];

const speakerSegments: MeetingSegment[] = [
  segments[0]!,
  { ...segments[1]!, speaker: "remote-1" },
];

describe("会议纪要提示词与解析", () => {
  it("转写行带时间与来源", () => {
    expect(buildMeetingTranscript(segments)).toBe(
      "[00:01][本机] 先过一下这周进度\n[01:02][远端] 接口周三联调完",
    );
  });

  it("带 speakers 时远端标签替换为「远端 · 姓名」，本机不变", () => {
    expect(buildMeetingTranscript(speakerSegments, { speakers })).toBe(
      "[00:01][本机] 先过一下这周进度\n[01:02][远端 · 张三] 接口周三联调完",
    );
  });

  it("匿名时远端只显示发言人编号，本机仍为「本机」", () => {
    expect(buildMeetingTranscript(speakerSegments, { speakers, anonymous: true })).toBe(
      "[00:01][本机] 先过一下这周进度\n[01:02][远端 · 发言人 1] 接口周三联调完",
    );
  });

  it("提示词透传 speakerOptions 到转写行", () => {
    const prompt = buildMeetingSummaryPrompt({
      meeting,
      segments: speakerSegments,
      template: "weekly",
      speakerOptions: { speakers },
    });
    expect(prompt).toContain("[01:02][远端 · 张三] 接口周三联调完");
  });

  it("提示词匿名选项同样生效", () => {
    const prompt = buildMeetingSummaryPrompt({
      meeting,
      segments: speakerSegments,
      template: "weekly",
      speakerOptions: { speakers, anonymous: true },
    });
    expect(prompt).toContain("[01:02][远端 · 发言人 1] 接口周三联调完");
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

describe("增量纪要提示词", () => {
  const existingSummary = {
    content: "## 会议信息\n- 项目周会\n## 关键结论\n- 进度按计划推进 [00:01]",
  };
  const newSegments: MeetingSegment[] = [
    {
      id: "s3",
      meetingId: "m1",
      source: "local",
      startMs: 125_000,
      endMs: 128_000,
      text: "下周一发布候选版",
      createdAtMs: 3,
    },
    {
      id: "s4",
      meetingId: "m1",
      source: "remote",
      speaker: "remote-1",
      startMs: 185_000,
      endMs: 190_000,
      text: "发布前完成回归测试",
      createdAtMs: 4,
    },
  ];

  it("包含已有纪要正文与新增转写行（带 [mm:ss]），并要求输出更新后的完整纪要", () => {
    const prompt = buildMeetingIncrementalSummaryPrompt({
      meeting,
      summary: existingSummary,
      newSegments,
      template: "weekly",
    });
    expect(prompt).toContain(existingSummary.content);
    expect(prompt).toContain("[02:05][本机] 下周一发布候选版");
    // 未传 speakerOptions 时，带 speaker 键的片段退化为「远端 · 发言人 N」。
    expect(prompt).toContain("[03:05][远端 · 发言人 1] 发布前完成回归测试");
    expect(prompt).toContain("纪要模板：项目周会");
    expect(prompt).toContain("## 待办");
    expect(prompt).toContain("输出更新后的完整纪要");
    // 只包含新增片段，不重复发送旧转写。
    expect(prompt).not.toContain("先过一下这周进度");
  });

  it("透传 speakerOptions：带 speakers 时显示姓名", () => {
    const prompt = buildMeetingIncrementalSummaryPrompt({
      meeting,
      summary: existingSummary,
      newSegments,
      template: "weekly",
      speakerOptions: { speakers },
    });
    expect(prompt).toContain("[03:05][远端 · 张三] 发布前完成回归测试");
  });

  it("匿名选项生效：不包含说话人姓名，只显示发言人编号", () => {
    const prompt = buildMeetingIncrementalSummaryPrompt({
      meeting,
      summary: existingSummary,
      newSegments,
      template: "weekly",
      speakerOptions: { speakers, anonymous: true },
    });
    expect(prompt).toContain("[03:05][远端 · 发言人 1] 发布前完成回归测试");
    expect(prompt).not.toContain("张三");
  });

  it("已有纪要为空时给出占位说明，输出仍可被 parseMeetingSummaryOutput 解析", () => {
    const prompt = buildMeetingIncrementalSummaryPrompt({
      meeting,
      summary: { content: "  " },
      newSegments,
      template: "general",
    });
    expect(prompt).toContain("（暂无已有纪要，请根据新增转写生成完整纪要）");
    const parsed = parseMeetingSummaryOutput(
      "## 关键结论\n- 下周发布 [02:05]\n## 待办\n- [ ] 回归测试（负责人：未指定；截止：未指定）[03:05]",
    );
    expect(parsed.todos).toHaveLength(1);
    expect(parsed.todos[0]).toMatchObject({ text: "回归测试", startMs: 185_000 });
  });
});
