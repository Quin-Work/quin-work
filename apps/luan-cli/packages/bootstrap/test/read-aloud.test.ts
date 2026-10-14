import assert from "node:assert/strict";
import test from "node:test";
import type { SpeechGenerationPort, ToolArtifactStorePort } from "@luan/contracts";
import { READ_ALOUD_MAX_AUDIO_BYTES, READ_ALOUD_MAX_CHARS } from "@luan/shared/luan-protocol-v4";
import { readAloudText } from "../src/app/read-aloud.js";

/**
 * 朗读（PRD-Luan-Work.md FR-14.8）的服务端那一半。
 *
 * 断言集中在"什么情况下**不该**把音频发回去"：超过内联上限、读不回字节、端口报错——
 * 这三种都必须拒得清楚，而不是发一段坏音频或者发一半。
 * 成功路径要同时钉住三样都在：内联字节、artifact 引用、成本。
 */

const AUDIO_BYTES = new TextEncoder().encode("MP3-DUMMY");

function speechPortOf(
  outcome: Awaited<ReturnType<SpeechGenerationPort["synthesize"]>>,
  seen: { text?: string; toolCallId?: string } = {},
): Pick<SpeechGenerationPort, "synthesize"> {
  return {
    async synthesize(request) {
      seen.text = request.text;
      seen.toolCallId = request.toolCallId;
      return outcome;
    },
  };
}

function storeOf(spec: { bytes?: Uint8Array; fail?: Error } = {}): {
  reads: string[];
  port: Pick<ToolArtifactStorePort, "readToolResultBinaryArtifact">;
} {
  const reads: string[] = [];
  return {
    reads,
    port: {
      async readToolResultBinaryArtifact(request) {
        reads.push(request.uri);
        if (spec.fail) throw spec.fail;
        return {
          bytes: spec.bytes ?? AUDIO_BYTES,
          contentType: "audio/mpeg",
          uri: request.uri,
        };
      },
    },
  };
}

const OK_AUDIO = {
  artifactId: "tool-result-1",
  artifactUri: "luan-artifact://session-1/tool-result-1",
  byteSize: AUDIO_BYTES.byteLength,
  chars: 4,
  mimeType: "audio/mpeg",
  providerId: "openai",
  voice: "alloy",
};

test("成功：内联字节 + 引用 + 成本三样都在，读回用的是端口给的 uri", async () => {
  const seen: { text?: string; toolCallId?: string } = {};
  const store = storeOf();
  const result = await readAloudText({
    artifactStore: store.port,
    speechPort: speechPortOf({ audio: OK_AUDIO, cost: { amount: 0.01 }, ok: true }, seen),
    text: "读我",
  });

  assert.equal(result.ok, true);
  assert.equal(result.ok ? result.audioBase64 : null, Buffer.from(AUDIO_BYTES).toString("base64"));
  assert.equal(result.ok ? result.artifactId : null, "tool-result-1");
  assert.equal(result.ok && "amount" in result.cost ? result.cost.amount : null, 0.01);
  assert.deepEqual(store.reads, ["luan-artifact://session-1/tool-result-1"]);
  // 每次朗读都有独立的工具调用 id，产物不会互相覆盖
  assert.match(seen.toolCallId ?? "", /^read-aloud-/u);
});

test("端口缺席 / 端口没有给 uri：都按 synthesize_failed 拒，不读字节", async () => {
  const noPort = await readAloudText({ artifactStore: storeOf().port, text: "读我" });
  assert.equal(noPort.ok, false);
  assert.equal(noPort.ok ? null : noPort.reason, "synthesize_failed");

  const store = storeOf();
  const noUri = await readAloudText({
    artifactStore: store.port,
    speechPort: speechPortOf({
      audio: { ...OK_AUDIO, artifactUri: undefined },
      cost: { unknown: true },
      ok: true,
    }),
    text: "读我",
  });
  assert.equal(noUri.ok, false);
  assert.equal(noUri.ok ? null : noUri.reason, "synthesize_failed");
  assert.deepEqual(store.reads, []);
});

test("内联上限：超限按 audio_too_large 拒（不截断音频、也不去读字节）", async () => {
  const store = storeOf();
  const result = await readAloudText({
    artifactStore: store.port,
    speechPort: speechPortOf({
      audio: { ...OK_AUDIO, byteSize: READ_ALOUD_MAX_AUDIO_BYTES + 1 },
      cost: { unknown: true },
      ok: true,
    }),
    text: "读我",
  });

  assert.equal(result.ok, false);
  assert.equal(result.ok ? null : result.reason, "audio_too_large");
  assert.match(result.ok ? "" : (result.message ?? ""), /超过单段朗读上限/u);
  assert.deepEqual(store.reads, []);
});

test("字数上限：在模块里也判一次（schema 回的是协议错误，这里回的是能展示的话）", async () => {
  const result = await readAloudText({
    artifactStore: storeOf().port,
    speechPort: speechPortOf({ message: "不该走到这里", ok: false }),
    text: "甲".repeat(READ_ALOUD_MAX_CHARS + 1),
  });

  assert.equal(result.ok, false);
  assert.equal(result.ok ? null : result.reason, "text_too_long");
});

test("端口报错与读回失败：原样把话带上去，且都归到 synthesize_failed", async () => {
  const providerMissing = await readAloudText({
    artifactStore: storeOf().port,
    speechPort: speechPortOf({ message: "没有可用于「语音合成」的 provider。", ok: false }),
    text: "读我",
  });
  assert.equal(providerMissing.ok ? null : providerMissing.message, "没有可用于「语音合成」的 provider。");

  const readFailed = await readAloudText({
    artifactStore: storeOf({ fail: new Error("Tool artifact not found") }).port,
    speechPort: speechPortOf({ audio: OK_AUDIO, cost: { unknown: true }, ok: true }),
    text: "读我",
  });
  assert.equal(readFailed.ok, false);
  assert.match(readFailed.ok ? "" : (readFailed.message ?? ""), /not found/u);
});
