// @vitest-environment jsdom
// 会议说话人管理面板（Task 10）。
import { createElement, type ComponentProps } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { MeetingSegment, MeetingSpeaker, MeetingVoiceProfile } from "@quin/shared";

import { MeetingSpeakerManager } from "@/v4/meeting/MeetingSpeakerManager.js";

// 本次不补 locale 文件，测试里用最小 label 映射做 {name} 等插值。
const LABELS: Record<string, string> = {
  "meeting.speaker.managerTitle": "说话人",
  "meeting.speaker.searchPlaceholder": "搜索说话人",
  "meeting.speaker.undo": "撤销上一步",
  "meeting.speaker.guessTitle": "AI 猜名",
  "meeting.speaker.guessRunning": "猜名中…",
  "meeting.speaker.anonymous": "本场匿名",
  "meeting.speaker.anonymousHint": "匿名时只显示「发言人 N」",
  "meeting.speaker.empty": "没有匹配的说话人",
  "meeting.speaker.rename": "姓名",
  "meeting.speaker.namePlaceholder": "输入说话人姓名",
  "meeting.speaker.mergeInto": "合并到",
  "meeting.speaker.guessBadge": "AI 猜：{name}",
  "meeting.speaker.guessReject": "不是 TA",
  "meeting.speaker.libraryLinked": "声纹库：{name}",
  "meeting.speaker.librarySuggestion": "像声纹库里的「{name}」",
  "meeting.speaker.libraryUse": "是 TA",
  "meeting.speaker.libraryDismiss": "忽略",
  "meeting.speaker.libraryRegister": "记住这个声音",
  "meeting.speaker.libraryRegisterTitle": "记住这个声音？",
  "meeting.speaker.libraryRegisterConfirm": "只保存声纹向量到本机，不保存音频，不同步云端。",
  "meeting.speaker.libraryRegisterName": "姓名",
  "meeting.speaker.librarySection": "声纹库",
  "meeting.speaker.libraryEmpty": "声纹库为空",
  "meeting.speaker.libraryRemove": "删除",
  "common.cancel": "取消",
  "common.confirm": "确认",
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

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

afterAll(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, "hasPointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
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
    createdAtMs: 1_700_000_000_100,
  },
  // 已合并的说话人不作为根说话人出现在列表里。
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

type ManagerProps = ComponentProps<typeof MeetingSpeakerManager>;

function renderManager(overrides: Partial<ManagerProps> = {}) {
  return render(
    createElement(MeetingSpeakerManager, {
      meetingId: "m1",
      speakers: baseSpeakers,
      anonymous: false,
      canEdit: true,
      label,
      ...overrides,
    }),
  );
}

describe("MeetingSpeakerManager", () => {
  it("只渲染未合并的根说话人，显示姓名与「发言人 N」", () => {
    renderManager();

    expect(screen.getByText("张三")).toBeTruthy();
    expect(screen.getByText("发言人 2")).toBeTruthy();
    expect(screen.queryByText("赵六")).toBeNull();
  });

  it("搜索按姓名/编号过滤，无匹配显示空态", () => {
    renderManager();

    const search = screen.getByLabelText("搜索说话人");
    fireEvent.change(search, { target: { value: "王五" } });
    expect(screen.getByText("没有匹配的说话人")).toBeTruthy();

    fireEvent.change(search, { target: { value: "2" } });
    expect(screen.getByText("发言人 2")).toBeTruthy();
    expect(screen.queryByText("张三")).toBeNull();
  });

  it("姓名输入回车保存调用 onRename，输入法组合中的回车不提交", () => {
    const onRename = vi.fn();
    renderManager({ onRename });

    const input = screen.getAllByLabelText("姓名")[0]!;
    expect((input as HTMLInputElement).value).toBe("张三");

    fireEvent.change(input, { target: { value: "  李四 " } });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onRename).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onRename).toHaveBeenCalledTimes(1);
    expect(onRename).toHaveBeenCalledWith("remote-1", "李四");
  });

  it("点「记住这个声音」弹确认 Dialog，确认后调用 onRegisterVoice", async () => {
    const onRegisterVoice = vi.fn();
    renderManager({ onRegisterVoice });

    fireEvent.click(screen.getAllByRole("button", { name: "记住这个声音" })[0]!);
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("记住这个声音？");
    expect(dialog.textContent).toContain("只保存声纹向量到本机，不保存音频，不同步云端。");
    const nameInput = screen.getByLabelText("姓名", { selector: "input[placeholder='姓名']" });
    expect((nameInput as HTMLInputElement).value).toBe("张三");

    fireEvent.click(screen.getByRole("button", { name: "确认" }));
    expect(onRegisterVoice).toHaveBeenCalledTimes(1);
    expect(onRegisterVoice).toHaveBeenCalledWith("remote-1", "张三");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("声纹库建议：点「是 TA」调用 onUseSuggestion，点「忽略」隐藏建议", () => {
    const onUseSuggestion = vi.fn();
    const speakers: MeetingSpeaker[] = [
      baseSpeakers[0]!,
      {
        ...baseSpeakers[1]!,
        voiceSuggestion: { voiceId: "v1", name: "王五", similarity: 0.58 },
      },
    ];
    renderManager({ speakers, onUseSuggestion });

    expect(screen.getByText("像声纹库里的「王五」")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "是 TA" }));
    expect(onUseSuggestion).toHaveBeenCalledWith("remote-2");

    fireEvent.click(screen.getByRole("button", { name: "忽略" }));
    expect(screen.queryByText("像声纹库里的「王五」")).toBeNull();
  });

  it("未否决的猜名显示徽标与证据，「不是 TA」调用 onRejectGuess", () => {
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
    renderManager({ speakers, onRejectGuess });

    expect(screen.getByText("AI 猜：张三丰")).toBeTruthy();
    expect(screen.getByTitle("大家好，我是张三丰")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "不是 TA" }));
    expect(onRejectGuess).toHaveBeenCalledWith("remote-1");
  });

  it("点「撤销上一步」调用 onUndo；返回 false 后按钮禁用", async () => {
    const onUndo = vi.fn(async () => false);
    renderManager({ onUndo });

    const undoButton = screen.getByRole("button", { name: "撤销上一步" });
    expect((undoButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(undoButton);
    expect(onUndo).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect((undoButton as HTMLButtonElement).disabled).toBe(true);
    });
  });

  it("撤销被禁用后，逐字稿 segments 变化会重新启用按钮（speakers 未变）", async () => {
    const segments: MeetingSegment[] = [
      {
        id: "s1",
        meetingId: "m1",
        source: "remote",
        startMs: 1_000,
        endMs: 2_000,
        text: "先过一下这周进度",
        speaker: "remote-1",
        createdAtMs: 1_700_000_001_000,
      },
    ];
    const onUndo = vi.fn(async () => false);
    const baseProps: ManagerProps = {
      meetingId: "m1",
      speakers: baseSpeakers,
      segments,
      anonymous: false,
      canEdit: true,
      label,
      onUndo,
    };
    const view = render(createElement(MeetingSpeakerManager, baseProps));
    const undoButton = screen.getByRole("button", { name: "撤销上一步" });

    fireEvent.click(undoButton);
    await waitFor(() => {
      expect((undoButton as HTMLButtonElement).disabled).toBe(true);
    });

    // 改派/编辑逐字稿只改 segments，speakers 保持不变。
    view.rerender(
      createElement(MeetingSpeakerManager, {
        ...baseProps,
        segments: [{ ...segments[0]!, speaker: "remote-2", text: "改派后的文本" }],
      }),
    );
    await waitFor(() => {
      expect((undoButton as HTMLButtonElement).disabled).toBe(false);
    });
  });

  it("撤销回调抛错（IPC 异常）时不永久禁用按钮，可再次点击", async () => {
    const onUndo = vi.fn(async (): Promise<boolean> => true);
    onUndo.mockRejectedValueOnce(new Error("undo boom"));
    renderManager({ onUndo });

    const undoButton = screen.getByRole("button", { name: "撤销上一步" });
    fireEvent.click(undoButton);
    await waitFor(() => {
      expect(onUndo).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect((undoButton as HTMLButtonElement).disabled).toBe(false);
    });
    fireEvent.click(undoButton);
    await waitFor(() => {
      expect(onUndo).toHaveBeenCalledTimes(2);
    });
  });

  it("合并到 Select 只列出其它根说话人，选中后调用 onMerge", async () => {
    const onMerge = vi.fn();
    renderManager({ onMerge });

    const trigger = screen.getAllByRole("combobox", { name: "合并到" })[0]!;
    fireEvent.click(trigger);
    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]?.textContent).toBe("发言人 2");

    fireEvent.click(options[0]!);
    expect(onMerge).toHaveBeenCalledWith("remote-1", "remote-2");
  });

  it("本场匿名 Switch 切换调用 onToggleAnonymous", () => {
    const onToggleAnonymous = vi.fn();
    renderManager({ onToggleAnonymous });

    const toggle = screen.getByRole("switch", { name: "本场匿名" });
    fireEvent.click(toggle);
    expect(onToggleAnonymous).toHaveBeenCalledWith(true);
  });

  it("AI 猜名按钮点击调用 onGuess，执行中禁用并显示 running 文案", async () => {
    let resolveGuess: (() => void) | undefined;
    const onGuess = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveGuess = resolve;
        }),
    );
    renderManager({ onGuess });

    const guessButton = screen.getByRole("button", { name: "AI 猜名" });
    fireEvent.click(guessButton);
    expect(onGuess).toHaveBeenCalledTimes(1);
    const running = await screen.findByRole("button", { name: "猜名中…" });
    expect((running as HTMLButtonElement).disabled).toBe(true);

    resolveGuess?.();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "AI 猜名" })).toBeTruthy();
    });
  });

  it("底部声纹库默认收起，展开后显示条目并可重命名/删除", async () => {
    const onRenameVoiceLibraryEntry = vi.fn();
    const onRemoveVoiceLibraryEntry = vi.fn();
    const voiceLibrary: MeetingVoiceProfile[] = [
      { id: "v1", name: "王五", embedding: [0.1, 0.2], samples: 3, updatedAtMs: 1 },
    ];
    renderManager({
      voiceLibrary,
      onRenameVoiceLibraryEntry,
      onRemoveVoiceLibraryEntry,
    });

    expect(screen.queryByText("王五")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "声纹库" }));
    expect(screen.getByText("王五")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    expect(onRemoveVoiceLibraryEntry).toHaveBeenCalledWith("v1");

    fireEvent.click(screen.getByRole("button", { name: "姓名" }));
    // 控制台行与声纹库行都有「姓名」标签，这里按当前值锁定声纹库内的行内输入框。
    const renameInput = screen
      .getAllByLabelText("姓名")
      .find((element) => (element as HTMLInputElement).value === "王五")!;
    fireEvent.change(renameInput, { target: { value: "王大五" } });
    fireEvent.keyDown(renameInput, { key: "Enter" });
    expect(onRenameVoiceLibraryEntry).toHaveBeenCalledWith("v1", "王大五");
  });

  it("未传回调时控件禁用或隐藏，不崩溃", () => {
    renderManager();

    expect((screen.getByRole("button", { name: "撤销上一步" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect((screen.getByRole("button", { name: "AI 猜名" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect((screen.getByRole("switch", { name: "本场匿名" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(screen.queryByRole("button", { name: "记住这个声音" })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "合并到" })).toBeNull();
  });
});
