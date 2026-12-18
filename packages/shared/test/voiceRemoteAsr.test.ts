import assert from "node:assert/strict";
import test from "node:test";
import {
  isDeepSeekAsrSupportedExtension,
  resolveVoiceRemoteAsrEndpoint,
  resolveVoiceRemoteAsrPreset,
  resolveVoiceRemoteAsrProtocol,
  resolveVoiceRemoteAsrSettingsProtocol,
  resolveVoiceRemoteAsrTimeout,
} from "../src/voice-remote-asr.js";

/**
 * 远程 ASR 的端点解析（与 huiyi 的 `ResolveEndpoint` 同口径）：
 * 用户可能填源站、带版本或完整端点，三种写法必须落到同一个请求地址。
 */

test("OpenAI 兼容：源站 / …/v1 / 完整端点三种写法归一", () => {
  assert.equal(
    resolveVoiceRemoteAsrEndpoint("https://api.openai.com"),
    "https://api.openai.com/v1/audio/transcriptions",
  );
  assert.equal(
    resolveVoiceRemoteAsrEndpoint("https://api.openai.com/v1/"),
    "https://api.openai.com/v1/audio/transcriptions",
  );
  assert.equal(
    resolveVoiceRemoteAsrEndpoint("https://api.openai.com/v1/audio/transcriptions"),
    "https://api.openai.com/v1/audio/transcriptions",
  );
});

test("DeepSeek：落到 /v1/tools/asr", () => {
  assert.equal(
    resolveVoiceRemoteAsrEndpoint("https://api.deepseek.com", "deepseek"),
    "https://api.deepseek.com/v1/tools/asr",
  );
  assert.equal(
    resolveVoiceRemoteAsrEndpoint("https://api.deepseek.com/v1", "deepseek"),
    "https://api.deepseek.com/v1/tools/asr",
  );
  assert.equal(
    resolveVoiceRemoteAsrEndpoint("https://api.deepseek.com/v1/tools/asr", "deepseek"),
    "https://api.deepseek.com/v1/tools/asr",
  );
});

test("空地址返回空串（调用方据此提示「请填写接口地址」）", () => {
  assert.equal(resolveVoiceRemoteAsrEndpoint("   "), "");
});

test("协议认不出回落 OpenAI 兼容；超时夹到 5–60 秒", () => {
  assert.equal(resolveVoiceRemoteAsrProtocol("huge"), "openai");
  assert.equal(resolveVoiceRemoteAsrProtocol("deepseek"), "deepseek");
  assert.equal(resolveVoiceRemoteAsrTimeout(1), 5);
  assert.equal(resolveVoiceRemoteAsrTimeout(999), 60);
  assert.equal(resolveVoiceRemoteAsrTimeout("15"), 15);
});

test("远程服务商预设：默认 DeepSeek ASR，协议/地址/模型随服务商联动", () => {
  assert.equal(resolveVoiceRemoteAsrPreset(undefined).id, "deepseek");
  assert.equal(resolveVoiceRemoteAsrPreset("huge").id, "deepseek");
  const deepseek = resolveVoiceRemoteAsrPreset("deepseek");
  assert.equal(deepseek.protocol, "deepseek");
  assert.equal(deepseek.baseUrl, "https://api.deepseek.com");

  const groq = resolveVoiceRemoteAsrPreset("groq");
  assert.equal(groq.protocol, "openai");
  assert.equal(groq.baseUrl, "https://api.groq.com/openai/v1");
  assert.equal(groq.model, "whisper-large-v3-turbo");

  const custom = resolveVoiceRemoteAsrPreset("custom");
  assert.equal(custom.requiresKey, false);
  assert.equal(custom.baseUrl, "http://127.0.0.1:8000/v1");
});

test("生效协议：显式 protocol 优先，providerId=deepseek 缺省跟随预设，其余回落 OpenAI", () => {
  assert.equal(resolveVoiceRemoteAsrSettingsProtocol(undefined), "openai");
  assert.equal(
    resolveVoiceRemoteAsrSettingsProtocol({ providerId: "deepseek", baseUrl: "https://api.deepseek.com" }),
    "deepseek",
  );
  assert.equal(
    resolveVoiceRemoteAsrSettingsProtocol({ providerId: "groq", baseUrl: "https://api.groq.com/openai/v1" }),
    "openai",
  );
  assert.equal(
    resolveVoiceRemoteAsrSettingsProtocol({
      providerId: "deepseek",
      protocol: "openai",
      baseUrl: "https://api.deepseek.com",
    }),
    "openai",
  );
  // 旧配置只存了 DeepSeek 官方地址：按 DeepSeek 协议处理。
  assert.equal(
    resolveVoiceRemoteAsrSettingsProtocol({ baseUrl: "https://api.deepseek.com" }),
    "deepseek",
  );
});

test("DeepSeek ASR 扩展名：只认 WAV / Ogg Opus（大小写不敏感）", () => {
  for (const extension of ["wav", "ogg", "opus", "oga", "WAV", "Ogg"]) {
    assert.equal(isDeepSeekAsrSupportedExtension(extension), true, extension);
  }
  for (const extension of ["webm", "mp3", "m4a", "mp4", "flac"]) {
    assert.equal(isDeepSeekAsrSupportedExtension(extension), false, extension);
  }
});
