import { constants } from "node:fs";
import { access, realpath, stat } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { gitBashPathToWindowsPath } from "@quin/contracts";
import { NodeExecutionAdapterLifecycle } from "./node-execution-adapter-lifecycle.js";
import type { NodeExecutionAdapterOptions } from "./execution-adapter-types.js";
import type {
  AdbExecutableRequest,
  AdbExecutableResolution,
  ExecutionPort,
} from "@quin/contracts";

export class NodeExecutionAdapter extends NodeExecutionAdapterLifecycle implements ExecutionPort {
  /**
   * 把命令里的 adb 解析成「工作区外的真实绝对路径」，供 Bash 工具在执行前固定命令。
   *
   * 安全要点：
   * - 解析结果必须是工作区（含 realpath 后的工作区）之外的普通文件，工作区内的 adb 一律按 `workspace` 拒绝，
   *   避免 Agent 免审批写入工作区同名文件后借只读/放行命令执行任意代码。
   * - 不调用 where / which，也不把相对 PATH 条目交回 Shell 重新查找，只用绝对 PATH 条目拼接探测。
   * - 只做解析与校验，不启动任何子进程。
   */
  async resolveAdbExecutable(request: AdbExecutableRequest): Promise<AdbExecutableResolution> {
    const windows = this.platform === "win32";
    const paths = windows ? path.win32 : path.posix;
    // Windows 环境变量名大小写不敏感，POSIX 敏感。
    const env = (name: string) =>
      this.processEnv[
        Object.keys(this.processEnv).find((key) =>
          windows ? key.toUpperCase() === name : key === name,
        ) ?? name
      ];
    const normalize = (value: string) => (windows ? gitBashPathToWindowsPath(value) : value);
    const workspace = paths.resolve(normalize(request.workspaceRoot));
    const canonicalWorkspace = await realpath(workspace);
    const inside = (root: string, candidate: string) => {
      const relative = paths.relative(root, candidate);
      return (
        relative === "" ||
        (!paths.isAbsolute(relative) && relative !== ".." && !relative.startsWith(`..${paths.sep}`))
      );
    };
    const inWorkspace = (candidate: string) =>
      inside(workspace, candidate) || inside(canonicalWorkspace, candidate);
    // 单个候选路径的判定：先判是否落在工作区（含符号链接解析后的真实位置），再判存在与可执行。
    const check = async (candidate: string): Promise<AdbExecutableResolution> => {
      if (inWorkspace(candidate)) return { status: "workspace" };
      try {
        const canonical = await realpath(candidate);
        if (inWorkspace(canonical)) return { status: "workspace" };
        if (!(await stat(canonical)).isFile()) return { status: "missing" };
        await access(canonical, windows ? constants.F_OK : constants.X_OK);
        return { status: "resolved", path: canonical };
      } catch (error) {
        if (
          ["ENOENT", "ENOTDIR", "EACCES", "EPERM", "ELOOP"].includes(
            (error as NodeJS.ErrnoException).code ?? "",
          )
        )
          return { status: "missing" };
        throw error;
      }
    };
    const file = normalize(request.file);
    // CMD / PATHEXT 语义：不带扩展名的裸名要逐个尝试可执行扩展名。
    const names =
      windows && !paths.extname(file)
        ? [file + ".exe", file + ".com", file + ".cmd", file + ".bat"]
        : [file];
    // 命令里写了目录（绝对路径或含分隔符）时只认这一处，不回落 PATH。
    if (paths.isAbsolute(file) || paths.dirname(file) !== "." || /[/\\]/.test(file)) {
      for (const name of names) {
        const result = await check(paths.resolve(normalize(request.cwd), name));
        if (result.status !== "missing") return result;
      }
      return { status: "missing" };
    }
    const home = env(windows ? "USERPROFILE" : "HOME") || homedir();
    // 先查 Android SDK 的 platform-tools，再查 PATH。
    const sdkRoots = [
      env("ANDROID_HOME"),
      env("ANDROID_SDK_ROOT"),
      ...(windows
        ? [
            paths.join(
              env("LOCALAPPDATA") || paths.join(home, "AppData", "Local"),
              "Android",
              "Sdk",
            ),
          ]
        : [paths.join(home, "Library", "Android", "sdk"), paths.join(home, "Android", "Sdk")]),
    ];
    const directories = [
      ...sdkRoots
        .filter((root): root is string => !!root)
        .map((root) => paths.join(normalize(root), "platform-tools")),
      ...(env("PATH") ?? "").split(paths.delimiter).map((entry) => entry.replace(/^"(.*)"$/, "$1")),
    ];
    let workspaceCandidate = false;
    for (const entry of directories) {
      const directory = normalize(entry);
      // 空项、相对 PATH 条目会被 Shell 按执行目录解析，不能交给它重新查找。
      if (!paths.isAbsolute(directory)) continue;
      for (const name of names) {
        const result = await check(paths.join(directory, name));
        if (result.status === "resolved") return result;
        workspaceCandidate ||= result.status === "workspace";
      }
    }
    return { status: workspaceCandidate ? "workspace" : "missing" };
  }
}

export function createNodeExecutionAdapter(
  options: NodeExecutionAdapterOptions = {},
): ExecutionPort {
  return new NodeExecutionAdapter(options);
}
