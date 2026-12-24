// @vitest-environment jsdom
// 会议字幕说话人标签、配色与标签菜单（Task 9）。
import { createElement, createRef, type ComponentProps } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { MeetingSegment, MeetingSpeaker } from "@quin/shared";

import { MeetingSubtitles } from "@/v4/meeting/MeetingSubtitles.js";
import {
  MEETING_SPEAKER_TONES,
  speakerInitial,
  speakerToneOf,
} from "@/v4/meeting/meetingSpeakerPalette.js";

// 本次不补 locale 文件，测试里用最小 label 映射做 {name} 等插值。
const LABELS: Record<string, string> = {
  "meeting.source.local": "本机",
  "meeting.source.remote": "远端",
  "meeting.speaker.remoteLabel": "远端 · {name}",
  "meeting.speaker.namePlaceholder": "输入说话人姓名",
  "meeting.speaker.guessBadge": "AI 猜：{name}",
  "meeting.speaker.assignNone": "未识别（仅显示远端）",
  "meeting.speaker.guessReject": "不是 TA",
  "meeting.segment.edit": "编辑文本",
  "meeting.segment.save": "保存",
  "meeting.segment.cancel": "取消",
  "meeting.segment.remove": "删除这句",
};

function label(id: string, values?: Record<string, string>): string {
  const template = LABELS[id] ?? id;
  return template.replace(/\{(\w+)\}/gu, (_match, key: string) => values?.[key] ?? `{${key}}`);
}

beforeAll(() => {
  vi.stubGlobal("PointerEvent", MouseEvent);
  vi.stubGlobal(
    "ResizeObserver",
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Object.defineProperties(HTMLElement.prototype, {
    hasPointerCapture: { configurable: true, value: () => false },
    releasePointerCapture: { configurable: true, value: () => {} },
    scrollIntoView: { configurable: true, value: () => {} },
    setPointerCapture: { configurable: true, value: () => {} },
  });
});

const baseSpeakers: MeetingSpeaker[] = [
  {
    meetingId: "m1",
    speakerId: "remote-1",
    source: "remote",
    number: 1,
    name: "张三",
    createdAtMs: 1_700_000_000_000,
  },
  {
    meetingId: "m1",
    speakerId: "remote-2",
    source: "remote",
    number: 2,
    name: "王五",
    createdAtMs: 1_700_000_000_100,
  },
  // 已合并到 remote-1 的说话人：不应出现在「合并到」「改派这句」的候选项里。
  {
    meetingId: "m1",
    speakerId: "remote-3",
    source: "remote",
    number: 3,
    name: "赵六",
    mergedInto: "remote-1",
    createdAtMs: 1_700_000_000_200,
  },
];

const baseSegments: MeetingSegment[] = [
  {
    id: "s1",
    meetingId: "m1",
    source: "local",
    startMs: 1_000,
    endMs: 2_000,
    text: "本机说话",
    createdAtMs: 1,
  },
  {
    id: "s2",
    meetingId: "m1",
    source: "remote",
    speaker: "remote-1",
    startMs: 3_000,
    endMs: 4_000,
    text: "远端张三的话",
    createdAtMs: 2,
  },
  {
    id: "s3",
    meetingId: "m1",
    source: "remote",
    startMs: 5_000,
    endMs: 6_000,
    text: "远端未识别的话",
    createdAtMs: 3,
  },
];

type SubtitlesProps = ComponentProps<typeof MeetingSubtitles>;

function renderSubtitles(overrides: Partial<SubtitlesProps> = {}) {
  return render(
    createElement(MeetingSubtitles, {
      segments: baseSegments,
      recordingActive: false,
      label,
      scrollRef: createRef<HTMLDivElement>(),
      speakers: baseSpeakers,
      ...overrides,
    }),
  );
}

/** 点击「远端 · 张三」标签按钮打开菜单，并返回改名输入框。 */
async function openSpeakerMenu(name: RegExp = /远端 · 张三/u) {
  fireEvent.click(screen.getByRole("button", { name }));
  return await screen.findByLabelText("meeting.speaker.rename");
}

afterEach(() => {
  cleanup();
});

afterAll(() => {
  vi.unstubAllGlobals();
  // beforeAll 直接定义在 HTMLElement.prototype 上的 4 个属性，vi.unstubAllGlobals 还原不了，这里手动删除。
  Reflect.deleteProperty(HTMLElement.prototype, "hasPointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
});

describe("会议字幕说话人标签", () => {
  it("按来源与说话人显示标签：本机、远端 · 张三、远端", () => {
    renderSubtitles();

    expect(screen.getByText("本机")).toBeTruthy();
    expect(screen.getByText("远端 · 张三")).toBeTruthy();
    expect(screen.getByText("远端")).toBeTruthy();
    // 首字小圆徽
    expect(screen.getByText("张")).toBeTruthy();
    // 只有带 speaker 的远端标签是可点击按钮
    expect(screen.getByRole("button", { name: /远端 · 张三/u })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "本机" })).toBeNull();
    expect(screen.queryByRole("button", { name: "远端" })).toBeNull();
  });

  it("匿名时忽略姓名，只显示「发言人 N」", () => {
    renderSubtitles({ anonymous: true });
    expect(screen.getByText("远端 · 发言人 1")).toBeTruthy();
    expect(screen.queryByText("远端 · 张三")).toBeNull();
  });

  it("按显示模式展示「姓名（发言人 N）」", () => {
    renderSubtitles({ displayMode: "name-number" });
    expect(screen.getByText("远端 · 张三（发言人 1）")).toBeTruthy();
  });

  it("speakers 缺省时，带 speaker 的远端片段回退为「远端 · 发言人 1」", () => {
    renderSubtitles({ speakers: undefined });
    expect(screen.getByText("本机")).toBeTruthy();
    expect(screen.getByText("远端 · 发言人 1")).toBeTruthy();
    expect(screen.getByText("远端")).toBeTruthy();
  });
});

describe("说话人标签菜单", () => {
  it("点击标签打开菜单，输入新名回车调用 onRenameSpeaker", async () => {
    const onRenameSpeaker = vi.fn();
    renderSubtitles({ onRenameSpeaker });

    const input = await openSpeakerMenu();
    expect(input.getAttribute("placeholder")).toBe("输入说话人姓名");
    expect((input as HTMLInputElement).value).toBe("张三");

    fireEvent.change(input, { target: { value: " 李四 " } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onRenameSpeaker).toHaveBeenCalledTimes(1);
    expect(onRenameSpeaker).toHaveBeenCalledWith("remote-1", "李四");
  });

  it("输入法组合中的回车不提交改名", async () => {
    const onRenameSpeaker = vi.fn();
    renderSubtitles({ onRenameSpeaker });

    const input = await openSpeakerMenu();
    fireEvent.change(input, { target: { value: "李四" } });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onRenameSpeaker).not.toHaveBeenCalled();
  });

  it("清空名字回车以空串调用 onRenameSpeaker（清除语义）", async () => {
    const onRenameSpeaker = vi.fn();
    renderSubtitles({ onRenameSpeaker });

    const input = await openSpeakerMenu();
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onRenameSpeaker).toHaveBeenCalledWith("remote-1", "");
  });

  it("合并到只列出其它根说话人，选中后调用 onMergeSpeaker", async () => {
    const onMergeSpeaker = vi.fn();
    renderSubtitles({ onMergeSpeaker });

    await openSpeakerMenu();
    const trigger = await screen.findByRole("combobox", { name: "meeting.speaker.mergeInto" });
    fireEvent.click(trigger);

    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]?.textContent).toBe("王五");
    // 已合并到别处的说话人不作为合并目标出现
    expect(screen.queryByRole("option", { name: "赵六" })).toBeNull();

    fireEvent.click(options[0]!);
    expect(onMergeSpeaker).toHaveBeenCalledWith("remote-1", "remote-2");
  });

  it("改派这句可选「未识别」或其它根说话人，调用 onAssignSegment", async () => {
    const onAssignSegment = vi.fn();
    renderSubtitles({ onAssignSegment });

    await openSpeakerMenu();
    const trigger = await screen.findByRole("combobox", { name: "meeting.speaker.assignSegment" });
    fireEvent.click(trigger);

    const noneOption = await screen.findByRole("option", { name: "未识别（仅显示远端）" });
    fireEvent.click(noneOption);
    expect(onAssignSegment).toHaveBeenLastCalledWith("s2", null);

    fireEvent.click(trigger);
    const otherOption = await screen.findByRole("option", { name: "王五" });
    // 已合并的说话人不出现在改派候选项里
    expect(screen.queryByRole("option", { name: "赵六" })).toBeNull();
    fireEvent.click(otherOption);
    expect(onAssignSegment).toHaveBeenLastCalledWith("s2", "remote-2");
  });

  it("存在未否决的 AI 猜名时显示证据，「不是 TA」调用 onRejectGuess", async () => {
    const onRejectGuess = vi.fn();
    const speakers: MeetingSpeaker[] = [
      {
        meetingId: "m1",
        speakerId: "remote-1",
        source: "remote",
        number: 1,
        guess: { name: "张三丰", evidence: "大家好，我是张三丰", guessedAtMs: 10 },
        createdAtMs: 1,
      },
      baseSpeakers[1]!,
    ];
    renderSubtitles({ speakers, onRejectGuess });

    fireEvent.click(screen.getByRole("button", { name: /远端 · 张三丰/u }));
    expect(await screen.findByText("AI 猜：张三丰")).toBeTruthy();
    expect(screen.getByText("大家好，我是张三丰")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "不是 TA" }));
    expect(onRejectGuess).toHaveBeenCalledWith("remote-1");
  });

  it("已否决的猜名不再显示证据", async () => {
    const speakers: MeetingSpeaker[] = [
      {
        meetingId: "m1",
        speakerId: "remote-1",
        source: "remote",
        number: 1,
        guess: {
          name: "张三丰",
          evidence: "大家好，我是张三丰",
          guessedAtMs: 10,
          rejectedAtMs: 20,
        },
        createdAtMs: 1,
      },
      baseSpeakers[1]!,
    ];
    renderSubtitles({ speakers });

    fireEvent.click(screen.getByRole("button", { name: /远端 · 发言人 1/u }));
    await screen.findByLabelText("meeting.speaker.rename");
    expect(screen.queryByText("AI 猜：张三丰")).toBeNull();
    expect(screen.queryByText("大家好，我是张三丰")).toBeNull();
  });

  it("编辑文本：行内 textarea 回车保存调用 onEditSegment", async () => {
    const onEditSegment = vi.fn();
    renderSubtitles({ onEditSegment });

    await openSpeakerMenu();
    fireEvent.click(await screen.findByRole("button", { name: "编辑文本" }));

    const textarea = await screen.findByLabelText("编辑文本");
    expect((textarea as HTMLTextAreaElement).value).toBe("远端张三的话");

    fireEvent.change(textarea, { target: { value: "修改后的文本" } });
    fireEvent.keyDown(textarea, { key: "Enter" });

    expect(onEditSegment).toHaveBeenCalledTimes(1);
    expect(onEditSegment).toHaveBeenCalledWith("s2", "修改后的文本");
    expect(screen.queryByLabelText("编辑文本")).toBeNull();
  });

  it("编辑文本：Esc 取消不保存；保存按钮可提交", async () => {
    const onEditSegment = vi.fn();
    renderSubtitles({ onEditSegment });

    await openSpeakerMenu();
    fireEvent.click(await screen.findByRole("button", { name: "编辑文本" }));
    const textarea = await screen.findByLabelText("编辑文本");
    fireEvent.change(textarea, { target: { value: "不要保存" } });
    fireEvent.keyDown(textarea, { key: "Escape" });
    expect(onEditSegment).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("编辑文本")).toBeNull();

    await openSpeakerMenu();
    fireEvent.click(await screen.findByRole("button", { name: "编辑文本" }));
    const again = await screen.findByLabelText("编辑文本");
    fireEvent.change(again, { target: { value: "点保存提交" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(onEditSegment).toHaveBeenCalledTimes(1);
    expect(onEditSegment).toHaveBeenCalledWith("s2", "点保存提交");
  });

  it("编辑文本：textarea 失焦保存调用 onEditSegment", async () => {
    const onEditSegment = vi.fn();
    renderSubtitles({ onEditSegment });

    await openSpeakerMenu();
    fireEvent.click(await screen.findByRole("button", { name: "编辑文本" }));
    const textarea = await screen.findByLabelText("编辑文本");
    fireEvent.change(textarea, { target: { value: "失焦保存的文本" } });
    fireEvent.blur(textarea);

    expect(onEditSegment).toHaveBeenCalledTimes(1);
    expect(onEditSegment).toHaveBeenCalledWith("s2", "失焦保存的文本");
    expect(screen.queryByLabelText("编辑文本")).toBeNull();
  });

  it("编辑文本：回车保存后再失焦不重复提交", async () => {
    const onEditSegment = vi.fn();
    renderSubtitles({ onEditSegment });

    await openSpeakerMenu();
    fireEvent.click(await screen.findByRole("button", { name: "编辑文本" }));
    const textarea = await screen.findByLabelText("编辑文本");
    fireEvent.change(textarea, { target: { value: "只提交一次" } });
    fireEvent.keyDown(textarea, { key: "Enter" });
    // 回车保存后编辑器已关闭，再派发 blur 不应二次调用
    fireEvent.blur(textarea);

    expect(onEditSegment).toHaveBeenCalledTimes(1);
    expect(onEditSegment).toHaveBeenCalledWith("s2", "只提交一次");
  });

  it("删除这句调用 onRemoveSegment", async () => {
    const onRemoveSegment = vi.fn();
    renderSubtitles({ onRemoveSegment });

    await openSpeakerMenu();
    fireEvent.click(await screen.findByRole("button", { name: "删除这句" }));
    expect(onRemoveSegment).toHaveBeenCalledWith("s2");
  });

  it("未提供回调时菜单可打开且操作不崩溃", async () => {
    renderSubtitles();

    const input = await openSpeakerMenu();
    fireEvent.change(input, { target: { value: "李四" } });
    fireEvent.keyDown(input, { key: "Enter" });
    // 未传回调时不渲染编辑/删除入口
    expect(screen.queryByRole("button", { name: "编辑文本" })).toBeNull();
    expect(screen.queryByRole("button", { name: "删除这句" })).toBeNull();
  });
});

describe("说话人配色与首字", () => {
  it("speakerToneOf 按编号 1 起始循环取色，非法编号回退第一色", () => {
    expect(speakerToneOf(1)).toBe(MEETING_SPEAKER_TONES[0]);
    expect(speakerToneOf(2)).toBe(MEETING_SPEAKER_TONES[1]);
    expect(speakerToneOf(3)).toBe(MEETING_SPEAKER_TONES[2]);
    expect(speakerToneOf(4)).toBe(MEETING_SPEAKER_TONES[3]);
    expect(speakerToneOf(5)).toBe(MEETING_SPEAKER_TONES[0]);
    expect(speakerToneOf(undefined)).toBe(MEETING_SPEAKER_TONES[0]);
    expect(speakerToneOf(0)).toBe(MEETING_SPEAKER_TONES[0]);
    expect(speakerToneOf(-3)).toBe(MEETING_SPEAKER_TONES[0]);
  });

  it("speakerInitial 取首个完整字符，拉丁字母转大写，空名回退 ?", () => {
    expect(speakerInitial(" 张三")).toBe("张");
    expect(speakerInitial("alice")).toBe("A");
    expect(speakerInitial("")).toBe("?");
    expect(speakerInitial("   ")).toBe("?");
    // 代理对按完整字符处理，不截成半个
    expect(speakerInitial("𠀀abc")).toBe("𠀀");
  });
});
