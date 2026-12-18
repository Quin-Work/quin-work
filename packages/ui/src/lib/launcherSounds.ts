/**
 * Quin Work 启动器 / 截图 / 录屏的原创合成提示音（scripts/generate-launcher-sounds.mjs 生成）。
 *
 * 播放失败只吞掉异常，不打断主流程；同一音效复用 Audio 实例并先归零，
 * 避免连续触发时停留在上次播放结束态而静默。
 */
import taskCompleteUrl from "@/assets/sounds/task-complete.wav";
import copySuccessUrl from "@/assets/sounds/copy-success.wav";
import screenshotShutterUrl from "@/assets/sounds/screenshot-shutter.wav";
import launcherSummonUrl from "@/assets/sounds/launcher-summon.wav";
import dictationStartUrl from "@/assets/sounds/dictation-start.wav";
import dictationStopUrl from "@/assets/sounds/dictation-stop.wav";
import recordingStartUrl from "@/assets/sounds/recording-start.wav";
import recordingStopUrl from "@/assets/sounds/recording-stop.wav";

export type LauncherSound =
  | "task-complete"
  | "copy-success"
  | "screenshot-shutter"
  | "launcher-summon"
  | "dictation-start"
  | "dictation-stop"
  | "recording-start"
  | "recording-stop";

const SOUND_URLS: Record<LauncherSound, string> = {
  "task-complete": taskCompleteUrl,
  "copy-success": copySuccessUrl,
  "screenshot-shutter": screenshotShutterUrl,
  "launcher-summon": launcherSummonUrl,
  "dictation-start": dictationStartUrl,
  "dictation-stop": dictationStopUrl,
  "recording-start": recordingStartUrl,
  "recording-stop": recordingStopUrl,
};

const audioCache = new Map<LauncherSound, HTMLAudioElement>();

function getAudio(name: LauncherSound): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  let audio = audioCache.get(name);
  if (!audio) {
    audio = new Audio(SOUND_URLS[name]);
    audio.preload = "auto";
    audioCache.set(name, audio);
  }
  return audio;
}

export function playLauncherSound(name: LauncherSound, enabled = true): void {
  if (!enabled) return;
  const audio = getAudio(name);
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
    const playing = audio.play();
    if (playing && typeof playing.catch === "function") {
      void playing.catch(() => undefined);
    }
  } catch {
    // 音效属于增强体验，播放失败不影响主流程。
  }
}
