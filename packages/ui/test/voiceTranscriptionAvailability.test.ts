import assert from "node:assert/strict";
import test from "node:test";
import {
  findReadyProviderForCapability,
  resolveVoiceRecordingAvailability,
} from "../src/v4/composer/voiceTranscriptionAvailability.js";

function provider(overrides: Record<string, unknown> = {}) {
  return {
    providerId: "p-1",
    enabled: true,
    executable: true,
    effectiveConfig: {
      capabilities: ["text", "stt"],
      api: { baseUrl: "https://api.deepseek.com" },
      access: { type: "api-key", apiKey: "sk-test" },
    },
    ...overrides,
  } as never;
}

test("ASR provider：勾选能力且地址/Key 齐全才算可用", () => {
  assert.equal(
    findReadyProviderForCapability({ providers: [provider()] } as never, "stt")?.providerId,
    "p-1",
  );
  // 没勾 ASR 能力
  assert.equal(
    findReadyProviderForCapability(
      { providers: [provider({ effectiveConfig: { capabilities: ["text"], api: { baseUrl: "x" }, access: { type: "api-key", apiKey: "k" } } })] } as never,
      "stt",
    ),
    null,
  );
  // 缺 API Key
  assert.equal(
    findReadyProviderForCapability(
      { providers: [provider({ effectiveConfig: { capabilities: ["text", "stt"], api: { baseUrl: "x" }, access: { type: "api-key", apiKey: " " } } })] } as never,
      "stt",
    ),
    null,
  );
});

test("录音门禁：本地未开且无 ASR provider 时拦截；本地开启或 provider 就绪时放行", () => {
  assert.equal(
    resolveVoiceRecordingAvailability({ localEnabled: false, providerView: { providers: [] } as never })
      .ready,
    false,
  );
  assert.equal(
    resolveVoiceRecordingAvailability({ localEnabled: true, providerView: { providers: [] } as never })
      .ready,
    true,
  );
  assert.equal(
    resolveVoiceRecordingAvailability({ localEnabled: false, providerView: { providers: [provider()] } as never })
      .ready,
    true,
  );
  // 视图尚未加载时不误拦（交给命令侧报错）。
  assert.equal(
    resolveVoiceRecordingAvailability({ localEnabled: false, providerView: null }).ready,
    true,
  );
});
