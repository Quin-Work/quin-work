import { mkdirSync, readFileSync, realpathSync, statSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  gitBashPathToWindowsPath,
  type ExecutionCommand,
  type ExecutionRequest,
  type ExecutionShellDialect,
  windowsPathToGitBashPath,
} from "@quin/contracts";

export interface CwdCapturePlan {
  command: ExecutionCommand;
  cwdFilePath?: string;
}

export function createCwdCapturePlan(
  request: ExecutionRequest,
  options: {
    dialect: ExecutionShellDialect;
    platform: NodeJS.Platform;
  },
): CwdCapturePlan {
  if (request.captureCwdAfterSuccess !== true || request.command.mode !== "shell") {
    return { command: request.command };
  }

  const cwdCaptureDir = tmpdir();
  mkdirSync(cwdCaptureDir, { recursive: true });
  const cwdFilePath = join(cwdCaptureDir, `quin-${crypto.randomUUID()}-cwd`);

  // 每次 Bash 仍启动新 shell；成功后只把最终 pwd -P 写回主进程，不能持久化 env/alias/function。
  // 默认 shell、hooks、background command 不走这个分支，避免改变其它执行面。
  const wrappedCommand =
    options.dialect === "cmd"
      ? createWindowsCmdCwdCaptureCommand(request.command.command, cwdFilePath)
      : createPosixCwdCaptureCommand(
          request.command.command,
          options.dialect === "git-bash" ? windowsPathToGitBashPath(cwdFilePath) : cwdFilePath,
        );

  return {
    command: {
      ...request.command,
      command: wrappedCommand,
    },
    cwdFilePath,
  };
}

function createPosixCwdCaptureCommand(command: string, cwdFilePath: string): string {
  return [
    command,
    "__quin_status=$?",
    `if [ "$__quin_status" -eq 0 ]; then pwd -P > ${shellQuote(cwdFilePath)}; fi`,
    'exit "$__quin_status"',
  ].join("\n");
}

// Windows cmd 只能接单行脚本：Node 以 `cmd /d /s /c "<整串>"` 传入时，cmd 在第一个换行处
// 就停止解析，多行的 set/if/exit 会被整段丢弃（实测 cwd 文件从不写出）。因此这里用
// `&&` / `||` 把三件事串成一行：
//   1. 用户命令成功才写 cwd 文件（`&&`），失败时绝不写；
//   2. `|| exit /b` 不带参数，按 cmd 语义原样透传当前 ERRORLEVEL，保住真实退出码
//      （不能用 `%ERRORLEVEL%`：同一行内它会在解析阶段被提前展开成命令执行前的值）。
// 已知限制：单行串联与用户命令的结尾语法耦合——若命令以未闭合的引号、`^` 续行、单独的
// `&`/`|` 等不完整结构结尾，串联会破坏语法；多行版本在这种情况下同样不成立。
function createWindowsCmdCwdCaptureCommand(command: string, cwdFilePath: string): string {
  return `${command} && cd > ${cmdQuote(cwdFilePath)} || exit /b`;
}

export function readCapturedCwd(
  cwdFilePath: string | undefined,
  options: { dialect: ExecutionShellDialect },
): string | undefined {
  if (!cwdFilePath) return undefined;
  try {
    const value = readFileSync(cwdFilePath, "utf8").replace(/\r?\n$/u, "");
    if (!value) return undefined;
    const hostValue = normalizeCapturedCwdForHost(value, options.dialect);
    const stats = statSync(hostValue);
    if (!stats.isDirectory()) return undefined;
    // 必须用 native 版：Windows 上 cmd 的 `cd` 会原样输出 curdir，若起点是 8.3 短名
    // （如 `C:\Users\AUT-DE~1\...`），JS 版 realpathSync 不会展开，会和调用方的长名路径对不上。
    return realpathSync.native(hostValue);
  } catch {
    return undefined;
  } finally {
    try {
      unlinkSync(cwdFilePath);
    } catch {
      // cwd 捕获只影响内部会话状态，清理失败不能影响工具结果。
    }
  }
}

export function normalizeCapturedCwdForHost(
  value: string,
  dialect: ExecutionShellDialect,
): string {
  return dialect === "git-bash" ? gitBashPathToWindowsPath(value) : value;
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function cmdQuote(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}
