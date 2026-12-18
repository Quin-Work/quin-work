// @vitest-environment jsdom
// 会议助手主视图：列表/详情/空态的渲染契约（P1）。
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MeetingDetail, MeetingListEntry } from "@quin/shared";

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

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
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
});
