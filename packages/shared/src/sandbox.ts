import { z } from "zod";

/**
 * 沙箱档位名（PRD-Quin-Work.md FR-6.5）。**用户写的名字在这儿定义一次**。
 *
 * 为什么放在 shared 而不是 CLI 的 contracts：这个名字同时出现在两个树里——
 * 桌面端设置（`AppSettings.sandbox.presets`，写进用户配置）与 CLI 侧的档位解析
 * （`resolveSandboxProfile`）。两个树不能互相 import 源码，所以名字必须住在两边都能读到的地方；
 * 漂移的后果很隐蔽：设置里能选、agent 侧不认识 → 被当成未知名忽略 → **用户以为设了、其实没设**。
 *
 * 语义是**并集取严**：列表里每个名字都只增加约束，不存在"后一个把前一个放宽"的写法。
 * 所以列表天然满足"只能收紧"——这正是 FR-6.6 要的保证，且不依赖任何人自觉。
 */
export const SANDBOX_PRESET_NAMES = [
  /** 不设任何限制（默认之外的显式选择）。 */
  "none",
  /** 允许写工作区。 */
  "workspace-write",
  /** 只读：声明会写的工具在工具级被拒。 */
  "read-only",
  /** 拒绝出网（**今天没有 OS 级强制**，见沙箱后端能力报告）。 */
  "network-deny",
  /** 只读 + 禁网 + 禁进程（后两轴今天同样没有强制）。 */
  "strict",
] as const;

export type SandboxPresetName = (typeof SANDBOX_PRESET_NAMES)[number];

export const sandboxPresetNameSchema = z.enum(SANDBOX_PRESET_NAMES);

export const sandboxSettingsSchema = z
  .object({
    presets: z.array(sandboxPresetNameSchema),
    /**
     * OS 级沙箱（PRD-Quin-Work.md FR-6.2）：**默认关闭**。
     *
     * 开启后的语义（不是"多一层检查"，而是换一个工作区）：会话在**沙箱工作副本**里干活——
     * 副本被递归打上低完整性标签，命令以受限令牌运行、写不了副本之外的东西。
     * 代价要写清楚：改动留在副本里，**不会自动合并回原工作区**。
     */
    osEnabled: z.boolean().optional(),
  })
  .strict();
export type SandboxSettings = z.infer<typeof sandboxSettingsSchema>;

/**
 * 默认档位：`workspace-write + network-deny`（PRD FR-6.5）。
 *
 * 这里也留一份（CLI 的 `DefaultRuntimeConfig` 另有一份默认值），因为设置界面在"用户没设过"
 * 时显示的必须是**实际生效的那份**，否则界面会显示空白而 agent 按默认档在跑。
 */
/** OS 级沙箱默认关闭：它是"换一个工作区"的开关，不该由默认值替用户决定。 */
export const DEFAULT_SANDBOX_OS_ENABLED = false;

export const DEFAULT_SANDBOX_PRESETS: readonly SandboxPresetName[] = [
  "workspace-write",
  "network-deny",
];
