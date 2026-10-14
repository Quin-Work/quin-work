/**
 * 全局热键在 main 侧的注册表（PRD-Quin-Work.md FR-14.14 ③）。
 *
 * 三条纪律，对应三个真实故障：
 *
 * 1. **main 不读设置、不判断"该不该注册"**。设置是用户的意图，归 renderer / 服务层；
 *    这里只执行"接到请求就注册 / 注销"。反过来说，注册失败**也不改设置**——
 *    "这组键被别的应用占了"是本机环境事实，不是用户改主意了。
 * 2. **单槽位**：同一时刻最多持有一组全局热键。换键位先放开旧的，否则旧键会一直
 *    留在系统里继续吞按键（界面却已经显示新键）。持有者（ownerWebContents）随注册一起
 *    记录：触发只投递给发起窗口，窗口销毁即释放，不留"按键有效但没人接"的鬼注册。
 * 3. **独立于 Electron**：注册器与投递函数都是注入的，因此"默认关不注册 / 三类结果 /
 *    幂等 / 换键位 / 窗口销毁清理"可以在 node:test 里钉死，不依赖真桌面端。
 */

import {
  VOICE_GLOBAL_HOTKEY_UNREGISTERED,
  resolveVoiceGlobalHotkeyAccelerator,
  type VoiceGlobalHotkeyRegistration,
} from "@quin/shared";

/** Electron `globalShortcut` 里本项目真正用到的面（便于注入假实现）。 */
export interface VoiceGlobalHotkeyRegistry {
  /** 注册成功返回 true；被系统或其它应用占用时返回 false。 */
  register(accelerator: string, onTriggered: () => void): boolean;
  unregister(accelerator: string): void;
  unregisterAll(): void;
}

export interface VoiceGlobalHotkeyControllerOptions {
  registry: VoiceGlobalHotkeyRegistry;
  /** 把触发投递给持有注册的窗口；返回 false 表示那个窗口已经投递不了。 */
  deliverTrigger: (webContentsId: number, accelerator: string) => boolean;
  logger: {
    info: (message: string, meta?: Record<string, unknown>) => void;
    warn: (message: string, meta?: Record<string, unknown>) => void;
  };
}

export interface VoiceGlobalHotkeyController {
  /** 注册 / 注销（`undefined` / 空串 = 注销当前注册）；返回值即"如实回报"。 */
  apply(accelerator: string | undefined, ownerWebContentsId: number): VoiceGlobalHotkeyRegistration;
  /** 当前实际持有状态（查询用；不改变注册）。 */
  current(): VoiceGlobalHotkeyRegistration;
  /** 持有注册的窗口没了：注销并释放。 */
  releaseOwner(ownerWebContentsId: number): void;
  /** 进程退出：放开所有持有的系统级快捷键。 */
  dispose(): void;
}

export function createVoiceGlobalHotkeyController(
  options: VoiceGlobalHotkeyControllerOptions,
): VoiceGlobalHotkeyController {
  const { registry, deliverTrigger, logger } = options;
  let held: { accelerator: string; ownerWebContentsId: number } | null = null;

  function release(): void {
    const current = held;
    held = null;
    if (!current) return;
    try {
      registry.unregister(current.accelerator);
    } catch (error) {
      logger.warn("[voice-hotkey] 注销全局热键失败", { error: String(error) });
    }
  }

  /** 触发回调：只投给持有窗口；投不出去说明窗口没了，顺手释放免得按键被吞却无人响应。 */
  function handleTriggered(): void {
    const current = held;
    if (!current) return;
    if (deliverTrigger(current.ownerWebContentsId, current.accelerator)) return;
    logger.warn("[voice-hotkey] 持有窗口已不可投递，注销全局热键", {
      accelerator: current.accelerator,
      webContentsId: current.ownerWebContentsId,
    });
    release();
  }

  function apply(
    accelerator: string | undefined,
    ownerWebContentsId: number,
  ): VoiceGlobalHotkeyRegistration {
    const resolved = resolveVoiceGlobalHotkeyAccelerator(accelerator);
    if (resolved.kind === "none") {
      release();
      return VOICE_GLOBAL_HOTKEY_UNREGISTERED;
    }
    if (resolved.kind === "invalid") {
      // 无效请求不动现有注册：把用户已经能用的热键拆掉，比拒绝一个坏请求更糟。
      return { status: "invalid", accelerator: typeof accelerator === "string" ? accelerator : "" };
    }

    const target = resolved.accelerator;
    if (held?.accelerator === target) {
      // 幂等：同一组键的重复请求（重开窗口、设置重存）只更新持有者，不碰系统注册。
      held = { accelerator: target, ownerWebContentsId };
      return { status: "registered", accelerator: target };
    }

    release();
    let registered = false;
    try {
      registered = registry.register(target, handleTriggered);
    } catch (error) {
      // Electron 对畸形 accelerator 会抛而不是返回 false；这类终究是"键位不被接受"。
      logger.warn("[voice-hotkey] 注册全局热键抛错", { accelerator: target, error: String(error) });
      return { status: "invalid", accelerator: target };
    }
    if (!registered) {
      logger.info("[voice-hotkey] 全局热键被系统或其它应用占用", { accelerator: target });
      return { status: "unavailable", accelerator: target };
    }
    held = { accelerator: target, ownerWebContentsId };
    logger.info("[voice-hotkey] 全局热键已注册", {
      accelerator: target,
      webContentsId: ownerWebContentsId,
    });
    return { status: "registered", accelerator: target };
  }

  return {
    apply,
    current: () =>
      held
        ? { status: "registered", accelerator: held.accelerator }
        : VOICE_GLOBAL_HOTKEY_UNREGISTERED,
    releaseOwner: (webContentsId: number) => {
      if (held?.ownerWebContentsId !== webContentsId) return;
      release();
    },
    dispose: () => {
      release();
      try {
        registry.unregisterAll();
      } catch (error) {
        logger.warn("[voice-hotkey] 退出清理全局热键失败", { error: String(error) });
      }
    },
  };
}
