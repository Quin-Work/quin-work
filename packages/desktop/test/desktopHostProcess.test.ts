import { EventEmitter } from "node:events";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HostMessageTypes, HostResponseTypes } from "@quin/shared";
import {
  disposeHostProcess,
  disposeHostProcessAndWait,
  listDisposingHostProcesses,
  loadWindow,
  spawnHostProcess,
} from "../src/main/desktopHostProcess.js";

vi.mock("../src/main/databaseStartupRelay.js", () => ({
  bindDatabaseStartupRelay: (_win: unknown, _child: unknown, startupId: string) => ({
    receive: vi.fn(),
    startupId,
  }),
}));

const electronMock = vi.hoisted(() => ({
  fork: vi.fn(),
  isPackaged: false,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  electronMock.isPackaged = false;
});

vi.mock("electron", () => ({
  app: {
    getPath: vi.fn(() => "/tmp/quin-test"),
    get isPackaged() {
      return electronMock.isPackaged;
    },
  },
  BrowserWindow: {
    getAllWindows: vi.fn(() => []),
  },
  MessageChannelMain: class {
    port1 = {};
    port2 = {};
  },
  utilityProcess: {
    fork: electronMock.fork,
  },
  webContents: {
    getAllWebContents: vi.fn(() => []),
  },
}));

class MockUtilityProcess extends EventEmitter {
  pid: number | undefined = 12345;
  postMessage = vi.fn();
  kill = vi.fn(() => true);
}

describe("desktopHostProcess loadWindow", () => {
  it("生产包忽略继承的开发服务器地址并加载内置页面", async () => {
    electronMock.isPackaged = true;
    vi.stubEnv("ELECTRON_RENDERER_URL", "http://localhost:5174");
    const window = {
      loadFile: vi.fn().mockResolvedValue(undefined),
      loadURL: vi.fn().mockResolvedValue(undefined),
    };

    await loadWindow(window as never);

    expect(window.loadURL).not.toHaveBeenCalled();
    expect(window.loadFile).toHaveBeenCalledOnce();
  });
});

describe("desktopHostProcess CUA operation state routing", () => {
  it("routes schema-validated Agent exceptions without changing task or process registration", () => {
    const child = new MockUtilityProcess();
    electronMock.fork.mockReturnValue(child);
    const onAgentProcessException = vi.fn();
    spawnHostProcess(
      { id: 7, webContents: { id: 11, postMessage: vi.fn() } } as never,
      "local-window",
      { type: HostMessageTypes.InitLocal, workspacePath: "/repo" },
      {
        hostProcessLocalEnv: {},
        logger: { info: vi.fn(), warn: vi.fn() },
        broadcastHub: { register: vi.fn(), unregister: vi.fn() } as never,
        windowHostProcessMap: new Map(),
        hostRunningTaskCountMap: new Map(),
        // spawnHostProcess 在 exit 收尾时无条件清理退出阻塞表，fixture 必须提供。
        hostQuitBlockersMap: new Map(),
        onAgentProcessException,
      },
    );
    const event = {
      type: "agent-process-exception",
      pid: 123,
      provider: "glm",
      workspacePath: "/repo",
      runtimeGeneration: 1,
      runtimeInstanceId: "agent-test",
      diagnostic: {
        version: 1,
        errorId: "1f51b7dc-c52a-46ad-bc97-d2f984e6e3de",
        kind: "uncaughtException",
        origin: "uncaughtException",
        name: "Error",
        message: "probe",
        occurredAt: 123,
      },
    };
    const init = child.postMessage.mock.calls[0]![0];
    expect(init.databaseStartupId).toEqual(expect.any(String));
    child.emit("message", { ...event, diagnostic: { ...event.diagnostic, version: 2 } });
    expect(onAgentProcessException).not.toHaveBeenCalled();
    child.emit("message", event);
    expect(onAgentProcessException).toHaveBeenCalledExactlyOnceWith(event);
    child.emit("exit", 0);
  });
  it("routes valid state with its Host source and clears the source on exit", () => {
    const child = new MockUtilityProcess();
    electronMock.fork.mockReturnValue(child);
    const onCuaOperationStateChanged = vi.fn();
    const onCuaOperationStateSourceExited = vi.fn();
    const win = {
      id: 7,
      webContents: {
        id: 11,
        postMessage: vi.fn(),
      },
    };

    spawnHostProcess(
      win as never,
      "local-window",
      { type: HostMessageTypes.InitLocal, workspacePath: "C:\\repo" },
      {
        hostProcessLocalEnv: {},
        logger: { info: vi.fn(), warn: vi.fn() },
        broadcastHub: { register: vi.fn(), unregister: vi.fn() } as never,
        windowHostProcessMap: new Map(),
        hostRunningTaskCountMap: new Map(),
        // spawnHostProcess 在 exit 收尾时无条件清理退出阻塞表，fixture 必须提供。
        hostQuitBlockersMap: new Map(),
        onCuaOperationStateChanged,
        onCuaOperationStateSourceExited,
      },
    );

    const initStartupId = child.postMessage.mock.calls[0]![0].databaseStartupId;
    expect(win.webContents.postMessage.mock.calls[0]![1]).toEqual({
      databaseStartupId: initStartupId,
    });
    const state = {
      type: HostResponseTypes.CuaOperationState,
      active: true,
      sessionId: "sess-1",
      turnId: "turn-1",
      workspacePath: "C:\\repo",
    };
    child.emit("message", state);

    expect(onCuaOperationStateChanged).toHaveBeenCalledWith(child, state);

    child.emit("message", { ...state, sessionId: "" });
    expect(onCuaOperationStateChanged).toHaveBeenCalledTimes(1);

    child.emit("exit", 0);
    expect(onCuaOperationStateSourceExited).toHaveBeenCalledOnce();
    expect(onCuaOperationStateSourceExited).toHaveBeenCalledWith(child);
  });
});

describe("desktopHostProcess provider provisioning lane", () => {
  function spawnWithLanes(
    lanes:
      | {
          getStatus: ReturnType<typeof vi.fn>;
          retry: ReturnType<typeof vi.fn>;
        }
      | undefined,
  ) {
    const child = new MockUtilityProcess();
    electronMock.fork.mockReturnValue(child);
    spawnHostProcess(
      { id: 7, webContents: { id: 11, postMessage: vi.fn() } } as never,
      "local-window",
      { type: HostMessageTypes.InitLocal, workspacePath: "/repo" },
      {
        hostProcessLocalEnv: {},
        logger: { info: vi.fn(), warn: vi.fn() },
        broadcastHub: { register: vi.fn(), unregister: vi.fn() } as never,
        windowHostProcessMap: new Map(),
        hostRunningTaskCountMap: new Map(),
        hostQuitBlockersMap: new Map(),
        ...(lanes ? { providerProvisioningLanes: lanes } : {}),
      },
    );
    const laneReplies = () =>
      child.postMessage.mock.calls
        .map((call) => call[0] as { type?: string; requestId?: string; status?: unknown })
        .filter((message) => message.type === HostMessageTypes.ProviderProvisioningLaneResult);
    return { child, laneReplies };
  }

  it("read 直接查询，wait 传 waitForIdle，retry 走重试通道", async () => {
    const status = { lane: "present", running: false } as const;
    const getStatus = vi.fn(async () => status);
    const retry = vi.fn(async () => status);
    const { child, laneReplies } = spawnWithLanes({ getStatus, retry });

    child.emit("message", {
      type: HostResponseTypes.ProviderProvisioningLaneRequest,
      requestId: "lane-1",
      sourceServerId: "server-1",
      action: "read",
    });
    child.emit("message", {
      type: HostResponseTypes.ProviderProvisioningLaneRequest,
      requestId: "lane-2",
      sourceServerId: "server-1",
      action: "wait",
    });
    child.emit("message", {
      type: HostResponseTypes.ProviderProvisioningLaneRequest,
      requestId: "lane-3",
      sourceServerId: "server-1",
      action: "retry",
    });
    await vi.waitFor(() => expect(laneReplies()).toHaveLength(3));

    expect(getStatus).toHaveBeenCalledWith("server-1", { waitForIdle: false });
    expect(getStatus).toHaveBeenCalledWith("server-1", { waitForIdle: true });
    expect(retry).toHaveBeenCalledWith("server-1");
    expect(laneReplies()).toEqual([
      { type: HostMessageTypes.ProviderProvisioningLaneResult, requestId: "lane-1", status },
      { type: HostMessageTypes.ProviderProvisioningLaneResult, requestId: "lane-2", status },
      { type: HostMessageTypes.ProviderProvisioningLaneResult, requestId: "lane-3", status },
    ]);
    child.emit("exit", 0);
  });

  it("没有协调器或查询抛错时也必有应答，Host 侧不会悬挂", async () => {
    const withoutLanes = spawnWithLanes(undefined);
    withoutLanes.child.emit("message", {
      type: HostResponseTypes.ProviderProvisioningLaneRequest,
      requestId: "lane-a",
      sourceServerId: "server-1",
      action: "read",
    });
    await vi.waitFor(() => expect(withoutLanes.laneReplies()).toEqual([
      { type: HostMessageTypes.ProviderProvisioningLaneResult, requestId: "lane-a", status: { lane: "none" } },
    ]));
    withoutLanes.child.emit("exit", 0);

    const failing = spawnWithLanes({
      getStatus: vi.fn(async () => {
        throw new Error("coordinator exploded");
      }),
      retry: vi.fn(async () => {
        throw new Error("coordinator exploded");
      }),
    });
    failing.child.emit("message", {
      type: HostResponseTypes.ProviderProvisioningLaneRequest,
      requestId: "lane-b",
      sourceServerId: "server-1",
      action: "retry",
    });
    await vi.waitFor(() => expect(failing.laneReplies()).toEqual([
      { type: HostMessageTypes.ProviderProvisioningLaneResult, requestId: "lane-b", status: { lane: "none" } },
    ]));
    failing.child.emit("exit", 0);
  });
});

describe("desktopHostProcess local media preview authorization", () => {
  it("returns the canonical path produced by Main to the requesting Host", async () => {
    const child = new MockUtilityProcess();
    electronMock.fork.mockReturnValue(child);
    const authorizeLocalMediaPreviewPath = vi.fn(async () => "/real/video.mp4");
    const win = {
      id: 7,
      webContents: {
        id: 11,
        postMessage: vi.fn(),
      },
    };

    spawnHostProcess(
      win as never,
      "local-window",
      { type: HostMessageTypes.InitLocal, workspacePath: "/repo" },
      {
        hostProcessLocalEnv: {},
        logger: { info: vi.fn(), warn: vi.fn() },
        broadcastHub: { register: vi.fn(), unregister: vi.fn() } as never,
        windowHostProcessMap: new Map(),
        hostRunningTaskCountMap: new Map(),
        authorizeLocalMediaPreviewPath,
      },
    );

    child.emit("message", {
      type: HostResponseTypes.LocalMediaPreviewPathAuthorizeRequest,
      requestId: "preview-request-1",
      path: "/linked/video.mp4",
    });

    await vi.waitFor(() => {
      expect(authorizeLocalMediaPreviewPath).toHaveBeenCalledWith("/linked/video.mp4");
      expect(child.postMessage).toHaveBeenCalledWith({
        type: HostMessageTypes.LocalMediaPreviewPathAuthorizeResult,
        requestId: "preview-request-1",
        ok: true,
        path: "/real/video.mp4",
      });
    });
  });
});

describe("desktopHostProcess credential cipher bridge", () => {
  function spawnWithCipher(secret: string) {
    vi.stubEnv("QUIN_CREDENTIAL_SECRET", secret);
    const child = new MockUtilityProcess();
    electronMock.fork.mockReturnValue(child);
    const win = {
      id: 7,
      webContents: {
        id: 11,
        postMessage: vi.fn(),
      },
    };
    spawnHostProcess(
      win as never,
      "local-window",
      { type: HostMessageTypes.InitLocal, workspacePath: "/repo" },
      {
        hostProcessLocalEnv: {},
        logger: { info: vi.fn(), warn: vi.fn() },
        broadcastHub: { register: vi.fn(), unregister: vi.fn() } as never,
        windowHostProcessMap: new Map(),
        hostRunningTaskCountMap: new Map(),
      },
    );
    return child;
  }

  it("Main 用自己的密钥回答 Host 的加解密请求，结果按 requestId 回包", async () => {
    const child = spawnWithCipher("main-owner-secret");

    child.emit("message", {
      type: HostResponseTypes.CredentialCipherRequest,
      requestId: "11111111-1111-4111-8111-111111111111",
      operation: "encrypt",
      value: "sk-from-host",
    });

    const reply = await vi.waitFor(() => {
      const call = child.postMessage.mock.calls.find(
        (candidate: unknown[]) =>
          (candidate[0] as { type?: string } | undefined)?.type ===
          HostMessageTypes.CredentialCipherResult,
      );
      expect(call).toBeDefined();
      return call?.[0] as {
        requestId: string;
        result: { ok: boolean; value?: string };
      };
    });

    expect(reply.requestId).toBe("11111111-1111-4111-8111-111111111111");
    expect(reply.result.ok).toBe(true);
    // 密文只可能是 Main 的系统加密器产出的 enc:v2:（env 或 os 来源）；
    // Host 侧不持有该密钥，拿到的是 v1 legacy 之外的当前格式。
    expect(reply.result.value).toMatch(/^enc:v2:(env|os):/);
    expect(reply.result.value).not.toContain("sk-from-host");
  });

  it("非法请求不回包（schema 不收的消息不能伪造出一个等待项）", async () => {
    const child = spawnWithCipher("main-owner-secret");

    child.emit("message", {
      type: HostResponseTypes.CredentialCipherRequest,
      requestId: "not-a-uuid",
      operation: "decrypt",
      value: "x",
    });
    // 让事件循环跑一轮，确认没有异步补发。
    await Promise.resolve();

    expect(
      child.postMessage.mock.calls.filter(
        (candidate: unknown[]) =>
          (candidate[0] as { type?: string } | undefined)?.type ===
          HostMessageTypes.CredentialCipherResult,
      ),
    ).toHaveLength(0);
  });
});

describe("desktopHostProcess disposeHostProcessAndWait", () => {
  it("fire-and-forget 回收中的 Host 保留到 exit，供 app barrier 接管", () => {
    const child = new MockUtilityProcess();
    const timers = new WeakMap();
    const logger = { info: vi.fn(), warn: vi.fn() };

    disposeHostProcess(child as never, "window-closed", timers, logger, 10_000);
    expect(listDisposingHostProcesses()).toContain(child);

    child.emit("exit", 0);
    expect(listDisposingHostProcesses()).not.toContain(child);
  });

  it("运行中的 Electron UtilityProcess 没有 exitCode 时仍会发送 Dispose 并等待退出", async () => {
    const child = new MockUtilityProcess();
    const timers = new WeakMap();
    const logger = {
      info: vi.fn(),
      warn: vi.fn(),
    };
    let resolved = false;

    const promise = disposeHostProcessAndWait(child as never, "app-before-quit-1", timers, logger, {
      forceKillDelayMs: 10_000,
      waitTimeoutMs: 10_000,
    }).then(() => {
      resolved = true;
    });

    expect(child.postMessage).toHaveBeenCalledTimes(1);
    expect(child.postMessage).toHaveBeenCalledWith({ type: HostMessageTypes.Dispose });

    await Promise.resolve();
    expect(resolved).toBe(false);

    child.pid = undefined;
    child.emit("exit", 0);

    await promise;
    expect(resolved).toBe(true);
    expect(child.kill).not.toHaveBeenCalled();
  });

  it("已观察到退出的 Electron UtilityProcess 不再重复发送 Dispose", async () => {
    const child = new MockUtilityProcess();

    const timers = new WeakMap();
    const logger = {
      info: vi.fn(),
      warn: vi.fn(),
    };
    const firstDispose = disposeHostProcessAndWait(child as never, "first-dispose", timers, logger);

    child.pid = undefined;
    child.emit("exit", 0);
    await firstDispose;

    await disposeHostProcessAndWait(child as never, "already-exited", timers, logger);

    expect(child.postMessage).toHaveBeenCalledTimes(1);
  });
});
