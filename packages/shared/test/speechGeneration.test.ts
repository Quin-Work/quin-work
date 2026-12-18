import assert from "node:assert/strict";
import test from "node:test";
import {
  AUDIO_SPEECH_PATH,
  buildAudioSpeechUrl,
  buildSpeechBody,
  SPEAK_TEXT_MAX_BYTES,
  SPEAK_TEXT_MAX_CHARS,
  SPEAK_TEXT_MAX_SPEED,
  SPEAK_TEXT_MIN_SPEED,
  SPEAK_TEXT_TOOL_DESCRIPTION,
  SPEAK_TEXT_TOOL_LIMITS,
  SPEAK_TEXT_TOOL_NAME,
  speakTextInputSchema,
  speakTextOutputSchema,
  SPEECH_DEFAULT_FORMAT,
  SPEECH_DEFAULT_VOICE,
  SPEECH_FORMAT_MIME_TYPES,
  SPEECH_FORMATS,
  speechMimeTypeFor,
  speechSynthesisCostSchema,
  synthesizedAudioSchema,
} from "../src/speech-generation.js";

/**
 * 语音合成契约（PRD-Quin-Work.md FR-14.5 / FR-14.7）。
 *
 * 这一层的可观察契约有三块：
 * 1. 端点与载荷映射——尾斜杠、content-type 优先、可选字段缺席各自的口径；
 * 2. 工具入参与输出的边界——两个 schema 都是 `.strict()`，多一个字段就整条失败；
 * 3. 工具声明里给模型看的边界值必须与 schema 实际边界一致，否则会出现「提示允许、校验拒绝」。
 *
 * 负例都配了同结构的合法基准，避免「因为别的原因失败」被误当成边界生效。
 */

const VALID_AUDIO = {
  artifact_id: "artifact-1",
  byte_size: 1024,
  chars: 12,
  mime_type: "audio/mpeg",
  provider_id: "openai",
  voice: "alloy",
};

test("端点拼接：去掉 baseUrl 尾部斜杠，路径固定为 /audio/speech", () => {
  assert.equal(AUDIO_SPEECH_PATH, "/audio/speech");
  assert.equal(
    buildAudioSpeechUrl("https://api.openai.com/v1"),
    "https://api.openai.com/v1/audio/speech",
  );
  assert.equal(
    buildAudioSpeechUrl("https://api.openai.com/v1/"),
    "https://api.openai.com/v1/audio/speech",
  );
  assert.equal(
    buildAudioSpeechUrl("https://api.openai.com/v1///"),
    "https://api.openai.com/v1/audio/speech",
    "连续多个尾斜杠也要一次去干净",
  );
  // 边界：空 baseUrl 只剩路径；两侧空白被剪掉，只有源站时自动补 /v1
  assert.equal(buildAudioSpeechUrl(""), AUDIO_SPEECH_PATH);
  assert.equal(buildAudioSpeechUrl("https://tts.test/v1 "), "https://tts.test/v1/audio/speech");
  assert.equal(buildAudioSpeechUrl("https://api.openai.com"), "https://api.openai.com/v1/audio/speech");
});

test("媒体类型：provider 声明的 audio/* 优先，只取分号前的主类型", () => {
  assert.equal(speechMimeTypeFor("mp3", "audio/mpeg; charset=utf-8"), "audio/mpeg");
  assert.equal(speechMimeTypeFor("mp3", "  audio/wav  "), "audio/wav", "声明两侧空白要剪掉");
  // 基准：表里没有的 audio/* 声明也照样采信（provider 说了算）
  assert.equal(speechMimeTypeFor("mp3", "audio/x-custom"), "audio/x-custom");
});

test("媒体类型：声明缺失或不是 audio/* 时按请求格式推", () => {
  assert.equal(speechMimeTypeFor("mp3"), "audio/mpeg");
  assert.equal(speechMimeTypeFor("mp3", "application/json"), "audio/mpeg");
  assert.equal(speechMimeTypeFor("mp3", ""), "audio/mpeg");
  assert.equal(speechMimeTypeFor("mp3", "; charset=utf-8"), "audio/mpeg");
  // 大小写敏感：大写的 AUDIO/ 不算声明，回落看请求格式（用 wav 才能与 mp3 的结果区分开）
  assert.equal(speechMimeTypeFor("wav", "AUDIO/MPEG"), "audio/wav");
});

test("格式表覆盖所有可选格式，未知格式回落到 application/octet-stream", () => {
  assert.deepEqual(Object.keys(SPEECH_FORMAT_MIME_TYPES).sort(), [...SPEECH_FORMATS].sort());
  for (const format of SPEECH_FORMATS) {
    const mime = speechMimeTypeFor(format);
    assert.match(mime, /^audio\//u, `格式 ${format} 必须有 audio/* 媒体类型`);
  }
  // opus 装在 ogg 容器里（不是 audio/opus），这是表里最容易记错的一条
  assert.equal(speechMimeTypeFor("opus"), "audio/ogg");
  // 负例：ogg 是常见格式名，但不在允许集合里，也没有媒体类型
  assert.equal(speechMimeTypeFor("ogg"), "application/octet-stream");
  assert.equal(speechMimeTypeFor(""), "application/octet-stream");
});

test("请求体：三件必需恒在，model 与 speed 只在有值时出现", () => {
  assert.deepEqual(buildSpeechBody({ format: "mp3", text: "你好", voice: "alloy" }), {
    input: "你好",
    response_format: "mp3",
    voice: "alloy",
  });
  assert.deepEqual(
    buildSpeechBody({ format: "wav", modelId: "tts-1", speed: 1.5, text: "hello", voice: "v" }),
    { input: "hello", model: "tts-1", response_format: "wav", speed: 1.5, voice: "v" },
  );
});

test("请求体边界：speed 判的是 undefined，modelId 判的是真值，文本原样不带 trim", () => {
  // 0 与 NaN 都不是 undefined，所以会被带上（schema 侧才管合法性）
  assert.deepEqual(buildSpeechBody({ format: "mp3", speed: 0, text: "t", voice: "v" }), {
    input: "t",
    response_format: "mp3",
    speed: 0,
    voice: "v",
  });
  assert.deepEqual(buildSpeechBody({ format: "mp3", speed: 4, text: "t", voice: "v" }).speed, 4);
  assert.equal("speed" in buildSpeechBody({ format: "mp3", text: "t", voice: "v" }), false);
  // 空 modelId 等于没给（真值判断），不会发一个空模型名给 provider
  assert.deepEqual(buildSpeechBody({ format: "mp3", modelId: "", text: "t", voice: "v" }), {
    input: "t",
    response_format: "mp3",
    voice: "v",
  });
  // 这一层不做任何修剪：进什么出什么
  assert.equal(
    buildSpeechBody({ format: "mp3", text: "  留白  ", voice: " v " }).input,
    "  留白  ",
  );
});

test("工具入参基准：最小合法输入只有 text，修剪后原样回传（含多字节字符）", () => {
  const parsed = speakTextInputSchema.safeParse({ text: "  你好😀，世界  " });
  assert.equal(parsed.success, true);
  assert.equal(parsed.success ? parsed.data.text : undefined, "你好😀，世界");
  assert.equal(parsed.success ? parsed.data.voice : "x", undefined, "没给的字段不该凭空出现");
  // 基准：下列负例只在这条形状上改动一处
  assert.equal(speakTextInputSchema.safeParse({ text: "a" }).success, true);
  assert.equal(
    speakTextInputSchema.safeParse({
      format: "wav",
      provider_id: "p",
      speed: 4,
      text: "a".repeat(SPEAK_TEXT_MAX_CHARS),
      voice: "v".repeat(64),
    }).success,
    true,
    "全字段合法形状必须通过",
  );
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", speed: SPEAK_TEXT_MIN_SPEED }).success,
    true,
  );
});

test("工具入参：修剪先于长度校验，空文本与超长文本被拒", () => {
  // 边界：首尾空白不计入 4000 字符的上限
  assert.equal(
    speakTextInputSchema.safeParse({ text: ` ${"a".repeat(SPEAK_TEXT_MAX_CHARS)} ` }).success,
    true,
  );
  assert.equal(speakTextInputSchema.safeParse({ text: "a" }).success, true, "合法基准");
  assert.equal(speakTextInputSchema.safeParse({ text: "" }).success, false);
  assert.equal(speakTextInputSchema.safeParse({ text: "   " }).success, false, "纯空白等于没内容");
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a".repeat(SPEAK_TEXT_MAX_CHARS + 1) }).success,
    false,
  );
  assert.equal(speakTextInputSchema.safeParse({}).success, false, "text 是必需的");
});

test("字符上限按码点算：非 BMP 字符不双倍消耗配额，与计费同单位", () => {
  // 上限 4000 与端口侧计费用的 `[...text].length`（见 speech-generation-port）是同一个单位：
  // 一个 emoji 算 1 个字符，不是 2 个 UTF-16 码元。换成按 .length 判会让中文里的
  // emoji 段实际可用配额腰斩，而账单上的字符数仍然按码点算。
  assert.equal([..."😀"].length, 1, "基准：一个星平面字符是一个码点");
  assert.equal("😀".length, 2, "基准：但它在 UTF-16 下占两个码元");
  assert.equal(
    speakTextInputSchema.safeParse({ text: "😀".repeat(SPEAK_TEXT_MAX_CHARS) }).success,
    true,
    "4000 个 emoji（8000 码元）仍在配额内",
  );
  assert.equal(
    speakTextInputSchema.safeParse({ text: "😀".repeat(SPEAK_TEXT_MAX_CHARS + 1) }).success,
    false,
  );
  // 组合字符同理：e + 组合音标是两个码点，配额消耗也是两个
  assert.equal(speakTextInputSchema.safeParse({ text: "e\u0301".repeat(2_000) }).success, true);
  assert.equal(speakTextInputSchema.safeParse({ text: "e\u0301".repeat(2_001) }).success, false);
});

test("工具入参：越界的语速、音色、格式、provider 与未知字段一律被拒", () => {
  assert.equal(speakTextInputSchema.safeParse({ text: "a", speed: 4 }).success, true, "合法基准");
  assert.equal(speakTextInputSchema.safeParse({ text: "a", speed: 0.24 }).success, false);
  assert.equal(speakTextInputSchema.safeParse({ text: "a", speed: 4.01 }).success, false);
  assert.equal(speakTextInputSchema.safeParse({ text: "a", speed: Number.NaN }).success, false);
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", speed: Number.POSITIVE_INFINITY }).success,
    false,
  );
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", voice: "alloy" }).success,
    true,
    "合法基准",
  );
  assert.equal(speakTextInputSchema.safeParse({ text: "a", voice: "   " }).success, false);
  assert.equal(speakTextInputSchema.safeParse({ text: "a", voice: "v".repeat(65) }).success, false);
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", format: "mp3" }).success,
    true,
    "合法基准",
  );
  assert.equal(speakTextInputSchema.safeParse({ text: "a", format: "ogg" }).success, false);
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", provider_id: "  " }).success,
    false,
    "provider_id 也是非空串",
  );
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", extra: 1 }).success,
    false,
    "strict：多一个字段整条输入就失败",
  );
});

test("工具入参：voice 是自由字符串，不是音色白名单", () => {
  // 契约刻意不做音色枚举：属性式 string，自托管 TTS 的任意音色名都要能过
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", voice: "自托管-音色-01" }).success,
    true,
  );
  const parsed = speakTextInputSchema.safeParse({
    text: "a",
    voice: "  alloy  ",
    provider_id: " p ",
  });
  assert.equal(parsed.success ? parsed.data.voice : undefined, "alloy");
  assert.equal(parsed.success ? parsed.data.provider_id : undefined, "p");
});

test("音频引用：合法形状通过，model_id 可缺省，0 字节在形状上合法", () => {
  assert.equal(synthesizedAudioSchema.safeParse(VALID_AUDIO).success, true);
  assert.equal(
    synthesizedAudioSchema.safeParse({ ...VALID_AUDIO, model_id: "tts-1" }).success,
    true,
  );
  // 0 是"空音频"而不是负数：0 字节的响应由客户端在更早一层拒掉
  assert.equal(
    synthesizedAudioSchema.safeParse({ ...VALID_AUDIO, byte_size: 0, chars: 0 }).success,
    true,
  );
});

test("音频引用：负数、非整数、空串、缺字段与未知字段被拒", () => {
  assert.equal(synthesizedAudioSchema.safeParse(VALID_AUDIO).success, true, "合法基准");
  assert.equal(synthesizedAudioSchema.safeParse({ ...VALID_AUDIO, byte_size: -1 }).success, false);
  assert.equal(synthesizedAudioSchema.safeParse({ ...VALID_AUDIO, byte_size: 1.5 }).success, false);
  assert.equal(synthesizedAudioSchema.safeParse({ ...VALID_AUDIO, chars: -1 }).success, false);
  assert.equal(synthesizedAudioSchema.safeParse({ ...VALID_AUDIO, chars: 0.5 }).success, false);
  assert.equal(
    synthesizedAudioSchema.safeParse({ ...VALID_AUDIO, artifact_id: "" }).success,
    false,
  );
  assert.equal(
    synthesizedAudioSchema.safeParse({ ...VALID_AUDIO, mime_type: "  " }).success,
    false,
  );
  assert.equal(
    synthesizedAudioSchema.safeParse({
      artifact_id: "a",
      byte_size: 1,
      chars: 1,
      mime_type: "audio/mpeg",
      voice: "alloy",
    }).success,
    false,
    "provider_id 缺失",
  );
  assert.equal(synthesizedAudioSchema.safeParse({ ...VALID_AUDIO, extra: 1 }).success, false);
});

test("成本：要么给数、要么明说未知，两分支互斥且非负有限", () => {
  assert.deepEqual(speechSynthesisCostSchema.parse({ amount: 0 }), { amount: 0 }, "0 是免费，合法");
  assert.deepEqual(speechSynthesisCostSchema.parse({ unknown: true }), { unknown: true });
  assert.equal(speechSynthesisCostSchema.safeParse({ amount: 0.012 }).success, true);
  assert.equal(speechSynthesisCostSchema.safeParse({ amount: -0.001 }).success, false);
  assert.equal(speechSynthesisCostSchema.safeParse({ amount: Number.NaN }).success, false);
  assert.equal(
    speechSynthesisCostSchema.safeParse({ amount: Number.POSITIVE_INFINITY }).success,
    false,
  );
  assert.equal(speechSynthesisCostSchema.safeParse({ unknown: false }).success, false);
  assert.equal(
    speechSynthesisCostSchema.safeParse({ amount: 1, unknown: true }).success,
    false,
    "两个分支各自 strict，混着写谁都不认",
  );
  assert.equal(speechSynthesisCostSchema.safeParse({}).success, false);
  assert.equal(speechSynthesisCostSchema.safeParse(undefined).success, false);
});

test("工具输出：audio 与 cost 必需，usage 可选但必须同形", () => {
  const output = { audio: VALID_AUDIO, cost: { amount: 0.012 } };
  assert.equal(speakTextOutputSchema.safeParse(output).success, true, "合法基准");
  assert.equal(
    speakTextOutputSchema.safeParse({ ...output, cost: { unknown: true } }).success,
    true,
  );
  assert.equal(
    speakTextOutputSchema.safeParse({
      ...output,
      usage: { capability: "tts", quantity: 1.5, unit: "thousand-chars" },
    }).success,
    true,
    "tts 的规范单位是千字符",
  );
  // usage 是被真正校验的嵌套形状，不是任意值
  assert.equal(
    speakTextOutputSchema.safeParse({
      ...output,
      usage: { capability: "tts", quantity: 1.5, unit: "chars" },
    }).success,
    false,
  );
  assert.equal(
    speakTextOutputSchema.safeParse({
      ...output,
      usage: { capability: "speech", quantity: 1.5, unit: "thousand-chars" },
    }).success,
    false,
  );
  assert.equal(
    speakTextOutputSchema.safeParse({
      ...output,
      usage: { capability: "tts", quantity: -1, unit: "thousand-chars" },
    }).success,
    false,
  );
  // audio / cost 缺一不可；内层 audio 仍然按自己的边界校验
  assert.equal(speakTextOutputSchema.safeParse({ audio: VALID_AUDIO }).success, false);
  assert.equal(speakTextOutputSchema.safeParse({ cost: { amount: 1 } }).success, false);
  assert.equal(
    speakTextOutputSchema.safeParse({ ...output, audio: { ...VALID_AUDIO, byte_size: 1.5 } })
      .success,
    false,
  );
  assert.equal(speakTextOutputSchema.safeParse({ ...output, extra: 1 }).success, false);
});

test("工具边界常量：声明给模型的边界与 schema 实际边界一致", () => {
  assert.equal(SPEAK_TEXT_TOOL_NAME, "speak_text");
  assert.equal(SPEAK_TEXT_TOOL_LIMITS.maxChars, SPEAK_TEXT_MAX_CHARS);
  assert.equal(SPEAK_TEXT_TOOL_LIMITS.maxBytes, SPEAK_TEXT_MAX_BYTES);
  assert.equal(SPEAK_TEXT_TOOL_LIMITS.minSpeed, SPEAK_TEXT_MIN_SPEED);
  assert.equal(SPEAK_TEXT_TOOL_LIMITS.maxSpeed, SPEAK_TEXT_MAX_SPEED);
  assert.equal(SPEAK_TEXT_TOOL_LIMITS.needsApproval, true, "合成要花钱、要出网，值得一次审批");
  assert.equal(SPEAK_TEXT_TOOL_LIMITS.riskLevel, "low");
  assert.equal(SPEAK_TEXT_TOOL_LIMITS.sideEffectScope, "network");
  // 声明的字符上限与控制流实际接受的边界必须落在同一处，否则出现"提示允许、校验拒绝"
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a".repeat(SPEAK_TEXT_TOOL_LIMITS.maxChars) }).success,
    true,
  );
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a".repeat(SPEAK_TEXT_TOOL_LIMITS.maxChars + 1) })
      .success,
    false,
  );
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", speed: SPEAK_TEXT_TOOL_LIMITS.minSpeed }).success,
    true,
  );
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", speed: SPEAK_TEXT_TOOL_LIMITS.maxSpeed }).success,
    true,
  );
  assert.equal(SPEAK_TEXT_TOOL_LIMITS.maxOutputBytes, 8 * 1024);
  assert.equal(SPEAK_TEXT_TOOL_LIMITS.timeoutMs, 120_000);
});

test("默认值与说明文案：默认格式在允许集合内，默认音色是自由字符串", () => {
  assert.equal(SPEECH_DEFAULT_FORMAT, "mp3");
  assert.equal(SPEECH_DEFAULT_VOICE, "alloy");
  assert.ok(SPEECH_FORMATS.includes(SPEECH_DEFAULT_FORMAT));
  assert.equal(speechMimeTypeFor(SPEECH_DEFAULT_FORMAT), "audio/mpeg");
  // 默认值本身必须是 schema 能收的取值（缺省时由调用方填上，不是 schema 的 default）
  assert.equal(
    speakTextInputSchema.safeParse({ format: SPEECH_DEFAULT_FORMAT, text: "a" }).success,
    true,
  );
  assert.equal(
    speakTextInputSchema.safeParse({ text: "a", voice: SPEECH_DEFAULT_VOICE }).success,
    true,
  );
  // 工具说明是给模型看的一段话，不是多行格式
  assert.ok(SPEAK_TEXT_TOOL_DESCRIPTION.includes("artifact"));
  assert.equal(SPEAK_TEXT_TOOL_DESCRIPTION.includes("\n"), false);
});
