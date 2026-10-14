/**
 * 执行适配器的 OS 沙箱接线（PRD-Quin-Work.md FR-6.2）。
 *
 * 这里是"把 spawn 换成受限令牌路径"的那一步。三条口径：
 *
 * 1. **只在请求显式要求沙箱时才走这条路**（`request.sandbox.enabled`），且
 *    `dangerouslyDisableSandbox` 是唯一的显式豁免——它是给"沙箱挡住了正当工作"的逃生门，
 *    必须在审计里可见。
 * 2. **两条拒绝分支**（未配置沙箱根 / 后端不可用 / cwd 不在沙箱根内）一律**抛**
 *    `SandboxViolationError`：适配器外层会把异常转成 `sandbox_violation` 结果。
 *    **绝不静默退回非沙箱执行**——那等于"用户以为隔离了、其实没有"。
 * 3. **输出走文件**（有界输出时）：沙箱进程按路径自己打开文件并直接写，不做管道搬运，
 *    因此"结束之后再读文件"拿到的内容一定完整。
 */

import type { ChildProcess, SpawnOptions } from "node:child_process";
import { spawnSandboxChildProcess, type SandboxChildProcess } from "../sandbox/sandbox-child-process.js";
import { buildWindowsCommandLine } from "../sandbox/windows-command-line.js";
import { isPathInside } from "../sandbox/sandbox-paths.js";
import {
  createWindowsSandboxSpawner,
  type WindowsSandboxSpawner,
} from "../sandbox/windows-sandbox-process.js";

/** 判定沙箱是否被违反（未配置/不可用/cwd 越界）。适配器据此把结果标成 `sandbox_violation`。 */
export class SandboxViolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SandboxViolationError";
  }
}

let cachedSpawner: WindowsSandboxSpawner | undefined;

/** 进程级复用同一个后端实例：`createWindowsSandboxSpawner` 会加载原生绑定，别每条命令来一次。 */
export function resolveOsSandboxSpawner(override?: WindowsSandboxSpawner): WindowsSandboxSpawner {
  if (override) return override;
  cachedSpawner ??= createWindowsSandboxSpawner();
  return cachedSpawner;
}

/** `NodeJS.ProcessEnv` → 环境块要的形状（过滤 `undefined`，否则会拼出非法的 `NAME=undefined`）。 */
function normalizeEnv(env: NodeJS.ProcessEnv | undefined): Record<string, string> | undefined {
  if (!env) return undefined;
  const normalized: Record<string, string> = {};
  for (const [name, value] of Object.entries(env)) {
    if (typeof value === "string") normalized[name] = value;
  }
  return normalized;
}

export interface SandboxedSpawnInput {
  /** 合并输出的文件路径（有界输出时才有）；沙箱会按这个路径自己打开可继承句柄。 */
  readonly mergedOutputPath?: string | undefined;
  readonly prepared: {
    readonly command: { readonly args: readonly string[]; readonly file: string };
    readonly spawnOptions: SpawnOptions;
  };
  readonly sandboxRoot?: string | undefined;
  readonly spawner?: WindowsSandboxSpawner | undefined;
  /** 请求里的 stdin；沙箱路径不支持它（见实现里的拒绝分支）。 */
  readonly stdin?: string | Uint8Array | undefined;
}

/**
 * 用受限令牌路径起进程。任何不能安全执行的情况都抛 `SandboxViolationError`。
 */
export function spawnInOsSandbox(input: SandboxedSpawnInput): SandboxChildProcess {
  const spawner = resolveOsSandboxSpawner(input.spawner);
  if (!spawner.available) {
    throw new SandboxViolationError(
      `OS 沙箱已开启但后端不可用（${spawner.unavailableReason ?? "未知原因"}）。` +
        "请关闭沙箱请求，或修复后端后重试；不会退回非沙箱执行。",
    );
  }
  const root = input.sandboxRoot;
  if (!root) {
    // 这个分支只在**直接调用本函数**时可能出现：适配器那边以"有没有沙箱根"作为是否走沙箱的判据
    // （`request.sandbox.enabled` 只是"未显式禁用"，不能当判据——见 `spawnForRequest`）。
    // 走到这里说明调用方自己没给根，属于编程错误，按失败处理。
    throw new SandboxViolationError("内部错误：调用沙箱起进程时没有提供沙箱根（sandboxRoot）。");
  }
  const cwd = input.prepared.spawnOptions.cwd;
  const cwdPath = typeof cwd === "string" ? cwd : undefined;
  if (!cwdPath) {
    throw new SandboxViolationError("OS 沙箱已开启，但本次执行没有明确的 cwd，无法确认它落在沙箱根内。");
  }
  if (!isPathInside(root, cwdPath)) {
    throw new SandboxViolationError(
      `OS 沙箱已开启，但本次命令的 cwd 不在沙箱根内（cwd=${cwdPath}，root=${root}）。` +
        "为避免「看起来在沙箱里、其实在真实工作区」，已拒绝执行。",
    );
  }

  if (input.stdin !== undefined) {
    // 沙箱进程按设计没有 stdin 通道（`windows-sandbox-process` 的注释写了原因：
    // 交互式输入在沙箱里没有意义）。要发输入的命令**明确拒绝**，而不是让它悄悄读到 EOF。
    throw new SandboxViolationError(
      "OS 沙箱路径暂不支持向命令写入 stdin。请改用不需要标准输入的方式（例如把内容写进文件再读）。",
    );
  }

  const env = normalizeEnv(input.prepared.spawnOptions.env);
  const commandLine = buildSandboxCommandLine(input.prepared);
  return spawnSandboxChildProcess(spawner, {
    commandLine,
    cwd: cwdPath,
    ...(env === undefined ? {} : { env }),
    ...(input.mergedOutputPath === undefined ? {} : { output: { mergedPath: input.mergedOutputPath } }),
  });
}

/**
 * 把适配器准备好的命令拼成一条 Windows 命令行。
 *
 * **两种模式，拼法完全不同**（都是照 Node 自己的行为对齐的，"看起来一致"不算数）：
 *
 * 1. **shell 模式**（适配器把整条命令放在 `command.file`、`args` 为空，并在 `spawnOptions.shell`
 *    给出 shell 路径）：Node 在 shell 模式下走 **verbatim**——命令行是
 *    `cmd /d /s /c "<命令原样>"`，**内层引号不做反斜杠转义**（`/s` 存在的意义就是让 cmd
 *    剥掉最外层那一对引号）。这一点是实测出来的：用 `%CMDCMDLINE%` 把 Node 拼出的命令行问出来，
 *    看到的就是 `... /d /s /c "echo %CMDCMDLINE%"`。
 *    第一版把内层引号按 C 运行库规则转义成 `\"`，cmd **不认这种转义**，于是整条命令被读成
 *    "重定向到名叫 `\` 的文件" → 报"系统找不到指定的路径"（本机实测）。
 * 2. **argv 模式**（`file` 是程序、`args` 是参数）：走 C 运行库的引号规则，
 *    与 libuv 的做法逐字节一致（有差分测试：`windowsCommandLine.test.ts`）。
 */
export function buildSandboxCommandLine(prepared: {
  readonly command: { readonly args: readonly string[]; readonly file: string };
  readonly spawnOptions: SpawnOptions;
}): string {
  const shell = prepared.spawnOptions.shell;
  if (shell) {
    const shellPath =
      typeof shell === "string" && shell.trim() !== "" ? shell : (process.env.ComSpec ?? "cmd.exe");
    // 只有 shell 路径本身含空格时才加引号；内层命令**原样**放进一对引号里（verbatim）。
    const shellToken = /\s/u.test(shellPath) ? `"${shellPath}"` : shellPath;
    return `${shellToken} /d /s /c "${prepared.command.file}"`;
  }
  return buildWindowsCommandLine(prepared.command.file, [...prepared.command.args]);
}

/** 便于类型层面把"普通子进程"与"沙箱子进程"统一起来。 */
export type ExecutionChildProcess = ChildProcess | SandboxChildProcess;
