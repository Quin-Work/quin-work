// Sandbox 策略模型（PRD-Luan-Work.md FR-6.5 / FR-6.6）
// ============================================================
// 这一层只做**判定**：一次工具调用需要什么能力、当前档位允许什么、能不能在这台机器上真的拦住。
// 具体怎么拦（seatbelt / landlock / AppContainer / Job Object）由各平台后端实现，见 FR-6.1–6.4。
//
// 为什么档位不是一条"从宽到严"的枚举：PRD 把默认写成 `workspace-write + network-deny`，
// 也就是说档位本身是**多个轴**的组合（能不能写、能不能出网、能不能起进程）。
// 压成一条链就表达不了"能写但不能出网"这种最常见的组合，也会让"只能收紧"变成一句空话。
//
// 为什么有 `enforcement`：**今天的 Luan 没有任何 OS 级沙箱**（NOTICE.md 自认）。所以
// 判定必须分成两类：一类我们真的能拦（工具级的能力门禁——声明会写的工具在只读档下直接不许跑），
// 一类今天拦不住（spawn 出去的 `curl` 不会因为我们"拒绝出网"就不出网）。后者**必须如实报出来**，
// 而不是让界面显示一个用户以为生效了的档位。

import { isWorkspaceMutatingToolCall, type ToolSideEffectScope } from "./contract.js";

/** 文件系统轴：能写哪儿。 */
export const SANDBOX_FILESYSTEM_LEVELS = ["unrestricted", "workspace-write", "read-only"] as const;
export type SandboxFilesystemLevel = (typeof SANDBOX_FILESYSTEM_LEVELS)[number];

/** 网络轴。 */
export const SANDBOX_NETWORK_LEVELS = ["allow", "deny"] as const;
export type SandboxNetworkLevel = (typeof SANDBOX_NETWORK_LEVELS)[number];

/** 进程轴：能不能 spawn 子进程。 */
export const SANDBOX_PROCESS_LEVELS = ["allow", "deny"] as const;
export type SandboxProcessLevel = (typeof SANDBOX_PROCESS_LEVELS)[number];

export interface SandboxProfile {
  readonly filesystem: SandboxFilesystemLevel;
  readonly network: SandboxNetworkLevel;
  readonly process: SandboxProcessLevel;
}

/**
 * PRD 里的档位名 → profile。`workspace-write + network-deny` 这种组合由调用方在
 * {@link tightenProfile} 里叠加，而不是另立一个档位名。
 */
export const SANDBOX_PROFILE_PRESETS = {
  none: { filesystem: "unrestricted", network: "allow", process: "allow" },
  "workspace-write": { filesystem: "workspace-write", network: "allow", process: "allow" },
  "read-only": { filesystem: "read-only", network: "allow", process: "allow" },
  "network-deny": { filesystem: "unrestricted", network: "deny", process: "allow" },
  strict: { filesystem: "read-only", network: "deny", process: "deny" },
} as const satisfies Record<string, SandboxProfile>;
export type SandboxProfilePresetName = keyof typeof SANDBOX_PROFILE_PRESETS;

/**
 * PRD FR-6.5 的默认档位：`workspace-write + network-deny`。
 *
 * 注意默认**不是** `strict`：默认档位决定的是"开箱时 Agent 能干多少活"，收紧是用户的动作。
 */
export const DEFAULT_SANDBOX_PROFILE: SandboxProfile = {
  filesystem: "workspace-write",
  network: "deny",
  process: "allow",
};

/**
 * 档位名 → profile 的解析器（配置里存的是**名字列表**）。
 *
 * 名字的**定义**在 `@luan/shared`（`SANDBOX_PRESET_NAMES`）：它同时出现在桌面端设置里，
 * 两个树不能互相 import 源码，所以词典必须住在两边都能读到的地方。
 * 这里只做"名字 → 逐轴 profile"的语义解析。
 *
 * 列表是**并集**语义：`["workspace-write", "network-deny"]` = 能写工作区且不许出网，
 * 也就是 PRD 的默认档。并集天然满足"只能收紧"——多加一个名字只会增加约束，
 * 不存在"后一个把前一个放宽"的表达方式。未知名字按**忽略**处理（旧客户端写的名字
 * 不认识时不该让整个配置失效），但调用方应当把它当成诊断上报。
 */
export function resolveSandboxProfile(
  presets: readonly string[] | undefined,
): { ignored: readonly string[]; profile: SandboxProfile } {
  const ignored: string[] = [];
  let profile: SandboxProfile = {
    filesystem: "unrestricted",
    network: "allow",
    process: "allow",
  };
  for (const name of presets ?? []) {
    const preset = (SANDBOX_PROFILE_PRESETS as Record<string, SandboxProfile | undefined>)[name];
    if (!preset) {
      ignored.push(name);
      continue;
    }
    profile = tightenProfile(profile, preset);
  }
  return { ignored, profile };
}

/** 与 `@luan/shared` 同一份词典（见那里的注释：两个树都要读，所以定义在 shared）。 */
export { SANDBOX_PRESET_NAMES } from "@luan/shared";

const FILESYSTEM_STRICTNESS: Record<SandboxFilesystemLevel, number> = {
  "read-only": 0,
  "workspace-write": 1,
  unrestricted: 2,
};
const NETWORK_STRICTNESS: Record<SandboxNetworkLevel, number> = { deny: 0, allow: 1 };
const PROCESS_STRICTNESS: Record<SandboxProcessLevel, number> = { deny: 0, allow: 1 };

function strictest<T extends string>(order: Record<T, number>, left: T, right: T): T {
  return order[left] <= order[right] ? left : right;
}

/**
 * 只收紧、不放松（FR-6.6）：逐轴取更严的那个。
 *
 * 为什么不是"后者覆盖前者"：`requested` 可能来自工作区配置或插件，而基线来自用户设置——
 * 若允许覆盖，一个仓库自带配置就能把用户设的 `read-only` 换回 `unrestricted`。
 * 逐轴取严让"任何人只能加强"成为**结构性保证**，不依赖调用方自觉。
 */
export function tightenProfile(base: SandboxProfile, requested: SandboxProfile): SandboxProfile {
  return {
    filesystem: strictest(FILESYSTEM_STRICTNESS, base.filesystem, requested.filesystem),
    network: strictest(NETWORK_STRICTNESS, base.network, requested.network),
    process: strictest(PROCESS_STRICTNESS, base.process, requested.process),
  };
}

/**
 * 一次工具调用**需要**什么能力。来自解析后的工具声明（`readOnly` / `sideEffectScope` /
 * `destructive`），不是按入参猜的——权限系统读声明这条既有原则在这里同样适用。
 *
 * 未声明的范围按**最宽需求**处理（保守：未声明即不可信），与 `isWorkspaceMutatingToolCall`
 * 的既有口径一致。
 */
export interface SandboxDemand {
  /** 需要写哪儿：`none` 只读、`workspace` 写工作区、`anywhere` 可能写到工作区之外。 */
  readonly filesystem: "none" | "workspace" | "anywhere";
  readonly network: boolean;
  readonly process: boolean;
}

export function deriveSandboxDemand(capability: {
  destructive?: boolean | undefined;
  readOnly?: boolean | undefined;
  sideEffectScope?: ToolSideEffectScope | undefined;
}): SandboxDemand {
  const scope = capability.sideEffectScope;
  const readOnly = capability.readOnly === true;
  return {
    filesystem: readOnly ? "none" : filesystemDemandOf(scope),
    // `network` 档就是网络语义；未声明也按需要网络处理（保守）。其余档不声称需要网络——
    // 但 `system`（跑命令）事实上可以联网，所以它也算：见下面的注释。
    network: readOnly ? networkDemandOfReadOnly(scope) : networkDemandOf(scope),
    process: scope === "system" || scope === undefined,
  };
}

function filesystemDemandOf(scope: ToolSideEffectScope | undefined): SandboxDemand["filesystem"] {
  switch (scope) {
    case "none":
    case "session":
    case "userInteraction":
    case "network":
      return "none";
    case "workspace":
      return "workspace";
    // `git` 会写 .git（工作区内），但 `system` 跑的任意命令可以写到任何地方。
    case "git":
      return "workspace";
    case "system":
      return "anywhere";
    default:
      return "anywhere";
  }
}

function networkDemandOf(scope: ToolSideEffectScope | undefined): boolean {
  switch (scope) {
    case "network":
      return true;
    // `system` = 跑任意命令，命令可以联网（PRD 的逃逸用例里明确有 `curl`）。
    // 声称它不需要网络就等于声称网络档对它有效——那是假的。
    case "system":
      return true;
    default:
      return scope === undefined;
  }
}

function networkDemandOfReadOnly(scope: ToolSideEffectScope | undefined): boolean {
  // 只读工具也可能出网（例如只读的 HTTP 工具声明了 network）。只读**不代表**不出网。
  return networkDemandOf(scope);
}

/**
 * 今天的强制能力：哪个轴真的拦得住。
 *
 * - `filesystem`：**拦得住**，但粒度是"整个工具"。我们不允许声明会写的工具在只读档下运行，
 *   而不是去过滤它的每一次写（后者需要 OS 后端）。用户会看到"这个工具用不了"，而不是
 *   "这个工具能用但写不了"——这是保守方向，不是宽松方向。
 * - `network` / `process`：**拦不住**。它们需要 seatbelt / landlock / AppContainer 这一层
 *   （FR-6.1–6.4，尚未实现）。判定会照实把它们标成未强制，界面与审计都不许假装。
 */
export const SANDBOX_ENFORCED_AXES = ["filesystem"] as const satisfies readonly (keyof SandboxProfile)[];

export function isSandboxAxisEnforced(axis: keyof SandboxProfile): boolean {
  return (SANDBOX_ENFORCED_AXES as readonly string[]).includes(axis);
}

/**
 * 按**探测到的后端能力**判断某轴是否拦得住（FR-6.1）。
 *
 * 与 `isSandboxAxisEnforced` 的关系：后者是"没有任何后端信息时的保守默认"，
 * 前者是拿到 `SandboxBackendCapabilities` 之后的真实答案。判定入口接受
 * `enforcedAxes` 注入，于是"某平台更强/更弱"只改变注入值，不改判定逻辑。
 */
export function isSandboxAxisEnforcedBy(
  axis: keyof SandboxProfile,
  enforcedAxes: readonly (keyof SandboxProfile)[] | undefined,
): boolean {
  if (!enforcedAxes) return isSandboxAxisEnforced(axis);
  return enforcedAxes.includes(axis);
}

export type SandboxDenialReason =
  | "filesystem-read-only"
  | "process-denied";

/**
 * 沙箱拒绝的规则号命名空间（FR-6.9）。
 *
 * 规则号是**结构化事实**而不是文案：权限判定用它、v4 normalizer 用它推导
 * `denialSource`、宿主审计用它决定写 `sandbox_denial` 那一类。
 * 三处都读同一个常量，避免"某一处改了前缀、审计静默不再产生"这类无法察觉的漂移。
 */
export const SANDBOX_RULE_ID_PREFIX = "rule.sandbox.";

export function sandboxRuleId(reason: SandboxDenialReason | undefined): string {
  return `${SANDBOX_RULE_ID_PREFIX}${reason ?? "unknown"}`;
}

export function isSandboxRuleId(ruleId: string | undefined): boolean {
  return ruleId !== undefined && ruleId.startsWith(SANDBOX_RULE_ID_PREFIX);
}

export interface SandboxAdmission {
  readonly allowed: boolean;
  /** 拒绝时说明是哪个轴；允许时不存在。 */
  readonly reason?: SandboxDenialReason;
  /** 声明了但今天拦不住的轴：调用方**必须**把它带到界面或审计里，不许当它不存在。 */
  readonly unenforced: readonly (keyof SandboxProfile)[];
}

/**
 * 档位 × 需求 → 能不能跑。
 *
 * 只对**已强制**的轴说不；未强制的轴进 `unenforced`。允许时也可能有 `unenforced`
 * ——那是"本该拦住但拦不住"的诚实记录，不是"一切正常"的意思。
 */
export function evaluateSandboxAdmission(input: {
  capability: {
    destructive?: boolean | undefined;
    readOnly?: boolean | undefined;
    sideEffectScope?: ToolSideEffectScope | undefined;
  };
  /** 探测到的已强制轴；缺省用保守默认（只有文件系统轴）。 */
  enforcedAxes?: readonly (keyof SandboxProfile)[] | undefined;
  profile: SandboxProfile;
}): SandboxAdmission {
  const demand = deriveSandboxDemand(input.capability);
  const unenforced: (keyof SandboxProfile)[] = [];
  if (
    !isSandboxAxisEnforcedBy("network", input.enforcedAxes) &&
    input.profile.network === "deny" &&
    demand.network
  ) {
    unenforced.push("network");
  }
  if (
    !isSandboxAxisEnforcedBy("process", input.enforcedAxes) &&
    input.profile.process === "deny" &&
    demand.process
  ) {
    unenforced.push("process");
  }

  // 只读档：声明会写（或声明会跑命令）的工具不能运行。判据用既有的一条：这次调用会不会改写
  // 工作区（`isWorkspaceMutatingToolCall`）——只读档下它必须为 false。
  if (input.profile.filesystem === "read-only") {
    const writes =
      isWorkspaceMutatingToolCall(input.capability) ||
      demand.filesystem === "anywhere" ||
      input.capability.destructive === true;
    if (writes) return { allowed: false, reason: "filesystem-read-only", unenforced };
  }
  return { allowed: true, unenforced };
}
