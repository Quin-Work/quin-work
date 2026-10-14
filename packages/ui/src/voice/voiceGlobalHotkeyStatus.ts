/**
 * 全局热键的状态 → 界面文案键（PRD-Luan-Work.md FR-14.14 ③）。
 *
 * 抽成纯函数的理由与 `voiceAutoSend.ts` 一样：**「三类注册结果必须分开说」这件事
 * 只有一处能保证**。界面里如果写成 if/else 直接拼文案，迟早会出现"被别的应用占用"
 * 与"键位非法"被说成同一句"注册失败"，而这两件事的处理动作完全不同
 * （前者换一组键就有救，后者是配置本身的问题）。
 *
 * 这里只决定"说什么"，不决定"怎么显示"：键位与命令名都在组件里按平台格式化
 * （mac 是 ⌘⇧V，win 是 Ctrl+Shift+V）。
 */

import { resolveVoiceGlobalHotkeyAccelerator, type ShortcutCommandId } from "@luan/shared";
import { checkGlobalHotkeyConflict } from "@/shortcuts/conflicts.js";
import type { VoiceGlobalHotkeyRuntimeState } from "@/voice/voiceGlobalHotkeyRuntime.js";

export type VoiceGlobalHotkeyTone = "ok" | "warning" | "error" | "muted";

export interface VoiceGlobalHotkeyStatusView {
  readonly tone: VoiceGlobalHotkeyTone;
  readonly messageId: string;
  /** `registered` 时要显示的键位（展示 label 由组件格式化）。 */
  readonly accelerator?: string;
}

/** 状态文案。顺序即优先级：请求失败 > 关闭 > 配置不完整 > main 的注册事实。 */
export function resolveVoiceGlobalHotkeyStatusView(
  state: VoiceGlobalHotkeyRuntimeState,
): VoiceGlobalHotkeyStatusView {
  if (state.requestFailed) {
    return { tone: "error", messageId: "settings.voice.globalHotkey.status.failed" };
  }
  if (!state.enabled) {
    return { tone: "muted", messageId: "settings.voice.globalHotkey.status.off" };
  }
  if (state.problem !== null) {
    return { tone: "warning", messageId: "settings.voice.globalHotkey.status.invalid" };
  }
  if (state.accelerator === undefined) {
    return { tone: "warning", messageId: "settings.voice.globalHotkey.status.needKey" };
  }
  switch (state.registration.status) {
    case "registered":
      return {
        tone: "ok",
        messageId: "settings.voice.globalHotkey.status.registered",
        accelerator: state.registration.accelerator,
      };
    case "unavailable":
      // 唯一一类"键位没问题、环境不答应"的结果：必须说清楚，让用户换一组而不是怀疑设置没保存
      return { tone: "error", messageId: "settings.voice.globalHotkey.status.unavailable" };
    case "invalid":
      return { tone: "error", messageId: "settings.voice.globalHotkey.status.invalidKey" };
    case "unregistered":
      return { tone: "muted", messageId: "settings.voice.globalHotkey.status.unregistered" };
  }
}

/**
 * 录制结果 → 可以落进草稿的 accelerator，或被拒的原因文案键。
 *
 * 两道关都要过，且顺序固定：
 * 1. 键位规则（shared）：至少要有一个非 Shift 修饰键——裸 F 键能录出来但不能用；
 * 2. 占用规则（ui/shortcuts）：系统保留键直接拒；**应用内命令占用也拒**，
 *    因为 OS 级注册会让那条命令从此收不到按键，界面上却看不出关联。
 */
export type VoiceGlobalHotkeyRecordResult =
  | { readonly kind: "ok"; readonly accelerator: string }
  | {
      readonly kind: "rejected";
      readonly messageId: string;
      /** 应用内占用时点名占用者，由组件翻译成命令名。 */
      readonly commandId?: ShortcutCommandId;
    };

export function resolveVoiceGlobalHotkeyRecordResult(
  binding: string,
  overrides?: Record<string, readonly string[]>,
): VoiceGlobalHotkeyRecordResult {
  const resolved = resolveVoiceGlobalHotkeyAccelerator(binding);
  if (resolved.kind !== "ok") {
    return {
      kind: "rejected",
      messageId:
        resolved.kind === "invalid" && resolved.problem === "needs-modifier"
          ? "settings.shortcuts.invalidNoModifier"
          : "settings.shortcuts.invalidKey",
    };
  }
  const conflict = checkGlobalHotkeyConflict(resolved.accelerator, overrides);
  if (conflict?.kind === "reserved") {
    return { kind: "rejected", messageId: "settings.shortcuts.conflictReserved" };
  }
  if (conflict?.kind === "occupied") {
    return {
      kind: "rejected",
      messageId: "settings.shortcuts.conflictOccupied",
      commandId: conflict.ownerCommandId,
    };
  }
  return { kind: "ok", accelerator: resolved.accelerator };
}
