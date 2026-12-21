/**
 * 桌面全局热键统一仲裁（纯 TypeScript，不依赖 Electron）。
 *
 * 现有 `VoiceGlobalHotkeyController` 约束「全进程同一时刻只能持有一个热键」；
 * 引入启动器热键、独立截图热键、录屏热键后，若各自直接调 `globalShortcut.register`，
 * 后注册者会被静默顶掉或互相抢键。这里把「谁持有哪个键」集中在一个注册表里：
 * - 同一个 accelerator 只允许一个 owner 持有，冲突明确返回 conflict；
 * - 后端注册失败（系统占用/不支持的 accelerator）返回 unavailable；
 * - owner 释放时只回收该 owner 自己的键，不误伤其他窗口。
 */
/** 热键后端异步失败原因的细分（helper 退出、权限缺失等发生在 register 返回之后）。 */
export type HotkeyStatusUnavailableReason = "accessibility" | "unavailable";

/** 热键后端的真实运行状态：注册成功 / 异步失败（如 macOS 辅助功能未授权）。 */
export type HotkeyBackendStatus =
  | { state: "registered" }
  | { state: "unavailable"; reason: HotkeyStatusUnavailableReason };

export interface HotkeyHandlers {
  down?: () => void;
  up?: () => void;
  trigger?: () => void;
  /** 后端在注册返回之后发现的真实状态变化（如 helper 报告未授权、授权后自动恢复）。 */
  onStatusChange?: (status: HotkeyBackendStatus) => void;
}

export interface HotkeyBackend {
  /** 返回是否注册成功（Electron globalShortcut.register 返回 boolean）。 */
  register(accelerator: string, handlers: HotkeyHandlers): boolean;
  unregister(accelerator: string): void;
}

export type HotkeyRegisterFailureReason = "invalid" | "conflict" | "unavailable";
export type HotkeyRegisterResult =
  | { ok: true; accelerator: string }
  | { ok: false; reason: HotkeyRegisterFailureReason; accelerator: string };

export interface HotkeyRegistrationView {
  ownerId: string;
  accelerator: string;
}

interface Entry {
  ownerId: string;
  accelerator: string;
  handlers: HotkeyHandlers;
}

function normalizeKey(accelerator: string): string {
  return accelerator.trim().toLowerCase();
}

export class GlobalHotkeyArbitrator {
  private readonly entries = new Map<string, Entry>();

  constructor(private readonly backend: HotkeyBackend) {}

  register(ownerId: string, accelerator: string, handlers: HotkeyHandlers): HotkeyRegisterResult {
    const trimmed = typeof accelerator === "string" ? accelerator.trim() : "";
    if (trimmed.length === 0) {
      return { ok: false, reason: "invalid", accelerator: trimmed };
    }
    const key = normalizeKey(trimmed);
    const existing = this.entries.get(key);
    if (existing && existing.ownerId !== ownerId) {
      return { ok: false, reason: "conflict", accelerator: trimmed };
    }
    if (existing) {
      // 同一 owner 重复注册同一个键：先注销旧的后端句柄再重新注册，保持幂等。
      this.backend.unregister(existing.accelerator);
      this.entries.delete(key);
    }
    const registered = this.backend.register(trimmed, handlers);
    if (!registered) {
      return { ok: false, reason: "unavailable", accelerator: trimmed };
    }
    this.entries.set(key, { ownerId, accelerator: trimmed, handlers });
    return { ok: true, accelerator: trimmed };
  }

  unregister(ownerId: string, accelerator: string): boolean {
    const key = normalizeKey(accelerator);
    const entry = this.entries.get(key);
    if (!entry || entry.ownerId !== ownerId) return false;
    this.entries.delete(key);
    this.backend.unregister(entry.accelerator);
    return true;
  }

  /** 窗口关闭/崩溃时释放该 owner 的全部注册，避免「按键被吞但没人接」。 */
  releaseOwner(ownerId: string): void {
    for (const [key, entry] of this.entries.entries()) {
      if (entry.ownerId !== ownerId) continue;
      this.entries.delete(key);
      this.backend.unregister(entry.accelerator);
    }
  }

  dispose(): void {
    for (const entry of this.entries.values()) {
      this.backend.unregister(entry.accelerator);
    }
    this.entries.clear();
  }

  /** 当前已注册热键（供设置/诊断使用）。 */
  list(): HotkeyRegistrationView[] {
    return [...this.entries.values()].map(({ ownerId, accelerator }) => ({ ownerId, accelerator }));
  }

  /** 该 owner 是否持有某键。 */
  owns(ownerId: string, accelerator: string): boolean {
    const entry = this.entries.get(normalizeKey(accelerator));
    return entry?.ownerId === ownerId;
  }
}
