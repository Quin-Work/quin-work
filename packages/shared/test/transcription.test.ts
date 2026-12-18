import assert from "node:assert/strict";
import test from "node:test";

import {
  AUDIO_TRANSCRIPTIONS_PATH,
  TRANSCRIPTION_ALLOWED_EXTENSIONS,
  TRANSCRIPTION_EMPTY_MESSAGE,
  TRANSCRIPTION_MAX_BYTES,
  TRANSCRIPTION_MIME_TYPES,
  TRANSCRIBE_AUDIO_TOOL_LIMITS,
  TRANSCRIBE_AUDIO_TOOL_NAME,
  buildAudioTranscriptionsUrl,
  buildTranscriptionFormBody,
  isTranscribableExtension,
  readTranscriptionText,
  transcribeAudioInputSchema,
  transcribeAudioOutputSchema,
  transcribedAudioSchema,
  transcriptionCostSchema,
  transcriptionMimeTypeFor,
} from "../src/transcription.js";
import { resolveVendorMediaEndpoint } from "../src/media-capability-endpoints.js";

/**
 * 语音转写（PRD-Quin-Work.md FR-14.1 / FR-14.3）的契约。
 *
 * 这个模块本身几乎没有状态，价值全在「边界」上，所以测试分三组：
 * 1. **白名单与端点**：扩展名名单、MIME 映射、25 MB 上限——名单外不猜格式。
 * 2. **multipart 正文**：手拼的字节是发到网上的那份东西，boundary 或 CRLF 错了
 *    provider 只回 400。这里断言的是实际字节序列，不是「大致包含」。
 * 3. **schema 边界**：输入裁剪与上限、结果里空文本是合法的、成本必须显式表达
 *    （`{ amount: 0 }` 是免费，`{ unknown: true }` 是未知——不能混写、不能缺）。
 */

const BOUNDARY = "----quin-boundary-1234567890";
const CRLF = "\r\n";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function ascii(message: string): string {
  for (const char of message) {
    assert.ok(char.codePointAt(0)! < 0x80, `测试里的定位标记必须是纯 ASCII：${message}`);
  }
  return message;
}

test("端点：转写路径与语音合成为同一层", () => {
  assert.equal(AUDIO_TRANSCRIPTIONS_PATH, "/audio/transcriptions");
});

test("URL 拼接：baseUrl 尾部一个或多个斜杠都被去掉", () => {
  assert.equal(
    buildAudioTranscriptionsUrl("https://api.example.com/v1"),
    "https://api.example.com/v1/audio/transcriptions",
  );
  assert.equal(
    buildAudioTranscriptionsUrl("https://api.example.com/v1/"),
    "https://api.example.com/v1/audio/transcriptions",
  );
  assert.equal(
    buildAudioTranscriptionsUrl("https://api.example.com/v1////"),
    "https://api.example.com/v1/audio/transcriptions",
  );
  // 空 baseUrl 退化成相对路径，不做任何兜底拼接
  assert.equal(buildAudioTranscriptionsUrl(""), "/audio/transcriptions");
  // 远程 ASR 传入的 DeepSeek 完整端点不能被再次拼上 /audio/transcriptions
  assert.equal(
    buildAudioTranscriptionsUrl("https://api.deepseek.com/v1/tools/asr"),
    "https://api.deepseek.com/v1/tools/asr",
  );
  assert.equal(
    buildAudioTranscriptionsUrl("https://api.deepseek.com/v1/tools/asr/"),
    "https://api.deepseek.com/v1/tools/asr",
  );
});

test("厂商端点自动拼接：DeepSeek 落到 /v1/tools/asr，OpenAI 兼容源站自动补 /v1", () => {
  assert.equal(
    buildAudioTranscriptionsUrl("https://api.deepseek.com"),
    "https://api.deepseek.com/v1/tools/asr",
  );
  assert.equal(
    buildAudioTranscriptionsUrl("https://api.deepseek.com/anthropic"),
    "https://api.deepseek.com/v1/tools/asr",
  );
  assert.equal(
    buildAudioTranscriptionsUrl("https://api.openai.com"),
    "https://api.openai.com/v1/audio/transcriptions",
  );
  assert.equal(
    buildAudioTranscriptionsUrl("https://api.groq.com/openai/v1"),
    "https://api.groq.com/openai/v1/audio/transcriptions",
  );
  assert.equal(
    resolveVendorMediaEndpoint("https://api.openai.com", "tts"),
    "https://api.openai.com/v1/audio/speech",
  );
  assert.equal(
    resolveVendorMediaEndpoint("https://ark.example.com/api/v3", "ocr"),
    "https://ark.example.com/api/v3/chat/completions",
  );
});

test("读回包：JSON 的 text 字段与纯文本正文都接受，并统一去掉首尾空白", () => {
  assert.equal(readTranscriptionText({ text: "  已经改好了。  " }), "已经改好了。");
  // 自托管 whisper-server 回纯文本，多带了换行
  assert.equal(readTranscriptionText("  纯文本正文\n"), "纯文本正文");
  // 回包里多带别的字段也不影响取文字
  assert.equal(readTranscriptionText({ text: "hi", language: "zh", duration: 3.2 }), "hi");
  // 判空口径只有一处：读不出文字就报这条文案，文案要点出两种被接受的回包形状
  assert.ok(TRANSCRIPTION_EMPTY_MESSAGE.includes("text"));
  assert.ok(TRANSCRIPTION_EMPTY_MESSAGE.includes("纯文本"));
});

test("读回包边界：空白、非字符串 text、null 与数字都视为没有文字", () => {
  // 先证明同样结构的合法输入是能读出来的
  assert.equal(readTranscriptionText({ text: "ok" }), "ok");
  assert.equal(readTranscriptionText({ text: "   \n\t " }), undefined);
  assert.equal(readTranscriptionText(""), undefined);
  assert.equal(readTranscriptionText("   "), undefined);
  assert.equal(readTranscriptionText({}), undefined);
  assert.equal(readTranscriptionText({ text: 42 }), undefined);
  assert.equal(readTranscriptionText({ text: null }), undefined);
  assert.equal(readTranscriptionText(null), undefined);
  assert.equal(readTranscriptionText(undefined), undefined);
  assert.equal(readTranscriptionText(42), undefined);
  assert.equal(readTranscriptionText(["ok"]), undefined);
});

test("扩展名白名单：11 项全部大小写不敏感，名单外一律拒绝", () => {
  assert.deepEqual(
    [...TRANSCRIPTION_ALLOWED_EXTENSIONS],
    ["aac", "flac", "m4a", "mp3", "mp4", "mpeg", "oga", "ogg", "opus", "wav", "webm"],
  );
  for (const extension of TRANSCRIPTION_ALLOWED_EXTENSIONS) {
    assert.equal(isTranscribableExtension(extension), true, extension);
    assert.equal(isTranscribableExtension(extension.toUpperCase()), true, extension);
  }
  // 白名单就是白名单：这些同族格式不在名单里，也不去猜
  for (const extension of ["mpga", "3gp", "m4b", "weba", "wma", "amr"]) {
    assert.equal(isTranscribableExtension(extension), false, extension);
  }
  // 判定的口径是「不含点的扩展名」，调用方负责剥点
  assert.equal(isTranscribableExtension(".wav"), false);
  assert.equal(isTranscribableExtension("wav/mp3"), false);
  assert.equal(isTranscribableExtension(""), false);
});

test("MIME 映射：名单内每个扩展名都有 audio 类型，名单外退到 octet-stream", () => {
  assert.equal(
    Object.keys(TRANSCRIPTION_MIME_TYPES).length,
    TRANSCRIPTION_ALLOWED_EXTENSIONS.length,
  );
  for (const extension of TRANSCRIPTION_ALLOWED_EXTENSIONS) {
    const mimeType = transcriptionMimeTypeFor(extension);
    assert.ok(mimeType.startsWith("audio/"), `${extension} → ${mimeType}`);
  }
  // 同族容器复用同一个媒体类型
  assert.equal(transcriptionMimeTypeFor("mp3"), "audio/mpeg");
  assert.equal(transcriptionMimeTypeFor("mpeg"), "audio/mpeg");
  assert.equal(transcriptionMimeTypeFor("m4a"), "audio/mp4");
  assert.equal(transcriptionMimeTypeFor("mp4"), "audio/mp4");
  assert.equal(transcriptionMimeTypeFor("opus"), "audio/ogg");
  assert.equal(transcriptionMimeTypeFor("ogg"), "audio/ogg");
  assert.equal(transcriptionMimeTypeFor("webm"), "audio/webm");
  assert.equal(transcriptionMimeTypeFor("WAV"), "audio/wav");
  // 名单外没有映射：给通用二进制类型，不假装知道
  assert.equal(transcriptionMimeTypeFor("mpga"), "application/octet-stream");
  assert.equal(transcriptionMimeTypeFor(""), "application/octet-stream");
});

test("体积上限：25 MB，且工具声明的读文件上限与它同源", () => {
  assert.equal(TRANSCRIPTION_MAX_BYTES, 25 * 1024 * 1024);
  assert.equal(TRANSCRIBE_AUDIO_TOOL_LIMITS.maxBytes, TRANSCRIPTION_MAX_BYTES);
});

test("工具声明：名字、审批、风险级别、副作用范围与超时", () => {
  assert.equal(TRANSCRIBE_AUDIO_TOOL_NAME, "transcribe_audio");
  assert.equal(TRANSCRIBE_AUDIO_TOOL_LIMITS.needsApproval, true);
  assert.equal(TRANSCRIBE_AUDIO_TOOL_LIMITS.riskLevel, "medium");
  assert.equal(TRANSCRIBE_AUDIO_TOOL_LIMITS.sideEffectScope, "network");
  assert.equal(TRANSCRIBE_AUDIO_TOOL_LIMITS.timeoutMs, 300_000);
  assert.equal(TRANSCRIBE_AUDIO_TOOL_LIMITS.maxOutputBytes, 64 * 1024);
});

test("multipart 正文：boundary、字段顺序、文件部件与终止符逐字节可断言", () => {
  const fileBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x01]);
  const body = buildTranscriptionFormBody({
    boundary: BOUNDARY,
    fileFieldName: "file",
    file: { bytes: fileBytes, fileName: "meeting.wav", mimeType: "audio/wav" },
    fields: { model: "whisper-1", language: "zh", prompt: "专有名词：Quin" },
  });
  const headText =
    `--${BOUNDARY}${CRLF}` +
    `Content-Disposition: form-data; name="model"${CRLF}${CRLF}whisper-1${CRLF}` +
    `--${BOUNDARY}${CRLF}` +
    `Content-Disposition: form-data; name="language"${CRLF}${CRLF}zh${CRLF}` +
    `--${BOUNDARY}${CRLF}` +
    `Content-Disposition: form-data; name="prompt"${CRLF}${CRLF}专有名词：Quin${CRLF}` +
    `--${BOUNDARY}${CRLF}` +
    `Content-Disposition: form-data; name="file"; filename="meeting.wav"${CRLF}` +
    `Content-Type: audio/wav${CRLF}${CRLF}`;
  const tailText = `${CRLF}--${BOUNDARY}--${CRLF}`;
  const headBytes = encoder.encode(headText);

  assert.ok(body instanceof Uint8Array);
  assert.deepEqual(body.subarray(0, headBytes.byteLength), headBytes);
  // 文件字节紧跟部件头，不多不少
  assert.deepEqual(
    body.subarray(headBytes.byteLength, headBytes.byteLength + fileBytes.byteLength),
    fileBytes,
  );
  assert.deepEqual(
    body.subarray(headBytes.byteLength + fileBytes.byteLength),
    encoder.encode(tailText),
  );
  assert.equal(
    body.byteLength,
    headBytes.byteLength + fileBytes.byteLength + encoder.encode(tailText).byteLength,
  );

  // 每个部件都以 boundary 开头，最后是闭合 boundary：3 个普通字段 + 文件 + 终止符
  const bodyText = decoder.decode(body);
  assert.equal(bodyText.split(`--${BOUNDARY}`).length - 1, 5);
  assert.ok(bodyText.endsWith(`--${BOUNDARY}--${CRLF}`));
  // 字段顺序按传入顺序（普通字段在文件部件之前）
  const modelAt = bodyText.indexOf('name="model"');
  const languageAt = bodyText.indexOf('name="language"');
  const promptAt = bodyText.indexOf('name="prompt"');
  const fileAt = bodyText.indexOf('name="file"; filename="meeting.wav"');
  assert.ok(modelAt >= 0 && modelAt < languageAt, "model 应排在 language 之前");
  assert.ok(promptAt > languageAt, "prompt 应排在 language 之后");
  assert.ok(fileAt > promptAt, "文件部件应排在最后一个普通字段之后");
});

test("multipart 正文：二进制文件字节原样嵌入，且与调用方数组不再共享", () => {
  const fileBytes = new Uint8Array([0xff, 0xfe, 0x00, 0x80, 0x0a]);
  const body = buildTranscriptionFormBody({
    boundary: BOUNDARY,
    fileFieldName: "file",
    file: { bytes: fileBytes, fileName: "raw.flac", mimeType: "audio/flac" },
    fields: { model: "whisper-1" },
  });
  // 这一段的头部是纯 ASCII，所以字符下标与字节下标重合
  const contentType = ascii("Content-Type: audio/flac\r\n\r\n");
  const bodyText = decoder.decode(body);
  const start = bodyText.indexOf(contentType) + contentType.length;
  assert.deepEqual(
    body.subarray(start, start + fileBytes.byteLength),
    new Uint8Array([0xff, 0xfe, 0x00, 0x80, 0x0a]),
  );
  assert.ok(bodyText.endsWith(`${CRLF}--${BOUNDARY}--${CRLF}`));

  // 正文是拷贝：调用方之后改动原数组不该影响已拼好的字节
  fileBytes.fill(0x00);
  assert.deepEqual(body.subarray(start, start + 5), new Uint8Array([0xff, 0xfe, 0x00, 0x80, 0x0a]));
});

test("multipart 正文边界：没有普通字段且文件 0 字节时，部件头后紧跟终止符", () => {
  const expected =
    `--${BOUNDARY}${CRLF}` +
    `Content-Disposition: form-data; name="file"; filename="empty.wav"${CRLF}` +
    `Content-Type: audio/wav${CRLF}${CRLF}` +
    `${CRLF}--${BOUNDARY}--${CRLF}`;
  const body = buildTranscriptionFormBody({
    boundary: BOUNDARY,
    fileFieldName: "file",
    file: { bytes: new Uint8Array(0), fileName: "empty.wav", mimeType: "audio/wav" },
    fields: {},
  });
  assert.equal(decoder.decode(body), expected);
  assert.equal(body.byteLength, expected.length);
});

test("转写输入：完整合法输入通过且字符串字段被裁剪", () => {
  const parsed = transcribeAudioInputSchema.safeParse({
    path: "  recordings/会议.m4a  ",
    language: " zh ",
    prompt: "  专有名词：Quin、Quin  ",
    provider_id: "  openai  ",
  });
  if (!parsed.success) assert.fail("完整合法输入被拒");
  assert.deepEqual(parsed.data, {
    path: "recordings/会议.m4a",
    language: "zh",
    prompt: "专有名词：Quin、Quin",
    provider_id: "openai",
  });
  // 只有 path 必填
  const minimal = transcribeAudioInputSchema.safeParse({ path: "a.mp3" });
  if (!minimal.success) assert.fail("最小合法输入被拒");
  assert.deepEqual(minimal.data, { path: "a.mp3" });
});

test("转写输入边界：空 path、越界语言、超长提示与未知字段都被拒", () => {
  // 基准：临界值本身合法
  assert.equal(
    transcribeAudioInputSchema.safeParse({ path: "a.mp3", language: "z".repeat(16) }).success,
    true,
  );
  assert.equal(
    transcribeAudioInputSchema.safeParse({ path: "a.mp3", prompt: "p".repeat(1000) }).success,
    true,
  );

  assert.equal(transcribeAudioInputSchema.safeParse({ path: "   " }).success, false);
  assert.equal(transcribeAudioInputSchema.safeParse({ path: "\t\n" }).success, false);
  assert.equal(transcribeAudioInputSchema.safeParse({ path: 3 }).success, false);
  assert.equal(transcribeAudioInputSchema.safeParse({}).success, false);
  // 裁剪发生在长度校验之前：blank 裁剪后长度不足
  assert.equal(
    transcribeAudioInputSchema.safeParse({ path: "a.mp3", language: "z" }).success,
    false,
  );
  assert.equal(
    transcribeAudioInputSchema.safeParse({ path: "a.mp3", language: "  z  " }).success,
    false,
  );
  assert.equal(
    transcribeAudioInputSchema.safeParse({ path: "a.mp3", language: "z".repeat(17) }).success,
    false,
  );
  assert.equal(
    transcribeAudioInputSchema.safeParse({ path: "a.mp3", prompt: "p".repeat(1001) }).success,
    false,
  );
  assert.equal(
    transcribeAudioInputSchema.safeParse({ path: "a.mp3", provider_id: "  " }).success,
    false,
  );
  // schema 是 strict：多一个字段就整条拒掉，不静默丢弃
  assert.equal(transcribeAudioInputSchema.safeParse({ path: "a.mp3", extra: 1 }).success, false);
});

test("转写结果：完整样本通过，text 允许空串且不被裁剪", () => {
  const full = {
    text: "已经改好了。",
    provider_id: "openai",
    model_id: "whisper-1",
    source_bytes: 204_800,
  };
  assert.equal(transcribedAudioSchema.safeParse(full).success, true);
  assert.equal(
    transcribedAudioSchema.safeParse({ text: "hi", provider_id: "openai", source_bytes: 0 })
      .success,
    true,
  );
  // model_id 可省
  assert.equal(
    transcribedAudioSchema.safeParse({ text: "hi", provider_id: "openai", source_bytes: 3 })
      .success,
    true,
  );

  // 空文本在这一层合法：没有识别出文字由工具层用统一文案表达
  const empty = transcribedAudioSchema.safeParse({
    text: "",
    provider_id: "openai",
    source_bytes: 3,
  });
  if (!empty.success) assert.fail("空文本被拒");
  assert.equal(empty.data.text, "");
  // 这里不裁剪：裁剪发生在读回包那一层（readTranscriptionText）
  const padded = transcribedAudioSchema.safeParse({
    text: "  hi  ",
    provider_id: "openai",
    source_bytes: 3,
  });
  if (!padded.success) assert.fail("带空白的文本被拒");
  assert.equal(padded.data.text, "  hi  ");

  assert.equal(transcribedAudioSchema.safeParse({ text: "hi", source_bytes: 3 }).success, false);
  assert.equal(
    transcribedAudioSchema.safeParse({ text: "hi", provider_id: "  ", source_bytes: 3 }).success,
    false,
  );
  assert.equal(
    transcribedAudioSchema.safeParse({ text: null, provider_id: "openai", source_bytes: 3 })
      .success,
    false,
  );
  assert.equal(
    transcribedAudioSchema.safeParse({
      text: "hi",
      provider_id: "openai",
      source_bytes: 3,
      extra: 1,
    }).success,
    false,
  );
});

test("转写结果边界：source_bytes 只接受 0 与非负整数", () => {
  const withBytes = (sourceBytes: unknown) => ({
    text: "hi",
    provider_id: "openai",
    source_bytes: sourceBytes,
  });
  assert.equal(transcribedAudioSchema.safeParse(withBytes(0)).success, true);
  assert.equal(transcribedAudioSchema.safeParse(withBytes(TRANSCRIPTION_MAX_BYTES)).success, true);
  assert.equal(transcribedAudioSchema.safeParse(withBytes(-1)).success, false);
  assert.equal(transcribedAudioSchema.safeParse(withBytes(1.5)).success, false);
  assert.equal(transcribedAudioSchema.safeParse(withBytes(Number.NaN)).success, false);
  assert.equal(
    transcribedAudioSchema.safeParse(withBytes(Number.POSITIVE_INFINITY)).success,
    false,
  );
  assert.equal(transcribedAudioSchema.safeParse(withBytes("3")).success, false);
  assert.equal(transcribedAudioSchema.safeParse(withBytes(undefined)).success, false);
});

test("成本：免费记 amount 0，未知记 unknown true，两种形状不能混写", () => {
  assert.equal(transcriptionCostSchema.safeParse({ amount: 0 }).success, true);
  assert.equal(transcriptionCostSchema.safeParse({ amount: 0.0031 }).success, true);
  assert.equal(transcriptionCostSchema.safeParse({ unknown: true }).success, true);

  assert.equal(transcriptionCostSchema.safeParse({ amount: -0.01 }).success, false);
  assert.equal(transcriptionCostSchema.safeParse({ amount: Number.NaN }).success, false);
  assert.equal(
    transcriptionCostSchema.safeParse({ amount: Number.POSITIVE_INFINITY }).success,
    false,
  );
  assert.equal(transcriptionCostSchema.safeParse({ amount: 1, unknown: true }).success, false);
  assert.equal(transcriptionCostSchema.safeParse({ unknown: false }).success, false);
  assert.equal(transcriptionCostSchema.safeParse({ amount: 1, currency: "USD" }).success, false);
  // 空对象与裸数字都不是成本：未知必须显式说出来
  assert.equal(transcriptionCostSchema.safeParse({}).success, false);
  assert.equal(transcriptionCostSchema.safeParse(0).success, false);
});

test("输出信封：cost 与 transcription 缺一不可，未知字段被拒", () => {
  const valid = {
    cost: { amount: 0.0006 },
    transcription: {
      text: "已经改好了。",
      provider_id: "openai",
      model_id: "whisper-1",
      source_bytes: 204_800,
    },
  };
  assert.equal(transcribeAudioOutputSchema.safeParse(valid).success, true);

  const { cost: _cost, ...withoutCost } = valid;
  assert.equal(transcribeAudioOutputSchema.safeParse(withoutCost).success, false);
  const { transcription: _transcription, ...withoutTranscription } = valid;
  assert.equal(transcribeAudioOutputSchema.safeParse(withoutTranscription).success, false);
  assert.equal(transcribeAudioOutputSchema.safeParse({ cost: { unknown: true } }).success, false);
  assert.equal(transcribeAudioOutputSchema.safeParse({ ...valid, extra: 1 }).success, false);
});

test("输出信封：usage 可选，形状受媒体用量契约约束（stt 按分钟）", () => {
  const base = {
    cost: { unknown: true },
    transcription: { text: "hi", provider_id: "openai", source_bytes: 3 },
  };
  // 转写时长未知，所以 usage 通常是缺席的
  assert.equal(transcribeAudioOutputSchema.safeParse(base).success, true);
  assert.equal(
    transcribeAudioOutputSchema.safeParse({
      ...base,
      usage: { capability: "stt", quantity: 1.5, unit: "minute" },
    }).success,
    true,
  );
  // 与 media-usage.ts 里 usagePatch 注释的说法不同：zod 4 下可选键显式写 undefined 是合法的（等同缺席）
  assert.equal(transcribeAudioOutputSchema.safeParse({ ...base, usage: undefined }).success, true);

  assert.equal(transcribeAudioOutputSchema.safeParse({ ...base, usage: null }).success, false);
  assert.equal(
    transcribeAudioOutputSchema.safeParse({ ...base, usage: { capability: "stt", quantity: 1.5 } })
      .success,
    false,
  );
  assert.equal(
    transcribeAudioOutputSchema.safeParse({
      ...base,
      usage: { capability: "stt", quantity: -1, unit: "minute" },
    }).success,
    false,
  );
  assert.equal(
    transcribeAudioOutputSchema.safeParse({
      ...base,
      usage: { capability: "microphone", quantity: 1, unit: "minute" },
    }).success,
    false,
  );
  assert.equal(
    transcribeAudioOutputSchema.safeParse({
      ...base,
      usage: { capability: "stt", quantity: 1, unit: "minute", extra: 1 },
    }).success,
    false,
  );
});
