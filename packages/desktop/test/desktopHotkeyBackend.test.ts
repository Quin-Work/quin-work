import { afterEach, describe, expect, it, vi } from "vitest";
import { EventEmitter } from "node:events";

const mocks = vi.hoisted(() => ({
  spawn: vi.fn(),
  children: [] as Array<{
    stdout: EventEmitter;
    stderr: EventEmitter;
    kill: ReturnType<typeof vi.fn>;
  }>,
  fallbackRegister: vi.fn(() => true),
  fallbackUnregister: vi.fn(),
  globalIsRegistered: vi.fn(() => false),
  globalUnregister: vi.fn(),
  isTrustedAccessibilityClient: vi.fn(() => false),
  existsSync: vi.fn(() => true),
}));

vi.mock("node:child_process", () => {
  mocks.spawn.mockImplementation(() => {
    const child = new EventEmitter() as EventEmitter & {
      stdout: EventEmitter;
      stderr: EventEmitter;
      kill: () => void;
    };
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = vi.fn();
    mocks.children.push(child);
    return child;
  });
  return { spawn: mocks.spawn };
});

vi.mock("node:fs", () => ({
  existsSync: mocks.existsSync,
}));

vi.mock("electron", () => ({
  app: { isPackaged: false, once: vi.fn() },
  globalShortcut: {
    isRegistered: mocks.globalIsRegistered,
    unregister: mocks.globalUnregister,
  },
  systemPreferences: {
    isTrustedAccessibilityClient: mocks.isTrustedAccessibilityClient,
  },
}));

vi.mock("../src/main/desktopLauncherService.js", () => ({
  createElectronGlobalHotkeyBackend: () => ({
    register: mocks.fallbackRegister,
    unregister: mocks.fallbackUnregister,
  }),
}));

const originalPlatform = process.platform;

function stubPlatform(platform: NodeJS.Platform): void {
  Object.defineProperty(process, "platform", { configurable: true, value: platform });
}

const logger = { info: vi.fn(), warn: vi.fn() };

describe("desktopHotkeyBackend", () => {
  afterEach(() => {
    stubPlatform(originalPlatform);
    mocks.spawn.mockClear();
    mocks.children.length = 0;
    mocks.fallbackRegister.mockClear();
    mocks.fallbackRegister.mockReturnValue(true);
    mocks.fallbackUnregister.mockClear();
    mocks.globalIsRegistered.mockClear();
    mocks.globalUnregister.mockClear();
    mocks.isTrustedAccessibilityClient.mockReset();
    mocks.isTrustedAccessibilityClient.mockReturnValue(false);
    mocks.existsSync.mockReturnValue(true);
    logger.info.mockClear();
    logger.warn.mockClear();
    vi.useRealTimers();
  });

  it("macOS helper 报 accessibility 时：上报未授权、不调用 globalShortcut、授权后自动重新拉起 helper", async () => {
    stubPlatform("darwin");
    vi.useFakeTimers();
    let trusted = false;
    mocks.isTrustedAccessibilityClient.mockImplementation((prompt: boolean) => {
      if (prompt) return trusted;
      return trusted;
    });
    const { createDesktopHotkeyBackend } = await import(
      "../src/main/desktopHotkeyBackend.js"
    );
    const backend = createDesktopHotkeyBackend({ logger });
    const onStatusChange = vi.fn();
    const handlers = { down: vi.fn(), up: vi.fn(), onStatusChange };

    expect(backend.register("AltRight", handlers)).toBe(true);
    expect(mocks.spawn).toHaveBeenCalledTimes(1);
    const firstSpawnArgs = mocks.spawn.mock.calls[0]?.[1] as string[];
    expect(firstSpawnArgs).toEqual(
      expect.arrayContaining(["--keycode", "61"]),
    );

    const firstChild = mocks.children[0]!;
    firstChild.stdout.emit(
      "data",
      Buffer.from('{"type":"error","reason":"accessibility"}\n'),
    );

    expect(onStatusChange).toHaveBeenCalledWith({ state: "unavailable", reason: "accessibility" });
    // 主进程负责发起系统授权提示（prompt=true）。
    expect(mocks.isTrustedAccessibilityClient).toHaveBeenCalledWith(true);
    // 不再把 AltRight 偷换成 Alt+Shift 兜底。
    expect(mocks.fallbackRegister).not.toHaveBeenCalled();

    // 未授权期间不重复拉起 helper。
    vi.advanceTimersByTime(1500);
    expect(mocks.spawn).toHaveBeenCalledTimes(1);

    // 用户在系统设置里授权后：自动重新拉起 helper，无需重启应用。
    trusted = true;
    vi.advanceTimersByTime(1000);
    expect(mocks.spawn).toHaveBeenCalledTimes(2);
    expect(onStatusChange).toHaveBeenLastCalledWith({ state: "registered" });

    backend.unregister("AltRight");
    expect(mocks.children[1]?.kill).toHaveBeenCalled();
  });

  it("macOS 裸修饰键在 helper 缺失时不回退到非法 Alt+Shift，而是上报不可用", async () => {
    stubPlatform("darwin");
    mocks.existsSync.mockReturnValue(false);
    const { createDesktopHotkeyBackend } = await import(
      "../src/main/desktopHotkeyBackend.js"
    );
    const backend = createDesktopHotkeyBackend({ logger });
    const onStatusChange = vi.fn();

    expect(backend.register("AltRight", { onStatusChange })).toBe(false);
    expect(mocks.fallbackRegister).not.toHaveBeenCalled();
    expect(onStatusChange).toHaveBeenCalledWith({ state: "unavailable", reason: "unavailable" });
  });

  it("unregister 主动杀掉 helper 不会误触发不可用兜底或恢复轮询", async () => {
    stubPlatform("darwin");
    const { createDesktopHotkeyBackend } = await import(
      "../src/main/desktopHotkeyBackend.js"
    );
    const backend = createDesktopHotkeyBackend({ logger });
    const onStatusChange = vi.fn();

    expect(backend.register("AltRight", { onStatusChange })).toBe(true);
    const child = mocks.children[0]!;
    backend.unregister("AltRight");
    child.emit("close", 0);

    expect(onStatusChange).not.toHaveBeenCalled();
    expect(mocks.fallbackRegister).not.toHaveBeenCalled();
  });

  it("helper 正常输出 down/up 仍然驱动启动器按压状态", async () => {
    stubPlatform("darwin");
    const { createDesktopHotkeyBackend } = await import(
      "../src/main/desktopHotkeyBackend.js"
    );
    const backend = createDesktopHotkeyBackend({ logger });
    const handlers = { down: vi.fn(), up: vi.fn() };

    expect(backend.register("AltRight", handlers)).toBe(true);
    const child = mocks.children[0]!;
    child.stdout.emit("data", Buffer.from('{"type":"down"}\n{"type":"up"}\n'));

    expect(handlers.down).toHaveBeenCalledTimes(1);
    expect(handlers.up).toHaveBeenCalledTimes(1);
    backend.unregister("AltRight");
  });

  it("globalShortcut 兜底加速键不再返回仅修饰符的 Alt+Shift", async () => {
    const { resolveGlobalShortcutFallbackAccelerator } = await import(
      "../src/main/desktopHotkeyBackend.js"
    );
    expect(resolveGlobalShortcutFallbackAccelerator("AltRight")).toBeNull();
    expect(resolveGlobalShortcutFallbackAccelerator("AltLeft")).toBeNull();
    expect(resolveGlobalShortcutFallbackAccelerator("Ctrl+Shift+Space")).toBe("Ctrl+Shift+Space");
    expect(resolveGlobalShortcutFallbackAccelerator("F1")).toBe("F1");
  });
});
