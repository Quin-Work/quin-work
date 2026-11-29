import { execFile, spawn } from "node:child_process";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { randomUUID } from "node:crypto";
import { access } from "node:fs/promises";
import { createServer, type Socket } from "node:net";
import { join } from "node:path";
import type {
  WindowsRuntimeHost,
  WindowsRuntimeHostSpawnOptions,
} from "#src/windows-runtime-host/contract.js";

export type {
  WindowsRuntimeHost,
  WindowsRuntimeHostSpawnOptions,
} from "#src/windows-runtime-host/contract.js";

/**
 * 原生 helper 的 Job 收尾宽限，与 `main.cpp` 的 kGraceMs 保持一致。
 * TS 侧不重复计时，只用于关闭预算与测试断言。
 */
export const WINDOWS_RUNTIME_HOST_GRACE_MS = 1_800;
/** 控制握手与 resume 各自的等待上限；helper 内部有同量级的 10s 启动截止时间。 */
export const WINDOWS_RUNTIME_HOST_STARTUP_DEADLINE_MS = 10_000;
export const WINDOWS_RUNTIME_HOST_FILE = "quin-runtime-host.exe";
export const WINDOWS_RUNTIME_HOST_MISSING_MESSAGE =
  "Windows runtime host is missing. Prepare the runtime assets before starting the CLI.";

const RESUME_DEADLINE_MS = 10_000;
const CONTROL_FRAME_MAX_CHARS = 4_096;
const JOB_NAME_PREFIX = "Local\\quin-runtime-";
const PIPE_NAME_PREFIX = "\\\\.\\pipe\\quin-runtime-";

/**
 * 候选部署位置（按优先级）：显式覆盖 → 打包 resources → 远端 server runtime root →
 * monorepo bundled-tools（与 runtime-tools 的 platform 目录约定一致）。
 */
export function windowsRuntimeHostCandidates(
  env: NodeJS.ProcessEnv = process.env,
  cwd: string = process.cwd(),
): string[] {
  const explicit = env.QUIN_RUNTIME_HOST_PATH?.trim();
  if (explicit) {
    return [explicit];
  }
  const resources = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  const runtimeRoot = env.QUIN_SERVER_RUNTIME_ROOT?.trim();
  const toolSegments = ["tools", "runtime-host", WINDOWS_RUNTIME_HOST_FILE];
  const platformKey = `win32-${process.arch}`;
  return [
    ...(resources ? [join(resources, ...toolSegments)] : []),
    ...(runtimeRoot ? [join(runtimeRoot, ...toolSegments)] : []),
    join(cwd, "bundled-tools", platformKey, "runtime-host", WINDOWS_RUNTIME_HOST_FILE),
    join(
      cwd,
      "packages/desktop/bundled-tools",
      platformKey,
      "runtime-host",
      WINDOWS_RUNTIME_HOST_FILE,
    ),
    join(cwd, "../desktop/bundled-tools", platformKey, "runtime-host", WINDOWS_RUNTIME_HOST_FILE),
  ];
}

/** 找不到 helper 时返回 null，由调用方决定回退；只有显式启动才抛错。 */
export async function resolveWindowsRuntimeHostHelper(
  env: NodeJS.ProcessEnv = process.env,
  cwd: string = process.cwd(),
): Promise<string | null> {
  for (const candidate of windowsRuntimeHostCandidates(env, cwd)) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      /* 继续查找明确的部署位置。 */
    }
  }
  return null;
}

/** Job 名与管道名必须唯一：两者都是内核命名对象，复用会串到别的 Host。 */
export function createWindowsRuntimeHostNames(): { jobName: string; pipeName: string } {
  const identity = randomUUID();
  return {
    jobName: `${JOB_NAME_PREFIX}${identity}`,
    pipeName: `${PIPE_NAME_PREFIX}${identity}`,
  };
}

/** helper 的 argv 布局：pipe、父进程 PID、Job 名、CLI 命令与参数。 */
export function buildWindowsRuntimeHostArgs(params: {
  pipeName: string;
  parentPid: number;
  jobName: string;
  command: string;
  args: readonly string[];
}): string[] {
  return [params.pipeName, String(params.parentPid), params.jobName, params.command, ...params.args];
}

/** 测试与自定义部署的注入点；生产路径全部走默认实现。 */
export interface WindowsRuntimeHostDeps {
  resolveHelper?: () => Promise<string | null>;
  spawnHost?: (
    helper: string,
    args: string[],
    options: { cwd: string; env: NodeJS.ProcessEnv },
  ) => ChildProcessWithoutNullStreams;
  probeEmptyJob?: (helper: string, jobName: string, timeoutMs: number) => Promise<void>;
}

function until<T>(promise: Promise<T>, deadlineAtMs: number, stage: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Windows runtime ${stage} timed out`)),
      Math.max(0, deadlineAtMs - Date.now()),
    );
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

export async function spawnWindowsRuntimeHost(
  options: WindowsRuntimeHostSpawnOptions,
  deps: WindowsRuntimeHostDeps = {},
): Promise<WindowsRuntimeHost> {
  const helper = await (deps.resolveHelper ?? resolveWindowsRuntimeHostHelper)();
  if (!helper) {
    throw new Error(WINDOWS_RUNTIME_HOST_MISSING_MESSAGE);
  }
  options.signal.throwIfAborted();
  const spawnHost: NonNullable<WindowsRuntimeHostDeps["spawnHost"]> =
    deps.spawnHost ??
    ((executable, args, spawnOptions) =>
      spawn(executable, args, {
        cwd: spawnOptions.cwd,
        env: spawnOptions.env,
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
      }));
  const probeEmptyJob: NonNullable<WindowsRuntimeHostDeps["probeEmptyJob"]> =
    deps.probeEmptyJob ??
    ((executable, jobName, timeoutMs) =>
      new Promise<void>((resolveProbe, rejectProbe) => {
        execFile(
          executable,
          ["--check-empty", jobName],
          { timeout: timeoutMs, windowsHide: true },
          (probeError) => (probeError ? rejectProbe(probeError) : resolveProbe()),
        );
      }));
  const { jobName, pipeName } = createWindowsRuntimeHostNames();
  const ready = Promise.withResolvers<number>();
  const started = Promise.withResolvers<void>();
  const empty = Promise.withResolvers<void>();
  const exited = Promise.withResolvers<void>();
  // 这些事实可能早于调用方等待；始终有拒绝监听，避免启动取消产生未处理拒绝。
  for (const promise of [ready.promise, started.promise, empty.promise]) {
    void promise.catch(() => undefined);
  }
  let runtimePid: number | undefined;
  let socket: Socket | undefined;
  let isEmpty = false;
  let rootExit: number | null | undefined;
  let startedConfirmed = false;
  let closeSent = false;
  let startSent = false;
  const listeners: Array<(code: number | null, signal: NodeJS.Signals | null) => void> = [];
  const publishExit = (code: number | null) => {
    if (rootExit !== undefined) return;
    rootExit = code;
    for (const listener of listeners) listener(code, null);
  };
  const fail = (error: Error) => {
    ready.reject(error);
    started.reject(error);
    if (!isEmpty) empty.reject(error);
  };
  const server = createServer((connection) => {
    if (socket) {
      connection.destroy();
      return;
    }
    socket = connection;
    server.close();
    connection.setEncoding("utf8");
    let pending = "";
    connection.on("data", (chunk: string) => {
      pending += chunk;
      if (pending.length > CONTROL_FRAME_MAX_CHARS) {
        fail(new Error("Invalid runtime control frame"));
        connection.destroy();
        return;
      }
      let newline: number;
      while ((newline = pending.indexOf("\n")) !== -1) {
        const line = pending.slice(0, newline);
        pending = pending.slice(newline + 1);
        const readyMatch = /^ready ([1-9][0-9]*)$/.exec(line);
        const rootMatch = /^root ([0-9]+)$/.exec(line);
        if (readyMatch && !startSent && !closeSent) {
          runtimePid = Number(readyMatch[1]);
          ready.resolve(runtimePid);
        } else if (line === "started" && startSent && !startedConfirmed) {
          startedConfirmed = true;
          started.resolve();
        } else if (rootMatch && rootExit === undefined) {
          publishExit(Number(rootMatch[1]));
        } else if (line === "empty" && rootExit !== undefined) {
          isEmpty = true;
          empty.resolve();
        } else {
          fail(new Error(`Invalid runtime control event: ${line}`));
          connection.destroy();
        }
      }
    });
    connection.on("error", () => undefined);
    connection.once("close", () => {
      if (!isEmpty) {
        fail(new Error("Windows runtime control closed before Job was confirmed empty"));
      }
      publishExit(null);
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(pipeName, resolve);
  });
  server.on("error", fail);
  if (options.signal.aborted) {
    server.close();
    options.signal.throwIfAborted();
  }
  const child = spawnHost(
    helper,
    buildWindowsRuntimeHostArgs({
      pipeName,
      parentPid: process.pid,
      jobName,
      command: options.command,
      args: options.args,
    }),
    { cwd: options.cwd, env: options.env },
  );
  const abort = () => {
    fail(new Error("Windows runtime start was cancelled"));
    socket?.destroy();
    server.close();
    // 创建属性将 CLI 与 Job 一起建立；helper 被终止时不会留下未归组的 suspended CLI。
    child.kill();
  };
  options.signal.addEventListener("abort", abort, { once: true });
  child.once("error", (error) => {
    fail(error);
    server.close();
    socket?.destroy();
  });
  child.once("exit", () => {
    exited.resolve();
    server.close();
    // exit 与控制管道最后的 data 属于不同事件队列；等控制 EOF 后再判定缺少 empty。
    if (!socket) fail(new Error("Windows runtime host exited before control handshake"));
  });
  child.once("close", () => {
    exited.resolve();
    if (child.pid === undefined) {
      isEmpty = true;
      empty.resolve();
    }
    if (!socket) publishExit(null);
    options.signal.removeEventListener("abort", abort);
  });
  if (options.signal.aborted) abort();
  const startupDeadline = Date.now() + WINDOWS_RUNTIME_HOST_STARTUP_DEADLINE_MS;
  return {
    child,
    get runtimePid() {
      return runtimePid;
    },
    ready() {
      return until(ready.promise, startupDeadline, "startup");
    },
    onRootExit(listener) {
      listeners.push(listener);
      if (rootExit !== undefined) listener(rootExit, null);
    },
    async start() {
      await until(ready.promise, startupDeadline, "startup");
      options.signal.throwIfAborted();
      if (closeSent || isEmpty) throw new Error("Windows runtime is closing");
      if (!startSent) {
        startSent = true;
        socket!.write("start\n");
      }
      await until(started.promise, Date.now() + RESUME_DEADLINE_MS, "resume");
      options.signal.removeEventListener("abort", abort);
    },
    async close(deadlineAtMs) {
      // 原生 owner 只记录第一次 close；超时后的重试只观察，不重新分配正常收尾时间。
      if (!closeSent && !isEmpty && rootExit === undefined) {
        closeSent = true;
        child.stdin.once("error", () => undefined);
        child.stdin.end();
        if (socket) socket.write("close\n");
        else abort();
      }
      if (!isEmpty) {
        try {
          await until(empty.promise, deadlineAtMs, "Job cleanup");
        } catch (error) {
          // helper 异常退出可能没有投递 empty；不能永久缓存旧失败，也不能按根 PID 猜。
          // 先确认旧 helper 退出，再通过唯一内核 Job 名做只读核验；失败保留归属供下次主动请求。
          await until(exited.promise, deadlineAtMs, "host exit");
          const remaining = deadlineAtMs - Date.now();
          if (remaining <= 0) throw error;
          await probeEmptyJob(helper, jobName, remaining);
          isEmpty = true;
        }
      }
      await until(exited.promise, deadlineAtMs, "host exit");
      socket?.destroy();
    },
  };
}
