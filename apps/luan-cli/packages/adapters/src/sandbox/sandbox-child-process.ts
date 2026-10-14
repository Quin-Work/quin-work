// 沙箱进程的 `ChildProcess` 形状适配（PRD-Luan-Work.md FR-6.2 的接线前置件）
// ==========================================================================
// 工具执行适配器（`node-execution-adapter-run.ts`）是照着 `child_process.ChildProcess` 写的：
// 它要 `pid` / `stdout` / `stderr` / `kill()`，还要 `once("exit" | "error" | "close")` 三个事件，
// 并靠 `exitCode` 判断成败。要把 spawn 换成受限令牌路径，**要么重写那 400 行**，
// **要么让沙箱进程长得像它**。这里选后者：一个薄适配层，行为对齐 Node 的语义。
//
// 对齐的三条语义（不对齐会让上层出各种"偶发"问题）：
//   1. **`exit` 先于 `close`**：Node 里 `exit` 表示进程结束，`close` 表示 stdio 也关了。
//      上层常用"等 close 再读完整输出"，提前发 close 会读到半截。
//   2. **`error` 只在异步失败时发**；创建阶段就失败（拿不到令牌/挂不上 Job）**同步抛出**——
//      那是"这个命令根本没跑起来"，与 Node 的 ENOENT（异步 error）语义不同，
//      且在安全边界上应当**吵**而不是静默。
//   3. **`kill()` 幂等**，返回值表示"请求是否被接受"（不是"是否已经死了"）。
//      整棵树的终止语义由沙箱进程自己保证（Job Object）。

import { EventEmitter } from "node:events";
import type { Readable } from "node:stream";
import type { WindowsSandboxProcess, WindowsSandboxSpawner } from "./windows-sandbox-process.js";

export interface SandboxChildProcess extends EventEmitter {
  readonly killed: boolean;
  readonly pid: number;
  /** 输出重定向到文件时为 `null`（与 `child_process` 的语义一致）。 */
  readonly stderr: Readable | null;
  readonly stdout: Readable | null;
  /** 与 Node 一致：还没结束时是 `null`。 */
  exitCode: number | null;
  kill(signal?: NodeJS.Signals): boolean;
}

export interface SandboxChildProcessOptions {
  readonly commandLine: string;
  readonly cwd: string;
  readonly env?: Readonly<Record<string, string>> | undefined;
  /**
   * 输出去处（与 `WindowsSandboxSpawnOptions.output` 同义）：`"pipe"`（缺省）或合并写到一个文件。
   * 工具适配器在有界输出时用的正是后者——它结束后读那个文件，所以 `close` 必须发生在数据落盘之后。
   */
  readonly output?: "pipe" | { readonly mergedPath: string } | undefined;
  readonly pollIntervalMs?: number | undefined;
  readonly timeoutMs?: number | undefined;
}

/**
 * 用沙箱进程封装出一个 `ChildProcess` 形状的对象。
 *
 * 创建失败（后端不可用、拿不到令牌、挂不上 Job）**同步抛出**，与"命令跑起来后才失败"分开。
 */
export function spawnSandboxChildProcess(
  spawner: WindowsSandboxSpawner,
  options: SandboxChildProcessOptions,
): SandboxChildProcess {
  const sandboxProcess: WindowsSandboxProcess = spawner.spawn({
    commandLine: options.commandLine,
    cwd: options.cwd,
    ...(options.env === undefined ? {} : { env: options.env }),
    ...(options.output === undefined ? {} : { output: options.output }),
    ...(options.pollIntervalMs === undefined ? {} : { pollIntervalMs: options.pollIntervalMs }),
    ...(options.timeoutMs === undefined ? {} : { timeoutMs: options.timeoutMs }),
  });

  const child = new EventEmitter() as SandboxChildProcess & { exitCode: number | null };
  child.exitCode = null;
  let killed = false;

  Object.defineProperty(child, "pid", { enumerable: true, value: sandboxProcess.pid });
  Object.defineProperty(child, "stdout", { enumerable: true, value: sandboxProcess.stdout });
  Object.defineProperty(child, "stderr", { enumerable: true, value: sandboxProcess.stderr });
  Object.defineProperty(child, "killed", { enumerable: true, get: () => killed });

  child.kill = (): boolean => {
    // 幂等：Node 里重复 kill 不报错；已经退出时返回 false（"请求没被接受"）。
    if (killed) return false;
    killed = true;
    sandboxProcess.kill();
    return true;
  };

  void sandboxProcess.exited.then(
    (code) => {
      child.exitCode = code;
      child.emit("exit", code, null);
      // **不再等调用方把流读完**：`exited` 是在沙箱进程把两个流都 `push(null)` 之后才结算的，
      // 也就是说数据已经全部进了流的缓冲，即使调用方一个字节都不读也不会丢。
      // 第一版按"两个流都 end 了才发 close"写，结果**调用方不读 stderr 时 close 永远不发**，
      // 上层（等 close 再收尾）就此挂死——本机实测踩到。
      child.emit("close", code, null);
    },
    (error: unknown) => {
      // 异步失败（不该发生：创建阶段的失败已经同步抛出）：按 Node 的语义发 error。
      child.emit("error", error instanceof Error ? error : new Error(String(error)));
    },
  );

  return child;
}
