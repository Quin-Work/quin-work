// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, render, type RenderResult } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IServiceAccessor } from "@quin/services";

// 回归背景（docs/remote-workspace-provider-sync-hang.md）：3.8.1 中 onSelectProject 的
// Promise 永久 pending 会让向导「选择目录」按钮永远停在加载中。修复保证该 Promise 必定
// settle 后，这里锁定向导侧的收口契约：rejection 必须复位 selecting 并把错误展示给用户。
//
// 渲染环境：向导重构后依赖真实 DOM（focus / contains / createElementNS），手写最小 DOM 桩
// 已不够用，这里改用 jsdom + @testing-library/react 渲染真实的 RemoteConnectionDialog，
// 只把「步骤组件」与平台/服务侧 hook 换成桩，收口逻辑（selecting 复位、错误透出、回落
// settings）仍跑真实实现。
const captured = vi.hoisted(() => ({
  // 首屏设备列表（RemoteConnectionSelection）：只用它把向导推到设置步骤。
  selectionProps: [] as Array<Record<string, unknown>>,
  settingsProps: [] as Array<Record<string, unknown>>,
  directoryProps: [] as Array<Record<string, unknown>>,
}));

vi.mock("@/i18n/IntlProvider.js", () => {
  const value = {
    locale: "zh-CN",
    intl: {
      formatMessage: ({ id }: { id: string }) => id,
    },
  };
  return { useQuinIntl: () => value };
});

vi.mock("@/hooks/usePlatform.js", () => {
  // 必须是稳定引用：向导里有 effect 以 usePlatform 的返回值为依赖。
  const platform = {};
  return {
    PlatformProvider: ({ children }: { children?: unknown }) => children,
    usePlatform: () => platform,
    useOptionalPlatform: () => undefined,
  };
});

vi.mock("@/hooks/useConfirmDialog.js", () => ({
  useConfirmDialog: () => async () => true,
}));

vi.mock("@/hooks/useCancelPendingRemoteConnection.js", () => {
  const cancel = async () => undefined;
  return { useCancelPendingRemoteConnection: () => cancel };
});

vi.mock("@/hooks/useRemoteConnectionLogs.js", () => {
  const logs = {
    connectionLogs: [],
    resetConnectionLogs: () => {},
    appendConnectionLog: () => {},
  };
  return { useRemoteConnectionLogs: () => logs };
});

vi.mock("@/hooks/useWorkspaceServices.js", () => {
  // 稳定引用是硬要求：向导有一个 effect 以 baseServices.settingService 为依赖去读设置，
  // 每次渲染都给新对象会让该 effect 反复重跑并 setState，形成无限渲染。
  const services = { settingService: { get: async () => ({}) } };
  return { useBaseWorkspaceServices: () => services };
});

vi.mock("@/logger.js", () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    lifecycle: { info: vi.fn(), warn: vi.fn() },
  },
}));

vi.mock("@/hooks/useRemoteConnectionForm.js", () => {
  // 与真实 hook 一致：返回稳定引用，避免每次渲染都换 setter 触发依赖抖动。
  const form = {
    kind: "ssh",
    host: "demo.internal",
    port: "22",
    username: "root",
    sshAuthMethod: "password",
    assetInstallMode: "local-download-upload",
    password: "test-only-password",
    privateKeyPath: "",
    privateKeyPassphrase: "",
    wslDistro: "",
    wslUser: "",
    dockerContainer: "",
    manualDockerContainer: "",
    serverUrl: "",
    serverName: "",
    serverToken: "",
    serverWorkspacePath: "",
    sshConfigAliases: [],
    sshConfigAliasesLoading: false,
    sshConfigAliasesError: "",
    selectedSshConfigAlias: null,
    dockerAvailable: null,
    wslDistros: [],
    dockerContainers: [],
    availableKinds: ["ssh"],
    setKind: () => {},
    setHost: () => {},
    setPort: () => {},
    setUsername: () => {},
    setSshAuthMethod: () => {},
    setAssetInstallMode: () => {},
    setPassword: () => {},
    setPrivateKeyPath: () => {},
    setPrivateKeyPassphrase: () => {},
    setWslDistro: () => {},
    setWslUser: () => {},
    setDockerContainer: () => {},
    setManualDockerContainer: () => {},
    setServerUrl: () => {},
    setServerName: () => {},
    setServerToken: () => {},
    setServerWorkspacePath: () => {},
    refreshDockerContainers: () => {},
    applySshConfigAlias: () => {},
    clearSelectedSshConfigAlias: () => {},
    currentRuntimeOptionsLoading: false,
    currentRuntimeOptionsError: "",
    // 向导关闭/切换入口会重置草稿与发现态，缺了这几个字段会在事件处理里抛 TypeError。
    resetDraft: () => {},
    discoveryLoading: false,
    discoveryError: "",
  };
  return { useRemoteConnectionForm: () => form };
});

vi.mock("@/components/ui/button.js", () => ({
  Button: ({ children }: { children?: unknown }) =>
    createElement("button", { type: "button" }, children as never),
  buttonVariants: () => "",
}));

vi.mock("@/components/ui/dialog.js", () => ({
  Dialog: ({ open, children }: { open?: boolean; children?: unknown }) =>
    open ? createElement("div", null, children as never) : null,
  DialogContent: ({ children }: { children?: unknown }) =>
    createElement("div", null, children as never),
  DialogHeader: ({ children }: { children?: unknown }) =>
    createElement("div", null, children as never),
}));

vi.mock("@/RemoteConnectionWizardChrome.js", () => ({
  RemoteConnectionWizardSidebar: () => null,
  RemoteConnectionWizardHeader: () => null,
}));

vi.mock("@/remote-connection/RemoteConnectionSelection.js", () => ({
  // 设备首屏属于前面的选择环节，不是本次被测的收口逻辑；只捕获 props 用来推进向导。
  RemoteConnectionSelection: (props: Record<string, unknown>) => {
    captured.selectionProps.push(props);
    return null;
  },
}));

vi.mock("@/RemoteConnectionDialogContent.js", () => {
  // 远端边界确认是独立的引导弹窗；本用例只验证目录选择，默认视为已确认。
  const acknowledgeBoundary = async (isCurrent: () => boolean) => isCurrent();
  return {
    useRemoteBoundaryAcknowledgement: () => acknowledgeBoundary,
    formatDeviceCardMeta: () => "",
    RemoteConnectionSettingsStep: (props: Record<string, unknown>) => {
      captured.settingsProps.push(props);
      return null;
    },
    RemoteConnectionConnectingStep: () => null,
    RemoteConnectionDirectoryStep: (props: Record<string, unknown>) => {
      captured.directoryProps.push(props);
      return null;
    },
  };
});

import { RemoteConnectionDialog } from "@/SSHDialog.js";
import {
  registerRemoteWorkspaceSession,
  unregisterRemoteWorkspaceSession,
} from "@/store/remoteWorkspaceSessionStore.js";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function latest<T>(entries: T[]): T {
  const entry = entries.at(-1);
  if (!entry) {
    throw new Error("expected at least one captured render");
  }
  return entry;
}

/** 把向导从设备首屏推进到「选择目录」步骤，并停在等待用户选目录的位置。 */
async function driveDialogToDirectoryStep(params: {
  onSelectProject: (sessionId: string, path: string) => Promise<void>;
  connect: ReturnType<typeof deferred<string>>;
}): Promise<RenderResult> {
  const view = render(
    createElement(RemoteConnectionDialog, {
      open: true,
      onConnect: () => params.connect.promise,
      onSelectProject: params.onSelectProject,
      onCancelSession: vi.fn(async () => undefined),
    }),
  );
  // 挂载期的异步副作用（设置读取等）先落地，避免与后续 act 抢跑。
  await act(async () => {});

  await act(async () => {
    (latest(captured.selectionProps).onNewConnection as (kind: string) => void)("ssh");
  });
  await act(async () => {
    (latest(captured.settingsProps).onConnect as () => void)();
  });
  await act(async () => {
    params.connect.resolve("session-1");
    await params.connect.promise;
  });

  expect(latest(captured.directoryProps).selecting).toBe(false);
  return view;
}

describe("RemoteConnectionDialog 选目录失败收口", () => {
  let view: RenderResult | null = null;

  afterEach(() => {
    cleanup();
    view = null;
    unregisterRemoteWorkspaceSession("session-1");
    captured.selectionProps.length = 0;
    captured.settingsProps.length = 0;
    captured.directoryProps.length = 0;
  });

  it("onSelectProject reject 后复位 selecting、展示错误并停留在目录步骤", async () => {
    // session 仍在 store 中：失败后应保留目录步骤供用户重试。
    registerRemoteWorkspaceSession({
      sessionId: "session-1",
      services: {} as IServiceAccessor,
    });
    const selection = deferred<void>();
    const onSelectProject = vi.fn(() => selection.promise);
    const connect = deferred<string>();

    view = await driveDialogToDirectoryStep({ connect, onSelectProject });
    const directoryRendersBeforeFailure = captured.directoryProps.length;
    const settingsRendersBeforeFailure = captured.settingsProps.length;

    await act(async () => {
      (latest(captured.directoryProps).onSelect as (path: string) => void)("/root/project");
    });
    expect(onSelectProject).toHaveBeenCalledWith("session-1", "/root/project", undefined);
    expect(latest(captured.directoryProps).selecting).toBe(true);

    await act(async () => {
      selection.reject(new Error("select failed boom"));
      await selection.promise.catch(() => undefined);
    });

    // 核心收口：按钮不得停留在「加载中」，错误必须可见，目录步骤保留可重试。
    expect(latest(captured.directoryProps).selecting).toBe(false);
    // 仍停在目录步骤：目录组件带着复位后的 props 重新渲染，设置步骤没有重新出现。
    expect(captured.directoryProps.length).toBeGreaterThan(directoryRendersBeforeFailure);
    expect(captured.settingsProps.length).toBe(settingsRendersBeforeFailure);
    expect(view.container.textContent).toContain("select failed boom");
  });

  it("session 已被回收时 reject 回落到设置步骤且 selecting 复位", async () => {
    // 不注册 session-1：模拟同步失败路径里 handleCancelRemoteProject 已回收 session。
    const selection = deferred<void>();
    const onSelectProject = vi.fn(() => selection.promise);
    const connect = deferred<string>();

    view = await driveDialogToDirectoryStep({ connect, onSelectProject });

    const directoryRendersBeforeFailure = captured.directoryProps.length;
    await act(async () => {
      (latest(captured.directoryProps).onSelect as (path: string) => void)("/root/project");
    });
    expect(latest(captured.directoryProps).selecting).toBe(true);
    expect(captured.directoryProps.length).toBeGreaterThan(directoryRendersBeforeFailure);
    const settingsRendersBeforeFailure = captured.settingsProps.length;

    await act(async () => {
      selection.reject(new Error("sync rejected"));
      await selection.promise.catch(() => undefined);
    });

    // 失败状态判定（getRemoteConnectionDirectoryFailureState）：session 不在 → 回设置步骤。
    // 回落后 DirectoryStep 不再渲染，这里断言向导没有卡死：设置步骤重新可交互（非 loading），
    // 错误对用户可见。
    expect(captured.settingsProps.length).toBeGreaterThan(settingsRendersBeforeFailure);
    expect(latest(captured.settingsProps).loading).toBe(false);
    expect(view.container.textContent).toContain("sync rejected");

    // selecting 复位：提交中的闸门若没释放，再次进入目录步骤后新的选择会被静默吞掉。
    await act(async () => {
      (latest(captured.settingsProps).onConnect as () => void)();
    });
    await act(async () => {
      await connect.promise;
    });
    expect(latest(captured.directoryProps).selecting).toBe(false);

    const secondSelection = deferred<void>();
    onSelectProject.mockImplementation(() => secondSelection.promise);
    await act(async () => {
      (latest(captured.directoryProps).onSelect as (path: string) => void)("/root/second");
    });
    expect(onSelectProject).toHaveBeenLastCalledWith("session-1", "/root/second", undefined);
    expect(latest(captured.directoryProps).selecting).toBe(true);
  });
});
