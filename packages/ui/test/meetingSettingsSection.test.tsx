// @vitest-environment jsdom
// 设置 › 会议助手：开关写入 settings.meeting，引擎状态如实展示（P4）。
import { createElement, type ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  update: vi.fn(async (_patch: unknown) => undefined),
  settings: {} as Record<string, unknown>,
  voiceEngineStatus: vi.fn(async () => ({ ready: true })),
  voiceEngineEnsureSpeakerModel: vi.fn(async () => ({ ready: true, speakerReady: true })),
  providerView: null as unknown,
  reloadProviderView: vi.fn(),
  micDevices: [] as { deviceId: string; label: string }[],
}));

vi.mock("@/hooks/useAudioInputDevices.js", () => ({
  useAudioInputDevices: () => ({ devices: mocks.micDevices, refresh: () => {} }),
}));

vi.mock("@/hooks/useProviderSettingsView.js", () => ({
  useProviderSettingsView: () => ({
    state:
      mocks.providerView === null
        ? { status: "loading" }
        : { status: "ready", view: mocks.providerView },
    reload: mocks.reloadProviderView,
  }),
}));
vi.mock("@/hooks/useSettingService.js", () => ({
  useSettings: () => ({ settings: mocks.settings, loading: false, update: mocks.update }),
}));
vi.mock("@/hooks/usePlatform.js", () => ({
  useOptionalPlatform: () => ({
    voiceEngineStatus: mocks.voiceEngineStatus,
    voiceEngineEnsureSpeakerModel: mocks.voiceEngineEnsureSpeakerModel,
  }),
}));
vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: ({ id }: { id: string }) => id } }),
}));
vi.mock("@/settings/SettingsPageParts.js", () => ({
  SettingsRow: ({
    label,
    description,
    control,
  }: {
    label: ReactNode;
    description?: ReactNode;
    control: ReactNode;
  }) =>
    createElement(
      "div",
      null,
      createElement("span", { "data-testid": "row-label" }, label),
      createElement("span", { "data-testid": "row-description" }, description),
      control,
    ),
}));

import { MeetingSettingsSection } from "@/settings/MeetingSettingsSection.js";

beforeAll(() => {
  // Radix Select 在 jsdom 中需要这些 polyfill。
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

beforeEach(() => {
  vi.clearAllMocks();
  mocks.micDevices = [
    { deviceId: "mic-1", label: "USB Mic" },
    { deviceId: "", label: "" },
    { deviceId: "default", label: "Default" },
    { deviceId: "mic-1", label: "USB Mic duplicate" },
  ];
  mocks.voiceEngineStatus.mockResolvedValue({ ready: true });
  mocks.voiceEngineEnsureSpeakerModel.mockResolvedValue({ ready: true, speakerReady: true });
  // 默认：有一个声明了语音识别（ASR）能力且已配置好的 provider。
  mocks.providerView = {
    providers: [
      {
        providerId: "asr-provider",
        enabled: true,
        executable: true,
        effectiveConfig: {
          capabilities: ["text", "stt"],
          api: { baseUrl: "https://api.deepseek.com" },
          access: { type: "api-key", apiKey: "sk-test" },
        },
        models: [],
      },
    ],
  };
  mocks.settings = {
    meeting: {
      detectEnabled: true,
      detectCooldownMinutes: 30,
      captureSystemAudio: true,
      retentionDays: 0,
    },
  };
});

afterEach(() => {
  cleanup();
});

describe("会议助手设置分区", () => {
  it("切换检测提示开关时写入 settings.meeting", async () => {
    render(createElement(MeetingSettingsSection));

    const toggle = screen.getByRole("switch", { name: "settings.meeting.detectEnabled" });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledTimes(1);
    });
    expect(mocks.update.mock.calls[0]?.[0]).toMatchObject({
      meeting: { detectEnabled: false },
    });
  });

  it("引擎就绪时右侧状态胶囊显示已就绪，并支持重新检查", async () => {
    render(createElement(MeetingSettingsSection));
    await waitFor(() => {
      expect(screen.getByTestId("meeting-engine-status").textContent).toContain(
        "settings.meeting.engineStatus.ready",
      );
    });
    const callsBefore = mocks.reloadProviderView.mock.calls.length;
    // 右侧不再是「—」占位：有状态胶囊与「重新检查」按钮。
    fireEvent.click(screen.getByRole("button", { name: "settings.meeting.engineRecheck" }));
    await waitFor(() => {
      expect(mocks.reloadProviderView.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  it("引擎未就绪时胶囊显示未就绪", async () => {
    mocks.providerView = { providers: [] };
    mocks.voiceEngineStatus.mockResolvedValue({ ready: false });
    render(createElement(MeetingSettingsSection));
    await waitFor(() => {
      expect(screen.getByTestId("meeting-engine-status").textContent).toContain(
        "settings.meeting.engineStatus.missing",
      );
    });
  });

  it("四个说话人/纪要保持开关写入对应布尔字段", async () => {
    render(createElement(MeetingSettingsSection));

    // 默认值：猜名/回声去重/挂断自动结束为 true，实时增量纪要为 false。
    fireEvent.click(screen.getByRole("switch", { name: "settings.meeting.speakerGuess" }));
    fireEvent.click(screen.getByRole("switch", { name: "settings.meeting.echoDedupe" }));
    fireEvent.click(screen.getByRole("switch", { name: "settings.meeting.autoEnd" }));
    fireEvent.click(screen.getByRole("switch", { name: "settings.meeting.incrementalSummary" }));

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(4));
    const patches = mocks.update.mock.calls.map(
      (call) => (call[0] as { meeting: Record<string, unknown> }).meeting,
    );
    expect(patches[0]).toMatchObject({ speakerGuessEnabled: false });
    expect(patches[1]).toMatchObject({ echoDedupeEnabled: false });
    expect(patches[2]).toMatchObject({ autoEndEnabled: false });
    expect(patches[3]).toMatchObject({ incrementalSummaryEnabled: true });
  });

  it("识别语言选择 zh 写入 language，选择 auto 清除 language", async () => {
    const { unmount } = render(createElement(MeetingSettingsSection));
    fireEvent.click(screen.getByRole("combobox", { name: "settings.meeting.language" }));
    fireEvent.click(await screen.findByRole("option", { name: "settings.meeting.languageOption.zh" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(
      (mocks.update.mock.calls[0]![0] as { meeting: Record<string, unknown> }).meeting,
    ).toMatchObject({ language: "zh" });
    unmount();

    // 已有 language 时切回 auto：normalize 丢弃空串 → 传出的 meeting 不含 language。
    mocks.update.mockClear();
    mocks.settings = {
      meeting: { ...(mocks.settings.meeting as Record<string, unknown>), language: "zh" },
    };
    render(createElement(MeetingSettingsSection));
    fireEvent.click(screen.getByRole("combobox", { name: "settings.meeting.language" }));
    fireEvent.click(await screen.findByRole("option", { name: "settings.meeting.languageAuto" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    const meeting = (mocks.update.mock.calls[0]![0] as { meeting: Record<string, unknown> })
      .meeting;
    expect("language" in meeting).toBe(false);
  });

  it("说话人显示选择 number 写入 speakerDisplayMode", async () => {
    render(createElement(MeetingSettingsSection));
    fireEvent.click(screen.getByRole("combobox", { name: "settings.meeting.speakerDisplay" }));
    fireEvent.click(await screen.findByRole("option", { name: "settings.meeting.speakerDisplay.number" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(
      (mocks.update.mock.calls[0]![0] as { meeting: Record<string, unknown> }).meeting,
    ).toMatchObject({ speakerDisplayMode: "number" });
  });

  it("麦克风选项过滤空 id 与 default 并去重，选择设备写入 micDeviceId", async () => {
    render(createElement(MeetingSettingsSection));
    fireEvent.click(screen.getByRole("combobox", { name: "settings.meeting.micDevice" }));
    const usbOptions = await screen.findAllByRole("option", { name: "USB Mic" });
    expect(usbOptions).toHaveLength(1);
    expect(
      screen.getAllByRole("option", { name: "settings.voice.microphoneDefault" }),
    ).toHaveLength(1);
    expect(screen.queryByRole("option", { name: "Default" })).toBeNull();
    fireEvent.click(usbOptions[0]!);
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(
      (mocks.update.mock.calls[0]![0] as { meeting: Record<string, unknown> }).meeting,
    ).toMatchObject({ micDeviceId: "mic-1" });
  });

  it("本地转写引擎就绪但缺声纹模型时显示补下载提示与按钮，点击调用 voiceEngineEnsureSpeakerModel", async () => {
    mocks.settings = {
      meeting: { ...(mocks.settings.meeting as Record<string, unknown>) },
      voice: { localTranscription: { enabled: true, model: "sensevoice" } },
    };
    mocks.voiceEngineStatus.mockResolvedValue({ ready: true, speakerReady: false });
    render(createElement(MeetingSettingsSection));

    const button = await screen.findByRole("button", {
      name: "settings.meeting.speakerModelDownload",
    });
    expect(screen.getByText("settings.meeting.speakerModelMissing")).toBeTruthy();
    fireEvent.click(button);
    await waitFor(() => {
      expect(mocks.voiceEngineEnsureSpeakerModel).toHaveBeenCalledTimes(1);
    });
    // 补下载完成返回 speakerReady=true 后，提示行消失。
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "settings.meeting.speakerModelDownload" }),
      ).toBeNull();
    });
  });

  it("麦克风选择默认时清除 micDeviceId", async () => {
    mocks.settings = {
      meeting: {
        ...(mocks.settings.meeting as Record<string, unknown>),
        micDeviceId: "mic-1",
      },
    };
    render(createElement(MeetingSettingsSection));
    fireEvent.click(screen.getByRole("combobox", { name: "settings.meeting.micDevice" }));
    fireEvent.click(
      await screen.findByRole("option", { name: "settings.voice.microphoneDefault" }),
    );
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    const meeting = (mocks.update.mock.calls[0]![0] as { meeting: Record<string, unknown> })
      .meeting;
    expect("micDeviceId" in meeting).toBe(false);
  });
});
