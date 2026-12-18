import { useCallback, useEffect, useState } from "react";
import { logger } from "@/logger.js";

/**
 * 音频输入设备枚举（语音设置与会议设置共用）。
 *
 * 为什么要先 `getUserMedia` 再枚举：Chromium 在**未授权前**会把 `label` 与稳定的
 * `deviceId` 都藏起来；不先取一次授权，蓝牙耳机这类设备要么不出现、要么无法区分。
 * 授权失败也照样枚举（至少能看到系统默认设备），不阻断设置页。
 *
 * 刷新时机：`devicechange`（插拔/连接蓝牙）+ 窗口重新获得焦点（部分蓝牙驱动不发
 * devicechange）+ 手动 `refresh`。设备名称只写进日志，不落盘。
 */
export interface AudioInputDevicesState {
  devices: readonly MediaDeviceInfo[];
  refresh: () => void;
}

export function useAudioInputDevices(): AudioInputDevicesState {
  const [devices, setDevices] = useState<readonly MediaDeviceInfo[]>([]);

  const refresh = useCallback(() => {
    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.enumerateDevices) return;
    void mediaDevices
      .enumerateDevices()
      .then((list) => {
        const inputs = list.filter((device) => device.kind === "audioinput");
        setDevices(inputs);
        logger.info("[voice] 音频输入设备枚举", {
          count: inputs.length,
          labels: inputs.map((device) => device.label || device.deviceId),
        });
      })
      .catch((error: unknown) => {
        logger.warn("[voice] 音频输入设备枚举失败", {
          error: error instanceof Error ? error.message : String(error),
        });
      });
  }, []);

  useEffect(() => {
    let disposed = false;
    let stream: MediaStream | null = null;
    const authorizeThenEnumerate = async (): Promise<void> => {
      try {
        stream = (await navigator.mediaDevices?.getUserMedia({ audio: true })) ?? null;
      } catch (error) {
        logger.warn("[voice] 麦克风授权失败，仅枚举可见设备", {
          error: error instanceof Error ? error.message : String(error),
        });
      }
      if (!disposed) refresh();
      for (const track of stream?.getTracks() ?? []) track.stop();
    };
    void authorizeThenEnumerate();

    const onFocus = (): void => refresh();
    const mediaDevices = navigator.mediaDevices;
    mediaDevices?.addEventListener?.("devicechange", refresh);
    window.addEventListener("focus", onFocus);
    return () => {
      disposed = true;
      mediaDevices?.removeEventListener?.("devicechange", refresh);
      window.removeEventListener("focus", onFocus);
      for (const track of stream?.getTracks() ?? []) track.stop();
    };
  }, [refresh]);

  return { devices, refresh };
}
