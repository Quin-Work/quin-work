// 麦克风录音 → `transcribeVoice` 命令 → 文字（PRD-Quin-Work.md FR-14「语音输入」）。
//
// 这一层是**浏览器侧的状态机**，刻意不碰界面渲染：录音只有三个状态
// （idle / recording / transcribing），每个状态都有明确的"谁能进、谁能出"，
// 音轨与 MediaRecorder 都必须在卸载、取消、失败三条路径上被停掉——
// 没停掉的麦克风会让系统托盘一直亮着录音图标，这是用户第一时间会发现的缺陷。
//
// 真正的网络与转写在 CLI 侧（见 `apps/quin-cli/.../app/voice-transcription.ts`）：
// 这里只负责"录到字节、如实报错、把文字交回来"。

import { useCallback, useEffect, useRef, useState } from "react";
import type { CommandAck } from "@quin/shared/quin-protocol-v4";
import { logger } from "@/logger.js";
import {
  buildVoiceCommandPayload,
  isOverVoiceByteLimit,
  pickRecorderMimeType,
  VOICE_MAX_RECORDING_SECONDS,
  voiceFailureReasonFromReasonCode,
  type VoiceCommandPayload,
  type VoiceRecordingFailureReason,
} from "./voiceRecording.js";

export type VoiceInputStatus = "idle" | "recording" | "transcribing";

export interface VoiceInputFailure {
  reason: VoiceRecordingFailureReason;
  /** 服务端回的那句人话（可能比 i18n 文案更具体，例如「没有可用于语音转写的 provider」）。 */
  message?: string;
}

export interface VoiceTranscriptionInput extends VoiceCommandPayload {
  byteLength: number;
  extension: string;
}

export interface UseVoiceTranscriptionOptions {
  /** 转写请求（由宿主注入 dispatchCommand）。返回 ACK；只有 `result.type === "transcribeVoice"` 才算成功。 */
  transcribe: (payload: VoiceTranscriptionInput) => Promise<CommandAck>;
  /** 识别成功后拿到文字（调用方决定放进输入框还是别的去处）。 */
  onTranscribed: (text: string) => void;
}

export interface UseVoiceTranscriptionResult {
  status: VoiceInputStatus;
  /** 录音已进行的毫秒数（录制中每 250ms 更新一次）。 */
  elapsedMs: number;
  failure: VoiceInputFailure | null;
  start: () => void;
  stop: () => void;
  cancel: () => void;
  clearFailure: () => void;
}

interface ActiveRecording {
  recorder: MediaRecorder;
  stream: MediaStream;
  chunks: Blob[];
  bytes: number;
  mimeType: string;
}

export function useVoiceTranscription(
  options: UseVoiceTranscriptionOptions,
): UseVoiceTranscriptionResult {
  const [status, setStatus] = useState<VoiceInputStatus>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [failure, setFailure] = useState<VoiceInputFailure | null>(null);
  const activeRef = useRef<ActiveRecording | null>(null);
  const startedAtRef = useRef(0);
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  });

  const fail = useCallback((next: VoiceInputFailure) => {
    setFailure(next);
    setStatus("idle");
    setElapsedMs(0);
  }, []);

  /** 让录制器进入收尾流程（onstop → finish）。只负责停，不负责判定结果。 */
  const requestStop = useCallback(() => {
    const active = activeRef.current;
    if (!active || active.recorder.state === "inactive") return;
    try {
      active.recorder.stop();
    } catch (error) {
      logger.warn("[voice-input] 停止录制器失败", error);
    }
  }, []);

  const releaseActive = useCallback(() => {
    const active = activeRef.current;
    activeRef.current = null;
    if (!active) return;
    // 先停轨再停录制器：反过来的话 ondataavailable 可能还在往已释放的缓冲写。
    for (const track of active.stream.getTracks()) {
      track.stop();
    }
    if (active.recorder.state !== "inactive") {
      try {
        active.recorder.stop();
      } catch (error) {
        logger.warn("[voice-input] 释放录制器失败", error);
      }
    }
  }, []);

  // 卸载兜底：组件没了还握着麦克风是最糟的一种泄漏。
  useEffect(() => releaseActive, [releaseActive]);

  useEffect(() => {
    if (status !== "recording") return;
    const timer = setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= VOICE_MAX_RECORDING_SECONDS * 1000) {
        // 用户忘了停：到点自动收尾，而不是让录音无限增长到撞字节上限再报错。
        requestStop();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [requestStop, status]);

  const finish = useCallback(
    async (active: ActiveRecording) => {
      for (const track of active.stream.getTracks()) {
        track.stop();
      }
      if (active.bytes === 0) {
        fail({ reason: "no_audio" });
        return;
      }
      if (isOverVoiceByteLimit(active.bytes)) {
        fail({ reason: "too_large" });
        return;
      }
      setStatus("transcribing");
      try {
        const blob = new Blob(active.chunks, active.mimeType ? { type: active.mimeType } : {});
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const payload = buildVoiceCommandPayload(bytes, active.mimeType);
        const ack = await optionsRef.current.transcribe(payload);
        const result = ack.result;
        if (result?.type === "transcribeVoice" && result.text.trim().length > 0) {
          optionsRef.current.onTranscribed(result.text);
          setFailure(null);
          setStatus("idle");
          setElapsedMs(0);
          return;
        }
        fail({
          message: ack.message,
          reason: voiceFailureReasonFromReasonCode(ack.reasonCode ?? ""),
        });
      } catch (error) {
        logger.warn("[voice-input] 转写请求失败", error);
        fail({ reason: "transcribe_failed" });
      }
    },
    [fail],
  );

  const start = useCallback(() => {
    if (activeRef.current || status !== "idle") return;
    setFailure(null);
    void (async () => {
      const mediaDevices = navigator.mediaDevices;
      if (!mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        fail({ reason: "unsupported" });
        return;
      }
            // 先枚举音频输入设备：没有设备时给"未找到"而非"权限拒绝"，两种问题修法不同。
      try {
        const devices = await mediaDevices.enumerateDevices();
        const hasInput = devices.some((d) => d.kind === "audioinput");
        if (!hasInput) {
          fail({ reason: "no_device" });
          return;
        }
      } catch {
        // 枚举失败（如权限未授予时 label 为空但列表非空）不算没设备，继续 getUserMedia。
      }
let stream: MediaStream;
      try {
        stream = await mediaDevices.getUserMedia({ audio: true });
      } catch (error) {
fail({ reason: "permission_denied" });
        return;
      }
      const mimeType = pickRecorderMimeType((candidate) =>
        MediaRecorder.isTypeSupported(candidate),
      );
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      } catch (error) {
        logger.warn("[voice-input] 创建录制器失败", error);
        for (const track of stream.getTracks()) track.stop();
        fail({ reason: "unsupported" });
        return;
      }
      const active: ActiveRecording = {
        bytes: 0,
        chunks: [],
        mimeType: recorder.mimeType || mimeType || "",
        recorder,
        stream,
      };
      activeRef.current = active;
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      recorder.ondataavailable = (event) => {
        if (event.data.size === 0) return;
        active.chunks.push(event.data);
        active.bytes += event.data.size;
        if (isOverVoiceByteLimit(active.bytes)) {
          // 超上限立刻收尾：再录下去只会得到一个必然被拒的包。
          requestStop();
        }
      };
      recorder.onerror = () => {
        if (activeRef.current === active) {
          activeRef.current = null;
        }
        for (const track of active.stream.getTracks()) track.stop();
        fail({ reason: "unsupported" });
      };
      recorder.onstop = () => {
        if (activeRef.current === active) {
          activeRef.current = null;
        }
        void finish(active);
      };
      try {
        recorder.start();
      } catch (error) {
        logger.warn("[voice-input] 启动录制失败", error);
        activeRef.current = null;
        for (const track of stream.getTracks()) track.stop();
        fail({ reason: "unsupported" });
        return;
      }
      setStatus("recording");
    })();
  }, [fail, finish, requestStop, status]);

  const stop = useCallback(() => {
    requestStop();
  }, [requestStop]);

  const cancel = useCallback(() => {
    const active = activeRef.current;
    if (active) {
      // 取消要把回调摘掉，否则收尾路径仍会去转写这段被丢弃的录音。
      active.recorder.onstop = null;
      active.recorder.ondataavailable = null;
    }
    releaseActive();
    setStatus("idle");
    setElapsedMs(0);
  }, [releaseActive]);

  const clearFailure = useCallback(() => setFailure(null), []);

  return { cancel, clearFailure, elapsedMs, failure, start, status, stop };
}

/** 录音时长的人类可读形式（mm:ss）。 */
export function formatVoiceElapsed(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
