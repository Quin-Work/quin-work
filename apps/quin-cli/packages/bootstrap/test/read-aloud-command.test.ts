import assert from "node:assert/strict";
import test from "node:test";
import type { CommandEnvelope } from "@quin/shared/quin-protocol-v4";
import { readAloudHandlers } from "../src/quin-protocol-v4/commands/handlers/read-aloud.js";
import type { V4CommandCoreHost } from "../src/quin-protocol-v4/commands/types.js";

/**
 * `speakText` 命令处理器（PRD-Quin-Work.md FR-14.8 朗读）。
 *
 * 这一层只做三件事，也正是这里要钉的三件事：成功把能力结果翻成 ACK.result、
 * 能力缺席回"不支持"、业务拒绝原样带上 reason 词表与那句人话（界面按 reasonCode 分流文案）。
 */

function envelopeOf(): CommandEnvelope {
  return {
    clientId: "client-1",
    commandId: "cmd-1",
    issuedAt: Date.now(),
    payload: { text: "读我" },
    sessionId: "session-1",
    type: "speakText",
  } as CommandEnvelope;
}

function hostOf(overrides: Partial<V4CommandCoreHost> = {}): V4CommandCoreHost {
  return {
    getRecord: () => ({ app: { sessionId: "session-1" } }) as never,
    ...overrides,
  } as V4CommandCoreHost;
}

test("成功：内联音频进 ACK.result（成本与引用都在）", async () => {
  const host = hostOf({
    speakText: async (sessionId, payload) => {
      assert.equal(sessionId, "session-1");
      assert.equal(payload.text, "读我");
      return {
        artifactId: "tool-result-1",
        audioBase64: "QUJD",
        byteSize: 3,
        chars: 2,
        cost: { unknown: true },
        mimeType: "audio/mpeg",
        ok: true,
        providerId: "openai",
        voice: "alloy",
      };
    },
  });

  const result = await readAloudHandlers.speakText(host, envelopeOf());
  assert.deepEqual(result, {
    artifactId: "tool-result-1",
    audioBase64: "QUJD",
    byteSize: 3,
    chars: 2,
    cost: { unknown: true },
    mimeType: "audio/mpeg",
    providerId: "openai",
    type: "speakText",
    voice: "alloy",
  });
});

test("能力缺席：回能力不支持（不是业务拒绝）", async () => {
  await assert.rejects(
    () => readAloudHandlers.speakText(hostOf(), envelopeOf()),
    (error: Error & { reasonCode?: string }) => {
      assert.equal(error.reasonCode, "fault.command.capabilityUnsupported");
      return true;
    },
  );
});

test("业务拒绝：词表进 reasonCode，端口那句话原样带上去", async () => {
  const host = hostOf({
    speakText: async () => ({
      message: "没有可用于「语音合成」的 provider。",
      ok: false,
      reason: "synthesize_failed",
    }),
  });

  await assert.rejects(
    () => readAloudHandlers.speakText(host, envelopeOf()),
    (error: Error & { reasonCode?: string }) => {
      assert.equal(error.reasonCode, "fault.command.readAloudRejected.synthesize_failed");
      assert.match(error.message, /语音合成/u);
      return true;
    },
  );
});
