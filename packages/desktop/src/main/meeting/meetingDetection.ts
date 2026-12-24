import { execFile } from "node:child_process";
import { basename } from "node:path";
import { promisify } from "node:util";
import { isKnownMeetingApp, type MeetingSettings } from "@quin/shared";
import { logger } from "../logger.js";

/**
 * 会议应用占用检测（P2）：只读系统状态，**绝不采集音频、绝不自动录音**。
 *
 * 平台策略：
 * - Windows：读注册表 `ConsentStore\microphone`（含 `NonPackaged`），`LastUsedTimeStop = 0`
 *   表示该应用正在使用麦克风——这是最精确的判定（与 huiyi 参考实现同源）；
 * - macOS / Linux：平台级「谁在打开麦克风」需要原生模块或 pactl，首版退化为
 *   「已知会议应用进程在运行」——仍然只用于提示，用户点「开始记录」才会采集。
 *
 * 所有外部命令都有超时，失败一律当作「没有检测到」：检测失败不能影响主流程。
 */
export interface MeetingDetectorOptions {
  readSettings: () => Promise<MeetingSettings>;
  /** 测试注入：列出「正在占用麦克风」的应用（Windows 语义）。 */
  listMicApps?: () => Promise<string[]>;
  /** 测试注入：列出「窗口标题像会议」的应用（Windows 回退信号）。 */
  listMeetingWindowApps?: () => Promise<string[]>;
  /** 测试注入：带窗口标题的窗口条目（Windows 回退信号；用于验证 windowTitle 透传）。 */
  listMeetingWindowEntries?: () => Promise<MeetingWindowEntry[]>;
  /** 测试注入：列出正在运行的应用名（macOS/Linux 语义）。 */
  listRunningApps?: () => Promise<string[]>;
}

const COMMAND_TIMEOUT_MS = 5_000;

const exec = promisify(execFile);

function decodeRegistryLeaf(leaf: string): string {
  // 注册表键名把路径里的 `\` 写成 `#`：`C:#Program Files#Zoom#bin#Zoom.exe`。
  const decoded = leaf.replace(/#/g, "\\");
  const segments = decoded.split("\\");
  return segments[segments.length - 1] ?? leaf;
}

/** 解析 `reg query … /s` 的输出：键行 + `LastUsedTimeStop` 值。 */
export function parseWindowsMicrophoneConsumers(output: string): string[] {
  const apps = new Set<string>();
  let currentKey = "";
  for (const line of output.split(/\r?\n/u)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("HKEY_")) {
      currentKey = trimmed;
      continue;
    }
    if (!currentKey || !trimmed.startsWith("LastUsedTimeStop")) continue;
    const rawValue = trimmed.split(/\s+/u).pop() ?? "";
    const stop = Number.parseInt(
      rawValue.toLowerCase().startsWith("0x") ? rawValue.slice(2) : rawValue,
      rawValue.toLowerCase().startsWith("0x") ? 16 : 10,
    );
    if (stop !== 0) continue;
    const leaf = currentKey.split("\\").pop() ?? "";
    if (!leaf || leaf.toLowerCase() === "microphone") continue;
    apps.add(decodeRegistryLeaf(leaf));
  }
  return [...apps];
}

async function listWindowsMicApps(): Promise<string[]> {
  const { stdout } = await exec(
    "reg",
    [
      "query",
      "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone",
      "/s",
    ],
    { windowsHide: true, timeout: COMMAND_TIMEOUT_MS, maxBuffer: 8 * 1024 * 1024 },
  );
  return parseWindowsMicrophoneConsumers(stdout);
}

/** 窗口标题里出现这些词时视为「可能正在开会」（中英双语）。 */
const MEETING_WINDOW_TITLE_PATTERN = /(会议|通话|meet(?:ing)?|call)/iu;

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          current += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells.map((cell) => cell.trim());
}

/** 解析 `tasklist /v /fo csv /nh`：图片名 + 窗口标题含会议关键词的行。 */
export function parseTasklistWindows(output: string): string[] {
  const names = new Set<string>();
  for (const line of output.split(/\r?\n/u)) {
    if (line.trim().length === 0) continue;
    const cells = parseCsvLine(line);
    if (cells.length < 9) continue;
    const imageName = cells[0] ?? "";
    const windowTitle = cells[cells.length - 1] ?? "";
    if (!imageName || !windowTitle) continue;
    if (MEETING_WINDOW_TITLE_PATTERN.test(windowTitle)) names.add(imageName);
  }
  return [...names];
}

export interface MeetingWindowEntry {
  /** 进程名（如 `Feishu.exe`，由 PowerShell `ProcessName` 给出）。 */
  processName: string;
  /** 窗口标题原文（用于会议默认标题）。 */
  windowTitle: string;
}

/**
 * 解析 PowerShell 输出（`进程名|窗口标题` 每行一条），返回命中会议关键词的窗口条目。
 * 同一进程只保留第一条命中的标题，保持与旧解析一致的去重语义。
 */
export function parseMeetingWindowEntries(output: string): MeetingWindowEntry[] {
  const entries: MeetingWindowEntry[] = [];
  const seen = new Set<string>();
  for (const line of output.split(/\r?\n/u)) {
    const separator = line.indexOf("|");
    if (separator <= 0) continue;
    const processName = line.slice(0, separator).trim();
    const title = line.slice(separator + 1).trim();
    if (!processName || !title) continue;
    if (!MEETING_WINDOW_TITLE_PATTERN.test(title)) continue;
    if (seen.has(processName)) continue;
    seen.add(processName);
    entries.push({ processName, windowTitle: title });
  }
  return entries;
}

/** 兼容旧调用：只返回命中会议关键词的进程名（按出现顺序去重）。 */
export function parseMeetingWindowLines(output: string): string[] {
  return parseMeetingWindowEntries(output).map((entry) => entry.processName);
}

/**
 * Windows 回退信号：列出「窗口标题像会议」的进程。
 *
 * 用 PowerShell 而不是 `tasklist`：系统默认用 GBK 输出，窗口标题（中文「飞书会议」）
 * 在 UTF-8 解码下会变乱码，按关键词匹配永远失败。这里强制 PowerShell 以 UTF-8 输出。
 */
async function listMeetingWindows(): Promise<MeetingWindowEntry[]> {
  const script =
    "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; " +
    "Get-Process | Where-Object { $_.MainWindowTitle } | " +
    "ForEach-Object { $_.ProcessName + '|' + $_.MainWindowTitle }";
  const { stdout } = await exec(
    "powershell",
    ["-NoProfile", "-NonInteractive", "-Command", script],
    { windowsHide: true, timeout: COMMAND_TIMEOUT_MS, maxBuffer: 8 * 1024 * 1024 },
  );
  return parseMeetingWindowEntries(stdout);
}

async function listRunningApps(): Promise<string[]> {
  const { stdout } = await exec("ps", ["-A", "-o", "comm="], {
    timeout: COMMAND_TIMEOUT_MS,
    maxBuffer: 4 * 1024 * 1024,
  });
  const names = new Set<string>();
  for (const line of stdout.split(/\r?\n/u)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    names.add(basename(trimmed));
  }
  return [...names];
}

export interface MeetingDetectionHit {
  appName: string;
  /** 命中信号：麦克风占用（精确）/ 会议窗口标题（回退）/ 进程存在（macOS/Linux）。 */
  signal: "mic" | "window" | "process";
  /** 窗口标题命中时带上匹配窗口的标题（用于会议默认标题；其它信号不带）。 */
  windowTitle?: string;
}

export class MeetingDetector {
  private readonly options: MeetingDetectorOptions;

  constructor(options: MeetingDetectorOptions) {
    this.options = options;
  }

  /**
   * 返回第一个命中白名单的会议应用；没有命中返回 null。
   *
   * `ignoreEnabled: true` 时忽略提示开关 `detectEnabled`（仍按白名单过滤）：
   * 自动结束循环需要独立于「是否提示」判断会议应用是否仍在运行/占用麦克风。
   */
  async detect(options?: { ignoreEnabled?: boolean }): Promise<MeetingDetectionHit | null> {
    const settings = await this.options.readSettings();
    if (!options?.ignoreEnabled && !settings.detectEnabled) return null;
    const firstKnown = (candidates: readonly string[]): string | undefined =>
      candidates.find((candidate) => isKnownMeetingApp(candidate, settings));
    const firstKnownEntry = (
      entries: readonly MeetingWindowEntry[],
    ): MeetingWindowEntry | undefined =>
      entries.find((entry) => isKnownMeetingApp(entry.processName, settings));
    try {
      const injectedMic = this.options.listMicApps;
      const injectedRunning = this.options.listRunningApps;
      const injectedWindows = this.options.listMeetingWindowApps;
      const injectedWindowEntries = this.options.listMeetingWindowEntries;
      if (injectedMic || injectedRunning || injectedWindows || injectedWindowEntries) {
        if (injectedMic) {
          const micHit = firstKnown(await injectedMic());
          if (micHit) return { appName: micHit, signal: "mic" };
        }
        if (injectedWindowEntries) {
          const entry = firstKnownEntry(await injectedWindowEntries());
          if (entry) {
            return {
              appName: entry.processName,
              signal: "window",
              ...(entry.windowTitle ? { windowTitle: entry.windowTitle } : {}),
            };
          }
        }
        if (injectedWindows) {
          const windowHit = firstKnown(await injectedWindows());
          if (windowHit) return { appName: windowHit, signal: "window" };
        }
        if (injectedRunning) {
          const runningHit = firstKnown(await injectedRunning());
          if (runningHit) return { appName: runningHit, signal: "process" };
        }
        return null;
      }
      if (process.platform === "win32") {
        const micHit = firstKnown(await listWindowsMicApps());
        if (micHit) return { appName: micHit, signal: "mic" };
        // 回退：部分应用（如飞书）开会时不更新 ConsentStore 的「正在使用」状态，
        // 但会议窗口标题会带「会议/通话」。只用它做提示，仍然不采集。
        // 回退命令失败（缺 PowerShell/超时）不能把「麦克风检测没命中」升级成整体失败。
        try {
          const windowEntry = firstKnownEntry(await listMeetingWindows());
          return windowEntry
            ? {
                appName: windowEntry.processName,
                signal: "window",
                ...(windowEntry.windowTitle ? { windowTitle: windowEntry.windowTitle } : {}),
              }
            : null;
        } catch (error) {
          logger.warn("[meeting] 会议窗口检测失败", {
            error: error instanceof Error ? error.message : String(error),
          });
          return null;
        }
      }
      const hit = firstKnown(await listRunningApps());
      return hit ? { appName: hit, signal: "process" } : null;
    } catch (error) {
      // 命令缺失/权限不足/超时：当作没检测到，不打断用户。
      logger.warn("[meeting] 会议应用检测失败", {
        platform: process.platform,
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }
}
