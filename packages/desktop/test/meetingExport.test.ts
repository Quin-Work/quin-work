import { describe, expect, it } from "vitest";
import {
  buildMeetingExportHtml,
  buildMeetingExportMarkdown,
  buildMeetingSrt,
  buildMeetingVtt,
  meetingExportFileName,
} from "@quin/shared";
import type { MeetingDetail, MeetingSpeaker } from "@quin/shared";

const detail: MeetingDetail = {
  meeting: {
    id: "m1",
    title: '项目周会/第一<季度>',
    status: "ended",
    startedAtMs: 1_700_000_000_000,
    durationMs: 3_725_000,
    sourceApp: "腾讯会议",
    createdAtMs: 1_700_000_000_000,
    updatedAtMs: 1_700_003_725_000,
  },
  segments: [
    {
      id: "s1",
      meetingId: "m1",
      source: "local",
      startMs: 1_000,
      endMs: 3_000,
      text: "先过一下进度 <b>",
      createdAtMs: 1,
    },
  ],
  summary: {
    meetingId: "m1",
    template: "weekly",
    content: "## 关键结论\n- 按期交付",
    generatedAtMs: 2,
    modelLabel: "openai/gpt-5",
  },
  todos: [
    {
      id: "t1",
      meetingId: "m1",
      text: "补充接口文档",
      owner: "张三",
      due: "周五",
      done: false,
      createdAtMs: 3,
    },
  ],
};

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

// 带远端说话人注册表的详情（用于姓名/匿名标签与字幕构建）。
const detailWithSpeakers: MeetingDetail = {
  ...detail,
  segments: [
    detail.segments[0]!,
    {
      id: "s2",
      meetingId: "m1",
      source: "remote",
      startMs: 62_000,
      endMs: 65_000,
      text: "接口周三联调完",
      speaker: "remote-1",
      createdAtMs: 2,
    },
  ],
  speakers,
};

const anonymousDetail: MeetingDetail = {
  ...detailWithSpeakers,
  meeting: { ...detailWithSpeakers.meeting, speakerAnonymous: true },
};

describe("会议导出", () => {
  it("Markdown 含会议信息、纪要、待办与字幕时间戳", () => {
    const markdown = buildMeetingExportMarkdown(detail);
    expect(markdown).toContain("# 项目周会/第一<季度>");
    expect(markdown).toContain("- 时长：1:02:05");
    expect(markdown).toContain("- 来源应用：腾讯会议");
    expect(markdown).toContain("## 关键结论");
    expect(markdown).toContain("- [ ] 补充接口文档（负责人：张三；截止：周五）");
    expect(markdown).toContain("[00:01][本机] 先过一下进度 <b>");
  });

  it("HTML 导出对内容转义，避免注入", () => {
    const html = buildMeetingExportHtml(detail);
    expect(html).toContain("&lt;b&gt;");
    expect(html).not.toContain("<b>先过一下进度");
    expect(html).toContain("腾讯会议");
  });

  it("文件名去掉文件系统非法字符", () => {
    expect(meetingExportFileName(detail, "md")).toMatch(/^项目周会_第一_季度_-\d{8}\.md$/);
  });

  it("Markdown 字幕行使用「远端 · 姓名」标签", () => {
    const markdown = buildMeetingExportMarkdown(detailWithSpeakers);
    expect(markdown).toContain("[00:01][本机] 先过一下进度 <b>");
    expect(markdown).toContain("[01:02][远端 · 张三] 接口周三联调完");
  });

  it("Markdown 在会议匿名时使用「远端 · 发言人 N」", () => {
    const markdown = buildMeetingExportMarkdown(anonymousDetail);
    expect(markdown).toContain("[01:02][远端 · 发言人 1] 接口周三联调完");
    expect(markdown).not.toContain("远端 · 张三");
  });

  it("HTML 字幕段落使用说话人标签", () => {
    const html = buildMeetingExportHtml(detailWithSpeakers);
    expect(html).toContain('<span class="src">远端 · 张三</span> 接口周三联调完');
    expect(html).toContain('<span class="src">本机</span>');
  });

  it("HTML 在会议匿名时标签只显示发言人编号", () => {
    const html = buildMeetingExportHtml(anonymousDetail);
    expect(html).toContain('<span class="src">远端 · 发言人 1</span>');
    expect(html).not.toContain("远端 · 张三");
  });

  it("SRT 含序号、逗号毫秒时间与标签文本", () => {
    expect(buildMeetingSrt(detailWithSpeakers)).toBe(
      [
        "1",
        "00:00:01,000 --> 00:00:03,000",
        "[本机] 先过一下进度 <b>",
        "",
        "2",
        "00:01:02,000 --> 00:01:05,000",
        "[远端 · 张三] 接口周三联调完",
      ].join("\n"),
    );
  });

  it("SRT 无 speakers 时退回旧标签「本机/远端」", () => {
    expect(buildMeetingSrt(detail)).toBe(
      ["1", "00:00:01,000 --> 00:00:03,000", "[本机] 先过一下进度 <b>"].join("\n"),
    );
  });

  it("VTT 以 WEBVTT 开头，时间用点号毫秒", () => {
    const vtt = buildMeetingVtt(detailWithSpeakers);
    expect(vtt.startsWith("WEBVTT\n\n1\n00:00:01.000 --> 00:00:03.000\n")).toBe(true);
    expect(vtt).toContain("[本机] 先过一下进度 <b>");
    expect(vtt).toContain("[远端 · 张三] 接口周三联调完");
  });

  it("VTT 在匿名时同样使用匿名标签", () => {
    const vtt = buildMeetingVtt(anonymousDetail);
    expect(vtt).toContain("[远端 · 发言人 1] 接口周三联调完");
    expect(vtt).not.toContain("张三");
  });
});
