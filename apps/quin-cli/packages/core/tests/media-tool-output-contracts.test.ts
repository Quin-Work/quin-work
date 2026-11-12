import { describe, expect, it } from "vitest";
import { generateImageToolEntry } from "../src/tool/handlers/generate-image.js";
import { generateVideoToolEntry } from "../src/tool/handlers/generate-video.js";
import { speakTextToolEntry } from "../src/tool/handlers/speak-text.js";
import { transcribeAudioToolEntry } from "../src/tool/handlers/transcribe-audio.js";

/**
 * 媒体四件套的运行期输出契约。
 *
 * 回归背景：这四件工具过去只声明 provider 侧 outputSchema，没有 runtimeOutputSchema，
 * 执行器的 `validateOutput` 实际只走 JSON Schema 兜底。补齐运行期 schema 后必须证明：
 * 工具**真实会返回的每一种形状**都能通过校验，否则线上会把正常结果判成
 * 「Tool output failed runtimeOutputSchema validation」。
 */
function expectValid(entry: { runtimeOutputSchema: unknown }, output: unknown): void {
  const schema = entry.runtimeOutputSchema as {
    safeParse(value: unknown): { success: boolean; error?: { issues: unknown } };
  };
  const parsed = schema.safeParse(output);
  if (!parsed.success) {
    throw new Error(`输出未通过运行期契约：${JSON.stringify(parsed.error?.issues, null, 2)}`);
  }
  expect(parsed.success).toBe(true);
}

const costKnown = { amount: 0.12 };
const imageArtifact = {
  artifact_id: "art-1",
  byte_size: 1024,
  mime_type: "image/png",
  provider_id: "p1",
};

describe("媒体工具运行期输出契约", () => {
  it("接受 generate_image 的同步结果（含降级与用量）", () => {
    expectValid(generateImageToolEntry, { cost: costKnown, images: [imageArtifact] });
    expectValid(generateImageToolEntry, {
      cost: { unknown: true },
      images: [imageArtifact],
      usage: { capability: "image", quantity: 1, unit: "image" },
      routing: { attempted: ["p0", "p1"], downgraded: true, provider_id: "p1" },
    });
  });

  it("接受 generate_video 的同步结果与后台句柄", () => {
    const videoArtifact = {
      artifact_id: "art-2",
      byte_size: 2048,
      mime_type: "video/mp4",
      provider_id: "p1",
      seconds: 4,
    };
    expectValid(generateVideoToolEntry, {
      cost: costKnown,
      videos: [videoArtifact],
      usage: { capability: "video", quantity: 4, unit: "second" },
    });
    expectValid(generateVideoToolEntry, {
      cost: costKnown,
      videos: [videoArtifact],
      routing: { attempted: ["p0", "p1"], downgraded: true, provider_id: "p1" },
    });
    expectValid(generateVideoToolEntry, {
      backgroundTaskId: "task-1",
      response: "The video generation started in the background with ID: task-1.",
      status: "backgrounded",
    });
  });

  it("接受 speak_text 与 transcribe_audio 的结果", () => {
    expectValid(speakTextToolEntry, {
      audio: {
        artifact_id: "art-3",
        byte_size: 4096,
        chars: 1200,
        mime_type: "audio/mpeg",
        provider_id: "p1",
        voice: "alloy",
      },
      cost: costKnown,
      usage: { capability: "tts", quantity: 1.2, unit: "thousand-chars" },
    });
    expectValid(transcribeAudioToolEntry, {
      cost: costKnown,
      transcription: {
        provider_id: "p1",
        source_bytes: 8192,
        text: "hello",
      },
    });
  });

  it("拒绝自由形状之外的多余字段（防止契约悄悄放宽）", () => {
    const schema = generateImageToolEntry.runtimeOutputSchema as {
      safeParse(value: unknown): { success: boolean };
    };
    expect(schema.safeParse({ cost: costKnown, images: [imageArtifact], extra: 1 }).success).toBe(
      false,
    );
  });
});
