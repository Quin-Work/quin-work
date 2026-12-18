import { describe, expect, it } from "vitest";
import {
  buildMeetingExportHtml,
  buildMeetingExportMarkdown,
  meetingExportFileName,
} from "@quin/shared";
import type { MeetingDetail } from "@quin/shared";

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
});
