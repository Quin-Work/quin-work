import type { SandboxPresetName } from "@quin/shared";
import type { WindowsDevHelperPermissionRequest } from "./windowsCuaHelperHostSupport.js";

/**
 * Computer Use 与沙箱档位的联动（PRD FR-7.11）。
 *
 * 为什么要单独一层：Computer Use 的授权链（逐应用授权 + 动作前确认）回答的是
 * 「用户允许这个应用吗」，而沙箱档位回答的是「**这次会话允许动手吗**」——
 * 两件事，前者是逐应用的、可被用户临时放宽，后者是会话级的硬边界（FR-6.6：只能收紧不能放松）。
 * 把档位检查放在授权链**之前**，`始终允许` 就永远不会越过它。
 *
 * 档位语义取自 FR-6.5 的名字定义（`@quin/shared` 的 `SANDBOX_PRESET_NAMES`）：
 * - `read-only` / `strict` 都含"只读"：Computer Use 的**写动作**（点击/输入/按键/拖拽/启动/写剪贴板）直接拒绝，
 *   只读动作（截图、窗口列表、读剪贴板）照常；
 * - `strict` 另外含"禁网 + 禁进程"：这两轴对 Computer Use 的含义是**不许启动新进程**
 *   （`launch_app` 归到这一条），因为"禁进程"在 CUA 能触及的面上只有这一件事。
 *   `launch_app` 在 `read-only` 下已经因"写动作"被拒，这里只是把原因说得更准。
 * - `none` / `workspace-write` / `network-deny`：不额外加限制（出网与 CUA 无关）。
 */

/** 拒绝原因里带的规则号：可聚合、可跨版本对齐（与 FR-6.9 的沙箱拒绝同一命名空间）。 */
export const CUA_SANDBOX_RULE_READ_ONLY = "rule.sandbox.computer-use-read-only";
export const CUA_SANDBOX_RULE_NO_PROCESS = "rule.sandbox.computer-use-no-process";

export interface CuaSandboxRestriction {
  readonly allowed: false;
  readonly reason: string;
  readonly ruleId: string;
}

/**
 * 这次 CUA 请求是否被沙箱档位拦下。允许时返回 `undefined`——
 * **不返回 `{allowed:true}`**：调用方据此保持"档位不是决定者"这条判断清晰（谁放行的要说得清）。
 */
export function resolveCuaSandboxRestriction(input: {
  readonly presets: readonly SandboxPresetName[];
  readonly request: WindowsDevHelperPermissionRequest;
}): CuaSandboxRestriction | undefined {
  const presets = input.presets;
  const readOnly = presets.includes("read-only") || presets.includes("strict");
  const request = input.request;

  if (presets.includes("strict") && request.method === "launch_app") {
    return {
      allowed: false,
      reason: `沙箱档位 strict 含"禁进程"，因此不允许启动新应用（${CUA_SANDBOX_RULE_NO_PROCESS}）。`,
      ruleId: CUA_SANDBOX_RULE_NO_PROCESS,
    };
  }

  if (readOnly && request.isReadOnly === false) {
    return {
      allowed: false,
      reason: `沙箱档位含只读（${presets.join(" + ")}），因此不允许 Computer Use 的写动作：${request.method}（${CUA_SANDBOX_RULE_READ_ONLY}）。`,
      ruleId: CUA_SANDBOX_RULE_READ_ONLY,
    };
  }

  return undefined;
}
