// 会议说话人 LLM 猜名纯函数（Task 10）。
import { describe, expect, it, vi } from "vitest";
import type { MeetingRecord, MeetingSegment, MeetingSpeaker, ModelSelection } from "@quin/shared";

import { runSpeakerNameGuess } from "@/v4/meeting/meetingSpeakerGuess.js";

const meeting: MeetingRecord = {
  id: "m1",
  title: "项目周会",
  status: "ended",
  startedAtMs: 1_700_000_000_000,
  endedAtMs: 1_700_000_600_000,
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
    endMs: 2_000,
    text: "大家好，今天我们过一下项目进度",
    createdAtMs: 1,
  },
  {
    id: "s2",
    meetingId: "m1",
    source: "remote",
    speaker: "remote-1",
    startMs: 3_000,
    endMs: 4_000,
    text: "大家好，我是张三，负责后端开发",
    createdAtMs: 2,
  },
];

const speakers: MeetingSpeaker[] = [
  {
    meetingId: "m1",
    speakerId: "remote-1",
    source: "remote",
    number: 1,
    createdAtMs: 1,
  },
];

const selection: ModelSelection = { providerId: "p1", modelId: "m1" };

describe("runSpeakerNameGuess", () => {
  it("调用 generateText 生成猜名请求，并解析围栏 JSON 输出", async () => {
    const generateText = vi.fn(async () => ({
      text: '好的，结果如下：\n```json\n{"guesses":[{"speaker":1,"name":"张三","evidenceLine":1}]}\n```',
    }));

    const guesses = await runSpeakerNameGuess({
      meeting,
      segments,
      speakers,
      workspacePath: "D:\\workspace\\demo",
      workspaceIdentity: "ws-1",
      selection,
      generateText,
    });

    expect(generateText).toHaveBeenCalledTimes(1);
    const request = generateText.mock.calls[0]?.[0];
    expect(request).toMatchObject({
      workspacePath: "D:\\workspace\\demo",
      workspaceIdentity: "ws-1",
      selection,
      querySource: "meeting_speaker_guess",
      maxOutputTokens: 1_024,
    });
    // 提示词只包含远端转写行（L1 对应 s2）与说话人编号。
    expect(request?.prompt).toContain("L1 [00:03] 发言人 1: 大家好，我是张三，负责后端开发");
    expect(request?.prompt).not.toContain("今天我们过一下项目进度");

    expect(guesses).toEqual([
      {
        speakerId: "remote-1",
        name: "张三",
        evidence: "大家好，我是张三，负责后端开发",
        segmentId: "s2",
      },
    ]);
  });

  it("没有 workspacePath 或全空白时直接返回空数组，不调用模型", async () => {
    const generateText = vi.fn(async () => ({ text: "{}" }));

    const missing = await runSpeakerNameGuess({
      meeting,
      segments,
      speakers,
      selection,
      generateText,
    });
    const blank = await runSpeakerNameGuess({
      meeting,
      segments,
      speakers,
      workspacePath: "   ",
      selection,
      generateText,
    });

    expect(missing).toEqual([]);
    expect(blank).toEqual([]);
    expect(generateText).not.toHaveBeenCalled();
  });
});
