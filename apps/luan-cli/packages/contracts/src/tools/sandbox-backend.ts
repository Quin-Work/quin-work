// 沙箱后端能力探测（PRD-Luan-Work.md FR-6.1 的 SandboxPort 的"能力面"）
// ============================================================
// 为什么先做"能力探测"而不是直接做后端：`SandboxProfile` 有文件系统 / 网络 / 进程三个轴，
// 而**今天没有任何一个轴有 OS 级强制**（NOTICE.md 自认，`seatbelt|bubblewrap|landlock|AppContainer`
// 全仓库零命中）。判定层（`sandbox-policy.ts`）因此必须知道"哪些轴真的拦得住"才能决定拒绝与否，
// 而这件事**随平台与运行环境变化**（Windows 有 Job Object、macOS/Linux 什么都没有、koffi 在某些
// 打包形态下不可用）。
//
// 所以这一层的产出是一份**如实的能力报告**：每个轴现在处于什么机制、拦不住的原因是什么。
// 界面（`luan doctor`）与判定层读它，而不是各自硬编码一个常量——硬编码的形态是
// "用户以为换了平台会更强，实际还是那句话"，而且没人能回答"为什么拦不住"。

export type SandboxFsMechanism =
  /** 只在工具级拦截：声明会写的工具在只读档下不许运行，拦不住"这次写到哪儿"。 */
  | "tool-gate"
  /** OS 级路径限制（沙箱后端：Windows 低完整性 / macOS seatbelt / Linux bubblewrap）。 */
  | "os-confinement"
  | "none";

export type SandboxNetworkMechanism =
  /** 完全没有按进程的网络限制。 */
  | "none"
  /** 系统防火墙规则（需要管理员）：未实现。 */
  | "firewall"
  /**
   * 按**进程**的网络隔离（seatbelt 的 `(deny network*)`、bubblewrap 的 `--unshare-net`）。
   * 它比防火墙更贴"这次工具调用能不能出网"这个问题，且不需要管理员权限。
   */
  | "os-confinement";

export type SandboxProcessMechanism =
  /** 进程树约束（Windows Job Object）：管生命周期与清理，**不是**"不许起进程"。 */
  | "job-object"
  /** 真正阻止创建子进程的机制（今天没有：需要受限令牌/Token 限制或 OS 策略）。 */
  | "spawn-deny"
  | "none";

export interface SandboxBackendCapabilities {
  /** 给用户看的一句话：这套机制**能做**什么。 */
  readonly filesystem: { readonly mechanism: SandboxFsMechanism; readonly note: string };
  readonly network: { readonly mechanism: SandboxNetworkMechanism; readonly note: string };
  readonly platform: string;
  readonly process: { readonly mechanism: SandboxProcessMechanism; readonly note: string };
}

/**
 * 由探测结果推出"哪些轴真的拦得住"。判定层用它决定要不要拒绝，而不是自己写死一个常量。
 *
 * 三条口径，都是"别把弱能力说成强能力"：
 * - 文件系统：工具级门禁也算拦得住（它确实会把声明会写的工具挡在门外），
 *   粒度限制写在 `capabilities.filesystem.note` 里；
 * - 网络：只有系统级手段（防火墙/WFP）才算；
 * - 进程：**Job Object 不算**——它管的是"这套进程树关不关得掉"，不是"不许起进程"。
 *   只有真正阻止创建子进程的机制（`spawn-deny`，今天没有）才算拦得住。
 *   把清理能力当成限制能力，是这一层最容易犯、也最危险的错误。
 */
export function enforcedSandboxAxesOf(
  capabilities: SandboxBackendCapabilities,
): readonly ("filesystem" | "network" | "process")[] {
  const axes: ("filesystem" | "network" | "process")[] = [];
  if (capabilities.filesystem.mechanism !== "none") axes.push("filesystem");
  if (capabilities.network.mechanism !== "none") axes.push("network");
  if (capabilities.process.mechanism === "spawn-deny") axes.push("process");
  return axes;
}

export interface SandboxProbeInput {
  /** Linux：内核是否支持 landlock（`/sys/kernel/security/landlock` 存在等探测结果由调用方给）。 */
  readonly bubblewrapAvailable?: boolean | undefined;
  /** koffi 可用时才谈得上 Job Object（它是 Windows 侧唯一可用的原生桥）。 */
  readonly koffiAvailable?: boolean | undefined;
  readonly landlockAvailable?: boolean | undefined;
  readonly platform: string;
  /** macOS：`sandbox-exec`（seatbelt）是否可用。 */
  readonly seatbeltAvailable?: boolean | undefined;
}

/**
 * 纯函数式的探测：平台 + koffi 可用性 → 能力报告。
 *
 * 之所以做成纯函数：真实探测要 `import("koffi")`（在打包形态下可能失败），
 * 而"某种组合下报告什么"必须能被单测覆盖——平台判断写错的形态是**在错误的平台上
 * 声称有保护**，那比没有保护更危险。
 */
export function probeSandboxCapabilities(input: SandboxProbeInput): SandboxBackendCapabilities {
  if (input.platform === "win32") {
    return {
      filesystem: {
        mechanism: "tool-gate",
        note:
          "只读档在**工具级**拦截：声明会写的工具不许运行。" +
          "按路径限制（写到工作区之外）需要受限令牌/低完整性级别，尚未实现。",
      },
      network: {
        mechanism: "none",
        note: "按进程禁网需要 Windows 防火墙规则（管理员）或 WFP 驱动，未实现。",
      },
      platform: input.platform,
      process: input.koffiAvailable
        ? {
            mechanism: "job-object",
            note:
              "Job Object 约束进程树：宿主退出时一并清理。" +
              "它**不阻止**子进程创建，因此 process=deny 目前拦不住。",
          }
        : {
            mechanism: "none",
            note: "koffi 不可用：连 Job Object 也用不上，只剩 taskkill 回退。",
          },
    };
  }
  if (input.platform === "darwin") {
    return {
      filesystem: input.seatbeltAvailable
        ? {
            mechanism: "os-confinement",
            note:
              "seatbelt（`sandbox-exec`）按 profile 限制路径：默认只读、只放开工作区可写。" +
              "注意它已被 Apple 标记为废弃（仍然可用）。",
          }
        : {
            mechanism: "tool-gate",
            note: "未找到 `sandbox-exec`：按路径限制**未实现**，只读档只有工具级拦截。",
          },
      network: input.seatbeltAvailable
        ? { mechanism: "os-confinement", note: "seatbelt profile 里的 `(deny network*)` 按进程禁网。" }
        : {
            mechanism: "none",
            note: "没有 seatbelt profile 可用，按进程禁网**未实现**（防火墙规则不属于这一层）。",
          },
      platform: input.platform,
      process: {
        mechanism: "none",
        note: "seatbelt 不阻止创建子进程；本平台也没有等价于 Job Object 的进程树约束实现。",
      },
    };
  }
  if (input.platform === "linux") {
    const bubblewrap = input.bubblewrapAvailable === true;
    const landlock = input.landlockAvailable === true;
    const fsBackend = bubblewrap || landlock;
    return {
      filesystem: fsBackend
        ? {
            mechanism: "os-confinement",
            note:
              (bubblewrap
                ? "bubblewrap 绑定挂载：默认只读挂载根、只把工作区挂成可写" +
                  (landlock ? "，并用 landlock 兜住路径" : "")
                : "landlock 限制路径（只读/可写白名单）") + "。",
          }
        : {
            mechanism: "tool-gate",
            note:
              "按路径限制**未实现**：既没有 `bwrap` 也没有 landlock，只读档只有工具级拦截。" +
              "（多数发行版可 `apt install bubblewrap`；landlock 需要内核 5.13+ 且已启用。）",
          },
      network: bubblewrap
        ? { mechanism: "os-confinement", note: "`bwrap --unshare-net` 按进程断网。" }
        : {
            mechanism: "none",
            note: "按进程禁网**未实现**：需要 bubblewrap（`--unshare-net`）而它不可用。",
          },
      platform: input.platform,
      process: {
        mechanism: "none",
        note: "本平台没有等价于 Job Object 的进程树约束实现。",
      },
    };
  }
  return {
    filesystem: { mechanism: "none", note: `未支持的平台：${input.platform}。` },
    network: { mechanism: "none", note: `未支持的平台：${input.platform}。` },
    platform: input.platform,
    process: { mechanism: "none", note: `未支持的平台：${input.platform}。` },
  };
}
