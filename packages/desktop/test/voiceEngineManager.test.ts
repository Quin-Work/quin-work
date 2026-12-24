import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  archiveRelativePath,
  buildHuggingFaceCandidates,
  buildNpmPackageCandidates,
  buildSpeakerModelCandidates,
  extractArchiveCommand,
  resolveSherpaPlatformPackage,
  VoiceEngineManager,
  VOICE_ENGINE_MODELS,
  VOICE_ENGINE_SPEAKER_ASSET,
  VOICE_ENGINE_VAD_ASSET,
} from "../src/main/voiceEngine/engineManager.js";

const tempRoots: string[] = [];

async function makeTempRoot(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-voice-engine-"));
  tempRoots.push(dir);
  return dir;
}

afterAll(async () => {
  for (const dir of tempRoots) await rm(dir, { force: true, recursive: true });
});

describe("voice engine assets", () => {
  it("平台原生库映射覆盖三端，未知组合返回 null", () => {
    expect(resolveSherpaPlatformPackage("win32", "x64")).toBe("sherpa-onnx-win-x64");
    expect(resolveSherpaPlatformPackage("darwin", "arm64")).toBe("sherpa-onnx-darwin-arm64");
    expect(resolveSherpaPlatformPackage("linux", "x64")).toBe("sherpa-onnx-linux-x64");
    expect(resolveSherpaPlatformPackage("freebsd", "x64")).toBeNull();
  });

  it("npm 候选源官方优先、镜像兜底", () => {
    const candidates = buildNpmPackageCandidates("sherpa-onnx-node");
    expect(candidates[0]).toBe(
      "https://registry.npmjs.org/sherpa-onnx-node/-/sherpa-onnx-node-2.0.4.tgz",
    );
    expect(candidates).toContain(
      "https://registry.npmmirror.com/sherpa-onnx-node/-/sherpa-onnx-node-2.0.4.tgz",
    );
  });

  it("模型走 HF 散文件：官方优先、hf-mirror 兜底", () => {
    const candidates = buildHuggingFaceCandidates(
      VOICE_ENGINE_MODELS.sensevoice.repo,
      "tokens.txt",
    );
    expect(candidates[0]).toContain("huggingface.co");
    expect(candidates[0]).toContain("sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17");
    expect(candidates[1]).toContain("hf-mirror.com");
  });

  it("解压命令只依赖系统 tar：tgz 用 -xzf，tar.bz2 用 -xjf", () => {
    expect(extractArchiveCommand("/tmp/a.tgz", "/tmp/out").args[0]).toBe("-xzf");
    expect(extractArchiveCommand("/tmp/a.tar.bz2", "/tmp/out").args[0]).toBe("-xjf");
  });

  it("npm tgz 解压剥掉 package 前缀，模块才能被 node_modules 解析到", () => {
    expect(extractArchiveCommand("/tmp/a.tgz", "/tmp/out", { stripComponents: 1 }).args).toContain(
      "--strip-components=1",
    );
  });

  it("解压参数用相对路径：Windows 盘符冒号不会被 GNU tar 当成远程主机", () => {
    const root = join(tmpdir(), "quin-voice-engine-root");
    expect(archiveRelativePath(root, join(root, ".download", "a.tgz"))).toBe(".download/a.tgz");
    expect(archiveRelativePath(root, join(root, "node_modules", "sherpa-onnx-win-x64"))).toBe(
      "node_modules/sherpa-onnx-win-x64",
    );
    expect(archiveRelativePath(root, root)).toBe(".");
  });

  it("模型与 VAD 文件清单带大小与 SHA-256（下载后校验的依据）", () => {
    const sense = VOICE_ENGINE_MODELS.sensevoice;
    expect(sense.files.map((file) => file.name)).toEqual(["model.int8.onnx", "tokens.txt"]);
    expect(sense.files.every((file) => file.size > 0 && /^[0-9a-f]{64}$/u.test(file.sha256))).toBe(
      true,
    );
    expect(VOICE_ENGINE_MODELS["whisper-small"].files.map((file) => file.name)).toEqual([
      "small-encoder.int8.onnx",
      "small-decoder.int8.onnx",
      "small-tokens.txt",
    ]);
    expect(VOICE_ENGINE_VAD_ASSET.relativePath).toBe("models/silero_vad.onnx");
    expect(VOICE_ENGINE_VAD_ASSET.size).toBe(1_807_522);
  });

  it("status 在空目录为未就绪，remove 删除整个引擎目录", async () => {
    const root = await makeTempRoot();
    const engineDir = join(root, "voice-engine");
    const manager = new VoiceEngineManager({ rootDir: engineDir });
    const before = await manager.status("sensevoice");
    expect(before.ready).toBe(false);
    expect(before.sizeBytes).toBe(0);

    await mkdir(engineDir, { recursive: true });
    await writeFile(join(engineDir, "marker.bin"), new Uint8Array([1, 2, 3]));
    const sized = await manager.status("sensevoice");
    expect(sized.sizeBytes).toBe(3);

    await manager.remove();
    await expect(stat(engineDir)).rejects.toThrow();
  });
});

describe("声纹模型资产（CAM++）", () => {
  it("候选源：GitHub release 官方在前，hf-mirror 在后", () => {
    const candidates = buildSpeakerModelCandidates(VOICE_ENGINE_SPEAKER_ASSET.name);
    expect(candidates[0]).toBe(
      "https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx",
    );
    expect(candidates[1]).toBe(
      "https://hf-mirror.com/csukuangfj/speaker-embedding-models/resolve/main/3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx",
    );
    expect(VOICE_ENGINE_SPEAKER_ASSET.size).toBe(28_281_139);
    expect(VOICE_ENGINE_SPEAKER_ASSET.relativePath).toBe("models/speaker/campplus.onnx");
  });

  it("embedSpeaker：太短返回 null；非 16 kHz 抛错；模型缺失返回 null", async () => {
    const root = await makeTempRoot();
    const manager = new VoiceEngineManager({ rootDir: root });
    expect(await manager.speakerReady()).toBe(false);
    await expect(manager.embedSpeaker(new Float32Array(16_000), 8_000)).rejects.toThrow("16 kHz");
    expect(await manager.embedSpeaker(new Float32Array(4_000))).toBeNull();
    expect(await manager.embedSpeaker(new Float32Array(16_000))).toBeNull();
  });
});
