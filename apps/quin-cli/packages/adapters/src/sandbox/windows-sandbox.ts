// Windows 低完整性沙箱后端（PRD-Quin-Work.md FR-6.2）
// ================================================
// 机制（已在本机逐项验证，见 IMPLEMENTATION-STATUS.md 的 278 / 279 / 281 节）：
//
// 1. **低完整性令牌**：`OpenProcessToken` → `DuplicateTokenEx` → `SetTokenInformation(TokenIntegrityLevel = Low)`；
// 2. **边界**：低 IL 进程写不了中 IL 的对象（用户文件、工作区外），这是 Windows 的强制完整性控制（MIC）；
// 3. **工作区内可写**：给目标目录打低完整性标签（`S:(ML;;NW;;;LW)`），此后低 IL 进程可以写它；
// 4. **执行**：进程以 `CREATE_SUSPENDED` 创建 → 挂进 Job Object → 恢复线程，输出经管道流式读取。
//
// 一条必须写下来的取舍：**打了低标签的目录，机器上任何低 IL 进程都能写**（低 IL 浏览器、
// 其它低 IL 沙箱）。所以调用方应当只把这个标签打在**沙箱工作副本**上，而不是用户的工作区本体
// ——那是 `locateSandboxRoot` 的责任，不在本模块里替调用方决定。
//
// 原生绑定全部在 `windows-low-integrity-ffi.ts`（唯一一份，koffi 类型名进程级全局，重复声明会抛错）。
// 本模块只组合两件事：目录打标签 + 执行一条命令。**不**接线到工具执行——那是单独一步。

import { collectReadable } from "./collect-readable.js";
import { loadLowIntegrityFfi } from "./windows-low-integrity-ffi.js";
import { createWindowsSandboxSpawner } from "./windows-sandbox-process.js";

export interface WindowsSandboxCommandResult {
  readonly exitCode: number | null;
  readonly stderr: string;
  readonly stdout: string;
}

export interface WindowsSandboxRunOptions {
  /** 工作目录；应当已经打过低完整性标签（否则子进程写不了它）。 */
  readonly cwd: string;
  /** 完整命令行（`CreateProcessAsUserW` 收的是整串，不是一个 argv 数组）。 */
  readonly commandLine: string;
  readonly timeoutMs?: number | undefined;
}

export interface WindowsLowIntegritySandbox {
  /** 该后端是否可用（koffi + advapi32 + token 操作都成功才算）。 */
  readonly available: boolean;
  /** 不可用时的原因（给诊断用；可用时为 undefined）。 */
  readonly unavailableReason?: string | undefined;
  /** 给目录打低完整性标签；成功后该目录对低 IL 进程可写。 */
  labelDirectoryLow(path: string): boolean;
  /**
   * 用低完整性令牌执行一条命令并取回输出（**异步**：输出是边跑边收的，不再阻塞事件循环）。
   *
   * 需要「边跑边看输出」「随时取消」的场景请直接用 `createWindowsSandboxSpawner()`：
   * 它暴露 `ChildProcess` 那套契约（`stdout` / `stderr` / `exited` / `kill()`）。
   */
  run(options: WindowsSandboxRunOptions): Promise<WindowsSandboxCommandResult>;
}

export function createWindowsLowIntegritySandbox(): WindowsLowIntegritySandbox {
  const unavailable = (reason: string): WindowsLowIntegritySandbox => ({
    available: false,
    labelDirectoryLow: () => false,
    run: async () => ({ exitCode: null, stderr: reason, stdout: "" }),
    unavailableReason: reason,
  });

  const loaded = loadLowIntegrityFfi();
  if (!loaded.ok) return unavailable(loaded.reason);
  const ffi = loaded.ffi;
  const spawner = createWindowsSandboxSpawner();

  return {
    available: true,
    labelDirectoryLow(path) {
      return ffi.labelDirectoryLow(path);
    },
    async run(options) {
      if (!spawner.available) {
        return { exitCode: null, stderr: spawner.unavailableReason ?? "沙箱不可用", stdout: "" };
      }
      const child = spawner.spawn({
        commandLine: options.commandLine,
        cwd: options.cwd,
        ...(options.timeoutMs === undefined ? {} : { timeoutMs: options.timeoutMs }),
      });
      // `run()` 不请求"输出到文件"，所以两个流一定存在；这里的空值分支只为类型收窄。
      const [stdout, stderr, exitCode] = await Promise.all([
        child.stdout === null ? Promise.resolve("") : collectReadable(child.stdout),
        child.stderr === null ? Promise.resolve("") : collectReadable(child.stderr),
        child.exited,
      ]);
      return { exitCode, stderr, stdout };
    },
  };
}
