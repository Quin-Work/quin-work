import type { AppSettings } from "@quin/shared";
import { useProviderSettingsView } from "@/hooks/useProviderSettingsView.js";
import {
  findReadyProviderForCapability,
  resolveVoiceRecordingAvailability,
} from "@/v4/composer/voiceTranscriptionAvailability.js";

/**
 * 会议助手的转写就绪来源：
 * - 本地转写开启：看本地引擎是否就绪（由调用方查询 voiceEngineStatus）；
 * - 本地转写关闭：看有没有可用的「语音识别（ASR）」能力 provider（模型设置里勾选）。
 * 同时给出录音门禁结果（两者都没配置时不允许开始录制）。
 */
export function useMeetingTranscriptionReadiness(settings: AppSettings | null) {
  const localTranscriptionEnabled = settings?.voice?.localTranscription?.enabled === true;
  const providerSettingsRead = useProviderSettingsView();
  const providerView =
    providerSettingsRead.state.status === "ready" ? providerSettingsRead.state.view : null;
  const remoteAsrReady = findReadyProviderForCapability(providerView, "stt") !== null;
  const recordingAvailability = resolveVoiceRecordingAvailability({
    localEnabled: localTranscriptionEnabled,
    providerView,
  });
  return {
    localTranscriptionEnabled,
    providerView,
    remoteAsrReady,
    recordingReady: recordingAvailability.ready,
  };
}
