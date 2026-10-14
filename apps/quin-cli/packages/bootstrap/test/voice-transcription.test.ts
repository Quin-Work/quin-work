import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { TranscriptionOutcome, TranscriptionPort } from "@quin/contracts";
import { VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES } from "@quin/shared/quin-protocol-v4";
import {
  decodeVoiceAudio,
  transcribeVoiceRecording,
  VOICE_RECORDING_DIRECTORY,
} from "../src/app/voice-transcription.js";

/**
 * 桌面语音输入（PRD-Quin-Work.md FR-14「语音输入」）的字节侧。
 *
 * 这里盯三件事：
 * 1. **落点必须在工作区内**——转写端口按路径读文件，录音写在外面会被端口拒；
 * 2. **用完即删**——用户按下的是一次转写，不是"把录音存进仓库"；
 * 3. 拒绝要**说得出原因**（too_large / invalid_audio / transcribe_failed），
 *    且明显不合法时不该白写一次盘、白调一次网络。
 */

const AUDIO_BYTES = new TextEncoder().encode("OPUS-DUMMY-BYTES");
const AUDIO_BASE64 = Buffer.from(AUDIO_BYTES).toString("base64");

interface SeenCall {
  path?: string;
  workspaceRoot?: string;
}

async function withWorkspace<T>(run: (workspaceRoot: string) => Promise<T>): Promise<T> {
  const workspaceRoot = await mkdtemp(join(tmpdir(), "quin-voice-"));
  try {
    return await run(workspaceRoot);
  } finally {
    await rm(workspaceRoot, { force: true, recursive: true });
  }
}

/** 记账版端口：记下收到的请求，回一个固定结果。 */
function portOf(
  outcome: TranscriptionOutcome,
  seen: SeenCall = {},
): Pick<TranscriptionPort, "transcribe"> {
  return {
    async transcribe(request) {
      seen.path = request.path;
      seen.workspaceRoot = request.workspaceRoot;
      return outcome;
    },
  };
}

function neverCalledPort(seen: { called?: boolean } = {}): Pick<TranscriptionPort, "transcribe"> {
  return {
    async transcribe() {
      seen.called = true;
      throw new Error("端口不该被调用");
    },
  };
}

test("转写成功：录音写进工作区、端口拿到该路径、用完即删", async () => {
  await withWorkspace(async (workspaceRoot) => {
    const seen: SeenCall & { existsDuringCall?: boolean } = {};
    const port: Pick<TranscriptionPort, "transcribe"> = {
      async transcribe(request) {
        seen.path = request.path;
        seen.workspaceRoot = request.workspaceRoot;
        seen.existsDuringCall = existsSync(request.path);
        return {
          cost: { amount: 0.02 },
          ok: true,
          transcription: {
            modelId: "whisper-1",
            providerId: "openai",
            sourceBytes: AUDIO_BYTES.byteLength,
            text: "你好",
          },
        };
      },
    };

    const result = await transcribeVoiceRecording({
      audioBase64: AUDIO_BASE64,
      byteLength: AUDIO_BYTES.byteLength,
      extension: "webm",
      transcriptionPort: port,
      workspaceRoot,
    });

    assert.equal(result.ok, true);
    assert.equal(result.ok ? result.text : null, "你好");
    assert.equal(result.ok ? result.providerId : null, "openai");
    assert.equal(result.ok && "amount" in result.cost ? result.cost.amount : null, 0.02);
    assert.equal(seen.workspaceRoot, workspaceRoot);
    assert.ok(seen.path?.startsWith(join(workspaceRoot, VOICE_RECORDING_DIRECTORY)));
    assert.ok(seen.path?.endsWith(".webm"));
    // 端口是在文件写好之后被调的
    assert.equal(seen.existsDuringCall, true);
    // ……而调用结束后录音必须已经删掉
    assert.equal(existsSync(seen.path ?? ""), false);
    const voiceDir = join(workspaceRoot, VOICE_RECORDING_DIRECTORY);
    assert.deepEqual(await readdir(voiceDir).catch(() => []), []);
  });
});

test("声明的字节数超过上限：不落盘、不调端口", async () => {
  await withWorkspace(async (workspaceRoot) => {
    const seen: { called?: boolean } = {};
    const result = await transcribeVoiceRecording({
      audioBase64: AUDIO_BASE64,
      byteLength: VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES + 1,
      extension: "webm",
      transcriptionPort: neverCalledPort(seen),
      workspaceRoot,
    });

    assert.equal(result.ok, false);
    assert.equal(result.ok ? null : result.reason, "too_large");
    assert.equal(seen.called, undefined);
    assert.equal(existsSync(join(workspaceRoot, VOICE_RECORDING_DIRECTORY)), false);
  });
});

test("声明与实际不符：按 invalid_audio 拒，不落盘", async () => {
  await withWorkspace(async (workspaceRoot) => {
    const seen: { called?: boolean } = {};
    const result = await transcribeVoiceRecording({
      audioBase64: AUDIO_BASE64,
      byteLength: AUDIO_BYTES.byteLength + 3,
      extension: "webm",
      transcriptionPort: neverCalledPort(seen),
      workspaceRoot,
    });

    assert.equal(result.ok, false);
    assert.equal(result.ok ? null : result.reason, "invalid_audio");
    assert.equal(seen.called, undefined);
    assert.equal(existsSync(join(workspaceRoot, VOICE_RECORDING_DIRECTORY)), false);
  });
});

test("端口缺席：transcribe_failed，且不写盘", async () => {
  await withWorkspace(async (workspaceRoot) => {
    const result = await transcribeVoiceRecording({
      audioBase64: AUDIO_BASE64,
      byteLength: AUDIO_BYTES.byteLength,
      extension: "webm",
      workspaceRoot,
    });

    assert.equal(result.ok, false);
    assert.equal(result.ok ? null : result.reason, "transcribe_failed");
    assert.equal(existsSync(join(workspaceRoot, VOICE_RECORDING_DIRECTORY)), false);
  });
});

test("端口报错（没勾语音转写能力的 provider）：原样把话带上去，且录音仍被清掉", async () => {
  await withWorkspace(async (workspaceRoot) => {
    const seen: SeenCall = {};
    const result = await transcribeVoiceRecording({
      audioBase64: AUDIO_BASE64,
      byteLength: AUDIO_BYTES.byteLength,
      extension: "webm",
      transcriptionPort: portOf({ message: "没有可用于「语音转写」的 provider。", ok: false }, seen),
      workspaceRoot,
    });

    assert.equal(result.ok, false);
    assert.equal(result.ok ? null : result.reason, "transcribe_failed");
    assert.equal(result.ok ? null : result.message, "没有可用于「语音转写」的 provider。");
    assert.equal(existsSync(seen.path ?? ""), false);
  });
});

test("扩展名不在白名单：按 invalid_audio 拒（schema 之外，模块自己也要判）", async () => {
  await withWorkspace(async (workspaceRoot) => {
    const result = await transcribeVoiceRecording({
      audioBase64: AUDIO_BASE64,
      byteLength: AUDIO_BYTES.byteLength,
      extension: "exe" as never,
      transcriptionPort: portOf({ message: "不该走到这里", ok: false }),
      workspaceRoot,
    });

    assert.equal(result.ok, false);
    assert.equal(result.ok ? null : result.reason, "invalid_audio");
  });
});

test("空的 base64：invalid_audio", () => {
  const decoded = decodeVoiceAudio({ audioBase64: "", byteLength: 1 });
  assert.equal(decoded.ok, false);
  assert.equal(decoded.ok ? null : decoded.reason, "invalid_audio");
});
