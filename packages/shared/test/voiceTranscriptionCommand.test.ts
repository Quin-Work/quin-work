import assert from "node:assert/strict";
import test from "node:test";
import {
  commandResultSchema,
  parseCommandEnvelope,
  VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES,
} from "../src/luan-protocol-v4/index.js";

/**
 * `transcribeVoice` 命令的协议面（PRD-Luan-Work.md FR-14「语音输入」）。
 *
 * 断言全部落在**信封校验**上：载荷是 GUI 送来的原始字节摘要，服务端在解码之前只能靠
 * 这几个字段挡住明显不合法的东西（扩展名、声明的字节数），所以每一条拒都必须在这里生效。
 * 另外钉住结果的两种成本形状——按分钟计费而时长未知时是 `unknown`，不是 0。
 */

function envelopeOf(payload: unknown) {
  return {
    clientId: "client-1",
    commandId: "cmd-1",
    issuedAt: Date.now(),
    payload,
    sessionId: "session-1",
    type: "transcribeVoice",
  };
}

const GOOD_PAYLOAD = {
  audioBase64: "T1BVUy1EVU1NWS1CWVRFUw==",
  byteLength: 16,
  extension: "webm",
};

test("合法载荷：通过信封校验，且扩展名白名单之外的格式被拒", () => {
  const ok = parseCommandEnvelope(envelopeOf(GOOD_PAYLOAD));
  assert.equal(ok.ok, true);

  const badExtension = parseCommandEnvelope(
    envelopeOf({ ...GOOD_PAYLOAD, extension: "exe" }),
  );
  assert.equal(badExtension.ok, false);

  // 扩展名是必填的：没给容器格式，服务端就得猜，猜错等于把二进制当音频发出去。
  const missingExtension = parseCommandEnvelope(
    envelopeOf({ audioBase64: GOOD_PAYLOAD.audioBase64, byteLength: 16 }),
  );
  assert.equal(missingExtension.ok, false);
});

test("声明的字节数超过上限：信封层就拒（服务端不必先解码一遍）", () => {
  const tooLarge = parseCommandEnvelope(
    envelopeOf({ ...GOOD_PAYLOAD, byteLength: VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES + 1 }),
  );
  assert.equal(tooLarge.ok, false);

  const atLimit = parseCommandEnvelope(
    envelopeOf({ ...GOOD_PAYLOAD, byteLength: VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES }),
  );
  assert.equal(atLimit.ok, true);
});

test("结果：识别出的文字 + 成本（unknown 与金额都认）", () => {
  const unknown = commandResultSchema.safeParse({
    cost: { unknown: true },
    providerId: "openai",
    sourceBytes: 16,
    text: "你好",
    type: "transcribeVoice",
  });
  assert.equal(unknown.success, true);

  const amount = commandResultSchema.safeParse({
    cost: { amount: 0.02 },
    modelId: "whisper-1",
    providerId: "openai",
    sourceBytes: 16,
    text: "你好",
    type: "transcribeVoice",
  });
  assert.equal(amount.success, true);

  // 成本不能缺席：算不出来要说 unknown，不能省掉这个字段让 UI 分不清"免费"与"没算"。
  const missingCost = commandResultSchema.safeParse({
    providerId: "openai",
    sourceBytes: 16,
    text: "你好",
    type: "transcribeVoice",
  });
  assert.equal(missingCost.success, false);
});
