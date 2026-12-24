import { app, BrowserWindow, Notification } from "electron";
import { normalizeMeetingSettings, PlatformChannels, type MeetingSettings } from "@quin/shared";
import { MeetingDetector } from "./meeting/meetingDetection.js";
import { logger } from "./logger.js";

/**
 * 会议应用检测轮询（P2）：每 15 秒问一次「有没有会议应用在占用麦克风」，
 * 命中白名单且不在冷却期时向所有窗口广播 `MeetingDetected`。
 *
 * **只提示，不采集**：renderer 的 toast 由用户点「开始记录」才创建会话。
 * 正在录制（含暂停）时不提示——用户已经在自己记录这场会议了。
 */
export interface MeetingDetectionLoopOptions {
  readSettings: () => Promise<MeetingSettings>;
  isRecording: () => boolean;
  intervalMs?: number;
}

export function startMeetingDetectionLoop(options: MeetingDetectionLoopOptions): () => void {
  const detector = new MeetingDetector({ readSettings: options.readSettings });
  const lastDetectedAt = new Map<string, number>();
  const timer = setInterval(() => {
    if (options.isRecording()) return;
    void (async () => {
      const hit = await detector.detect().catch(() => null);
      if (!hit) return;
      logger.info("[meeting] 检测到会议应用", { appName: hit.appName, signal: hit.signal });
      const settings = normalizeMeetingSettings(await options.readSettings().catch(() => undefined));
      const now = Date.now();
      const last = lastDetectedAt.get(hit.appName) ?? 0;
      if (now - last < settings.detectCooldownMinutes * 60_000) {
        logger.info("[meeting] 检测提示在冷却期内", { appName: hit.appName });
        return;
      }
      lastDetectedAt.set(hit.appName, now);
      // 广播载荷：带上窗口标题（仅窗口标题命中时有值），renderer 用它做会议默认标题。
      const payload = {
        appName: hit.appName,
        ...(hit.windowTitle ? { windowTitle: hit.windowTitle } : {}),
      };
      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) {
          win.webContents.send(PlatformChannels.MeetingDetected, payload);
        }
      }
      // 系统级通知：飞书会议通常全屏/置顶，应用内 toast 被挡住时用户根本看不到提示。
      // 点通知会激活 Quin Work 并再次广播一次，让应用内 toast 带出「开始收听」按钮。
      if (Notification.isSupported()) {
        const zh = app.getLocale().toLowerCase().startsWith("zh");
        const notification = new Notification({
          title: "Quin Work",
          body: zh
            ? `检测到「${hit.appName}」正在使用麦克风，点击打开并开始收听`
            : `${hit.appName} is using the microphone — click to open and start listening`,
        });
        notification.on("click", () => {
          const win = BrowserWindow.getAllWindows().find((item) => !item.isDestroyed());
          if (!win) return;
          if (win.isMinimized()) win.restore();
          win.show();
          win.focus();
          win.webContents.send(PlatformChannels.MeetingDetected, payload);
        });
        notification.show();
      }
    })();
  }, options.intervalMs ?? 15_000);
  timer.unref?.();
  return () => clearInterval(timer);
}
