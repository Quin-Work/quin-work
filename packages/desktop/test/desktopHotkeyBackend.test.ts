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
    expect(onStatusChange).toHaveBeenLastCalledWith({ state: "registered", mode: "hold" });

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
    // 绑定串（内核格式）转成 Electron 加速键格式后再注册 globalShortcut。
    expect(resolveGlobalShortcutFallbackAccelerator("Ctrl+Shift+Space")).toBe(
      "Control+Shift+Space",
    );
    expect(resolveGlobalShortcutFallbackAccelerator("F1")).toBe("F1");
  });

  it("组合键（修饰键+主键）生成各平台 helper 参数（down/up 两相，支持长按听写）", async () => {
    const { resolveHookHelperArgs } = await import("../src/main/desktopHotkeyBackend.js");
    // macOS：字母/数字/F 键 keycode + 修饰 token；CmdOrCtrl 折算为 cmd。
    expect(resolveHookHelperArgs("Ctrl+p", "darwin")).toEqual([
      "--keycode",
      "35",
      "--modifiers",
      "ctrl",
    ]);
    expect(resolveHookHelperArgs("CmdOrCtrl+Shift+p", "darwin")).toEqual([
      "--keycode",
      "35",
      "--modifiers",
      "cmd,shift",
    ]);
    expect(resolveHookHelperArgs("Ctrl+Alt+a", "darwin")).toEqual([
      "--keycode",
      "0",
      "--modifiers",
      "ctrl,alt",
    ]);
    expect(resolveHookHelperArgs("Ctrl+9", "darwin")).toEqual([
      "--keycode",
      "25",
      "--modifiers",
      "ctrl",
    ]);
    // Windows：虚拟键码；CmdOrCtrl 折算为 ctrl；Alt 组合走同一 vk 参数。
    expect(resolveHookHelperArgs("Ctrl+p", "win32")).toEqual(["--vk", "0x50", "--modifiers", "ctrl"]);
    expect(resolveHookHelperArgs("CmdOrCtrl+Alt+a", "win32")).toEqual([
      "--vk",
      "0x41",
      "--modifiers",
      "ctrl,alt",
    ]);
    expect(resolveHookHelperArgs("Ctrl+F5", "win32")).toEqual(["--vk", "0x74", "--modifiers", "ctrl"]);
    // Linux：keysym；CmdOrCtrl 折算为 ctrl。
    expect(resolveHookHelperArgs("Ctrl+p", "linux")).toEqual([
      "--keysym",
      "0x70",
      "--modifiers",
      "ctrl",
    ]);
    expect(resolveHookHelperArgs("CmdOrCtrl+Shift+p", "linux")).toEqual([
      "--keysym",
      "0x70",
      "--modifiers",
      "ctrl,shift",
    ]);
    // helper 不支持的键/修饰 → null（调用方回退 globalShortcut，能力降级 tap-only）。
    expect(resolveHookHelperArgs("CmdOrCtrl+Shift+Space", "linux")).toBeNull();
    expect(resolveHookHelperArgs("Alt+Space", "darwin")).toBeNull();
    expect(resolveHookHelperArgs("Ctrl+AltGr+p", "win32")).toBeNull();
    // 裸键规则保持不变。
    expect(resolveHookHelperArgs("AltRight", "darwin")).toEqual(["--keycode", "61"]);
    expect(resolveHookHelperArgs("F9", "win32")).toEqual(["--vk", "0x78"]);
    expect(resolveHookHelperArgs("Home", "linux")).toBeNull();
  });

  it("只传 trigger 的单击调用方（语音全局热键）继续走 globalShortcut，不依赖辅助功能授权", async () => {
    stubPlatform("darwin");
    const { createDesktopHotkeyBackend } = await import(
      "../src/main/desktopHotkeyBackend.js"
    );
    const backend = createDesktopHotkeyBackend({ logger });
    const trigger = vi.fn();

    expect(backend.register("CmdOrCtrl+Shift+d", { trigger })).toBe(true);
    expect(mocks.spawn).not.toHaveBeenCalled();
    expect(mocks.fallbackRegister).toHaveBeenCalledWith(
      "CommandOrControl+Shift+D",
      expect.any(Object),
    );
    expect(backend.registrationMode?.("CmdOrCtrl+Shift+d")).toBe("tap-only");
    backend.unregister("CmdOrCtrl+Shift+d");
  });

  it("注册路径的按压能力：helper = hold；helper 缺失走 fallback = tap-only", async () => {
    stubPlatform("darwin");
    const { createDesktopHotkeyBackend } = await import(
      "../src/main/desktopHotkeyBackend.js"
    );
    const backend = createDesktopHotkeyBackend({ logger });

    expect(backend.register("Ctrl+p", { down: vi.fn(), up: vi.fn() })).toBe(true);
    expect(backend.registrationMode?.("Ctrl+p")).toBe("hold");
    const child = mocks.children[0]!;
    child.stdout.emit("data", Buffer.from('{"type":"down"}\n{"type":"up"}\n'));
    backend.unregister("Ctrl+p");

    // 符号键 helper 不支持 → 直接走 globalShortcut 兜底。
    expect(backend.register("Ctrl+/", { down: vi.fn(), up: vi.fn() })).toBe(true);
    expect(backend.registrationMode?.("Ctrl+/")).toBe("tap-only");
    expect(mocks.fallbackRegister).toHaveBeenCalledTimes(1);
    backend.unregister("Ctrl+/");
  });
});
