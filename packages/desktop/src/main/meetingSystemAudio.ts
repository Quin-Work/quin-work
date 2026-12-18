import { BrowserWindow, desktopCapturer, type Session } from "electron";
import { logger } from "./logger.js";

/**
 * 系统回放采集的 Electron 集成（会议助手）。
 *
 * 只在会议采集期间安装（结束后立刻摘掉），避免改变主窗口其他 getDisplayMedia
 * 调用（截图）的默认源选择行为；无音频请求时按第一块屏幕满足 video 轨
 * （会议页会立即停掉视频轨，只保留音频）。
 *
 * Windows 原生支持 loopback；macOS 14.2+ 支持系统音频（需屏幕录制权限）；
 * Linux 取决于 PipeWire 配置，失败时 renderer 会降级为仅麦克风并明示。
 */
let armed = false;
let armedSession: Session | null = null;

/** 会议系统回放是否处于 armed（权限判定据此只在会议期间放行屏幕捕获）。 */
export function isMeetingSystemAudioArmed(): boolean {
  return armed;
}

export function armMeetingSystemAudio(win: BrowserWindow): void {
  armed = true;
  const target = win.webContents;
  // 用窗口自己的 session（而不是 defaultSession）：自绘窗口若换了 partition，
  // handler 装在 defaultSession 上永远命不中，getDisplayMedia 会直接 Permission denied。
  const targetSession = target.session;
  armedSession = targetSession;
  logger.info("[meeting] 系统回放 handler 已安装");
  targetSession.setDisplayMediaRequestHandler(
    (request, callback) => {
      const frame = request.frame;
      const mainFrame = target.mainFrame;
      // 不同 WebFrameMain 包装对象不能按引用比较；用 (processId, routingId) 判同一帧。
      const sameFrame =
        frame !== null &&
        mainFrame !== null &&
        frame.processId === mainFrame.processId &&
        frame.routingId === mainFrame.routingId;
      if (target.isDestroyed() || !sameFrame) {
        logger.warn("[meeting] 系统回放请求被拒：不是目标窗口的主 frame", {
          destroyed: target.isDestroyed(),
          frameProcessId: frame?.processId ?? null,
          mainProcessId: mainFrame?.processId ?? null,
          frameRoutingId: frame?.routingId ?? null,
          mainRoutingId: mainFrame?.routingId ?? null,
        });
        callback({});
        return;
      }
      void desktopCapturer
        .getSources({ types: ["screen"], thumbnailSize: { width: 0, height: 0 } })
        .then((sources) => {
          const source = sources[0];
          logger.info("[meeting] 系统回放源", { sourceCount: sources.length, audioRequested: request.audioRequested });
          if (!source) {
            callback({});
            return;
          }
          callback(
            request.audioRequested ? { video: source, audio: "loopback" } : { video: source },
          );
        })
        .catch((error: unknown) => {
          logger.warn("[meeting] desktopCapturer 取源失败", {
            error: error instanceof Error ? error.message : String(error),
          });
          callback({});
        });
    },
    // 系统选择器会打断采集（需要用户点确认），会议页直接要整屏 loopback。
    { useSystemPicker: false },
  );
}

export function disarmMeetingSystemAudio(): void {
  armed = false;
  armedSession?.setDisplayMediaRequestHandler(null);
  armedSession = null;
}
