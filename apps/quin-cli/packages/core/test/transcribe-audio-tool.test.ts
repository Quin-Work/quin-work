import assert from "node:assert/strict";
import test from "node:test";
import {
  transcribeAudioToolEntry,
  type TranscriptionPort,
} from "../src/tool/handlers/transcribe-audio.js";

/**
 * TranscribeAudio 工具（PRD-Quin-Work.md FR-14.1 / FR-14.3）。
 *
 * 与其他生成类工具的方向相反：输入是**工作区里的文件路径**。工具层不读文件——
 * 路径、工作目录、工作区根一起交给端口，边界判定只有端口一处判据。
 */

const WORKDIR = "/workspace/project";
const ROOT = "/workspace";

async function runHandler(input: unknown, port?: TranscriptionPort) {
  return await transcribeAudioToolEntry.handler(input, {
    abortSignal: new AbortController().signal,
    toolCallId: "call-stt-1",
    workingDirectory: WORKDIR,
    workspaceRoot: ROOT,
    ...(port ? { transcriptionPort: port } : {}),
  } as never);
}

const okPort = (overrides: Record<string, unknown> = {}) =>
  ({
    async transcribe() {
      return {
        cost: { unknown: true },
        ok: true,
        transcription: {
          modelId: "whisper-1",
          providerId: "stt-provider",
          sourceBytes: 4096,
          text: "你好，世界",
        },
        ...overrides,
      } as never;
    },
  }) satisfies TranscriptionPort;

test("成功：回给模型的是文字与元数据（不是音频字节）", async () => {
  const result = (await runHandler({ language: "zh", path: "meeting.mp3" }, okPort())) as {
    result?: false;
    transcription?: Record<string, unknown>;
  };

  assert.equal(result.result, undefined);
  assert.deepEqual(result.transcription, {
    model_id: "whisper-1",
    provider_id: "stt-provider",
    source_bytes: 4096,
    text: "你好，世界",
  });
});

test("请求把路径、工作目录、工作区根与取消信号一起交给端口（边界判定只有一处）", async () => {
  let seen: Record<string, unknown> = {};
  const port = {
    async transcribe(request) {
      seen = request as never;
      return { ok: true, transcription: { providerId: "p", sourceBytes: 0, text: "" } } as never;
    },
  } satisfies TranscriptionPort;

  await runHandler({ path: "sub/audio.wav" }, port);

  assert.equal(seen["path"], "sub/audio.wav");
  assert.equal(seen["workingDirectory"], WORKDIR);
  assert.equal(seen["workspaceRoot"], ROOT);
  assert.ok(seen["signal"], "取消信号必须传下去");
});

test("端口缺席：业务失败并指路（勾「语音转写」），而不是抛异常", async () => {
  const result = (await runHandler({ path: "a.mp3" })) as {
    errorCode?: number;
    message?: string;
    result?: boolean;
  };

  assert.equal(result.result, false);
  assert.equal(result.errorCode, 2);
  assert.match(String(result.message), /not configured/i);
  assert.match(String(result.message), /语音转写/, "要告诉用户去勾哪个能力");
});

test("输入不合法：缺 path 或 path 为空白都在校验层拦住，不发出去", async () => {
  let called = 0;
  const port = {
    async transcribe() {
      called += 1;
      return { ok: true, transcription: { providerId: "p", sourceBytes: 0, text: "" } } as never;
    },
  } satisfies TranscriptionPort;

  const missing = (await runHandler({}, port)) as { errorCode?: number };
  assert.equal(missing.errorCode, 1);
  const blank = (await runHandler({ path: "   " }, port)) as { errorCode?: number };
  assert.equal(blank.errorCode, 1);
  assert.equal(called, 0);
});

test("端口失败：原样带上原因（例如越界或格式不支持）", async () => {
  const port = {
    async transcribe() {
      return { message: "拒绝读取工作区之外的文件：../secret.mp3", ok: false } as never;
    },
  } satisfies TranscriptionPort;

  const result = (await runHandler({ path: "../secret.mp3" }, port)) as {
    errorCode?: number;
    message?: string;
  };
  assert.equal(result.errorCode, 3);
  assert.match(String(result.message), /工作区之外/);
});

test("未知成本原样透传：按分钟计费但时长未知时不许编一个数", async () => {
  const result = (await runHandler({ path: "a.mp3" }, okPort())) as { cost?: unknown };
  assert.deepEqual(result.cost, { unknown: true });
});
