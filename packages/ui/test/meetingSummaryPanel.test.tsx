// @vitest-environment jsdom
// 会议纪要面板：录制中增量定时刷新与录制中手动生成（Task 16）。
import { createElement, type ComponentProps } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { MeetingRecord, MeetingSegment, MeetingSummary } from "@quin/shared";

const mocks = vi.hoisted(() => ({
  meetingSaveSummary: vi.fn(),
  meetingSaveTodos: vi.fn(),
  generateWorkspaceText: vi.fn(),
}));

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: ({ id }: { id: string }) => id } }),
}));
vi.mock("@/hooks/usePlatform.js", () => ({
  useOptionalPlatform: () => ({
    meetingSaveSummary: mocks.meetingSaveSummary,
    meetingSaveTodos: mocks.meetingSaveTodos,
  }),
  usePlatform: () => ({}),
}));
vi.mock("@/hooks/useServices.js", () => ({
  useOptionalServices: () => ({
    quinAgentService: { generateWorkspaceText: mocks.generateWorkspaceText },
  }),
}));
// 模型选择直接视为 ready，避免真实 hook 依赖 ServiceProvider / IPC。
vi.mock("@/hooks/useModelSelectionView.js", () => ({
  useModelSelectionServiceView: () => ({
    state: {
      status: "ready",
      view: { effectiveSelection: { providerId: "p", modelId: "m" } },
    },
    reload: vi.fn(),
    refresh: vi.fn(),
  }),
}));

import {
  MeetingSummaryPanel,
  MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS,
} from "@/v4/meeting/MeetingSummaryPanel.js";

const meeting: MeetingRecord = {
  id: "m1",
  title: "项目周会",
  status: "recording",
  startedAtMs: 1_700_000_000_000,
  durationMs: 0,
  createdAtMs: 1_700_000_000_000,
  updatedAtMs: 1_700_000_000_000,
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

const existingSummary: MeetingSummary = {
  meetingId: "m1",
  template: "weekly",
  content: "## 会议信息\n- 项目周会\n## 关键结论\n- 进度按计划推进 [00:01]",
  generatedAtMs: 1_700_000_010_000,
  modelLabel: "p/m",
};

const modelOutput = [
  "## 会议信息",
  "- 项目周会",
  "## 关键结论",
  "- 进度按计划推进 [00:01]",
  "- 下周发布候选版 [02:05]",
  "## 待办",
  "- [ ] 补充文档（负责人：张三；截止：周五）[01:02]",
].join("\n");

type PanelProps = ComponentProps<typeof MeetingSummaryPanel>;

function renderPanel(overrides: Partial<PanelProps> = {}) {
  const onSaved = vi.fn();
  const onTabChange = vi.fn();
  const onClose = vi.fn();
  const onSeek = vi.fn();
  const props: PanelProps = {
    meeting,
    segments,
    summary: existingSummary,
    todos: [],
    workspacePath: "/workspace/demo",
    canGenerate: false,
    onSaved,
    onSeek,
    tab: "summary",
    onTabChange,
    onClose,
    ...overrides,
  };
  const view = render(createElement(MeetingSummaryPanel, props));
  return { ...view, props, onSaved, onTabChange };
}

/** 推进定时器并冲洗异步生成链（fake timers 下不用 waitFor）。 */
async function advance(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeAll(() => {
  // Radix Select 在 jsdom 下依赖这些浏览器 API。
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
  Reflect.deleteProperty(HTMLElement.prototype, "hasPointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
});

beforeEach(() => {
  mocks.generateWorkspaceText.mockReset();
  mocks.meetingSaveSummary.mockReset();
  mocks.meetingSaveTodos.mockReset();
  mocks.generateWorkspaceText.mockResolvedValue({ text: modelOutput });
  mocks.meetingSaveSummary.mockResolvedValue(undefined);
  mocks.meetingSaveTodos.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("会议纪要面板 · 录制中增量刷新", () => {
  it("录制中且开启增量：60s 后自动生成一次，prompt 含已有纪要与新增转写", async () => {
    vi.useFakeTimers();
    const view = renderPanel({ recordingActive: true, incrementalSummaryEnabled: true });
    expect(mocks.generateWorkspaceText).not.toHaveBeenCalled();

    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS);

    expect(mocks.generateWorkspaceText).toHaveBeenCalledTimes(1);
    const request = mocks.generateWorkspaceText.mock.calls[0]![0] as { prompt: string };
    expect(request.prompt).toContain(existingSummary.content);
    expect(request.prompt).toContain("[00:01][本机] 先过一下这周进度");
    expect(request.prompt).toContain("[01:02][远端] 接口周三联调完");
    expect(request.prompt).toContain("输出更新后的完整纪要");
    expect(mocks.meetingSaveSummary).toHaveBeenCalledTimes(1);
    const saved = mocks.meetingSaveSummary.mock.calls[0]![0] as { content: string };
    expect(saved.content).toContain("下周发布候选版");
    // 自动增量成功不切换标签（不把用户从其它标签/关闭态拉回纪要页），但仍通知已保存。
    expect(view.onTabChange).not.toHaveBeenCalled();
    expect(view.onSaved).toHaveBeenCalledTimes(1);
  });

  it("生成中不重叠触发：请求在途时下一个周期不再调用", async () => {
    vi.useFakeTimers();
    let resolveText!: (value: { text: string }) => void;
    mocks.generateWorkspaceText.mockImplementationOnce(
      () =>
        new Promise<{ text: string }>((resolve) => {
          resolveText = resolve;
        }),
    );
    renderPanel({ recordingActive: true, incrementalSummaryEnabled: true });

    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS);
    expect(mocks.generateWorkspaceText).toHaveBeenCalledTimes(1);

    // 首个请求尚未返回，再推进一个周期不应再次调用。
    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS);
    expect(mocks.generateWorkspaceText).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveText({ text: modelOutput });
      await vi.advanceTimersByTimeAsync(0);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mocks.meetingSaveSummary).toHaveBeenCalledTimes(1);
  });

  it("切换 meeting.id 后重置增量计数：新会议首个周期从第 0 段起增量生成", async () => {
    vi.useFakeTimers();
    const view = renderPanel({ recordingActive: true, incrementalSummaryEnabled: true });

    // 会议 m1 手动生成后计数同步为 2（当前片段数）。
    const button = screen.getByRole("button", { name: "meeting.summary.regenerate" });
    await act(async () => {
      fireEvent.click(button);
      await vi.advanceTimersByTimeAsync(0);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mocks.generateWorkspaceText).toHaveBeenCalledTimes(1);

    // 面板实例被新会议 m2 复用（无 key，panelTab 未关闭），m2 只有 1 段且无已有纪要。
    const meetingB: MeetingRecord = { ...meeting, id: "m2", title: "站立会" };
    const segmentsB: MeetingSegment[] = [
      { ...segments[0]!, id: "s3", meetingId: "m2", text: "站会同步阻塞项" },
    ];
    view.rerender(
      createElement(MeetingSummaryPanel, {
        ...view.props,
        meeting: meetingB,
        segments: segmentsB,
        summary: undefined,
      }),
    );

    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS);
    expect(mocks.generateWorkspaceText).toHaveBeenCalledTimes(2);
    const incrementalRequest = mocks.generateWorkspaceText.mock.calls[1]![0] as { prompt: string };
    expect(incrementalRequest.prompt).toContain("输出更新后的完整纪要");
    expect(incrementalRequest.prompt).toContain("站会同步阻塞项");
  });

  it("无新片段时不触发：手动生成后已同步计数，随后 60s 不再调用", async () => {
    vi.useFakeTimers();
    const view = renderPanel({ recordingActive: true, incrementalSummaryEnabled: true });

    const button = screen.getByRole("button", { name: "meeting.summary.regenerate" });
    await act(async () => {
      fireEvent.click(button);
      await vi.advanceTimersByTimeAsync(0);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mocks.generateWorkspaceText).toHaveBeenCalledTimes(1);
    // 手动生成仍切入纪要标签页（与自动增量路径区分）。
    expect(view.onTabChange).toHaveBeenCalledWith("summary");
    // 手动生成走全量 prompt（非增量变体）。
    const manualRequest = mocks.generateWorkspaceText.mock.calls[0]![0] as { prompt: string };
    expect(manualRequest.prompt).not.toContain("输出更新后的完整纪要");

    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS * 2);
    expect(mocks.generateWorkspaceText).toHaveBeenCalledTimes(1);
  });

  it("增量开关关闭时不触发", async () => {
    vi.useFakeTimers();
    renderPanel({ recordingActive: true, incrementalSummaryEnabled: false });

    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS * 2);
    expect(mocks.generateWorkspaceText).not.toHaveBeenCalled();
  });

  it("未在录制中（recordingActive=false）时不触发", async () => {
    vi.useFakeTimers();
    renderPanel({
      recordingActive: false,
      incrementalSummaryEnabled: true,
      canGenerate: true,
    });

    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS * 2);
    expect(mocks.generateWorkspaceText).not.toHaveBeenCalled();
  });

  it("tab 不是 summary 时不触发；切到 todos 后定时器停止", async () => {
    vi.useFakeTimers();
    const view = renderPanel({ recordingActive: true, incrementalSummaryEnabled: true });
    // 先切到待办页（模拟用户离开纪要 tab），再等待两个周期。
    view.rerender(createElement(MeetingSummaryPanel, { ...view.props, tab: "todos" }));
    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS * 2);
    expect(mocks.generateWorkspaceText).not.toHaveBeenCalled();

    // 切回纪要页后恢复定时刷新。
    view.rerender(createElement(MeetingSummaryPanel, { ...view.props, tab: "summary" }));
    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS);
    expect(mocks.generateWorkspaceText).toHaveBeenCalledTimes(1);
  });

  it("增量生成按文本匹配保留既有待办的 done，新出现的待办默认未完成（I-3）", async () => {
    vi.useFakeTimers();
    mocks.generateWorkspaceText.mockResolvedValue({
      text: `${modelOutput}\n- [ ] 新出现的待办 [00:05]`,
    });
    renderPanel({
      recordingActive: true,
      incrementalSummaryEnabled: true,
      todos: [
        {
          id: "m1-todo-old-1",
          meetingId: "m1",
          text: "补充文档",
          done: true,
          createdAtMs: 1,
        },
      ],
    });

    await advance(MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS);
    expect(mocks.meetingSaveTodos).toHaveBeenCalledTimes(1);
    const saved = mocks.meetingSaveTodos.mock.calls[0]![0] as {
      todos: { text: string; done: boolean }[];
    };
    expect(saved.todos).toHaveLength(2);
    expect(saved.todos[0]).toMatchObject({ text: "补充文档", done: true });
    expect(saved.todos[1]).toMatchObject({ text: "新出现的待办", done: false });
  });
});

describe("会议纪要面板 · 录制中手动生成", () => {
  it("录制中（canGenerate=false）生成按钮仍可用，且不显示录制中阻断提示", async () => {
    vi.useFakeTimers();
    renderPanel({ recordingActive: true, canGenerate: false });

    const button = screen.getByRole("button", {
      name: "meeting.summary.regenerate",
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(screen.queryByText("meeting.summary.recordingHint")).toBeNull();

    await act(async () => {
      fireEvent.click(button);
      await vi.advanceTimersByTimeAsync(0);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mocks.generateWorkspaceText).toHaveBeenCalledTimes(1);
    expect(mocks.meetingSaveSummary).toHaveBeenCalledTimes(1);
  });

  it("非录制中且不可生成（canGenerate=false）时按钮禁用并显示提示", () => {
    renderPanel({ recordingActive: false, canGenerate: false });

    const button = screen.getByRole("button", {
      name: "meeting.summary.regenerate",
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(screen.getByText("meeting.summary.recordingHint")).toBeTruthy();
  });
});
