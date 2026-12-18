/**
 * 全局热键的 React 接线（PRD-Quin-Work.md FR-14.14 ③）。
 *
 * 分工刻意收得很窄：
 * - `useVoiceGlobalHotkeyBridge` **只挂一次**（Root）：把平台能力与设置接到运行态上。
 *   挂在这里而不是设置页 / composer，是因为注册必须与"某个界面是否打开"无关——
 *   热键的价值就在于应用未聚焦、甚至设置页没打开的时候也能用；
 * - `useVoiceGlobalHotkeyState` 让设置页显示注册结果（含冲突）；
 * - `useVoiceHotkeyTrigger` 让 composer 响应按键，**只在开启且注册成功时**回调。
 */

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type {
  IPlatformService,
  LauncherHotkeyForwardPayload,
  VoiceGlobalHotkeySettings,
  VoiceGlobalHotkeyTriggeredPayload,
} from "@quin/shared";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import {
  configureVoiceGlobalHotkeyPort,
  getVoiceGlobalHotkeyState,
  subscribeVoiceGlobalHotkey,
  subscribeVoiceHotkeyTrigger,
  syncVoiceGlobalHotkey,
  type VoiceGlobalHotkeyPort,
  type VoiceGlobalHotkeyRuntimeState,
} from "@/voice/voiceGlobalHotkeyRuntime.js";

/**
 * `IPlatformService` → 运行态端口。
 *
 * 宿主没有这两个成员时返回 null：Web / 手机远控本来就没有系统级快捷键，
 * 旧 preload 也算"没有"——宁可让设置页不渲染这一行，也不要渲染一个按了没反应的开关。
 */
export function createVoiceGlobalHotkeyPort(
  platform: IPlatformService,
): VoiceGlobalHotkeyPort | null {
  const setAccelerator = platform.setVoiceGlobalHotkey;
  const onTriggered = platform.onVoiceHotkeyTriggered;
  if (!setAccelerator || !onTriggered) {
    return null;
  }
  return {
    setAccelerator: (accelerator) => setAccelerator.call(platform, accelerator),
    onTriggered: (handler) => onTriggered.call(platform, handler),
  };
}

export function useVoiceGlobalHotkeyBridge(options: {
  platform: IPlatformService;
  settings: VoiceGlobalHotkeySettings | undefined;
}): void {
  const { platform, settings } = options;
  const port = useMemo(() => createVoiceGlobalHotkeyPort(platform), [platform]);
  // 依赖只取设置里的两个标量：设置快照每次刷新都是新对象，按对象做依赖会白白多跑对账。
  const enabled = settings?.globalHotkeyEnabled === true;
  const accelerator = settings?.globalHotkey;

  useEffect(() => {
    configureVoiceGlobalHotkeyPort(port);
    return () => configureVoiceGlobalHotkeyPort(null);
  }, [port]);

  // 挂载即对账一次：窗口重开 / 页面刷新后 main 侧可能已经没有注册（窗口销毁会清理），
  // 只按"设置变了"驱动会漏掉这种"设置没变但事实变了"的情况。
  useEffect(() => {
    syncVoiceGlobalHotkey({ globalHotkeyEnabled: enabled, globalHotkey: accelerator });
  }, [accelerator, enabled]);
}

/** 订阅运行态（设置页读状态；composer 读"现在有没有可用的热键"）。 */
export function useVoiceGlobalHotkeyState(): VoiceGlobalHotkeyRuntimeState {
  return useSyncExternalStore(
    subscribeVoiceGlobalHotkey,
    getVoiceGlobalHotkeyState,
    getVoiceGlobalHotkeyState,
  );
}

/**
 * 订阅热键触发。回调用 ref 存：订阅只建立一次，避免每次渲染换回调导致反复解绑
 * （触发是低频事件，错过一次就是"按键没反应"）。
 */
export function useVoiceHotkeyTrigger(handler: () => void): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  useEffect(
    () =>
      subscribeVoiceHotkeyTrigger((_payload: VoiceGlobalHotkeyTriggeredPayload) =>
        handlerRef.current(),
      ),
    [],
  );
}

/**
 * 主窗聚焦时被启动器热键触发的回调（主进程把启动器全局热键的按下转发给工作区）。
 *
 * 与 `useVoiceHotkeyTrigger` 的区别：它不受「语音全局热键」设置开关或注册状态约束——
 * 触发它的是启动器热键本身。只在按下（down）时回调一次，松开（up）不处理。
 */
export function useLauncherHotkeyTrigger(
  handler: (payload: LauncherHotkeyForwardPayload) => void,
): void {
  const platform = useOptionalPlatform();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const subscribe = platform?.onLauncherHotkeyForwarded;
  useEffect(() => {
    if (!subscribe) return;
    return subscribe((payload) => {
      handlerRef.current(payload);
    });
  }, [subscribe]);
}
