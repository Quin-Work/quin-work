/**
 * 本地转写的音频预处理：把录音解码成 16 kHz 单声道 Float32。
 *
 * sherpa-onnx 的 SenseVoice 只接受 16 kHz float32；而 MediaRecorder 录出来的是
 * webm/opus（通常 48 kHz、可能立体声），所以必须先解码再重采样。解码走
 * `OfflineAudioContext`——不占用音频设备，也没有自动播放限制。
 */

/** 本地引擎要求的采样率（与 `engineManager.transcribe` 的入参一致）。 */
export const LOCAL_TRANSCRIPTION_SAMPLE_RATE = 16_000;

/**
 * 线性插值重采样到 16 kHz（解码器已按上下文采样率输出时是兜底路径）。
 *
 * 语音识别的特征提取对这点插值误差不敏感，而引入重采样库只为一次短句解码不划算。
 */
export function resampleToLocalRate(samples: Float32Array, inputRate: number): Float32Array {
  if (!(inputRate > 0) || inputRate === LOCAL_TRANSCRIPTION_SAMPLE_RATE) return samples;
  const ratio = inputRate / LOCAL_TRANSCRIPTION_SAMPLE_RATE;
  const length = Math.max(1, Math.floor(samples.length / ratio));
  const output = new Float32Array(length);
  const lastIndex = samples.length - 1;
  for (let index = 0; index < length; index += 1) {
    const position = index * ratio;
    const left = Math.floor(position);
    const right = Math.min(left + 1, lastIndex);
    const fraction = position - left;
    output[index] = (samples[left] ?? 0) * (1 - fraction) + (samples[right] ?? 0) * fraction;
  }
  return output;
}

/** 录音 Blob → 16 kHz 单声道 float32（多声道只取第一路，麦克风录音通常本就是单声道）。 */
export async function decodeRecordingToLocalSamples(blob: Blob): Promise<Float32Array> {
  const bytes = await blob.arrayBuffer();
  const context = new OfflineAudioContext(1, 1, LOCAL_TRANSCRIPTION_SAMPLE_RATE);
  const decoded = await context.decodeAudioData(bytes);
  return resampleToLocalRate(decoded.getChannelData(0), decoded.sampleRate);
}

/**
 * 本地识别结果是否包含实际语音内容。
 *
 * SenseVoice 对静音/环境噪声常输出 `.`、`。` 之类的孤立标点；把它当成功会往输入框里
 * 插入一个点，用户完全看不出发生了什么。没有字母/数字就视为「没识别到」，走回退与提示。
 */
export function hasRecognizableText(text: string): boolean {
  return /[\p{L}\p{N}]/u.test(text);
}
