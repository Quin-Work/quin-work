import assert from "node:assert/strict";
import test from "node:test";
import { speakTextToolEntry, type SpeechGenerationPort } from "../src/tool/handlers/speak-text.js";

/**
 * SpeakText 工具（PRD-Quin-Work.md FR-14.5 / FR-14.7）。
 *
 * 与图像/视频工具同构：校验输入、把请求交给端口（含取消信号与 toolCallId）、
 * 把结果映射成**不带字节**的引用与元数据。音频比图像更容易吃掉上下文，这条尤其重要。
 */

async function runHandler(input: unknown, port?: SpeechGenerationPort) {
  return await speakTextToolEntry.handler(input, {
    abortSignal: new AbortController().signal,
    toolCallId: "call-tts-1",
    ...(port ? { speechGenerationPort: port } : {}),
  } as never);
}

const okPort = (overrides: Record<string, unknown> = {}) =>
  ({
    async synthesize() {
      return {
        audio: {
          artifactId: "artifact-a1",
          byteSize: 24_576,
          chars: 12,
          mimeType: "audio/mpeg",
          modelId: "tts-1",
          providerId: "tts-provider",
          voice: "alloy",
        },
        cost: { amount: 0.024 },
        ok: true,
        ...overrides,
      } as never;
    },
  }) satisfies SpeechGenerationPort;

test("成功：映射成 artifact 引用 + 元数据，且不带音频字节", async () => {
  const result = (await runHandler({ text: "你好，世界" }, okPort())) as {
    audio?: Record<string, unknown>;
    cost?: unknown;
    result?: false;
  };

  assert.equal(result.result, undefined);
  assert.deepEqual(result.cost, { amount: 0.024 });
  assert.deepEqual(result.audio, {
    artifact_id: "artifact-a1",
    byte_size: 24_576,
    chars: 12,
    mime_type: "audio/mpeg",
    model_id: "tts-1",
    provider_id: "tts-provider",
    voice: "alloy",
  });
  assert.equal(
    Object.hasOwn(result.audio ?? {}, "base64"),
    false,
    "字节进 artifact：输出里不许出现 base64",
  );
});

test("端口缺席：业务失败并指路（勾「语音合成」），而不是抛异常", async () => {
  const result = (await runHandler({ text: "x" })) as {
    errorCode?: number;
    message?: string;
    result?: boolean;
  };

  assert.equal(result.result, false);
  assert.equal(result.errorCode, 2);
  assert.match(String(result.message), /not configured/i);
  assert.match(String(result.message), /语音合成/, "要告诉用户去勾哪个能力");
});

test("输入不合法：空白文本与超长文本都在校验层拦住，不发出去", async () => {
  let called = 0;
  const port = {
    async synthesize() {
      called += 1;
      return { audio: {}, ok: true } as never;
    },
  } satisfies SpeechGenerationPort;

  const blank = (await runHandler({ text: "   " }, port)) as { errorCode?: number };
  assert.equal(blank.errorCode, 1);

  const tooLong = (await runHandler({ text: "字".repeat(4_001) }, port)) as { errorCode?: number };
  assert.equal(tooLong.errorCode, 1, "超长要用户自己分段，工具不偷偷截断");
  assert.equal(called, 0);
});

test("请求把取消信号与 toolCallId 一起交给端口", async () => {
  let seen: { signal?: AbortSignal; toolCallId?: string } = {};
  const port = {
    async synthesize(request) {
      seen = { signal: request.signal, toolCallId: request.toolCallId };
      return { audio: {}, cost: { unknown: true }, ok: true } as never;
    },
  } satisfies SpeechGenerationPort;

  await runHandler({ text: "你好" }, port);

  assert.equal(seen.toolCallId, "call-tts-1");
  assert.ok(seen.signal, "取消信号必须传下去");
});

test("端口失败与未知成本：都原样传给模型", async () => {
  const failing = {
    async synthesize() {
      return { message: "provider「tts-1」没有声明语音合成能力", ok: false } as never;
    },
  } satisfies SpeechGenerationPort;

  const failed = (await runHandler({ text: "x" }, failing)) as {
    errorCode?: number;
    message?: string;
  };
  assert.equal(failed.errorCode, 3);
  assert.match(String(failed.message), /语音合成能力/);

  const unknown = (await runHandler({ text: "x" }, okPort({ cost: { unknown: true } }))) as {
    cost?: unknown;
  };
  assert.deepEqual(unknown.cost, { unknown: true });
});
