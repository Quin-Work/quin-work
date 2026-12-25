/**
 * 残留 Quin Work 进程清理（三平台，fail-open）。
 *
 * 背景：Quin Work 会拉起独立于 Electron 主进程树的子进程——手机配对 server（打包态以
 * ELECTRON_RUN_AS_NODE 复用 Quin Work 可执行文件）、键盘钩子/截图/OCR/窗口位置 helper 等。
 * 它们不会随主进程退出被自动带走；更新安装（macOS Squirrel 只等主 app 退出）或手动覆盖安装后
 * 可能残留旧版本进程（活动监视器里显示为同名 Quin Work / helper）。
 *
 * 这里提供一次三平台扫描：命中「独立子进程标记」或「当前可执行文件路径（且不在当前进程树）」
 * 的进程 → SIGTERM → 超时 SIGKILL（Windows 用 taskkill /T /F）回收。
 * 调用时机：更新安装前（退出屏障之后）与 新版本启动时（启动自愈）。
 *
 * 纪律：任何失败只告警不抛出——清理是辅助手段，不能阻断升级或启动。
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const PROCESS_QUERY_TIMEOUT_MS = 3_000;
const TERMINAL_GRACE_MS = 1_000;
const WINDOWS_TASKKILL_GRACE_MS = 300;

/**
 * 命令行命中即视为「独立子进程」的标记（Electron 自带的 renderer/GPU/utility 子进程不会命中）：
 * 这些进程即使挂在当前进程树下（退出时没停掉）也允许回收。
 */
export const RESIDUAL_QUIN_COMMAND_MARKERS: readonly string[] = [
  "entry-http.js",
  "quin-keyboard-hook",
  "quin-capture",
  "quin-ocr",
  "quin-window-bounds",
];

export interface ResidualProcessTableRow {
  pid: number;
  ppid: number;
  command: string;
}

export interface ResidualProcessCleanupLogger {
  info: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
}

function normalizeForProcessMatch(value: string): string {
  return value.replaceAll("\\", "/").toLowerCase();
}

/** 解析 `ps -axo pid=,ppid=,command=` 输出。 */
export function parsePsProcessTable(stdout: string): ResidualProcessTableRow[] {
  const rows: ResidualProcessTableRow[] = [];
  for (const line of stdout.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = /^(\d+)\s+(\d+)\s+(.*)$/u.exec(trimmed);
    if (!match) continue;
    const pid = Number(match[1]);
    if (!Number.isInteger(pid) || pid <= 0) continue;
    rows.push({ pid, ppid: Number(match[2]) || 0, command: match[3] ?? "" });
  }
  return rows;
}

/** 从 selfPid 出发收集自身 + 全部子孙进程（用于排除 Electron 自己的 renderer/GPU/utility）。 */
export function collectSelfTreePids(
  rows: readonly ResidualProcessTableRow[],
  selfPid: number,
): Set<number> {
  const childrenByParent = new Map<number, number[]>();
  for (const row of rows) {
    const list = childrenByParent.get(row.ppid);
    if (list) list.push(row.pid);
    else childrenByParent.set(row.ppid, [row.pid]);
  }
  const tree = new Set<number>([selfPid]);
  const queue: number[] = [selfPid];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) break;
    for (const child of childrenByParent.get(current) ?? []) {
      if (tree.has(child)) continue;
      tree.add(child);
      queue.push(child);
    }
  }
  return tree;
}

/**
 * 从进程表里挑出应回收的残留进程 pid。
 * - 命中独立子进程标记的：不排除自身进程树（退出时可能没停掉）；
 * - 命中当前可执行文件路径的：排除自身进程树（renderer/GPU/utility 都是我们的子进程），
 *   其它视为旧实例 / 孤儿进程回收；
 * - 永远排除 selfPid 自己。
 */
export function selectResidualQuinProcessPids(
  rows: readonly ResidualProcessTableRow[],
  options: {
    selfPid: number;
    executablePath: string;
    markers?: readonly string[];
  },
): number[] {
  const markers = (options.markers ?? RESIDUAL_QUIN_COMMAND_MARKERS)
    .map(normalizeForProcessMatch)
    .filter((marker) => marker.length > 0);
  const executableNeedle = normalizeForProcessMatch(options.executablePath);
  const selfTree = collectSelfTreePids(rows, options.selfPid);
  const pids: number[] = [];
  for (const row of rows) {
    if (row.pid === options.selfPid) continue;
    const haystack = normalizeForProcessMatch(row.command);
    if (markers.some((marker) => haystack.includes(marker))) {
      pids.push(row.pid);
      continue;
    }
    if (
      executableNeedle.length > 0 &&
      haystack.includes(executableNeedle) &&
      !selfTree.has(row.pid)
    ) {
      pids.push(row.pid);
    }
  }
  return [...new Set(pids)];
}

interface WindowsProcessRow {
  ProcessId?: number;
  ParentProcessId?: number;
  CommandLine?: string | null;
  ExecutablePath?: string | null;
}

async function listWindowsProcessTable(): Promise<ResidualProcessTableRow[]> {
  const script = [
    "$ErrorActionPreference = 'SilentlyContinue'",
    "Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId, CommandLine, ExecutablePath | ConvertTo-Json -Compress",
  ].join("\n");
  const { stdout } = await execFileAsync(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script],
    {
      encoding: "utf8",
      windowsHide: true,
      timeout: PROCESS_QUERY_TIMEOUT_MS,
      maxBuffer: 4 * 1024 * 1024,
    },
  );
  const trimmed = stdout.trim();
  if (!trimmed) return [];
  const parsed = JSON.parse(trimmed) as WindowsProcessRow | WindowsProcessRow[];
  const list = Array.isArray(parsed) ? parsed : [parsed];
  return list
    .filter((row) => Number.isInteger(row.ProcessId) && (row.ProcessId ?? 0) > 0)
    .map((row) => ({
      pid: row.ProcessId as number,
      ppid: Number.isInteger(row.ParentProcessId) ? (row.ParentProcessId as number) : 0,
      command: `${row.CommandLine ?? ""} ${row.ExecutablePath ?? ""}`.trim(),
    }));
}

/** 列出当前进程表（macOS/Linux 用 ps，Windows 用 PowerShell Win32_Process）。 */
export async function listResidualProcessTable(
  platform: NodeJS.Platform,
): Promise<ResidualProcessTableRow[]> {
  if (platform === "win32") {
    return listWindowsProcessTable();
  }
  const { stdout } = await execFileAsync("ps", ["-axo", "pid=,ppid=,command="], {
    encoding: "utf8",
    timeout: PROCESS_QUERY_TIMEOUT_MS,
    maxBuffer: 4 * 1024 * 1024,
  });
  return parsePsProcessTable(stdout);
}

async function defaultRunTaskkill(pid: number): Promise<void> {
  await execFileAsync("taskkill", ["/PID", String(pid), "/T", "/F"], {
    encoding: "utf8",
    windowsHide: true,
    timeout: PROCESS_QUERY_TIMEOUT_MS,
  });
}

export interface TerminateResidualQuinProcessesOptions {
  platform: NodeJS.Platform;
  selfPid: number;
  executablePath: string;
  /** 日志上下文：update-install / startup 等。 */
  reason: string;
  logger: ResidualProcessCleanupLogger;
  markers?: readonly string[];
  /** 测试注入点。 */
  listProcessTable?: (platform: NodeJS.Platform) => Promise<ResidualProcessTableRow[]>;
  killPid?: (pid: number, signal: "SIGTERM" | "SIGKILL") => void;
  isAlive?: (pid: number) => boolean;
  runTaskkill?: (pid: number) => Promise<void>;
  delay?: (ms: number) => Promise<void>;
  graceMs?: number;
}

/** 返回实际命中并尝试终止的 pid 列表（空 = 没有残留）。失败只告警，不抛出。 */
export async function terminateResidualQuinProcesses(
  options: TerminateResidualQuinProcessesOptions,
): Promise<number[]> {
  const list = options.listProcessTable ?? listResidualProcessTable;
  let rows: ResidualProcessTableRow[];
  try {
    rows = await list(options.platform);
  } catch (error) {
    options.logger.warn(`[residual-cleanup] process scan failed (${options.reason}):`, error);
    return [];
  }
  const pids = selectResidualQuinProcessPids(rows, {
    selfPid: options.selfPid,
    executablePath: options.executablePath,
    ...(options.markers ? { markers: options.markers } : {}),
  });
  if (pids.length === 0) {
    options.logger.info(`[residual-cleanup] no residual Quin Work processes (${options.reason})`);
    return [];
  }
  const details = rows
    .filter((row) => pids.includes(row.pid))
    .map((row) => ({ pid: row.pid, ppid: row.ppid, command: row.command.slice(0, 300) }));
  options.logger.info(
    `[residual-cleanup] terminating residual processes (${options.reason}):`,
    details,
  );
  const delay =
    options.delay ??
    ((ms: number) =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, ms);
        timer.unref?.();
      }));
  const killPid =
    options.killPid ??
    ((pid: number, signal: "SIGTERM" | "SIGKILL") => {
      process.kill(pid, signal);
    });
  const isAlive =
    options.isAlive ??
    ((pid: number) => {
      try {
        process.kill(pid, 0);
        return true;
      } catch {
        return false;
      }
    });

  if (options.platform === "win32") {
    const runTaskkill = options.runTaskkill ?? defaultRunTaskkill;
    for (const pid of pids) {
      try {
        await runTaskkill(pid);
      } catch (error) {
        options.logger.warn(`[residual-cleanup] taskkill failed pid=${pid}:`, error);
      }
    }
    await delay(WINDOWS_TASKKILL_GRACE_MS);
    return pids;
  }

  for (const pid of pids) {
    try {
      killPid(pid, "SIGTERM");
    } catch (error) {
      options.logger.warn(`[residual-cleanup] SIGTERM failed pid=${pid}:`, error);
    }
  }
  await delay(options.graceMs ?? TERMINAL_GRACE_MS);
  for (const pid of pids) {
    if (!isAlive(pid)) continue;
    try {
      killPid(pid, "SIGKILL");
    } catch (error) {
      options.logger.warn(`[residual-cleanup] SIGKILL failed pid=${pid}:`, error);
    }
  }
  return pids;
}
