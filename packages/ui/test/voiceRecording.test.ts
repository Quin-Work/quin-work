import assert from "node:assert/strict";
import test from "node:test";
import {
  buildVoiceCommandPayload,
  bytesToBase64,
  extensionForRecorderMimeType,
  formatVoiceByteLimitKb,
  isOverVoiceByteLimit,
  pickRecorderMimeType,
  VOICE_MAX_AUDIO_BYTES,
  voiceFailureMessageId,
  voiceFailureReasonFromReasonCode,
} from "../src/v4/composer/voiceRecording.js";
import {
  base64ToBytes,
  encodeMonoPcm16Wav,
} from "../src/v4/composer/voiceWav.js";

/**
 * 语音输入的浏览器侧纯逻辑（PRD-Quin-Work.md FR-14「语音输入」）。
 *
 * MediaRecorder 与 getUserMedia 只有在真机上才能验；能在这里钉住的是**边界与映射**：
 * 带参数的媒体类型要能落到白名单扩展名、字节上限要与协议侧同一个数字、
 * 失败词表两侧要一一对应（服务端的 reasonCode 认不出来时必须落到"转写失败"而不是漏掉）。
 */

test("容器类型映射：带 codecs 参数也要落到白名单扩展名", () => {
  assert.equal(extensionForRecorderMimeType("audio/webm;codecs=opus"), "webm");
  assert.equal(extensionForRecorderMimeType("audio/webm"), "webm");
  assert.equal(extensionForRecorderMimeType("audio/ogg;codecs=opus"), "ogg");
  assert.equal(extensionForRecorderMimeType("audio/mp4"), "m4a");
  assert.equal(extensionForRecorderMimeType("audio/mpeg"), "mp3");
  // 大小写与前后空白不该改变结果
  assert.equal(extensionForRecorderMimeType(" Audio/WEBM; codecs=opus "), "webm");
  // 未知/空类型兜底成 Chromium 的默认容器，而不是空扩展名（空扩展名会被服务端拒）
  assert.equal(extensionForRecorderMimeType(""), "webm");
  assert.equal(extensionForRecorderMimeType("audio/nonsense"), "webm");
});

test("录制格式择优：取第一个被支持的候选", () => {
  assert.equal(
    pickRecorderMimeType(() => true),
    "audio/webm;codecs=opus",
  );
  assert.equal(
    pickRecorderMimeType((candidate) => candidate === "audio/ogg;codecs=opus"),
    "audio/ogg;codecs=opus",
  );
  // 都不支持 → undefined，交给浏览器用默认值
  assert.equal(
    pickRecorderMimeType(() => false),
    undefined,
  );
  // 探测函数抛异常时不能把整个录音流程带崩
  assert.equal(
    pickRecorderMimeType((candidate) => {
      if (candidate !== "audio/webm") throw new Error("unsupported query");
      return true;
    }),
    "audio/webm",
  );
});

test("字节上限与协议侧同一数字，边界是「超过才拒」", () => {
  assert.equal(VOICE_MAX_AUDIO_BYTES, 512 * 1024);
  assert.equal(formatVoiceByteLimitKb(), 512);
  assert.equal(isOverVoiceByteLimit(VOICE_MAX_AUDIO_BYTES), false);
  assert.equal(isOverVoiceByteLimit(VOICE_MAX_AUDIO_BYTES + 1), true);
});

test("base64：分块转换在大缓冲上也能还原原字节", () => {
  const bytes = new Uint8Array(0x4000);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = index % 256;
  }
  const decoded = new Uint8Array(Buffer.from(bytesToBase64(bytes), "base64"));
  assert.deepEqual(Array.from(decoded), Array.from(bytes));
});

test("命令载荷：byteLength 必须等于真实字节数（服务端会拿它对账）", () => {
  const bytes = new TextEncoder().encode("OPUS-DUMMY-BYTES");
  const payload = buildVoiceCommandPayload(bytes, "audio/webm;codecs=opus");
  assert.equal(payload.byteLength, bytes.byteLength);
  assert.equal(payload.extension, "webm");
  assert.deepEqual(new Uint8Array(Buffer.from(payload.audioBase64, "base64")), bytes);
});

test("失败词表：两侧一一对应，认不出的 reasonCode 落到 transcribe_failed", () => {
  assert.equal(voiceFailureMessageId("unsupported"), "chat.composer.voice.error.unsupported");
  assert.equal(
    voiceFailureMessageId("permission_denied"),
    "chat.composer.voice.error.permissionDenied",
  );
  assert.equal(voiceFailureMessageId("no_audio"), "chat.composer.voice.error.noAudio");
  assert.equal(voiceFailureMessageId("too_large"), "chat.composer.voice.error.tooLarge");
  assert.equal(voiceFailureMessageId("invalid_audio"), "chat.composer.voice.error.invalidAudio");
  assert.equal(voiceFailureMessageId("write_failed"), "chat.composer.voice.error.writeFailed");
  assert.equal(
    voiceFailureMessageId("transcribe_failed"),
    "chat.composer.voice.error.transcribeFailed",
  );

  assert.equal(
    voiceFailureReasonFromReasonCode("fault.command.voiceTranscriptionRejected.too_large"),
    "too_large",
  );
  assert.equal(
    voiceFailureReasonFromReasonCode("fault.command.voiceTranscriptionRejected.invalid_audio"),
    "invalid_audio",
  );
  assert.equal(
    voiceFailureReasonFromReasonCode("fault.command.voiceTranscriptionRejected.write_failed"),
    "write_failed",
  );
  // 端口失败与"能力不支持"都该说成转写失败，而不是漏成空文案
  assert.equal(
    voiceFailureReasonFromReasonCode("fault.command.voiceTranscriptionRejected.transcribe_failed"),
    "transcribe_failed",
  );
  assert.equal(
    voiceFailureReasonFromReasonCode("fault.command.capabilityUnsupported"),
    "transcribe_failed",
  );
  assert.equal(voiceFailureReasonFromReasonCode(""), "transcribe_failed");
});

test("DeepSeek WAV 适配：16 kHz 单声道 16-bit PCM 头与采样值", () => {
  const samples = new Float32Array([0, 0.5, -0.5, 1, -1]);
  const wav = encodeMonoPcm16Wav(samples, 16_000);
  assert.equal(wav.byteLength, 44 + samples.length * 2);
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const ascii = (offset: number, length: number) =>
    String.fromCharCode(...wav.subarray(offset, offset + length));
  assert.equal(ascii(0, 4), "RIFF");
  assert.equal(view.getUint32(4, true), 36 + samples.length * 2);
  assert.equal(ascii(8, 4), "WAVE");
  assert.equal(ascii(12, 4), "fmt ");
  assert.equal(view.getUint16(20, true), 1, "PCM 格式");
  assert.equal(view.getUint16(22, true), 1, "单声道");
  assert.equal(view.getUint32(24, true), 16_000);
  assert.equal(view.getUint32(28, true), 32_000);
  assert.equal(view.getUint16(32, true), 2);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(ascii(36, 4), "data");
  assert.equal(view.getUint32(40, true), samples.length * 2);
  assert.equal(view.getInt16(44, true), 0);
  assert.equal(view.getInt16(46, true), 16384);
  assert.equal(view.getInt16(48, true), -16384);
  assert.equal(view.getInt16(50, true), 32767);
  assert.equal(view.getInt16(52, true), -32768);
});

test("DeepSeek WAV 适配：base64 还原字节与 encode 结果一致", () => {
  assert.deepEqual(Array.from(base64ToBytes("AQIDBA==")), [1, 2, 3, 4]);
});
