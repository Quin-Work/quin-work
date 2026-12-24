// @vitest-environment jsdom
// 会议助手主视图：列表/详情/空态的渲染契约（P1）。
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type {
  MeetingCaptureEvent,
  MeetingDetail,
  MeetingListEntry,
  MeetingRecord,
  MeetingVoiceProfile,
} from "@quin/shared";

const mocks = vi.hoisted(() => ({
  meetingList: vi.fn(),
  meetingDetail: vi.fn(),
  meetingStart: vi.fn(),
  meetingSetStatus: vi.fn(),
  meetingRename: vi.fn(),
  meetingDelete: vi.fn(),
  meetingFeedAudio: vi.fn(),
  meetingSettings: vi.fn(),
  meetingUpdateSettings: vi.fn(),
  meetingUpdate: vi.fn(),
  meetingSpeakerRename: vi.fn(),
  meetingSpeakerMerge: vi.fn(),
  meetingSpeakerAssignSegment: vi.fn(),
  meetingSpeakerUndo: vi.fn(),
  meetingSpeakerRejectGuess: vi.fn(),
  meetingSpeakerRegisterVoice: vi.fn(),
  meetingSpeakerUseSuggestion: vi.fn(),
  meetingVoiceLibraryList: vi.fn(),
  meetingVoiceLibraryRename: vi.fn(),
  meetingVoiceLibraryRemove: vi.fn(),
  meetingSegmentEdit: vi.fn(),
  meetingSegmentRemove: vi.fn(),
  meetingExport: vi.fn(),
  onMeetingEvent: vi.fn(() => () => {}),
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: ({ id }: { id: string }) => id } }),
}));
vi.mock("@/hooks/usePlatform.js", () => ({
  useOptionalPlatform: () => mocks,
  usePlatform: () => mocks,
}));
// MeetingAssistantProvider 通过 useSettings 读语音/转写设置；真实实现依赖 ServiceProvider。
vi.mock("@/hooks/useSettingService.js", () => ({
  useSettings: () => ({ settings: {}, loading: false, update: vi.fn() }),
}));
// 录音门禁与 PCM 采集在 jsdom 下不可用：强制视为可录，并替换掉音频采样器。
vi.mock("@/v4/meeting/useMeetingTranscriptionReadiness.js", () => ({
  useMeetingTranscriptionReadiness: () => ({
    localTranscriptionEnabled: false,
    providerView: null,
    remoteAsrReady: true,
    recordingReady: true,
  }),
}));
vi.mock("@/v4/meeting/meetingPcmTap.js", () => ({
  MeetingPcmTap: class MeetingPcmTapMock {
    start() {}
    stop() {}
  },
}));

import { MeetingAssistantProvider } from "@/v4/meeting/MeetingAssistantProvider.js";
import { MeetingMainView } from "@/v4/meeting/MeetingMainView.js";

const entry: MeetingListEntry = {
  meeting: {
    id: "m1",
    title: "项目周会",
    status: "ended",
    startedAtMs: 1_700_000_000_000,
    endedAtMs: 1_700_000_600_000,
    durationMs: 600_000,
    createdAtMs: 1_700_000_000_000,
    updatedAtMs: 1_700_000_600_000,
  },
  segmentCount: 2,
  hasSummary: false,
};

const detail: MeetingDetail = {
  meeting: entry.meeting,
  segments: [
    {
      id: "s1",
      meetingId: "m1",
      source: "local",
      startMs: 1_000,
      endMs: 2_000,
      text: "先过一下这周进度",
      createdAtMs: 1_700_000_001_000,
    },
    {
      id: "s2",
      meetingId: "m1",
      source: "remote",
      startMs: 3_000,
      endMs: 4_000,
      text: "远端：接口周三联调完",
      createdAtMs: 1_700_000_003_000,
    },
  ],
  todos: [],
};

function renderView() {
  return render(
    createElement(
      MeetingAssistantProvider,
      null,
      createElement(MeetingMainView),
    ),
  );
}

// Radix Popover/Select 在 jsdom 下依赖这些浏览器 API。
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

afterAll(() => {
  vi.unstubAllGlobals();
  // beforeAll 直接定义在 HTMLElement.prototype 上的属性，vi.unstubAllGlobals 还原不了，手动删除。
  Reflect.deleteProperty(HTMLElement.prototype, "hasPointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  // onMeetingEvent 的测试专用实现不跨用例残留（默认返回空取消订阅）。
  mocks.onMeetingEvent.mockImplementation(() => () => {});
  Reflect.deleteProperty(navigator, "mediaDevices");
});

describe("会议助手主视图", () => {
  it("没有会议时显示空态与开始入口", async () => {
    mocks.meetingList.mockResolvedValue([]);
    renderView();

    await waitFor(() => {
      expect(screen.getByText("meeting.list.empty")).toBeTruthy();
    });
    expect(screen.getByText("meeting.empty.title")).toBeTruthy();
  });

  it("列出会议并加载详情，按时间顺序显示字幕与来源", async () => {
    mocks.meetingList.mockResolvedValue([entry]);
    mocks.meetingDetail.mockResolvedValue(detail);
    renderView();

    const item = await screen.findByText("项目周会");
    fireEvent.click(item);

    await waitFor(() => {
      expect(screen.getByText("先过一下这周进度")).toBeTruthy();
    });
    expect(screen.getByText("远端：接口周三联调完")).toBeTruthy();
    expect(screen.getByText("meeting.source.local")).toBeTruthy();
    expect(screen.getByText("meeting.source.remote")).toBeTruthy();
    expect(mocks.meetingDetail).toHaveBeenCalledWith("m1");
  });

  it("直播会议（自动选中）在顶栏改名后标题同步刷新（I-1）", async () => {
    // jsdom 没有 mediaDevices：给麦克风采集一个空流桩。
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [],
          getAudioTracks: () => [],
        }),
      },
    });
    let liveTitle = "旧标题";
    const liveMeeting: MeetingRecord = {
      id: "live1",
      title: liveTitle,
      status: "recording",
      startedAtMs: 1_700_000_000_000,
      durationMs: 0,
      createdAtMs: 1_700_000_000_000,
      updatedAtMs: 1_700_000_000_000,
    };
    mocks.meetingList.mockResolvedValue([]);
    mocks.meetingSettings.mockResolvedValue(null);
    mocks.meetingStart.mockResolvedValue(liveMeeting);
    // 模拟 DB：改名写入后，详情与列表重新拉取都能拿到新标题。
    mocks.meetingUpdate.mockImplementation(async (payload: { meetingId: string; title?: string }) => {
      if (payload.title) liveTitle = payload.title;
      return { ...liveMeeting, title: liveTitle };
    });
    mocks.meetingDetail.mockImplementation(async () => ({
      meeting: { ...liveMeeting, title: liveTitle },
      segments: [],
      todos: [],
    }));

    renderView();
    // 点击「开始」触发 Provider.start，meetingStart 返回录制中的会议并被自动选中。
    const startButtons = await screen.findAllByRole("button", { name: "meeting.start" });
    fireEvent.click(startButtons[0]!);

    const titleSpan = await screen.findByText("旧标题");
    fireEvent.click(titleSpan);
    const input = screen.getByRole("textbox", { name: "meeting.action.rename" });
    fireEvent.change(input, { target: { value: "新标题" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(mocks.meetingUpdate).toHaveBeenCalledWith({ meetingId: "live1", title: "新标题" });
    });
    // 顶栏（shownMeeting 来自 assistant.meeting）必须刷新为新标题。
    await waitFor(() => {
      expect(screen.getByText("新标题")).toBeTruthy();
    });
  });

  it("直播会议结束后编辑逐字稿/改派：界面从 detail 刷新为新内容（C-1）", async () => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [],
          getAudioTracks: () => [],
        }),
      },
    });
    const liveMeeting: MeetingRecord = {
      id: "live1",
      title: "实时会议",
      status: "recording",
      startedAtMs: 1_700_000_000_000,
      durationMs: 0,
      createdAtMs: 1_700_000_000_000,
      updatedAtMs: 1_700_000_000_000,
    };
    let status: MeetingRecord["status"] = "recording";
    let text = "结束前的旧文本";
    let assignedSpeaker: string | null = "remote-1";
    const liveDetail = (): MeetingDetail => ({
      meeting: { ...liveMeeting, status, updatedAtMs: 1_700_000_000_100 },
      segments: [
        {
          id: "ls1",
          meetingId: "live1",
          source: "remote",
          startMs: 1_000,
          endMs: 2_000,
          text,
          ...(assignedSpeaker ? { speaker: assignedSpeaker } : {}),
          createdAtMs: 1,
        },
      ],
      speakers: [
        {
          meetingId: "live1",
          speakerId: "remote-1",
          source: "remote",
          number: 1,
          name: "张三",
          createdAtMs: 1,
        },
      ],
      todos: [],
    });
    mocks.meetingList.mockResolvedValue([]);
    mocks.meetingSettings.mockResolvedValue(null);
    mocks.meetingStart.mockResolvedValue(liveMeeting);
    mocks.meetingSetStatus.mockImplementation(async () => {
      status = "ended";
    });
    mocks.meetingDetail.mockImplementation(async () => liveDetail());
    mocks.meetingSegmentEdit.mockImplementation(async ({ text: next }: { text: string }) => {
      text = next;
      return null;
    });
    mocks.meetingSpeakerAssignSegment.mockImplementation(
      async ({ speakerId }: { speakerId: string | null }) => {
        assignedSpeaker = speakerId;
      },
    );

    renderView();
    const startButtons = await screen.findAllByRole("button", { name: "meeting.start" });
    fireEvent.click(startButtons[0]!);
    // 结束录制：isLiveMeeting 收窄为 false，字幕改从 detail.segments 读取。
    fireEvent.click(await screen.findByRole("button", { name: "meeting.end" }));
    await screen.findByText("结束前的旧文本");

    // 结束后编辑逐字稿：loadDetail 刷新 detail.segments 后界面必须显示新文本。
    fireEvent.click(await screen.findByRole("button", { name: "meeting.speaker.remoteLabel" }));
    fireEvent.click(await screen.findByRole("button", { name: "meeting.segment.edit" }));
    const textarea = await screen.findByLabelText("meeting.segment.edit");
    fireEvent.change(textarea, { target: { value: "结束后的新文本" } });
    fireEvent.keyDown(textarea, { key: "Enter" });
    await waitFor(() => {
      expect(mocks.meetingSegmentEdit).toHaveBeenCalledWith({
        meetingId: "live1",
        segmentId: "ls1",
        text: "结束后的新文本",
      });
    });
    await waitFor(() => {
      expect(screen.getByText("结束后的新文本")).toBeTruthy();
    });

    // 结束后改派为「未识别」：标签也随 detail 刷新为纯来源。
    fireEvent.click(await screen.findByRole("button", { name: "meeting.speaker.remoteLabel" }));
    fireEvent.click(
      await screen.findByRole("combobox", { name: "meeting.speaker.assignSegment" }),
    );
    fireEvent.click(await screen.findByRole("option", { name: "meeting.speaker.assignNone" }));
    await waitFor(() => {
      expect(mocks.meetingSpeakerAssignSegment).toHaveBeenCalledWith({
        meetingId: "live1",
        segmentId: "ls1",
        speakerId: null,
      });
    });
    await waitFor(() => {
      expect(screen.getByText("meeting.source.remote")).toBeTruthy();
    });
  });

  it("直播录制中切换「本场匿名」：开关与字幕立即生效（C-2）", async () => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [],
          getAudioTracks: () => [],
        }),
      },
    });
    let anonymous = false;
    let detailUpdatedAt = 1_700_000_000_000;
    let emitEvent: ((event: MeetingCaptureEvent) => void) | undefined;
    mocks.onMeetingEvent.mockImplementation((handler: (event: MeetingCaptureEvent) => void) => {
      emitEvent = handler;
      return () => {};
    });
    const liveMeeting: MeetingRecord = {
      id: "live2",
      title: "直播会议",
      status: "recording",
      startedAtMs: 1_700_000_000_000,
      durationMs: 0,
      createdAtMs: 1_700_000_000_000,
      updatedAtMs: 1_700_000_000_000,
    };
    const liveDetail = (): MeetingDetail => ({
      meeting: {
        ...liveMeeting,
        updatedAtMs: detailUpdatedAt,
        ...(anonymous ? { speakerAnonymous: true } : {}),
      },
      segments: [],
      speakers: [
        {
          meetingId: "live2",
          speakerId: "remote-1",
          source: "remote",
          number: 1,
          name: "张三",
          createdAtMs: 1,
        },
      ],
      todos: [],
    });
    mocks.meetingList.mockResolvedValue([]);
    mocks.meetingSettings.mockResolvedValue(null);
    mocks.meetingStart.mockResolvedValue(liveMeeting);
    mocks.meetingUpdate.mockImplementation(
      async (payload: { meetingId: string; speakerAnonymous?: boolean }) => {
        if (payload.speakerAnonymous !== undefined) {
          anonymous = payload.speakerAnonymous;
          detailUpdatedAt = 1_700_000_000_500;
        }
        return null;
      },
    );
    mocks.meetingDetail.mockImplementation(async () => liveDetail());
    mocks.meetingVoiceLibraryList.mockResolvedValue([]);

    renderView();
    const startButtons = await screen.findAllByRole("button", { name: "meeting.start" });
    fireEvent.click(startButtons[0]!);
    await waitFor(() => {
      expect(mocks.meetingDetail).toHaveBeenCalledWith("live2");
    });
    // 模拟一条远端字幕实时事件：直播态 shownSegments 取 assistant.segments。
    act(() => {
      emitEvent?.({
        kind: "segment",
        segment: {
          id: "ls2",
          meetingId: "live2",
          source: "remote",
          startMs: 1_000,
          endMs: 2_000,
          text: "远端在说话",
          speaker: "remote-1",
          createdAtMs: 1,
        },
      });
    });
    // 匿名前标签首字圆徽为姓名「张」；匿名后应变为「发言人 1」的「发」。
    await screen.findByText("张");
    fireEvent.click(await screen.findByRole("button", { name: "meeting.speaker.managerTitle" }));
    const toggle = await screen.findByRole("switch", { name: "meeting.speaker.anonymous" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(mocks.meetingUpdate).toHaveBeenCalledWith({
        meetingId: "live2",
        speakerAnonymous: true,
      });
    });
    await waitFor(() => {
      expect(toggle.getAttribute("aria-checked")).toBe("true");
    });
    await waitFor(() => {
      expect(screen.getAllByText("发").length).toBeGreaterThan(0);
    });
  });
});

/** 带说话人注册表与已识别远端片段的详情（Task 11 接线用例共用）。 */
const speakerDetail: MeetingDetail = {
  ...detail,
  segments: [
    detail.segments[0]!,
    { ...detail.segments[1]!, speaker: "remote-1" },
  ],
  speakers: [
    {
      meetingId: "m1",
      speakerId: "remote-1",
      source: "remote",
      number: 1,
      name: "张三",
      createdAtMs: 1_700_000_000_000,
    },
  ],
};

/** 选中带说话人数据的会议并等待字幕渲染。 */
async function renderWithSpeakers() {
  mocks.meetingList.mockResolvedValue([entry]);
  mocks.meetingDetail.mockResolvedValue(speakerDetail);
  mocks.meetingVoiceLibraryList.mockResolvedValue([]);
  mocks.meetingSpeakerRename.mockResolvedValue(null);
  mocks.meetingSpeakerAssignSegment.mockResolvedValue(undefined);
  mocks.meetingSpeakerMerge.mockResolvedValue(undefined);
  mocks.meetingSpeakerRejectGuess.mockResolvedValue(undefined);
  mocks.meetingSegmentEdit.mockResolvedValue(null);
  mocks.meetingSegmentRemove.mockResolvedValue(true);
  mocks.meetingSpeakerUndo.mockResolvedValue(true);
  mocks.meetingUpdate.mockResolvedValue(entry.meeting);
  mocks.meetingSpeakerRegisterVoice.mockResolvedValue(null);
  mocks.meetingSpeakerUseSuggestion.mockResolvedValue(undefined);
  mocks.meetingVoiceLibraryRename.mockResolvedValue(null);
  mocks.meetingVoiceLibraryRemove.mockResolvedValue(true);
  renderView();
  const item = await screen.findByText("项目周会");
  fireEvent.click(item);
  await screen.findByText("远端：接口周三联调完");
}

/** 点击字幕里的说话人标签打开菜单，返回改名输入框。 */
async function openSpeakerMenu() {
  fireEvent.click(await screen.findByRole("button", { name: "meeting.speaker.remoteLabel" }));
  return await screen.findByLabelText("meeting.speaker.rename");
}

describe("会议主视图 · 说话人与逐字稿接线", () => {
  it("标签菜单改名：调用 meetingSpeakerRename 并随后刷新详情", async () => {
    await renderWithSpeakers();
    const input = await openSpeakerMenu();

    fireEvent.change(input, { target: { value: "李四" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(mocks.meetingSpeakerRename).toHaveBeenCalledWith({
        meetingId: "m1",
        speakerId: "remote-1",
        name: "李四",
      });
    });
    // 改名成功后应再拉一次详情（首次是选中会议时的加载）
    await waitFor(() => {
      expect(mocks.meetingDetail.mock.calls.length).toBeGreaterThan(1);
    });
  });

  it("改派这句：选择「未识别」调用 meetingSpeakerAssignSegment(speakerId=null)", async () => {
    await renderWithSpeakers();
    await openSpeakerMenu();

    const trigger = await screen.findByRole("combobox", {
      name: "meeting.speaker.assignSegment",
    });
    fireEvent.click(trigger);
    const noneOption = await screen.findByRole("option", {
      name: "meeting.speaker.assignNone",
    });
    fireEvent.click(noneOption);

    await waitFor(() => {
      expect(mocks.meetingSpeakerAssignSegment).toHaveBeenCalledWith({
        meetingId: "m1",
        segmentId: "s2",
        speakerId: null,
      });
    });
  });

  it("编辑文本：textarea 回车保存调用 meetingSegmentEdit", async () => {
    await renderWithSpeakers();
    await openSpeakerMenu();

    fireEvent.click(await screen.findByRole("button", { name: "meeting.segment.edit" }));
    const textarea = await screen.findByLabelText("meeting.segment.edit");
    fireEvent.change(textarea, { target: { value: "新文本" } });
    fireEvent.keyDown(textarea, { key: "Enter" });

    await waitFor(() => {
      expect(mocks.meetingSegmentEdit).toHaveBeenCalledWith({
        meetingId: "m1",
        segmentId: "s2",
        text: "新文本",
      });
    });
  });

  it("删除这句：调用 meetingSegmentRemove", async () => {
    await renderWithSpeakers();
    await openSpeakerMenu();

    fireEvent.click(await screen.findByRole("button", { name: "meeting.segment.remove" }));

    await waitFor(() => {
      expect(mocks.meetingSegmentRemove).toHaveBeenCalledWith({
        meetingId: "m1",
        segmentId: "s2",
      });
    });
  });

  it("说话人面板「撤销上一步」调用 meetingSpeakerUndo(meetingId)", async () => {
    await renderWithSpeakers();

    fireEvent.click(screen.getByRole("button", { name: "meeting.speaker.managerTitle" }));
    const undoButton = await screen.findByRole("button", { name: "meeting.speaker.undo" });
    fireEvent.click(undoButton);

    await waitFor(() => {
      expect(mocks.meetingSpeakerUndo).toHaveBeenCalledWith({ meetingId: "m1" });
    });
  });

  it("说话人面板匿名 Switch 切换调用 meetingUpdate(speakerAnonymous: true)", async () => {
    await renderWithSpeakers();

    fireEvent.click(screen.getByRole("button", { name: "meeting.speaker.managerTitle" }));
    const toggle = await screen.findByRole("switch", { name: "meeting.speaker.anonymous" });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(mocks.meetingUpdate).toHaveBeenCalledWith({
        meetingId: "m1",
        speakerAnonymous: true,
      });
    });
  });

  it("撤销返回 false 禁用后，编辑逐字稿刷新 segments 会让撤销按钮重新可用", async () => {
    await renderWithSpeakers();
    mocks.meetingSpeakerUndo.mockResolvedValueOnce(false);
    fireEvent.click(screen.getByRole("button", { name: "meeting.speaker.managerTitle" }));
    const undoButton = await screen.findByRole("button", { name: "meeting.speaker.undo" });
    expect((undoButton as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(undoButton);
    await waitFor(() => {
      expect((undoButton as HTMLButtonElement).disabled).toBe(true);
    });

    // 编辑逐字稿：speakers 不变，只有 detail.segments 的文本变化。
    mocks.meetingDetail.mockResolvedValueOnce({
      ...speakerDetail,
      segments: [
        speakerDetail.segments[0]!,
        { ...speakerDetail.segments[1]!, text: "编辑后的文本" },
      ],
    });
    // 说话人面板打开时面板内也有改名输入框，这里直接打开字幕标签菜单，不走 openSpeakerMenu。
    fireEvent.click(await screen.findByRole("button", { name: "meeting.speaker.remoteLabel" }));
    fireEvent.click(await screen.findByRole("button", { name: "meeting.segment.edit" }));
    const textarea = await screen.findByLabelText("meeting.segment.edit");
    fireEvent.change(textarea, { target: { value: "编辑后的文本" } });
    fireEvent.keyDown(textarea, { key: "Enter" });
    await waitFor(() => {
      expect(mocks.meetingSegmentEdit).toHaveBeenCalledWith({
        meetingId: "m1",
        segmentId: "s2",
        text: "编辑后的文本",
      });
    });

    await waitFor(() => {
      expect((undoButton as HTMLButtonElement).disabled).toBe(false);
    });
  });

  it("撤销 IPC 异常时按钮不被永久禁用，可再次点击", async () => {
    await renderWithSpeakers();
    mocks.meetingSpeakerUndo.mockRejectedValueOnce(new Error("undo boom"));
    fireEvent.click(screen.getByRole("button", { name: "meeting.speaker.managerTitle" }));
    const undoButton = await screen.findByRole("button", { name: "meeting.speaker.undo" });

    fireEvent.click(undoButton);
    await waitFor(() => {
      expect(mocks.meetingSpeakerUndo).toHaveBeenCalledTimes(1);
    });
    // 异常经 hook 捕获后返回 undefined（不触发禁用）；执行结束后按钮保持可点。
    await waitFor(() => {
      expect((undoButton as HTMLButtonElement).disabled).toBe(false);
    });
    fireEvent.click(undoButton);
    await waitFor(() => {
      expect(mocks.meetingSpeakerUndo).toHaveBeenCalledTimes(2);
    });
  });

  it("声纹库删除失败时不重拉列表，成功后重拉一次", async () => {
    await renderWithSpeakers();
    const profile: MeetingVoiceProfile = {
      id: "v1",
      name: "王五",
      embedding: [0.1, 0.2],
      samples: 3,
      updatedAtMs: 1,
    };
    mocks.meetingVoiceLibraryList.mockResolvedValue([profile]);
    mocks.meetingVoiceLibraryRemove
      .mockRejectedValueOnce(new Error("voice remove boom"))
      .mockResolvedValue(true);

    fireEvent.click(screen.getByRole("button", { name: "meeting.speaker.managerTitle" }));
    await waitFor(() => {
      expect(mocks.meetingVoiceLibraryList).toHaveBeenCalledTimes(1);
    });
    fireEvent.click(await screen.findByRole("button", { name: "meeting.speaker.librarySection" }));
    const removeButton = await screen.findByRole("button", {
      name: "meeting.speaker.libraryRemove",
    });
    fireEvent.click(removeButton);
    await waitFor(() => {
      expect(mocks.meetingVoiceLibraryRemove).toHaveBeenCalledWith({ id: "v1" });
    });
    // 失败（reject）时不应再拉一次列表
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mocks.meetingVoiceLibraryList).toHaveBeenCalledTimes(1);

    // 成功时重拉一次
    fireEvent.click(removeButton);
    await waitFor(() => {
      expect(mocks.meetingVoiceLibraryList).toHaveBeenCalledTimes(2);
    });
  });
});

describe("会议主视图 · 导出 SRT/VTT 菜单", () => {
  it("导出菜单包含 srt/vtt，点击 srt 调用 meetingExport({format:'srt'})", async () => {
    mocks.meetingList.mockResolvedValue([entry]);
    mocks.meetingDetail.mockResolvedValue(detail);
    mocks.meetingExport.mockResolvedValue({ saved: true });
    renderView();

    fireEvent.click(await screen.findByText("项目周会"));
    await waitFor(() => {
      expect(screen.getByText("先过一下这周进度")).toBeTruthy();
    });

    const trigger = screen.getByTestId("meeting-export");
    // Radix DropdownMenu 在 jsdom 下以 pointerDown 打开菜单。
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
    const srtItem = await screen.findByRole("menuitem", { name: "meeting.export.srt" });
    expect(screen.getByRole("menuitem", { name: "meeting.export.vtt" })).toBeTruthy();
    fireEvent.click(srtItem);

    await waitFor(() => {
      expect(mocks.meetingExport).toHaveBeenCalledWith({ meetingId: "m1", format: "srt" });
    });
  });
});
