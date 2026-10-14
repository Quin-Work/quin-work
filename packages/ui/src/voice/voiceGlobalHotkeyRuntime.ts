/**
 * 全局热键在渲染进程的运行态（PRD-Quin-Work.md FR-14.14 ③）。
 *
 * 这个模块是**注册的唯一写入者**：设置变化 → 对账 → 至多一次 IPC；触发事件 → 转发给
 * 订阅者。设置页只读它的状态、只写设置，不直接调平台接口；composer 只订阅触发。
 * 三条不变量（都能在 node:test 里钉死，不依赖 Electron）：
 *
 * 1. **默认关就不注册（N9②）**：开关不是 true 时一次 IPC 都不发（连"注销"也不发——
 *    从没注册过的东西没什么可注销的）。
 * 2. **只有目标变了才说话**：同一份设置反复同步（重渲染、设置页开合）不会反复打 IPC。
 * 3. **注册事实只来自 main**：本地只算"该不该要"，`registered / unavailable / invalid`
 *    一律以 main 的回报为准——被别的应用占用是本机事实，界面不能靠猜。
 *
 * 触发只在"开关开着且 main 回报已注册"时转发出去：热键听起来是全局的，但它能做的事
 * （开始录音、写进输入框）属于当前这个窗口，注册不成功时按下去什么都不该发生。
 */

import {
  VOICE_GLOBAL_HOTKEY_UNREGISTERED,
  resolveVoiceGlobalHotkeyAccelerator,
  resolveVoiceGlobalHotkeyRequest,
  type VoiceGlobalHotkeyProblem,
  type VoiceGlobalHotkeyRegistration,
  type VoiceGlobalHotkeySettings,
  type VoiceGlobalHotkeyTriggeredPayload,
} from "@quin/shared";
import { logger } from "@/logger.js";

/** 运行态依赖的最小平台面（由 `IPlatformService` 适配而来，测试可注入假实现）。 */
export interface VoiceGlobalHotkeyPort {
  /** 注册 / 注销（`undefined` = 注销）并返回 main 的如实结果。 */
  setAccelerator(accelerator: string | undefined): Promise<VoiceGlobalHotkeyRegistration>;
  /** 订阅 main 的触发事件；返回 disposer。 */
  onTriggered(handler: (payload: VoiceGlobalHotkeyTriggeredPayload) => void): () => void;
}

export interface VoiceGlobalHotkeyRuntimeState {
  /** 宿主是否提供全局热键能力：缺席时设置页不渲染这一行（Web / 手机远控）。 */
  readonly capability: boolean;
  /** 设置意图：开关是否为 true。 */
  readonly enabled: boolean;
  /** 设置里那组键的规范形式；没配时为 undefined。 */
  readonly accelerator: string | undefined;
  /** 设置里的键位本身不合法（界面要说明，而不是静默当没配）。 */
  readonly problem: VoiceGlobalHotkeyProblem | null;
  /** main 的注册事实。 */
  readonly registration: VoiceGlobalHotkeyRegistration;
  /** 上一次 IPC 本身失败（异常），与"被占用"是两件事，也要如实显示。 */
  readonly requestFailed: boolean;
}

/**
 * 按住不放时操作系统可能重复投递 keyDown（macOS 的事件监听尤其如此）。窗口内的短按
 * 间隔远大于这个值，所以它只吃掉"同一次按压"的重复，不会吃掉两次真实按键。
 */
export const VOICE_HOTKEY_REPEAT_WINDOW_MS = 250;

/** 重复投递判定（纯函数，便于钉死取值口径）。 */
export function isVoiceHotkeyRepeat(lastTriggeredAtMs: number | null, nowMs: number): boolean {
  return lastTriggeredAtMs !== null && nowMs - lastTriggeredAtMs < VOICE_HOTKEY_REPEAT_WINDOW_MS;
}

const INITIAL_STATE: VoiceGlobalHotkeyRuntimeState = {
  capability: false,
  enabled: false,
  accelerator: undefined,
  problem: null,
  registration: VOICE_GLOBAL_HOTKEY_UNREGISTERED,
  requestFailed: false,
};

let state: VoiceGlobalHotkeyRuntimeState = INITIAL_STATE;
let port: VoiceGlobalHotkeyPort | null = null;
let disposeTrigger: (() => void) | null = null;
/** 最近一次真正发给 main 的目标（undefined = 要求注销）；null = 一次都没发过。 */
let lastRequested: { readonly accelerator: string | undefined } | null = null;
/** 请求序号：只认最后一次请求的结果，避免迟到的响应覆盖新状态。 */
let requestSeq = 0;
let lastTriggeredAtMs: number | null = null;
/** 最近一次同步的设置：录制结束（让出键位结束）时按它把注册要回来。 */
let latestSettings: VoiceGlobalHotkeySettings | undefined;
/** 录制态：录制器正在等按键，此刻必须让出键位（见 setVoiceGlobalHotkeyCaptureActive）。 */
let captureActive = false;
const stateListeners = new Set<() => void>();
const triggerListeners = new Set<(payload: VoiceGlobalHotkeyTriggeredPayload) => void>();

export function getVoiceGlobalHotkeyState(): VoiceGlobalHotkeyRuntimeState {
  return state;
}

export function subscribeVoiceGlobalHotkey(listener: () => void): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

export function subscribeVoiceHotkeyTrigger(
  listener: (payload: VoiceGlobalHotkeyTriggeredPayload) => void,
): () => void {
  triggerListeners.add(listener);
  return () => {
    triggerListeners.delete(listener);
  };
}

function setState(patch: Partial<VoiceGlobalHotkeyRuntimeState>): void {
  let changed = false;
  for (const [key, value] of Object.entries(patch) as [
    keyof VoiceGlobalHotkeyRuntimeState,
    unknown,
  ][]) {
    if (state[key] !== value) {
      changed = true;
      break;
    }
  }
  if (!changed) return;
  state = { ...state, ...patch };
  for (const listener of stateListeners) {
    listener();
  }
}

function emitTrigger(payload: VoiceGlobalHotkeyTriggeredPayload): void {
  const now = Date.now();
  if (isVoiceHotkeyRepeat(lastTriggeredAtMs, now)) return;
  lastTriggeredAtMs = now;
  for (const listener of triggerListeners) {
    listener(payload);
  }
}

/**
 * 绑定宿主能力。传 null 表示这个宿主没有全局热键（Web / 手机远控）。
 *
 * 换端口会把对账缓存清空：新的 main 进程 / 新的能力面不保证知道上一个端口上的注册，
 * 所以下一次同步必须重新说一遍，而不是"目标没变就不发"。
 */
export function configureVoiceGlobalHotkeyPort(next: VoiceGlobalHotkeyPort | null): void {
  disposeTrigger?.();
  disposeTrigger = null;
  port = next;
  lastRequested = null;
  if (next) {
    disposeTrigger = next.onTriggered((payload) => {
      if (!state.enabled || state.registration.status !== "registered") {
        return;
      }
      emitTrigger(payload);
    });
  }
  setState({ capability: next !== null });
}

/** 真正说给 main 的那一句；目标没变就闭嘴（幂等），从没请求过时连注销都不发。 */
function requestSet(desired: string | undefined): void {
  if (!port) return;
  if (lastRequested === null && desired === undefined) return;
  if (lastRequested?.accelerator === desired) return;

  lastRequested = { accelerator: desired };
  const seq = ++requestSeq;
  void port.setAccelerator(desired).then(
    (registration) => {
      if (seq !== requestSeq) return;
      setState({ registration, requestFailed: false });
    },
    (error: unknown) => {
      if (seq !== requestSeq) return;
      logger.warn("[voice-hotkey] 全局热键注册请求失败", error);
      // 请求没落地不等于"没注册"，但对用户而言此刻确实没有可用的全局热键——
      // 如实显示"未注册"，并且把对账缓存清掉，下一次同步会重试。
      lastRequested = null;
      setState({ registration: VOICE_GLOBAL_HOTKEY_UNREGISTERED, requestFailed: true });
    },
  );
}

/**
 * 按设置对账。**幂等**：目标没变时什么都不做；关闭状态下目标就是"不要有全局热键"，
 * 若从未请求过则连注销都不发（`lastRequested === null`）。
 */
export function syncVoiceGlobalHotkey(settings: VoiceGlobalHotkeySettings | undefined): void {
  const resolved = resolveVoiceGlobalHotkeyAccelerator(settings?.globalHotkey);
  const request = resolveVoiceGlobalHotkeyRequest(settings);
  latestSettings = settings;

  setState({
    enabled: settings?.globalHotkeyEnabled === true,
    accelerator: resolved.kind === "ok" ? resolved.accelerator : undefined,
    problem: resolved.kind === "invalid" ? resolved.problem : null,
  });

  // 录制期间让出键位：此时"该不该有全局热键"的答案是"先不要"。
  requestSet(captureActive || !request.register ? undefined : request.accelerator);
}

/**
 * 录制态：**录制器要能听见那一次按键，main 就不能还占着它**。
 *
 * 系统级注册会在 OS 层吃掉按键——用户想重录当前这组键（或录一组包含它的键）时，
 * 事件根本到不了 renderer，录制器看起来就是"没反应"。所以录制开始先让出键位，
 * 结束再按设置要回来（`latestSettings` 是最近一次同步的事实）。
 */
export function setVoiceGlobalHotkeyCaptureActive(active: boolean): void {
  if (captureActive === active) return;
  captureActive = active;
  if (active) {
    requestSet(undefined);
    return;
  }
  syncVoiceGlobalHotkey(latestSettings);
}

/** 仅测试使用：清空端口、状态、对账缓存与订阅者。 */
export function resetVoiceGlobalHotkeyRuntime(): void {
  disposeTrigger?.();
  disposeTrigger = null;
  port = null;
  lastRequested = null;
  requestSeq = 0;
  lastTriggeredAtMs = null;
  latestSettings = undefined;
  captureActive = false;
  state = INITIAL_STATE;
  stateListeners.clear();
  triggerListeners.clear();
}
