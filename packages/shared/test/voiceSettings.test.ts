import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeVoiceSettings,
  resolveVoiceAutoSendMode,
  resolveVoiceAutoSendUndoSeconds,
  VOICE_AUTO_SEND_MODE_DEFAULT,
  VOICE_AUTO_SEND_MODES,
  VOICE_AUTO_SEND_UNDO_SECONDS_DEFAULT,
  VOICE_AUTO_SEND_UNDO_SECONDS_MAX,
  VOICE_AUTO_SEND_UNDO_SECONDS_MIN,
  VOICE_STT_LANGUAGE_OPTIONS,
  voiceSynthesisOverrides,
  voiceTranscriptionOverrides,
  type VoiceAutoSendMode,
  type VoiceSettings,
} from "../src/voice-settings.js";

/**
 * 语音设置（PRD-Quin-Work.md FR-14「语音输入」/「语音设置」）。
 *
 * 这一层唯一的职责是**把界面上的两个可选项翻译成命令载荷里的那两个可选字段**，
 * 所以断言集中在三条边界上：
 * 1. 空串/纯空白算"没配"（不能把空串发进协议——`language`/`providerId` 都是非空串 schema）；
 * 2. 两项都没配时不产生任何字段（缺省 = 自动，不是"显式空"）；
 * 3. 语言候选不与命令契约打架（全部落在 2..16 的 ISO-639-1 形状里）。
 */

test("空串与纯空白视为没配，两项都空时整体为 undefined", () => {
  assert.equal(normalizeVoiceSettings(undefined), undefined);
  assert.equal(normalizeVoiceSettings({}), undefined);
  assert.equal(normalizeVoiceSettings({ sttLanguage: "   ", sttProviderId: "" }), undefined);
  assert.deepEqual(normalizeVoiceSettings({ sttLanguage: " zh ", sttProviderId: " openai " }), {
    sttLanguage: "zh",
    sttProviderId: "openai",
  });
  // 只配一项时不应凭空补出另一项
  assert.deepEqual(normalizeVoiceSettings({ sttLanguage: "ja" }), { sttLanguage: "ja" });
});

test("载荷映射：旧 providerId 不再下发（能力路由决定 provider），语言提示保留", () => {
  assert.deepEqual(voiceTranscriptionOverrides(undefined), {});
  assert.deepEqual(voiceTranscriptionOverrides({}), {});
  assert.deepEqual(voiceTranscriptionOverrides({ sttLanguage: "zh" }), { language: "zh" });
  assert.deepEqual(voiceTranscriptionOverrides({ sttProviderId: "local-whisper" }), {});
  assert.deepEqual(voiceTranscriptionOverrides({ sttLanguage: "zh", sttProviderId: "p" }), {
    language: "zh",
  });
});

test("语言候选满足协议约束（ISO-639-1 形状，2..16），且不含重复项", () => {
  const codes = VOICE_STT_LANGUAGE_OPTIONS.map((option) => option.code);
  assert.equal(new Set(codes).size, codes.length);
  for (const option of VOICE_STT_LANGUAGE_OPTIONS) {
    assert.match(option.code, /^[a-z]{2}(-[A-Za-z]{2,})?$/u);
    assert.ok(option.code.length >= 2 && option.code.length <= 16);
    assert.ok(option.nativeLabel.trim().length > 0);
  }
});

test("朗读设置：载荷只保留音色与语速，旧 providerId 不再下发", () => {
  assert.deepEqual(voiceSynthesisOverrides(undefined), {});
  assert.deepEqual(voiceSynthesisOverrides({ sttLanguage: "zh" }), {}, "转写设置不该漏进朗读载荷");
  assert.deepEqual(voiceSynthesisOverrides({ ttsVoice: "alloy" }), { voice: "alloy" });
  assert.deepEqual(voiceSynthesisOverrides({ ttsSpeed: 1.5 }), { speed: 1.5 });
  assert.deepEqual(voiceSynthesisOverrides({ ttsProviderId: "local-tts" }), {});
  assert.deepEqual(
    voiceSynthesisOverrides({ ttsProviderId: "p", ttsSpeed: 2, ttsVoice: "alloy" }),
    { speed: 2, voice: "alloy" },
  );
});

test("语速：只在协议边界内、且不等于默认 1 时才保留", () => {
  // 1 就是"自动"，存下来只会在设置里显示成配置过、实际没有任何区别
  assert.equal(normalizeVoiceSettings({ ttsSpeed: 1 }), undefined);
  assert.deepEqual(normalizeVoiceSettings({ ttsSpeed: 0.75 }), { ttsSpeed: 0.75 });
  assert.deepEqual(normalizeVoiceSettings({ ttsSpeed: 4 }), { ttsSpeed: 4 });
  // 越界 / 非有限值一律丢掉（协议侧也会拒，但那时整条朗读命令就失败了）
  assert.equal(normalizeVoiceSettings({ ttsSpeed: 0.1 }), undefined);
  assert.equal(normalizeVoiceSettings({ ttsSpeed: 9 }), undefined);
  assert.equal(normalizeVoiceSettings({ ttsSpeed: Number.NaN }), undefined);
  assert.equal(normalizeVoiceSettings({ ttsSpeed: Number.POSITIVE_INFINITY }), undefined);
});

/**
 * 自动发送档位（PRD FR-14.17 / FR-14.28）。这一档会把内容**发出去**，
 * 所以钉住的是两件事：默认必须是"仅插入待确认"，以及认不出的值绝不能猜成自动发送。
 */
test("自动发送档位：默认档是 confirm，且三档字面量与词典一致", () => {
  assert.equal(VOICE_AUTO_SEND_MODE_DEFAULT, "confirm");
  assert.deepEqual([...VOICE_AUTO_SEND_MODES], ["confirm", "auto", "auto-with-undo"]);
  // 缺省（没配过）与显式 confirm 是同一个行为
  assert.equal(resolveVoiceAutoSendMode(undefined), "confirm");
  assert.equal(resolveVoiceAutoSendMode("confirm"), "confirm");
  assert.equal(resolveVoiceAutoSendMode("auto"), "auto");
  assert.equal(resolveVoiceAutoSendMode("auto-with-undo"), "auto-with-undo");
});

test("自动发送档位容错：旧设置里的非法值一律回落 confirm，不会变成自动发送", () => {
  // 手改过的 setting.json、旧版本写过的别的字符串、类型都不对的值
  const illegal = ["AUTO", "auto_send", "send", "", " ", null, 42, true, {}, ["auto"]];
  for (const value of illegal) {
    assert.equal(
      resolveVoiceAutoSendMode(value),
      "confirm",
      `非法值 ${JSON.stringify(value)} 必须回落 confirm`,
    );
  }
  // 归一化同样不把它留在设置里（存一个认不出的档位只会在读取时被丢掉）
  assert.equal(
    normalizeVoiceSettings({ autoSendMode: "nonsense" as VoiceAutoSendMode }),
    undefined,
  );
});

test("归一化：non-default 档位保留、默认档不落盘（存与不存等价）", () => {
  assert.deepEqual(normalizeVoiceSettings({ autoSendMode: "auto" }), { autoSendMode: "auto" });
  assert.deepEqual(normalizeVoiceSettings({ autoSendMode: "auto-with-undo" }), {
    autoSendMode: "auto-with-undo",
  });
  assert.equal(normalizeVoiceSettings({ autoSendMode: "confirm" }), undefined);
});

test("撤销窗口秒数：只在 auto-with-undo 档下保留，越界夹到 1–30", () => {
  assert.equal(VOICE_AUTO_SEND_UNDO_SECONDS_DEFAULT, 8);
  assert.equal(VOICE_AUTO_SEND_UNDO_SECONDS_MIN, 1);
  // 上限不超过 30 秒：窗口越长越不像"发送"（本仓库没有撤回已发送消息的能力）
  assert.equal(VOICE_AUTO_SEND_UNDO_SECONDS_MAX, 30);
  const withUndo = (seconds: unknown): VoiceSettings =>
    ({
      autoSendMode: "auto-with-undo",
      autoSendUndoSeconds: seconds as number,
    }) satisfies VoiceSettings;
  assert.deepEqual(normalizeVoiceSettings(withUndo(3)), {
    autoSendMode: "auto-with-undo",
    autoSendUndoSeconds: 3,
  });
  // 越界不是丢掉而是夹取：用户写了 99 想表达"尽量长"，给他 30 比给默认值更接近意图
  assert.equal(normalizeVoiceSettings(withUndo(99))?.autoSendUndoSeconds, 30);
  assert.equal(normalizeVoiceSettings(withUndo(0.2))?.autoSendUndoSeconds, 1);
  assert.equal(normalizeVoiceSettings(withUndo(7.6))?.autoSendUndoSeconds, 8);
  // 非数字才丢
  assert.deepEqual(normalizeVoiceSettings(withUndo(Number.NaN)), {
    autoSendMode: "auto-with-undo",
  });
  // 其它档位下这个值没有意义，不落盘（否则设置里会显示成"配置过"）
  assert.deepEqual(normalizeVoiceSettings({ autoSendMode: "auto", autoSendUndoSeconds: 12 }), {
    autoSendMode: "auto",
  });
  assert.equal(normalizeVoiceSettings({ autoSendUndoSeconds: 12 }), undefined);
});

test("撤销窗口解析：缺省/非法取默认 8 秒，数字夹到边界", () => {
  assert.equal(resolveVoiceAutoSendUndoSeconds(undefined), 8);
  assert.equal(resolveVoiceAutoSendUndoSeconds("12" as unknown as number), 8);
  assert.equal(resolveVoiceAutoSendUndoSeconds(Number.NaN), 8);
  assert.equal(resolveVoiceAutoSendUndoSeconds(0), 1);
  assert.equal(resolveVoiceAutoSendUndoSeconds(-5), 1);
  assert.equal(resolveVoiceAutoSendUndoSeconds(30), 30);
  assert.equal(resolveVoiceAutoSendUndoSeconds(600), 30);
  assert.equal(resolveVoiceAutoSendUndoSeconds(6.4), 6);
});

test("本地转写只在显式启用时保留；模型档位与引擎路径被规范化", () => {
  // 未启用 = 不存（缺省就是关）。
  assert.equal(
    normalizeVoiceSettings({
      localTranscription: { enabled: false, model: "sensevoice" },
    }),
    undefined,
  );
  assert.deepEqual(
    normalizeVoiceSettings({
      localTranscription: {
        enabled: true,
        model: "whisper-small",
        enginePath: "  /opt/whisper-cli  ",
      },
    }),
    {
      localTranscription: {
        enabled: true,
        model: "whisper-small",
        enginePath: "/opt/whisper-cli",
      },
    },
  );
  // 不在册的模型档位丢弃（回落默认），不影响 enabled 本身。
  assert.deepEqual(
    normalizeVoiceSettings({
      localTranscription: { enabled: true, model: "huge" as never },
    }),
    { localTranscription: { enabled: true } },
  );
  // 三个在册档位都保留（与 huiyi 的模型选择页一致：SenseVoice / Whisper Base / Whisper Small）。
  assert.deepEqual(
    normalizeVoiceSettings({
      localTranscription: { enabled: true, model: "whisper-base" },
    }),
    { localTranscription: { enabled: true, model: "whisper-base" } },
  );
});

test("远程 ASR：没有地址不保留；默认协议与默认超时不落盘", () => {
  // 没有 baseUrl = 远程 ASR 不成立。
  assert.equal(normalizeVoiceSettings({ remoteAsr: { model: "whisper-1" } }), undefined);
  // 默认协议（openai）与默认超时（15）都等价于不存。
  assert.deepEqual(
    normalizeVoiceSettings({
      remoteAsr: { baseUrl: "  https://api.openai.com/v1  ", protocol: "openai", timeoutSeconds: 15 },
    }),
    { remoteAsr: { baseUrl: "https://api.openai.com/v1" } },
  );
  // 非默认协议/模型/超时保留；fallbackToLocal 只保留 false。
  assert.deepEqual(
    normalizeVoiceSettings({
      remoteAsr: {
        baseUrl: "https://api.deepseek.com",
        protocol: "deepseek",
        model: "  FunAudioLLM/SenseVoiceSmall  ",
        timeoutSeconds: 99,
        fallbackToLocal: false,
      },
    }),
    {
      remoteAsr: {
        protocol: "deepseek",
        baseUrl: "https://api.deepseek.com",
        model: "FunAudioLLM/SenseVoiceSmall",
        timeoutSeconds: 60,
        fallbackToLocal: false,
      },
    },
  );
  // 非默认服务商保留；默认服务商（DeepSeek ASR）不落盘。
  assert.deepEqual(
    normalizeVoiceSettings({
      remoteAsr: { providerId: "groq", baseUrl: "https://api.groq.com/openai/v1" },
    }),
    { remoteAsr: { providerId: "groq", baseUrl: "https://api.groq.com/openai/v1" } },
  );
  assert.deepEqual(
    normalizeVoiceSettings({
      remoteAsr: { providerId: "deepseek", baseUrl: "https://api.deepseek.com" },
    }),
    { remoteAsr: { protocol: "deepseek", baseUrl: "https://api.deepseek.com" } },
  );
  // 选了 DeepSeek 预设却手动切回 OpenAI 兼容协议：必须保留 protocol，否则会被地址反推成 DeepSeek。
  assert.deepEqual(
    normalizeVoiceSettings({
      remoteAsr: {
        providerId: "deepseek",
        protocol: "openai",
        baseUrl: "https://api.deepseek.com",
      },
    }),
    { remoteAsr: { protocol: "openai", baseUrl: "https://api.deepseek.com" } },
  );
});
