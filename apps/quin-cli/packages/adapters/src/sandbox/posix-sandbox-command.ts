// POSIX 沙箱后端的**调用构造**（PRD-Quin-Work.md FR-6.3 / FR-6.4）
// ============================================================
// macOS 用 seatbelt（`sandbox-exec -p <profile>`）、Linux 用 bubblewrap（`bwrap …`）。
//
// 为什么这一层做成**纯函数**：本机是 Windows，跑不了这两个后端。把"生成什么样的 profile / argv"
// 与"怎么起进程"分开，前者就能在任意平台上被单测覆盖——而恰恰是**参数拼错**最容易出事：
//
// - seatbelt profile 少一条 `(deny file-write*)` → 沙箱形同虚设（而且看不出来）；
// - `(allow default)` 写在 deny 之后 → 前面的限制被后面的允许覆盖（SBPL 是"后写的生效"）；
// - bubblewrap 少 `--ro-bind / /` → 容器里连 `/bin/sh` 都没有，命令直接跑不起来；
// - 把 `--unshare-net` 无条件加上 → "允许出网"的档位也被断网，用户会以为是网络坏了。
//
// **如实标注**：这里只保证"生成的调用符合预期形状"（有单测）；**运行时是否真的拦住**需要在
// macOS / Linux 上验证，本机做不到（见 IMPLEMENTATION-STATUS 的记录）。

/** 与 `SandboxProfile` 的三轴一致的最小投影（避免这里依赖 contracts 的完整类型）。 */
export interface PosixSandboxPolicy {
  /** `read-only` = 工作区也不可写；`workspace-write` = 工作区可写、其余只读。 */
  readonly filesystem: "none" | "workspace-write" | "read-only";
  /** `true` = 按进程断网。 */
  readonly networkDenied: boolean;
  /** 工作区根（绝对路径）。 */
  readonly workspaceRoot: string;
}

const SEATBELT_BIN = "/usr/bin/sandbox-exec";

export interface SandboxCommand {
  readonly args: readonly string[];
  readonly file: string;
}

/**
 * macOS seatbelt：
 * 1. `(version 1)` + `(deny default)` —— **先全禁**，再逐条放开（顺序不能反：SBPL 后写的生效）；
 * 2. 允许读整个文件系统（工具要能读 SDK、/usr/bin 等），但**写只放开工作区与系统临时目录**；
 * 3. 需要出网时放开 `network*`，否则保持默认拒绝。
 */
export function buildSeatbeltProfile(policy: PosixSandboxPolicy): string {
  const lines: string[] = [
    "(version 1)",
    ";; 先全禁，再逐条放开：SBPL 里**后写的规则生效**，把 (allow default) 放在后面会覆盖前面的限制。",
    "(deny default)",
    ";; 读：整个文件系统（工具链、SDK、/usr/bin 都在外面）。",
    "(allow file-read*)",
    ";; 进程与信号：允许 fork/exec 自身，否则命令根本起不来；这不等于允许创建不受约束的进程。",
    "(allow process-fork)",
    "(allow process-exec)",
    "(allow signal (target self))",
    "(allow sysctl-read)",
    "(allow mach-lookup)",
  ];
  if (policy.filesystem !== "read-only") {
    lines.push(`(allow file-write* (subpath ${sbplString(policy.workspaceRoot)}))`);
  }
  // 系统临时目录：不给的话大量工具（编译器、包管理器）会以"临时文件写不了"的奇怪方式失败。
  lines.push("(allow file-write* (subpath \"/private/tmp\") (subpath \"/private/var/folders\"))");
  if (!policy.networkDenied) {
    lines.push("(allow network*)");
  } else {
    lines.push(";; 未放开 network*：默认拒绝即「按进程断网」。");
  }
  return lines.join("\n");
}

/** SBPL 的字符串字面量：双引号包裹，内部双引号与反斜杠转义。 */
function sbplString(value: string): string {
  return `"${value.replace(/\\/gu, "\\\\").replace(/"/gu, '\\"')}"`;
}

/** 组装 `sandbox-exec` 调用：`sandbox-exec -p <profile> <命令…>`。 */
export function buildSeatbeltCommand(input: {
  readonly command: readonly string[];
  readonly policy: PosixSandboxPolicy;
}): SandboxCommand {
  return {
    args: ["-p", buildSeatbeltProfile(input.policy), ...input.command],
    file: SEATBELT_BIN,
  };
}

/**
 * Linux bubblewrap：
 * 1. `--ro-bind / /` 先把整个文件系统只读挂进去（少了它容器里连 `/bin/sh` 都没有）；
 * 2. 再决定工作区是 `--bind`（可写）还是保持只读；
 * 3. `/dev`、`/proc`、`/tmp` 用 tmpfs/最小挂载补齐——很多命令依赖它们存在；
 * 4. `--unshare-net` 只在**要求断网**时加；
 * 5. `--die-with-parent`：父进程没了就一起走，避免留下脱离的沙箱进程。
 */
export function buildBubblewrapArgs(policy: PosixSandboxPolicy): readonly string[] {
  const args: string[] = [
    "--ro-bind",
    "/",
    "/",
    "--dev",
    "/dev",
    "--proc",
    "/proc",
    "--tmpfs",
    "/tmp",
    // 工作区：`read-only` 档连它也不给写；否则可写挂载同一个路径。
    ...(policy.filesystem === "read-only"
      ? []
      : ["--bind", policy.workspaceRoot, policy.workspaceRoot]),
    "--die-with-parent",
    "--new-session",
  ];
  if (policy.networkDenied) args.push("--unshare-net");
  return args;
}

/** 组装 `bwrap` 调用：`bwrap <flags…> -- <命令…>`。 */
export function buildBubblewrapCommand(input: {
  readonly command: readonly string[];
  readonly policy: PosixSandboxPolicy;
}): SandboxCommand {
  return {
    args: [...buildBubblewrapArgs(input.policy), "--", ...input.command],
    file: "bwrap",
  };
}

/** 该平台该用哪个后端（探测结果由调用方给，这里只做选择）。 */
export function selectPosixSandboxBackend(input: {
  readonly bubblewrapAvailable?: boolean | undefined;
  readonly platform: string;
  readonly seatbeltAvailable?: boolean | undefined;
}): "bubblewrap" | "seatbelt" | undefined {
  if (input.platform === "darwin") return input.seatbeltAvailable === true ? "seatbelt" : undefined;
  if (input.platform === "linux") {
    return input.bubblewrapAvailable === true ? "bubblewrap" : undefined;
  }
  return undefined;
}
