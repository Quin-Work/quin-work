/**
 * Web 远程控制会话状态跟踪（对齐参考产品的手机远控体验）。
 *
 * 桌面「停止」后官方不杀死 relay，而是让手机端页面继续可访问并展示「桌面端已离线」。
 * 这里的 store 承担同一角色：统计当前已连接的手机 WS 客户端、记录主机设备标识，
 * 并支持从 active 切换到 offline（服务继续存活，只拒绝新的远控连接）。
 */
import { arch, platform } from "node:os";

export type RemoteControlMode = "active" | "offline";

export interface RemoteControlSnapshot {
  mode: RemoteControlMode;
  /** 当前已连接的手机端 WS 客户端数（/ws，web-remote-replayable）。 */
  connectedClients: number;
  /** 最近一次手机连接时间（epoch ms）；从未连接过为 null。 */
  lastConnectedAt: number | null;
  /** 桌面主机设备标识（如 "Windows x86_64"），桌面端「手机已连接」徽章展示用。 */
  device: string;
  /** 进入 offline 时的原因说明，手机端离线页「Relay 返回」区域展示。 */
  message: string | null;
}

function resolveDeviceLabel(): string {
  const osPlatform = platform();
  const platformLabel =
    osPlatform === "win32" ? "Windows" : osPlatform === "darwin" ? "macOS" : "Linux";
  // 对齐官方徽章格式（如 "Linux x86_64"）：系统名 + x86_64/arm64 风格架构名。
  const osArch = arch();
  const archLabel = osArch === "x64" ? "x86_64" : osArch === "arm64" ? "arm64" : osArch;
  return `${platformLabel} ${archLabel}`;
}

export class RemoteControlStatusStore {
  private mode: RemoteControlMode = "active";
  private connectedClients = 0;
  private lastConnectedAt: number | null = null;
  private offlineMessage: string | null = null;
  private readonly device = resolveDeviceLabel();

  registerClient(): void {
    this.connectedClients += 1;
    this.lastConnectedAt = Date.now();
  }

  unregisterClient(): void {
    this.connectedClients = Math.max(0, this.connectedClients - 1);
  }

  /** 桌面端主动关闭远控：切换为 offline，服务继续存活以托管手机端离线页。 */
  goOffline(message: string): void {
    this.mode = "offline";
    this.offlineMessage = message;
  }

  isActive(): boolean {
    return this.mode === "active";
  }

  snapshot(): RemoteControlSnapshot {
    return {
      mode: this.mode,
      connectedClients: this.connectedClients,
      lastConnectedAt: this.lastConnectedAt,
      device: this.device,
      message: this.offlineMessage,
    };
  }
}
