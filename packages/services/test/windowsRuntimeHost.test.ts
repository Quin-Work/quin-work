import { spawn } from "node:child_process";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { QuinStdioTransport } from "@quin/services/node";
import {
  buildWindowsRuntimeHostArgs,
  createWindowsRuntimeHostNames,
  resolveWindowsRuntimeHostHelper,
  spawnWindowsRuntimeHost,
  WINDOWS_RUNTIME_HOST_FILE,
  WINDOWS_RUNTIME_HOST_GRACE_MS,
  WINDOWS_RUNTIME_HOST_MISSING_MESSAGE,
  windowsRuntimeHostCandidates,
  type WindowsRuntimeHost,
  type WindowsRuntimeHostDeps,
  type WindowsRuntimeHostSpawnOptions,
} from "@quin/services/windows-runtime-host";

// 原生 helper 的替身：只实现控制协议（命名管道客户端），不创建真实 Job。
// 这样可以在没有 C++ 工具链的机器上验证 TS 侧的握手/关闭/错误映射契约。
const FAKE_RUNTIME_HOST_SOURCE = String.raw`
const fs = require("node:fs");
const net = require("node:net");
const [, pipeName] = process.argv;
const mode = process.env.QUIN_FAKE_RUNTIME_HOST_MODE || "normal";
const logPath = process.env.QUIN_FAKE_RUNTIME_HOST_LOG;
const record = (line) => {
  if (logPath) fs.appendFileSync(logPath, line + "\n");
};
if (mode === "exit-before-handshake") process.exit(7);
const control = net.connect(pipeName);
control.on("error", () => process.exit(1));
control.setEncoding("utf8");
control.on("connect", () => {
  if (mode === "invalid-frame") {
    control.write("garbage\n");
    return;
  }
  control.write("ready " + process.pid + "\n");
});
let pending = "";
control.on("data", (chunk) => {
  pending += chunk;
  let index;
  while ((index = pending.indexOf("\n")) !== -1) {
    const line = pending.slice(0, index);
    pending = pending.slice(index + 1);
    if (line === "start") {
      record("start");
      control.write("started\n");
    } else if (line === "close") {
      record("close");
      if (mode === "close-without-empty") {
        control.destroy();
        setTimeout(() => process.exit(0), 20);
        return;
      }
      setTimeout(() => {
        control.write("root 0\n");
        control.write("empty\n");
        control.end();
      }, 40);
    }
  }
});
control.on("close", () => process.exit(0));
`;

const activeChildren = new Set<ChildProcessWithoutNullStreams>();

const spawnFakeHost: NonNullable<WindowsRuntimeHostDeps["spawnHost"]> = (_helper, args, options) => {
  const child = spawn(process.execPath, ["-e", FAKE_RUNTIME_HOST_SOURCE, ...args], {
    cwd: options.cwd,
    env: options.env,
    stdio: ["pipe", "pipe", "pipe"],
  });
  activeChildren.add(child);
  child.once("close", () => activeChildren.delete(child));
  return child;
};

function spawnOptions(
  env: NodeJS.ProcessEnv,
  overrides: Partial<WindowsRuntimeHostSpawnOptions> = {},
): WindowsRuntimeHostSpawnOptions {
  return {
    command: process.execPath,
    args: ["-e", "0"],
    cwd: process.cwd(),
    env,
    signal: new AbortController().signal,
    ...overrides,
  };
}

async function readLog(path: string): Promise<string[]> {
  try {
    return (await readFile(path, "utf8")).split("\n").filter(Boolean);
  } catch {
    return [];
  }
}

afterEach(() => {
  for (const child of activeChildren) {
    child.kill();
  }
  activeChildren.clear();
});

describe("windows-runtime-host 参数构造", () => {
  it("Job 名与管道名带 quin 前缀且每次唯一", () => {
    const first = createWindowsRuntimeHostNames();
    const second = createWindowsRuntimeHostNames();
    expect(first.jobName.startsWith("Local\\quin-runtime-")).toBe(true);
    expect(first.pipeName.startsWith("\\\\.\\pipe\\quin-runtime-")).toBe(true);
    expect(first.jobName).not.toBe(second.jobName);
    expect(first.pipeName).not.toBe(second.pipeName);
  });

  it("helper argv 顺序是 pipe、父 PID、Job 名、CLI 命令与参数", () => {
    expect(
      buildWindowsRuntimeHostArgs({
        pipeName: "\\\\.\\pipe\\quin-runtime-x",
        parentPid: 4321,
        jobName: "Local\\quin-runtime-x",
        command: "node.exe",
        args: ["--experimental", "a b"],
      }),
    ).toEqual(["\\\\.\\pipe\\quin-runtime-x", "4321", "Local\\quin-runtime-x", "node.exe", "--experimental", "a b"]);
  });

  it("候选路径按显式覆盖 → runtime root → bundled-tools 排序", () => {
    expect(
      windowsRuntimeHostCandidates({ QUIN_RUNTIME_HOST_PATH: "C:\\custom\\host.exe" }, "C:\\repo"),
    ).toEqual(["C:\\custom\\host.exe"]);

    const candidates = windowsRuntimeHostCandidates(
      { QUIN_SERVER_RUNTIME_ROOT: "C:\\runtime" },
      "C:\\repo",
    );
    expect(candidates[0]).toBe(join("C:\\runtime", "tools", "runtime-host", WINDOWS_RUNTIME_HOST_FILE));
    expect(candidates).toContain(
      join("C:\\repo", "packages/desktop/bundled-tools", `win32-${process.arch}`, "runtime-host", WINDOWS_RUNTIME_HOST_FILE),
    );
  });

  it("helper 不存在时解析为 null，而不是抛错", async () => {
    const missing = join(tmpdir(), "quin-runtime-host-does-not-exist.exe");
    await expect(resolveWindowsRuntimeHostHelper({ QUIN_RUNTIME_HOST_PATH: missing })).resolves.toBeNull();
  });

  it("显式启动时缺少 helper 会给出可直接排障的错误", async () => {
    await expect(
      spawnWindowsRuntimeHost(spawnOptions(process.env), { resolveHelper: async () => null }),
    ).rejects.toThrow(WINDOWS_RUNTIME_HOST_MISSING_MESSAGE);
  });

  it("TS 侧宽限与原生 kGraceMs 对齐", async () => {
    expect(WINDOWS_RUNTIME_HOST_GRACE_MS).toBe(1_800);
    const nativeSource = await readFile(
      resolve(import.meta.dirname, "../../../scripts/windows-runtime-host/main.cpp"),
      "utf8",
    );
    expect(nativeSource).toContain("kGraceMs = 1800");
    // suspended 创建 + 创建属性归组 + KILL_ON_JOB_CLOSE 是这套托管的三条硬约束。
    expect(nativeSource).toContain("CREATE_SUSPENDED");
    expect(nativeSource).toContain("PROC_THREAD_ATTRIBUTE_JOB_LIST");
    expect(nativeSource).toContain("JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE");
  });
});

describe.skipIf(process.platform !== "win32")("windows-runtime-host 控制协议", () => {
  it("CLI 在 start 之前保持 suspended，关闭随 Job 清空收尾", async () => {
    const dir = await mkdtemp(join(tmpdir(), "quin-runtime-host-"));
    const logPath = join(dir, "control.log");
    try {
      const host = await spawnWindowsRuntimeHost(
        spawnOptions({ ...process.env, QUIN_FAKE_RUNTIME_HOST_LOG: logPath }),
        { resolveHelper: async () => "fake-helper.exe", spawnHost: spawnFakeHost },
      );
      const runtimePid = await host.ready();
      expect(runtimePid).toBe(host.child.pid);
      expect(host.runtimePid).toBe(runtimePid);
      // ready 之后仍未 resume：helper 只在这时才可能收到 start。
      expect(await readLog(logPath)).toEqual([]);

      await host.start();
      expect(await readLog(logPath)).toEqual(["start"]);

      await host.close(Date.now() + 5_000);
      expect(await readLog(logPath)).toEqual(["start", "close"]);
      expect(host.child.exitCode).toBe(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("根退出与 Job 清空是两条独立事实，root 事件只报告根生命周期", async () => {
    const host = await spawnWindowsRuntimeHost(spawnOptions(process.env), {
      resolveHelper: async () => "fake-helper.exe",
      spawnHost: spawnFakeHost,
    });
    const exits: Array<number | null> = [];
    host.onRootExit((code) => exits.push(code));
    await host.ready();
    await host.start();
    await host.close(Date.now() + 5_000);
    expect(exits).toEqual([0]);
  });

  it("非法控制帧映射为明确错误而不是静默超时", async () => {
    const host = await spawnWindowsRuntimeHost(
      spawnOptions({ ...process.env, QUIN_FAKE_RUNTIME_HOST_MODE: "invalid-frame" }),
      { resolveHelper: async () => "fake-helper.exe", spawnHost: spawnFakeHost },
    );
    await expect(host.ready()).rejects.toThrow(/Invalid runtime control event: garbage/u);
  });

  it("helper 在握手前退出映射为启动失败", async () => {
    const host = await spawnWindowsRuntimeHost(
      spawnOptions({ ...process.env, QUIN_FAKE_RUNTIME_HOST_MODE: "exit-before-handshake" }),
      { resolveHelper: async () => "fake-helper.exe", spawnHost: spawnFakeHost },
    );
    await expect(host.ready()).rejects.toThrow(
      /exited before control handshake|startup timed out/u,
    );
  });

  it("未收到 empty 时按 Job 名只读核验决定成败", async () => {
    const env = { ...process.env, QUIN_FAKE_RUNTIME_HOST_MODE: "close-without-empty" };
    const probeCalls: string[] = [];
    const failingHost = await spawnWindowsRuntimeHost(spawnOptions(env), {
      resolveHelper: async () => "fake-helper.exe",
      spawnHost: spawnFakeHost,
      probeEmptyJob: async (helper, jobName) => {
        probeCalls.push(`${helper}|${jobName}`);
        throw new Error("Job not empty");
      },
    });
    await failingHost.ready();
    await failingHost.start();
    await expect(failingHost.close(Date.now() + 5_000)).rejects.toThrow(/Job not empty/u);
    expect(probeCalls).toHaveLength(1);
    expect(probeCalls[0]!.startsWith("fake-helper.exe|Local\\quin-runtime-")).toBe(true);

    const confirmedHost = await spawnWindowsRuntimeHost(spawnOptions(env), {
      resolveHelper: async () => "fake-helper.exe",
      spawnHost: spawnFakeHost,
      probeEmptyJob: async () => undefined,
    });
    await confirmedHost.ready();
    await confirmedHost.start();
    await expect(confirmedHost.close(Date.now() + 5_000)).resolves.toBeUndefined();
  });
});

describe.skipIf(process.platform !== "win32")("QuinStdioTransport 接管 Job host 后的生命周期", () => {
  function spawnIdleChild(): ChildProcessWithoutNullStreams {
    const child = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000);"], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    activeChildren.add(child);
    return child;
  }

  function fakeHost(child: ChildProcessWithoutNullStreams) {
    const closeDeadlines: number[] = [];
    const rootExitListeners: Array<(code: number | null, signal: NodeJS.Signals | null) => void> =
      [];
    const host: WindowsRuntimeHost = {
      child,
      runtimePid: child.pid,
      ready: async () => child.pid!,
      start: async () => undefined,
      close: async (deadlineAtMs) => {
        closeDeadlines.push(deadlineAtMs);
      },
      onRootExit: (listener) => {
        rootExitListeners.push(listener);
      },
    };
    return { host, closeDeadlines, rootExitListeners };
  }

  it("关闭走 Job close(deadline)，不再对 helper PID 做 taskkill", async () => {
    const child = spawnIdleChild();
    const { host, closeDeadlines } = fakeHost(child);
    const transport = new QuinStdioTransport(child, { windowsRuntime: host });
    const deadline = Date.now() + 3_000;
    await transport.disposeAndWait({ deadlineAtMs: deadline });
    expect(closeDeadlines).toEqual([deadline]);
    // 交给 Job 回收即意味着这里不再发 taskkill：子进程必须仍然活着。
    expect(child.exitCode).toBeNull();
    child.kill();
  });

  it("根退出以控制通道事件为准，helper 自身仍在运行也算根已退出", async () => {
    const child = spawnIdleChild();
    const { host, rootExitListeners } = fakeHost(child);
    const transport = new QuinStdioTransport(child, { windowsRuntime: host });
    const closed = new Promise<{ code?: number | null }>((resolve) =>
      transport.onClose((event) => resolve(event)),
    );
    expect(rootExitListeners).toHaveLength(1);
    rootExitListeners[0]!(0, null);
    await expect(closed).resolves.toMatchObject({ code: 0 });
    expect(child.exitCode).toBeNull();
    child.kill();
  });
});
