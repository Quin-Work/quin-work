import { execFile } from "node:child_process";
import {
  clickScript,
  DESCRIBE_APP_AT_POINT_SCRIPT,
  DESCRIBE_APP_FOREGROUND_SCRIPT,
  dragScript,
  FIND_ELEMENT_SCRIPT,
  moveScript,
  normalizeKeyName,
  PASTE_SCRIPT,
  pressKeysScript,
  READ_CLIPBOARD_SCRIPT,
  SCREENSHOT_SCRIPT,
  scrollScript,
  WINDOW_LIST_SCRIPT,
  WRITE_CLIPBOARD_SCRIPT,
} from "./windowsCuaScripts.js";
import {
  buildCuaCaptureTimeoutDiagnostic,
  CuaCaptureTimeoutError,
} from "./windowsCuaCaptureDiagnostics.js";
import {
  createWindowsCuaAppSurface,
  type CuaLaunchResult,
  type WindowsCuaAppSurface,
} from "./windowsCuaAppSurface.js";
import type { CuaInstalledApplication, CuaResolvedTarget } from "./windowsCuaAppIdentity.js";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildSelectorArgs,
  parseElementInfo,
  type CuaElementInfo,
  type CuaElementSelector,
} from "./cuaElementAddressing.js";

/**
 * Windows 的 Computer Use 能力（PRD FR-7）：把"看得见 / 点得到"这件事真的做出来。
 *
 * 为什么走 PowerShell + .NET 而不是原生插件：这一层要的是**能跑在本机、能审、能测**。
 * PowerShell 自带 `System.Drawing`（截屏）与 `System.Windows.Automation`（无障碍树），
 * 不需要为每个平台维护一份原生 addon 与签名链路；代价是慢一些（每次百毫秒级），
 * 而 Computer Use 本来就不是高频路径。
 *
 * **安全上的三条硬规则**（这一层最容易出事，所以写在最前面）：
 * 1. **绝不拼接动态值进脚本文本**：所有来自调用方的字符串（要输入的文本、应用名、剪贴板内容）
 *    都先 base64 编码成 `$quinArgN`，脚本只引用变量。这是仓库既有做法
 *    （`packages/desktop/scripts/powershell-command.mjs` 的 `createEncodedPowerShellArgs`）——
 *    否则一句 `a'; Remove-Item -Recurse ~; '` 就是命令注入；
 * 2. **数字参数一律先做数值校验**（坐标、按键次数、滚动量）：不是数字就不执行；
 * 3. **每次调用都是一次独立进程**：不常驻、不装钩子、不留后台监听；超时必杀。
 *
 * 权限与审计不在这里：这一层只做"能不能做"，"允不允许做"由 `cua-permission-broker` 的前置校验决定
 * （PRD FR-7.6 逐应用授权 / FR-7.8 敏感输入屏蔽 / FR-7.9 审计）。
 */

export interface CuaCommandResult {
  readonly exitCode: number | null;
  readonly stderr: string;
  readonly stdout: string;
  /** 执行端口因超时被杀（而不是脚本自己失败）：超时诊断据此区分"卡住"与"报错"。 */
  readonly timedOut?: boolean | undefined;
}

/** 命令执行端口：注入即可在没有 Windows 的环境里测脚本构造与解析。 */
export type CuaCommandRunner = (input: {
  readonly script: string;
  readonly timeoutMs: number;
  readonly values: readonly string[];
}) => Promise<CuaCommandResult>;

export interface CuaWindowInfo {
  readonly handle: number;
  readonly processId: number;
  readonly rect: {
    readonly height: number;
    readonly width: number;
    readonly x: number;
    readonly y: number;
  };
  readonly title: string;
  /**
   * DWM 把窗口标成 cloaked（`DWMWA_CLOAKED != 0`）：UWP 挂起时窗口"存在、可见、不最小化"，
   * 但屏幕上没有像素。调用方据此避免把一个看不见也点不到的窗口当成正常窗口。
   */
  readonly cloaked: boolean;
  /** 最小化。UIA 树仍然完整；只有**截图**物理上需要先 `SW_RESTORE`。 */
  readonly iconic: boolean;
  /** 可执行文件完整路径；拿不到（系统进程/权限）时缺省。解析身份时**不猜**。 */
  readonly processPath?: string | undefined;
}

export interface CuaScreenshot {
  readonly base64: string;
  readonly byteLength: number;
  readonly format: "png";
  /**
   * 这张图里被涂黑的敏感区域数（FR-7.8）。
   * 它是"屏蔽真的跑了"的凭据：模型、审计与用户都能看到这次截图挡掉了几处密码框。
   */
  readonly maskedRegions?: number | undefined;
}

/** 一个窗口背后的应用：权限判定要按"哪个应用"授权，所以需要它的可读身份。 */
export interface CuaAppIdentity {
  /** 可执行文件完整路径（授权键的候选：比 pid 稳定，重启后仍然指同一个程序）。 */
  readonly exePath: string;
  readonly name: string;
  readonly processId: number;
}

export interface WindowsCuaCapabilities {
  /** 只读：列出可见的顶层窗口（标题 + 进程 + 位置尺寸）。 */
  listWindows(): Promise<readonly CuaWindowInfo[]>;
  /** 只读：屏幕截图（整块虚拟屏幕，含多显示器）。 */
  screenshot(): Promise<CuaScreenshot>;
  /**
   * 只读：**这个动作会落到哪个应用**。
   * 给了坐标就用该坐标下的窗口（点击落在哪就授权哪个应用）；不给就用前台窗口（键盘输入的去处）。
   * 拿不到身份时返回 `null`——权限判定据此**拒绝写动作**（宁可拒绝，也不要"授权了一个说不清的对象"）。
   */
  describeApp(
    input?: { readonly x?: number; readonly y?: number } | undefined,
  ): Promise<CuaAppIdentity | null>;
  /**
   * 只读：按选择器在无障碍树里找元素（FR-7.5 元素优先于坐标）。
   * 找不到返回 `undefined`（这是正常结果，不是错误）；选择器写法不合规**抛错**（静默降级会把写错的键变成一次误点击）。
   */
  findElement(selector: CuaElementSelector): Promise<CuaElementInfo | undefined>;
  /** 只读：读剪贴板文本。 */
  readClipboard(): Promise<string>;
  /** 写入剪贴板文本。 */
  writeClipboard(text: string): Promise<void>;
  /** 移动鼠标（不改按键状态）。 */
  moveMouse(input: { readonly x: number; readonly y: number }): Promise<void>;
  /** 点击（`double` 为双击，`button` 默认左键）。 */
  click(input: {
    readonly button?: "left" | "right" | undefined;
    readonly double?: boolean | undefined;
    readonly x: number;
    readonly y: number;
  }): Promise<void>;
  /** 滚动：正数向上、负数向下。 */
  scroll(input: { readonly amount: number; readonly x: number; readonly y: number }): Promise<void>;
  /** 输入文本（走剪贴板粘贴，中文/emoji 都不会被键盘布局吃掉）。 */
  typeText(text: string): Promise<void>;
  /** 按下组合键，例如 `["Control_L", "c"]`。 */
  pressKeys(keys: readonly string[]): Promise<void>;
  /**
   * 按身份拉起应用（FR-7）。返回**实测**事实而不是承诺：
   * AUMID 走 `ActivateApplication(AO_NONE)`（不抢焦点）；`.exe` 走 CreateProcess（**会抢焦点**，
   * Windows 上不存在能抑制它的机制）。`foreground_changed` 只说"前后台窗口变了"。
   */
  launchApp(input: { readonly target: string }): Promise<CuaLaunchResult>;
  /** 已安装应用清单（`shell:AppsFolder`；Helper 内缓存，miss 时重枚举一次）。 */
  listInstalledApplications(forceRefresh?: boolean): Promise<readonly CuaInstalledApplication[]>;
  /** 名字 → 目标：已安装名精确匹配优先，其次窗口标题子串；多命中抛歧义错。 */
  resolveAppTarget(name: string): Promise<CuaResolvedTarget>;
  /** 按已解析的身份拉起（不做名字解析）。 */
  launchApplication(application: CuaInstalledApplication): Promise<CuaLaunchResult>;
  /** 恢复最小化窗口（`SW_RESTORE`）：**会改变用户桌面并可能抢焦点**，只由显式取像素的调用触发。 */
  restoreWindow(handle: number): Promise<void>;
  /** 拖拽：从一点按到另一点再松开。 */
  drag(input: {
    readonly fromX: number;
    readonly fromY: number;
    readonly toX: number;
    readonly toY: number;
  }): Promise<void>;
}

const DEFAULT_TIMEOUT_MS = 20_000;

/**
 * 脚本前缀：
 * - 任何非零退出都要能被上层当成失败，而不是"静默成功"；
 * - **stdout 必须是 UTF-8**：`powershell.exe` 重定向输出时默认用控制台代码页（中文机器是 GBK），
 *   Node 按 UTF-8 解出来就是乱码——窗口标题里全是中文时这条不设就废了（真机踩过）。
 */
const STRICT_PREFIX = [
  "$ErrorActionPreference='Stop';",
  "$ProgressPreference='SilentlyContinue';",
  "[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);",
].join("");

/** base64 只包含这些字符：拼进脚本是安全的（这也是"不拼接动态值"的实现方式）。 */
const BASE64_PATTERN = /^[A-Za-z0-9+/=]*$/u;

function assertEncodableValues(values: readonly string[]): void {
  for (const value of values) {
    const encoded = Buffer.from(value, "utf8").toString("base64");
    if (!BASE64_PATTERN.test(encoded)) {
      throw new Error("内部错误：参数编码后仍含可疑字符");
    }
  }
}

/** 构造 `-EncodedCommand` 参数（与 `packages/desktop/scripts/powershell-command.mjs` 同一套做法）。 */
export function buildEncodedPowerShellArgs(
  script: string,
  values: readonly string[],
): readonly string[] {
  assertEncodableValues(values);
  const bindings = values
    .map(
      (value, index) =>
        `$quinArg${index}=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${Buffer.from(value, "utf8").toString("base64")}'));`,
    )
    .join("");
  const encoded = Buffer.from(`${bindings}${script}`, "utf16le").toString("base64");
  return ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", encoded];
}

/** 默认执行端口：每次一个独立进程，超时必杀。 */
export function createPowerShellCuaRunner(): CuaCommandRunner {
  return async (input) => {
    const args = buildEncodedPowerShellArgs(`${STRICT_PREFIX}${input.script}`, input.values);
    return await new Promise<CuaCommandResult>((resolve) => {
      execFile(
        "powershell.exe",
        [...args],
        { maxBuffer: 64 * 1024 * 1024, timeout: input.timeoutMs, windowsHide: true },
        (error, stdout, stderr) => {
          // 超时被杀与脚本报错必须分开：前者要带结构化诊断（卡在哪个阶段），后者带退出码。
          const timedOut = error !== null && (error as { killed?: boolean }).killed === true;
          resolve({
            exitCode: error === null ? 0 : ((error as { code?: number }).code ?? null),
            stderr: String(stderr ?? ""),
            stdout: String(stdout ?? ""),
            ...(timedOut ? { timedOut: true } : {}),
          });
        },
      );
    });
  };
}

function requireFiniteNumber(value: number, name: string): number {
  if (!Number.isFinite(value)) {
    throw new Error(`${name} 必须是数字（收到 ${String(value)}）`);
  }
  return Math.round(value);
}

/**
 * 解析 `listWindows` 的 TSV。扩展格式（10 列）：
 * `handle<TAB>pid<TAB>x<TAB>y<TAB>w<TAB>h<TAB>cloaked<TAB>iconic<TAB>path<TAB>title`。
 * 老工件只有 7 列（没有 cloaked/iconic/path）：按"未知即 false"处理，不拒绝整行——
 * 降级要能看出降级，但不能让老工件直接变成"一个窗口都没有"。
 */
export function parseWindowList(stdout: string): readonly CuaWindowInfo[] {
  const windows: CuaWindowInfo[] = [];
  for (const rawLine of stdout.split(/\r?\n/u)) {
    // **不能**对整行 trim：空标题是合法值（无标题的辅助窗口），行尾的那个制表符是第 10 列，
    // 裁掉它会让整行退化成老格式、把 cloaked/iconic/路径当成标题（真机踩过）。
    const line = rawLine.replace(/\r$/u, "");
    if (line.trim() === "") continue;
    const parts = line.split("\t");
    if (parts.length < 6) continue;
    const [handleRaw, pidRaw, xRaw, yRaw, widthRaw, heightRaw] = parts;
    const handle = Number(handleRaw);
    const processId = Number(pidRaw);
    const x = Number(xRaw);
    const y = Number(yRaw);
    const width = Number(widthRaw);
    const height = Number(heightRaw);
    if (![handle, processId, x, y, width, height].every((value) => Number.isFinite(value)))
      continue;
    // 列数足够且第 7/8 列是数字才认扩展格式；否则按老格式解析（标题里可能有制表符）。
    // 第 7 列按"任意整数 = 真"处理：DWM 的 cloaked 是位掩码，老脚本可能原样输出 2。
    const extended =
      parts.length >= 10 && /^\d{1,9}$/u.test(parts[6] ?? "") && /^[01]$/u.test(parts[7] ?? "");
    const processPath = extended ? (parts[8] ?? "").trim() : "";
    windows.push({
      handle,
      processId,
      rect: { height, width, x, y },
      title: (extended ? parts.slice(9) : parts.slice(6)).join("\t"),
      cloaked: extended && Number(parts[6]) !== 0,
      iconic: parts[7] === "1" && extended,
      ...(processPath === "" ? {} : { processPath }),
    });
  }
  return windows;
}

/** 解析 `describeApp` 的 TSV：`pid<TAB>name<TAB>path`；拿不到路径时返回 null（不猜）。 */
export function parseAppIdentity(stdout: string): CuaAppIdentity | null {
  const line = stdout.trim();
  if (line === "") return null;
  const [pidRaw, nameRaw, ...pathParts] = line.split("	");
  const processId = Number(pidRaw);
  const exePath = pathParts.join("	").trim();
  if (!Number.isFinite(processId) || processId <= 0 || exePath === "") {
    // 没有 exePath 就**不给身份**：按路径授权的前提是路径可读（系统进程常常读不到）。
    return null;
  }
  return { exePath, name: (nameRaw ?? "").trim(), processId };
}

export interface WindowsCuaCapabilitiesOptions {
  readonly runner?: CuaCommandRunner | undefined;
  /** 临时文件目录（截图落盘再用）：缺省用系统临时目录。 */
  readonly tempRoot?: string | undefined;
  readonly timeoutMs?: number | undefined;
}

/**
 * 从截图脚本的输出里取"涂黑了几处敏感区域"（FR-7.8 的 `ok masked=<n>`）。
 * 取不到就返回 `undefined`（老版本的脚本只输出 `ok`）：**不编一个 0**——
 * 那会让人以为"确认过，屏上没有密码框"。缺字段是"没这个信息"。
 */
export function parseScreenshotMaskCount(stdout: string): number | undefined {
  const match = /masked=(\d+)/u.exec(stdout);
  if (match === null) return undefined;
  const value = Number(match[1]);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

export function createWindowsCuaCapabilities(
  options: WindowsCuaCapabilitiesOptions = {},
): WindowsCuaCapabilities {
  const runner = options.runner ?? createPowerShellCuaRunner();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const run = async (script: string, values: readonly string[] = []): Promise<CuaCommandResult> => {
    const startedAt = Date.now();
    const result = await runner({ script, timeoutMs, values });
    const elapsedMs = Date.now() - startedAt;
    // 超时先于"非零退出"判断：被杀的进程退出码是 null，按退出码报会变成一句没用的
    // "退出码 null"，而这正是最需要结构化诊断（卡在哪个阶段）的时候。
    if (result.timedOut === true) {
      throw new CuaCaptureTimeoutError(
        buildCuaCaptureTimeoutDiagnostic({ elapsedMs, stderr: result.stderr, timedOut: true }),
      );
    }
    if (result.exitCode !== 0) {
      const detail = result.stderr.trim() || `退出码 ${String(result.exitCode)}`;
      throw new Error(`Computer Use 命令失败：${detail}`);
    }
    return result;
  };

  const listWindows = async (): Promise<readonly CuaWindowInfo[]> => {
    const result = await run(WINDOW_LIST_SCRIPT);
    return parseWindowList(result.stdout);
  };

  // 应用身份与拉起单独成层（`windowsCuaAppSurface`）：名字解析、清单缓存、AUMID/CreateProcess
  // 分流都在那里，这一层只负责"怎么执行 PowerShell"。
  const appSurface: WindowsCuaAppSurface = createWindowsCuaAppSurface({ listWindows, run });

  return {
    async listWindows() {
      return await listWindows();
    },

    async screenshot() {
      const dir = await mkdtemp(join(options.tempRoot ?? tmpdir(), "quin-cua-shot-"));
      const file = join(dir, "shot.png");
      try {
        // 路径通过编码值传入（不拼进脚本）：临时目录在 Windows 上常含空格与反斜杠。
        // 脚本内部**先枚举密码框再涂黑**（FR-7.8）：枚举失败时它以非零码退出，
        // 这里如实抛错——宁可没有截图，也不要一张"可能含密码"的图。
        const result = await run(SCREENSHOT_SCRIPT, [file]);
        const bytes = await readFile(file);
        const maskedRegions = parseScreenshotMaskCount(result.stdout);
        return {
          base64: bytes.toString("base64"),
          byteLength: bytes.byteLength,
          format: "png",
          ...(maskedRegions === undefined ? {} : { maskedRegions }),
        };
      } finally {
        await rm(dir, { force: true, recursive: true }).catch(() => {});
      }
    },

    async findElement(selector) {
      // 选择器在 TS 侧解析（可单测），脚本只负责按四元组过滤——两边各有一套"相等"定义最危险。
      const result = await run(FIND_ELEMENT_SCRIPT, buildSelectorArgs(selector));
      return parseElementInfo(result.stdout);
    },

    async describeApp(input) {
      const hasPoint = typeof input?.x === "number" && typeof input?.y === "number";
      const result = await run(
        hasPoint ? DESCRIBE_APP_AT_POINT_SCRIPT : DESCRIBE_APP_FOREGROUND_SCRIPT,
        hasPoint ? [String(Math.round(input?.x ?? 0)), String(Math.round(input?.y ?? 0))] : [],
      );
      return parseAppIdentity(result.stdout);
    },

    async readClipboard() {
      const result = await run(READ_CLIPBOARD_SCRIPT);
      // 末尾换行由 `Write-Output` 带来，不算内容。
      return result.stdout.replace(/\r?\n$/u, "");
    },

    async writeClipboard(text) {
      await run(WRITE_CLIPBOARD_SCRIPT, [text]);
    },

    async moveMouse(input) {
      const x = requireFiniteNumber(input.x, "x");
      const y = requireFiniteNumber(input.y, "y");
      await run(moveScript(x, y));
    },

    async click(input) {
      const x = requireFiniteNumber(input.x, "x");
      const y = requireFiniteNumber(input.y, "y");
      const button = input.button ?? "left";
      await run(clickScript({ button, double: input.double === true, x, y }));
    },

    async scroll(input) {
      const x = requireFiniteNumber(input.x, "x");
      const y = requireFiniteNumber(input.y, "y");
      const amount = requireFiniteNumber(input.amount, "amount");
      await run(scrollScript(x, y, amount));
    },

    async typeText(text) {
      // 走剪贴板粘贴：`SendKeys` 受键盘布局影响，中文/emoji 会被吃掉。
      // 代价是覆盖用户剪贴板——先读回来、粘贴后写回去（尽力而为）。
      const previous = await run(READ_CLIPBOARD_SCRIPT).then(
        (result) => result.stdout.replace(/\r?\n$/u, ""),
        () => null,
      );
      await run(WRITE_CLIPBOARD_SCRIPT, [text]);
      await run(PASTE_SCRIPT);
      if (previous !== null) {
        await run(WRITE_CLIPBOARD_SCRIPT, [previous]).catch(() => {});
      }
    },

    async pressKeys(keys) {
      const normalized = keys
        .map((key) => key.trim())
        .filter((key) => key !== "")
        .map((key) => normalizeKeyName(key));
      if (normalized.length === 0) {
        throw new Error("pressKeys 至少要有一个键");
      }
      await run(pressKeysScript(normalized));
    },

    ...appSurface,

    async drag(input) {
      const fromX = requireFiniteNumber(input.fromX, "fromX");
      const fromY = requireFiniteNumber(input.fromY, "fromY");
      const toX = requireFiniteNumber(input.toX, "toX");
      const toY = requireFiniteNumber(input.toY, "toY");
      await run(dragScript({ fromX, fromY, toX, toY }));
    },
  };
}
