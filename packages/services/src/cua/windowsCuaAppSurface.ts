import {
  assertLaunchableApplication,
  CuaAppTargetNotFoundError,
  isValidCuaAumid,
  parseInstalledApplicationList,
  resolveCuaAppTarget,
  type CuaInstalledApplication,
  type CuaResolvedTarget,
} from "./windowsCuaAppIdentity.js";
import {
  ACTIVATE_APPLICATION_SCRIPT,
  CREATE_PROCESS_SCRIPT,
  INSTALLED_APPLICATIONS_SCRIPT,
  LAUNCH_SCRIPT,
  RESTORE_WINDOW_SCRIPT,
} from "./windowsCuaScripts.js";
import type { CuaCommandResult, CuaWindowInfo } from "./windowsCuaCapabilities.js";

/**
 * Windows **应用身份 + 透明启动**的能力面（对齐上游 `windows-app-identity-and-transparent-launch`）。
 *
 * 三件事，逐条对上上游的设计：
 * 1. 清单来自 `shell:AppsFolder`（AUMID / `.exe` 目标 / 不可拉起三分类），Helper 生命周期内缓存，
 *    名字 miss 时**重枚举一次**（新装的应用不用重启 Helper）；
 * 2. 拉起按身份分流：AUMID 走 `ActivateApplication(AO_NONE)`（不抢焦点），`.exe` 走 CreateProcess
 *    （**会抢焦点**——这是 Windows 的事实，我们不假装能抑制）；
 * 3. 焦点变化是**实测事实**，不是归因证明：`foreground_changed` 只说"前后台窗口变了"。
 */

export interface CuaLaunchResult {
  readonly aumid: string | null;
  /** 启动前后前台窗口是否变化；`null` 表示这条路径没有测量（协议目标走 ShellExecute）。 */
  readonly foreground_changed: boolean | null;
  readonly process_id: number | null;
  readonly strategy: "aumid" | "create_process" | "shell_execute";
  readonly target_path: string | null;
}

export interface WindowsCuaAppSurface {
  listInstalledApplications(forceRefresh?: boolean): Promise<readonly CuaInstalledApplication[]>;
  resolveAppTarget(name: string): Promise<CuaResolvedTarget>;
  launchApp(input: { readonly target: string }): Promise<CuaLaunchResult>;
  launchApplication(application: CuaInstalledApplication): Promise<CuaLaunchResult>;
  restoreWindow(handle: number): Promise<void>;
}

export interface WindowsCuaAppSurfaceOptions {
  readonly listWindows: () => Promise<readonly CuaWindowInfo[]>;
  readonly run: (script: string, values?: readonly string[]) => Promise<CuaCommandResult>;
}

/** `pid<TAB>foregroundChanged`；pid 为 0 或解析不出就是 null（不编一个 pid）。 */
export function parseLaunchOutput(stdout: string): {
  readonly foregroundChanged: boolean | null;
  readonly processId: number | null;
} {
  const line = stdout.trim();
  if (line === "") return { foregroundChanged: null, processId: null };
  const [pidRaw = "", changedRaw = ""] = line.split("\t");
  const pid = Number(pidRaw);
  return {
    foregroundChanged: changedRaw === "1" ? true : changedRaw === "0" ? false : null,
    processId: Number.isInteger(pid) && pid > 0 ? pid : null,
  };
}

/** 带盘符的路径或含分隔符：直接当可执行目标（CreateProcess 自己会搜 PATH）。 */
function looksLikeExecutableTarget(value: string): boolean {
  return /\.exe$/iu.test(value) || /^[a-z]:[\\/]/iu.test(value) || /[\\/]/u.test(value);
}

/** `ms-settings:` 这类协议目标：只有 ShellExecute 认得，CreateProcess 不认。 */
function looksLikeProtocol(value: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/iu.test(value) && !/^[a-z]:[\\/]/iu.test(value);
}

function assertNotUninstallerTarget(value: string): void {
  if (/uninstall|卸载/iu.test(value)) {
    throw new Error(`拒绝拉起卸载程序："${value}"`);
  }
}

export function createWindowsCuaAppSurface(
  options: WindowsCuaAppSurfaceOptions,
): WindowsCuaAppSurface {
  /** 清单缓存：`shell:AppsFolder` 枚举要几百毫秒，不该每次调用都付一遍。 */
  let installedCache: readonly CuaInstalledApplication[] | null = null;

  const listInstalledApplications = async (
    forceRefresh = false,
  ): Promise<readonly CuaInstalledApplication[]> => {
    if (!forceRefresh && installedCache !== null) return installedCache;
    const result = await options.run(INSTALLED_APPLICATIONS_SCRIPT);
    installedCache = parseInstalledApplicationList(result.stdout);
    return installedCache;
  };

  const resolveAppTarget = async (name: string): Promise<CuaResolvedTarget> => {
    const windows = await options.listWindows();
    const installed = await listInstalledApplications();
    try {
      return resolveCuaAppTarget({ installed, name, windows });
    } catch (error) {
      // 只在"没找到"时重枚举一次：歧义错重枚举也不会变，没必要多花 300ms。
      if (!(error instanceof CuaAppTargetNotFoundError)) throw error;
      const refreshed = await listInstalledApplications(true);
      return resolveCuaAppTarget({ installed: refreshed, name, windows });
    }
  };

  const launchByAumid = async (aumid: string): Promise<CuaLaunchResult> => {
    const result = await options.run(ACTIVATE_APPLICATION_SCRIPT, [aumid]);
    const parsed = parseLaunchOutput(result.stdout);
    return {
      aumid,
      foreground_changed: parsed.foregroundChanged,
      process_id: parsed.processId,
      strategy: "aumid",
      target_path: null,
    };
  };

  const launchByTargetPath = async (targetPath: string): Promise<CuaLaunchResult> => {
    const result = await options.run(CREATE_PROCESS_SCRIPT, [targetPath]);
    const parsed = parseLaunchOutput(result.stdout);
    return {
      aumid: null,
      foreground_changed: parsed.foregroundChanged,
      process_id: parsed.processId,
      strategy: "create_process",
      target_path: targetPath,
    };
  };

  const launchApplication = async (
    application: CuaInstalledApplication,
  ): Promise<CuaLaunchResult> => {
    const strategy = assertLaunchableApplication(application);
    if (strategy === "aumid") {
      if (application.aumid === null) throw new Error("AUMID 缺失（内部错误）");
      return await launchByAumid(application.aumid);
    }
    if (application.targetPath === null) throw new Error("目标路径缺失（内部错误）");
    return await launchByTargetPath(application.targetPath);
  };

  return {
    listInstalledApplications,
    resolveAppTarget,
    launchApplication,

    async launchApp(input) {
      const target = input.target.trim();
      if (target === "") throw new Error("launchApp 的目标不能为空");
      if (isValidCuaAumid(target)) return await launchByAumid(target);
      if (looksLikeExecutableTarget(target)) {
        assertNotUninstallerTarget(target);
        return await launchByTargetPath(target);
      }
      if (looksLikeProtocol(target)) {
        // 协议目标：只有 ShellExecute 认得。这条路径不测量前台（不假装知道）。
        await options.run(LAUNCH_SCRIPT, [target]);
        return {
          aumid: null,
          foreground_changed: null,
          process_id: null,
          strategy: "shell_execute",
          target_path: target,
        };
      }
      const resolved = await resolveAppTarget(target);
      if (resolved.kind === "window") {
        // 只按标题命中了窗口，说明已安装清单里没有它：没有可拉起的目标，如实拒绝。
        throw new Error(
          `已安装应用里没有 "${target}"（只匹配到窗口标题），无法按名字拉起；请用应用名、AUMID 或可执行路径`,
        );
      }
      return await launchApplication(resolved.app);
    },

    async restoreWindow(handle) {
      if (!Number.isInteger(handle) || handle <= 0) {
        throw new Error(`restoreWindow 需要一个正整数窗口句柄（收到 ${String(handle)}）`);
      }
      await options.run(RESTORE_WINDOW_SCRIPT, [String(handle)]);
    },
  };
}
