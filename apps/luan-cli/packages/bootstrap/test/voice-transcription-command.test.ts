import assert from "node:assert/strict";
import test from "node:test";
import type { CommandEnvelope } from "@luan/shared/luan-protocol-v4";
import { voiceTranscriptionHandlers } from "../src/luan-protocol-v4/commands/handlers/voice-transcription.js";
import type { V4CommandCoreHost } from "../src/luan-protocol-v4/commands/types.js";

/**
 * `transcribeVoice` 命令处理器（PRD-Luan-Work.md FR-14「语音输入」）。
 *
 * 这一层只做三件事，也正是这里要钉的三件事：成功把能力结果翻译成 ACK.result、
 * 能力缺席回"不支持"、业务拒绝原样带上 reason 词表与那句人话。
 * 界面下一刀要按 reasonCode 分流文案，所以词表的形状是契约的一部分。
 */

const PAYLOAD = {
  audioBase64: "T1BVUy1EVU1NWS1CWVRFUw==",
  byteLength: 16,
  extension: "webm" as const,
};

function envelopeOf(): CommandEnvelope {
  return {
    clientId: "client-1",
    commandId: "cmd-1",
    issuedAt: Date.now(),
    payload: PAYLOAD,
    sessionId: "session-1",
    type: "transcribeVoice",
  } as CommandEnvelope;
}

function hostOf(overrides: Partial<V4CommandCoreHost> = {}): V4CommandCoreHost {
  return {
    getRecord: () => ({ app: { sessionId: "session-1" } }) as never,
    ...overrides,
  } as V4CommandCoreHost;
}

test("成功：能力结果翻成 ACK.result（含模型与成本）", async () => {
  const host = hostOf({
    transcribeVoice: async (sessionId, payload) => {
      assert.equal(sessionId, "session-1");
      assert.equal(payload.extension, "webm");
      return {
        cost: { amount: 0.03 },
        modelId: "whisper-1",
        ok: true,
        providerId: "openai",
        sourceBytes: 16,
        text: "你好，世界",
      };
    },
  });

  const result = await voiceTranscriptionHandlers.transcribeVoice(host, envelopeOf());
  assert.deepEqual(result, {
    cost: { amount: 0.03 },
    modelId: "whisper-1",
    providerId: "openai",
    sourceBytes: 16,
    text: "你好，世界",
    type: "transcribeVoice",
  });
});

test("能力缺席：回能力不支持（不是业务拒绝）", async () => {
  await assert.rejects(
    () => voiceTranscriptionHandlers.transcribeVoice(hostOf(), envelopeOf()),
    (error: Error & { reasonCode?: string }) => {
      assert.equal(error.reasonCode, "fault.command.capabilityUnsupported");
      return true;
    },
  );
});

test("业务拒绝：词表进 reasonCode，端口那句话原样带上去", async () => {
  const host = hostOf({
    transcribeVoice: async () => ({
      message: "这段录音太大了（上限 512 KB）。请缩短录音后重试。",
      ok: false,
      reason: "too_large",
    }),
  });

  await assert.rejects(
    () => voiceTranscriptionHandlers.transcribeVoice(host, envelopeOf()),
    (error: Error & { reasonCode?: string }) => {
      assert.equal(error.reasonCode, "fault.command.voiceTranscriptionRejected.too_large");
      assert.match(error.message, /512 KB/u);
      return true;
    },
  );
});
