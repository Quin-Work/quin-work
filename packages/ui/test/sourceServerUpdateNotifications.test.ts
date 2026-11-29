// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ISourceServerManagementService } from "@quin/services";
import type { RemoteTarget, SourceServerManagementSnapshot } from "@quin/shared";
import type { ToastOptions } from "@/components/ui/toast.js";
import {
  createSourceServerUpdateNotificationController,
  showSourceServerUpdateNotification,
  useSourceServerUpdateNotifications,
} from "@/root/sourceServerUpdateNotifications.js";

const mocks = vi.hoisted(() => ({
  toast: vi.fn((_message: string, _options?: ToastOptions) => 1),
  dismissToast: vi.fn(),
  openSettingsTab: vi.fn(),
  confirm: vi.fn(async () => true),
  loggerWarn: vi.fn(),
}));

vi.mock("@/components/ui/toast.js", () => ({
  toast: mocks.toast,
  dismissToast: mocks.dismissToast,
}));
vi.mock("@/logger.js", () => ({
  logger: {
    warn: mocks.loggerWarn,
    info: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));
vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: { formatMessage: ({ id }: { id: string }) => id },
    locale: "zh-CN",
  }),
}));
vi.mock("@/store/TabStoreProvider.js", () => ({
  useTabStore: (selector: (state: { openSettingsTab: () => void }) => unknown) =>
    selector({ openSettingsTab: mocks.openSettingsTab }),
}));
vi.mock("@/hooks/useConfirmDialog.js", () => ({
  useConfirmDialog: () => mocks.confirm,
}));

const PROFILE_ID = "11111111-1111-4111-8111-111111111111";
const SERVER_ID = "22222222-2222-4222-8222-222222222222";
const TARGET: RemoteTarget = { kind: "ssh", host: "example.internal", username: "dev" };

type StateOverrides = Record<string, unknown>;

function makeState(overrides: StateOverrides = {}) {
  return {
    profileId: PROFILE_ID,
    sourceServerId: SERVER_ID,
    state: "needs-upgrade",
    updateAvailability: "required",
    currentVersion: "1.0.0",
    availableVersion: "1.1.0",
    upgradeTarget: "server",
    updatedAt: 1,
    ...overrides,
  };
}

function makeSnapshot(states: unknown[]): SourceServerManagementSnapshot {
  return {
    generation: 1,
    profiles: [
      {
        profileId: PROFILE_ID,
        displayName: "构建机",
        transport: "ssh",
        lifecycleState: "active",
        target: { kind: "ssh", host: TARGET.kind === "ssh" ? TARGET.host : "", username: "dev" },
      },
    ],
    servers: [{ sourceServerId: SERVER_ID, displayName: "构建机" }],
    workspaceHistory: [],
    states,
    failedPathCount: 0,
    abandonedPathCount: 0,
    migrationCounts: [],
  } as unknown as SourceServerManagementSnapshot;
}

function createManagement() {
  const stateListeners = new Set<() => void>();
  const directoryListeners = new Set<() => void>();
  const fake = {
    getSnapshot: vi.fn(async () => currentSnapshot),
    updateSource: vi.fn(async () => currentSnapshot),
    onDidChangeState: vi.fn((listener: () => void) => {
      stateListeners.add(listener);
      return { dispose: () => stateListeners.delete(listener) };
    }),
    onDidChangeDirectory: vi.fn((listener: () => void) => {
      directoryListeners.add(listener);
      return { dispose: () => directoryListeners.delete(listener) };
    }),
  };
  return {
    fake,
    management: fake as unknown as ISourceServerManagementService,
    emitStateChange: () => {
      for (const listener of stateListeners) listener();
    },
  };
}

let currentSnapshot: SourceServerManagementSnapshot = makeSnapshot([makeState()]);

function setSnapshot(states: unknown[]) {
  currentSnapshot = makeSnapshot(states);
}

function memoryPreferences(seen = new Set<string>()) {
  return {
    hasSeen: (key: string) => seen.has(key),
    markSeen: (key: string) => {
      seen.add(key);
    },
  };
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function createController(
  overrides: Partial<Parameters<typeof createSourceServerUpdateNotificationController>[0]> = {},
) {
  const { management, emitStateChange, fake } = createManagement();
  const controller = createSourceServerUpdateNotificationController({
    management,
    formatMessage: (id) => id,
    showToast: mocks.toast,
    dismissToast: mocks.dismissToast,
    preferences: memoryPreferences(),
    ...overrides,
  });
  return { controller, emitStateChange, management, fake };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("createSourceServerUpdateNotificationController", () => {
  it("只在 needs-upgrade + 强制更新 + 版本信息齐全时弹提示", async () => {
    const ineligible: Array<[string, StateOverrides]> = [
      ["state 不是 needs-upgrade", { state: "online" }],
      ["可用但非强制", { updateAvailability: "available" }],
      ["缺 sourceServerId", { sourceServerId: undefined }],
      ["缺 currentVersion", { currentVersion: undefined }],
      ["缺 availableVersion", { availableVersion: undefined }],
      ["缺 upgradeTarget", { upgradeTarget: undefined }],
    ];
    for (const [label, overrides] of ineligible) {
      mocks.toast.mockClear();
      setSnapshot([makeState(overrides)]);
      const { controller } = createController();
      await flush();
      expect(mocks.toast, label).not.toHaveBeenCalled();
      controller.dispose();
    }

    mocks.toast.mockClear();
    setSnapshot([makeState()]);
    const { controller } = createController();
    await flush();
    expect(mocks.toast).toHaveBeenCalledTimes(1);
    expect(mocks.toast.mock.calls[0][0]).toBe("sourceServer.updateRequiredToast");
    expect(mocks.toast.mock.calls[0][1]).toMatchObject({
      variant: "source-server-update",
      position: "top-center",
      actionLabel: "settings.source.updateNow",
    });
    controller.dispose();
  });

  it("升级目标是 controller 时用 controller 文案且不给更新按钮", async () => {
    setSnapshot([makeState({ upgradeTarget: "controller" })]);
    const { controller } = createController();
    await flush();
    expect(mocks.toast).toHaveBeenCalledTimes(1);
    expect(mocks.toast.mock.calls[0][0]).toBe("sourceServer.controllerUpdateAvailableToast");
    expect(mocks.toast.mock.calls[0][1]?.actionLabel).toBeUndefined();
    expect(mocks.toast.mock.calls[0][1]?.onAction).toBeUndefined();
    controller.dispose();
  });

  it("同一 sourceServerId + availableVersion 不重复弹（跨控制器持久去重）", async () => {
    const preferences = memoryPreferences();
    setSnapshot([makeState()]);
    const first = createController({ preferences });
    await flush();
    expect(mocks.toast).toHaveBeenCalledTimes(1);
    first.controller.dispose();

    // 模拟重启后重建控制器：活跃 toast 记录已丢，只剩持久去重。
    const second = createController({ preferences });
    await flush();
    expect(mocks.toast).toHaveBeenCalledTimes(1);
    second.controller.dispose();
  });

  it("状态变成不合格时撤销仍在存活里的旧提示", async () => {
    setSnapshot([makeState()]);
    const { controller, emitStateChange } = createController();
    await flush();
    expect(mocks.toast).toHaveBeenCalledTimes(1);

    setSnapshot([makeState({ state: "updating" })]);
    emitStateChange();
    await flush();
    expect(mocks.dismissToast).toHaveBeenCalledWith(1);
    controller.dispose();
  });

  it("向导接管同一设备的连接目标时抑制提示", async () => {
    setSnapshot([makeState()]);
    const { controller } = createController({ getConnectionTarget: () => TARGET });
    await flush();
    expect(mocks.toast).not.toHaveBeenCalled();
    controller.dispose();
  });

  it("点击立即更新后复核不通过则不发起更新", async () => {
    setSnapshot([makeState()]);
    const onProgress = vi.fn();
    const { controller, fake } = createController({ onProgress });
    await flush();
    const onAction = mocks.toast.mock.calls[0][1]?.onAction;
    expect(onAction).toBeTypeOf("function");

    setSnapshot([makeState({ state: "updating" })]);
    onAction!();
    await flush();
    expect(onProgress).not.toHaveBeenCalled();
    expect(fake.updateSource).not.toHaveBeenCalled();
    controller.dispose();
  });

  it("点击立即更新且复核通过时定位设备并发起更新", async () => {
    setSnapshot([makeState()]);
    const onProgress = vi.fn();
    const { controller, fake } = createController({ onProgress });
    await flush();
    mocks.toast.mock.calls[0][1]?.onAction?.();
    await flush();
    expect(onProgress).toHaveBeenCalledWith(SERVER_ID);
    expect(fake.updateSource).toHaveBeenCalledWith(
      expect.objectContaining({ profileId: PROFILE_ID, force: false }),
    );
    controller.dispose();
  });

  it("dispose 撤销所有存活提示并停止后续刷新", async () => {
    setSnapshot([makeState()]);
    const { controller, emitStateChange, fake } = createController();
    await flush();
    expect(mocks.toast).toHaveBeenCalledTimes(1);

    mocks.dismissToast.mockClear();
    controller.dispose();
    expect(mocks.dismissToast).toHaveBeenCalledWith(1);

    const callsAfterDispose = fake.getSnapshot.mock.calls.length;
    controller.refresh();
    emitStateChange();
    await flush();
    expect(fake.getSnapshot.mock.calls.length).toBe(callsAfterDispose);
  });

  it("showSourceServerUpdateNotification 对不合格状态返回 null", () => {
    const snapshot = makeSnapshot([makeState({ state: "online" })]);
    const { management } = createManagement();
    expect(
      showSourceServerUpdateNotification({
        management,
        formatMessage: (id) => id,
        showToast: mocks.toast,
        snapshot,
        state: snapshot.states[0]!,
      }),
    ).toBeNull();
    expect(mocks.toast).not.toHaveBeenCalled();
  });
});

describe("useSourceServerUpdateNotifications", () => {
  it("enabled=false 时不订阅 Host 状态", async () => {
    const { management, fake } = createManagement();
    const { result } = renderHook(() =>
      useSourceServerUpdateNotifications({ enabled: false, management }),
    );
    await flush();
    expect(fake.onDidChangeState).not.toHaveBeenCalled();
    expect(fake.getSnapshot).not.toHaveBeenCalled();
    act(() => result.current(null));
  });

  it("连接目标变化时触发一次刷新", async () => {
    const { management, fake } = createManagement();
    const { result } = renderHook(() =>
      useSourceServerUpdateNotifications({ enabled: true, management }),
    );
    await flush();
    expect(fake.getSnapshot).toHaveBeenCalledTimes(1);
    act(() => result.current(TARGET));
    await flush();
    expect(fake.getSnapshot).toHaveBeenCalledTimes(2);
  });
});
