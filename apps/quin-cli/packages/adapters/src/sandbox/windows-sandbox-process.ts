// Windows 低完整性进程（流式）：给沙箱后端补上「边跑边读」的进程契约
// =================================================================
// 上一版的 `run()` 是「进程结束再读管道」，只能用于一次性命令；真实工具执行要的是**流式**语义
// ——边跑边出输出、能超时、能取消、拿得到退出码——也就是 Node `ChildProcess` 的那套契约。
//
// 机制：
// - 进程用 **`CREATE_SUSPENDED`** 创建 → 先挂进 Job Object（KILL_ON_JOB_CLOSE）→ 再 `ResumeThread`；
// - 输出：`PeekNamedPipe` 轮询（非阻塞）→ 有数据才 `ReadFile` → 写进 Node `Readable`。
//   不用阻塞 `ReadFile`：它会卡住事件循环，而工具执行与其它会话共用同一个循环。
// - 退出：`WaitForSingleObject(hProcess, 0)` 判是否已结束，再取退出码。
// - 终止：`TerminateJobObject`，作用域是**整棵树**。
//
// **为什么必须先挂 Job 再恢复线程**（本机实测踩过）：Job 成员资格是**创建时继承**的。上一版
// 用 `CreateProcess` 之后再异步挂 Job，窗口期里 `cmd` 已经起了 `ping`，于是 `ping` 不在 Job 里；
// 终止后它变成孤儿继续跑，还占着工作目录（删目录 EPERM）。
//
// **失败要吵**：挂 Job 失败、或恢复线程失败时**抛错**，不静默降级成「只杀直接子进程」——
// 那会让上层的取消/超时承诺变成半句话。受限令牌、管道、Job 句柄在抛错路径上都会被回收。
//
// **不做**的事：不接管 stdin（交互式命令在沙箱里没有意义）、不做信号语义（Windows 没有）。

import type { Readable } from "node:stream";
import { Readable as NodeReadable } from "node:stream";
import { loadLowIntegrityFfi, type LowIntegrityFfi } from "./windows-low-integrity-ffi.js";

export interface WindowsSandboxSpawnOptions {
  /** 完整命令行（`CreateProcessAsUserW` 收整串，不是一个 argv 数组）。 */
  readonly commandLine: string;
  readonly cwd: string;
  /**
   * 子进程环境；缺省继承本进程。
   *
   * 工具执行会注入 PATH / 代理 / 证书等变量，**不传就等于把这些注入丢掉**——
   * 表现为"开了沙箱之后命令找不到可执行文件"。
   */
  readonly env?: Readonly<Record<string, string>> | undefined;
  /** 轮询间隔；缺省 50ms（够快、又不至于空转）。 */
  readonly pollIntervalMs?: number | undefined;
  /**
   * 输出去处：
   * - `"pipe"`（缺省）：返回可读流（`stdout` / `stderr`）；
   * - `{ mergedPath }`：把 stdout **与** stderr 合并写到这个文件（一个句柄给两个流，
   *   这样两条流的写入顺序才是一致的），两个流都是 `null`。
   *
   * 为什么需要第二种：工具执行在有界输出时把 stdout/stderr 重定向到**文件**，结束后读那个文件。
   * 走管道就得在 JS 侧搬运数据，还要保证"搬完再通知上层"——顺序错了就是**静默截断**。
   * 文件由本模块**按路径自己打开**（`CreateFileW` + 可继承句柄），不接收调用方的 fd：
   * 本机实测 `_get_osfhandle` 对 Node `fs` 的 fd 不可用（msvcrt 返回 -1、ucrtbase 直接崩溃）。
   */
  readonly output?: "pipe" | { readonly mergedPath: string } | undefined;
  /** 硬超时；到点即终止整棵树。缺省 2 分钟。 */
  readonly timeoutMs?: number | undefined;
}

export interface WindowsSandboxProcess {
  readonly pid: number;
  /** 退出码；被终止时是终止调用传入的值。 */
  readonly exited: Promise<number>;
  kill(): void;
  /**
   * `null` 表示输出没有走管道（调用方要求直接写文件句柄，见 `WindowsSandboxSpawnOptions.output`）——
   * 与 Node 的 `child_process` 在 `stdio` 给的是文件描述符时 `child.stdout === null` 同义。
   */
  readonly stderr: Readable | null;
  readonly stdout: Readable | null;
  /** 终止语义：`job-object` = 整棵树（当前唯一可能值，由 Job Object 保证）。 */
  readonly treeTermination: "job-object";
}

export interface WindowsSandboxSpawner {
  readonly available: boolean;
  readonly unavailableReason?: string | undefined;
  spawn(options: WindowsSandboxSpawnOptions): WindowsSandboxProcess;
}

/** 一次读完的上限：单次 `ReadFile` 读太多会让轮询周期变长。 */
const MAX_READ_CHUNK = 64 * 1024;
/** 留给「进程已退出、数据还在管道里」的收尾读次数上限。 */
const DRAIN_PASS_LIMIT = 64;
const TERMINATE_EXIT_CODE = 1;

export function createWindowsSandboxSpawner(): WindowsSandboxSpawner {
  const loaded = loadLowIntegrityFfi();
  if (!loaded.ok) {
    const reason = loaded.reason;
    return {
      available: false,
      spawn: () => {
        throw new Error(reason);
      },
      unavailableReason: reason,
    };
  }
  const ffi = loaded.ffi;
  return {
    available: true,
    spawn: (options) => spawnSandboxed(ffi, options),
  };
}

function spawnSandboxed(
  ffi: LowIntegrityFfi,
  options: WindowsSandboxSpawnOptions,
): WindowsSandboxProcess {
  const token = ffi.createLowIntegrityToken();
  if (!token) throw new Error("无法创建低完整性令牌");

  /** 输出模式：`"pipe"` 建管道；给了 fd 就换成可继承句柄（与 `child_process` 的 stdio: [fd, fd] 同义）。 */
  const fileOutput =
    options.output !== undefined && options.output !== "pipe" ? options.output : undefined;

  const stdoutPipe = fileOutput === undefined ? ffi.createPipe() : undefined;
  const stderrPipe = fileOutput === undefined ? ffi.createPipe() : undefined;
  if (fileOutput === undefined && (!stdoutPipe || !stderrPipe)) {
    for (const pipe of [stdoutPipe, stderrPipe]) {
      if (!pipe) continue;
      ffi.closeHandle(pipe.read);
      ffi.closeHandle(pipe.write);
    }
    ffi.closeHandle(token);
    throw new Error("无法创建管道");
  }

  /**
   * 子进程要用的 std 句柄。文件模式下是**我们自己复制出来的可继承句柄**：
   * Node `fs` 打开的 fd 默认不可继承，直接塞给 `STARTF_USESTDHANDLES` 会让子进程拿到无效句柄、
   * 输出静默丢失（`child_process.spawn` 内部由 libuv 做这件事，我们走 FFI 就得自己做）。
   */
  const duplicatedHandles: unknown[] = [];
  let stdOutHandle: unknown = null;
  let stdErrHandle: unknown = null;
  if (fileOutput === undefined) {
    stdOutHandle = stdoutPipe!.write;
    stdErrHandle = stderrPipe!.write;
  } else {
    // 一个句柄给两个流：两个独立句柄会各有一个文件指针，合并输出就会互相覆盖。
    const merged = ffi.openInheritableWriteHandle(fileOutput.mergedPath);
    if (!merged) {
      for (const pipe of [stdoutPipe, stderrPipe]) {
        if (!pipe) continue;
        ffi.closeHandle(pipe.read);
        ffi.closeHandle(pipe.write);
      }
      ffi.closeHandle(token);
      throw new Error(`无法打开输出文件（可继承写句柄）：${fileOutput.mergedPath}`);
    }
    duplicatedHandles.push(merged);
    stdOutHandle = merged;
    stdErrHandle = merged;
  }

  /**
   * 失败路径的统一收尾：**每个句柄只关一次**。写端在上面的 `CloseHandle` 之后就不能再关——
   * 陈旧句柄值可能已被系统复用，重复关闭会误关别人的句柄。
   */
  function abandon(reason: string): never {
    // 走到这里时两条管道都已创建（否则在前一个分支就返回了），`if` 只为满足类型收窄。
    for (const pipe of [stdoutPipe, stderrPipe]) {
      if (pipe) ffi.closeHandle(pipe.read);
    }
    for (const handle of duplicatedHandles) ffi.closeHandle(handle);
    ffi.closeHandle(token);
    throw new Error(reason);
  }
  const child = ffi.spawnSuspended({
    commandLine: options.commandLine,
    cwd: options.cwd,
    ...(options.env === undefined ? {} : { env: options.env }),
    inheritHandles: true,
    stdErr: stdErrHandle,
    stdOut: stdOutHandle,
    token,
  });
  // 父进程必须关掉自己的那份：管道写端不关则读端等不到 EOF；文件句柄不关则会多留一个引用。
  if (stdoutPipe) ffi.closeHandle(stdoutPipe.write);
  if (stderrPipe) ffi.closeHandle(stderrPipe.write);
  for (const handle of duplicatedHandles) ffi.closeHandle(handle);
  if (!child) {
    abandon(
      `CreateProcessAsUserW 失败（Win32 错误码 ${ffi.lastErrorCode()}）：${options.commandLine}`,
    );
  }

  const job = ffi.assignToKillOnCloseJob(child.hProcess);
  if (!job) {
    // 挂不上 Job 就没有「终止整棵树」的承诺；此时进程还挂着（没恢复线程），直接回收。
    ffi.terminateProcess(child.hProcess, TERMINATE_EXIT_CODE);
    ffi.closeHandle(child.hThread);
    ffi.closeHandle(child.hProcess);
    abandon("无法把沙箱进程挂进 Job Object（终止语义无法保证整棵树）");
  }
  if (!ffi.resumeThread(child.hThread)) {
    job.terminate();
    job.close();
    ffi.closeHandle(child.hThread);
    ffi.closeHandle(child.hProcess);
    abandon("无法恢复沙箱进程线程（ResumeThread 失败）");
  }
  ffi.closeHandle(child.hThread);

  const stdoutStream = fileOutput === undefined ? new NodeReadable({ read: () => undefined }) : null;
  const stderrStream = fileOutput === undefined ? new NodeReadable({ read: () => undefined }) : null;
  const pollIntervalMs = options.pollIntervalMs ?? 50;
  const timeoutMs = options.timeoutMs ?? 120_000;
  let settled = false;

  const drain = (pipeRead: unknown, sink: NodeReadable | null): boolean => {
    // 文件输出模式没有管道可读（子进程直接写文件），调用方拿到的 `stdout` / `stderr` 是 `null`。
    if (pipeRead === undefined || sink === null) return false;
    const available = ffi.peekAvailable(pipeRead);
    if (available <= 0) return false;
    const chunk = ffi.read(pipeRead, Math.min(available, MAX_READ_CHUNK));
    if (chunk.length === 0) return false;
    sink.push(Buffer.from(chunk));
    return true;
  };

  const finish = (exitCode: number, resolve: (code: number) => void): void => {
    if (settled) return;
    settled = true;
    clearInterval(poll);
    clearTimeout(timer);
    // 收尾：把管道里剩下的读完再结束流——进程退出与数据到达之间有一段窗口。
    for (let pass = 0; pass < DRAIN_PASS_LIMIT; pass += 1) {
      const drained =
        drain(stdoutPipe?.read, stdoutStream) || drain(stderrPipe?.read, stderrStream);
      if (!drained) break;
    }
    stdoutStream?.push(null);
    stderrStream?.push(null);
    if (stdoutPipe) ffi.closeHandle(stdoutPipe.read);
    if (stderrPipe) ffi.closeHandle(stderrPipe.read);
    ffi.closeHandle(child.hProcess);
    ffi.closeHandle(token);
    job.close();
    resolve(exitCode);
  };

  let resolveExit: (code: number) => void = () => undefined;
  const exited = new Promise<number>((resolve) => {
    resolveExit = resolve;
  });

  const poll = setInterval(() => {
    drain(stdoutPipe?.read, stdoutStream);
    drain(stderrPipe?.read, stderrStream);
    if (ffi.hasExited(child.hProcess)) finish(ffi.exitCodeOf(child.hProcess), resolveExit);
  }, pollIntervalMs);
  // **故意不 unref**：这个轮询是 `exited` 唯一会结算的来源。unref 掉它，调用方"没有别的句柄"时
  // 事件循环会直接排空 —— 于是 `await child.exited` 永远不结算（本机实测：裸脚本里 Node 直接以
  // "unsettled top-level await" 退出）。Node 自己的 `child_process` 也是"子进程活着就保持循环"，
  // 这里与它保持一致。收尾 `finish()` 会清掉这两个计时器，所以子进程结束后不再钉住进程。

  /**
   * 终止整棵树。Job 终止失败时退回"只终止直接子进程"——那是**兜底**而不是常态：
   * 哪怕 Job 被外部拆掉，也不该让一个沙箱进程无限占用 cwd。
   */
  const terminateTree = (): void => {
    if (!job.terminate()) ffi.terminateProcess(child.hProcess, TERMINATE_EXIT_CODE);
  };

  const timer = setTimeout(() => {
    terminateTree();
  }, timeoutMs);

  return {
    exited,
    kill() {
      terminateTree();
    },
    pid: child.pid,
    stderr: stderrStream,
    stdout: stdoutStream,
    treeTermination: "job-object",
  };
}
