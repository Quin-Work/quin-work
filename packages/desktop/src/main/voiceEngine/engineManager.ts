import { toSimplifiedChinese } from "@quin/shared";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import {
  VOICE_ENGINE_MODELS,
  VOICE_ENGINE_SPEAKER_ASSET,
  VOICE_ENGINE_VAD_ASSET,
  buildHuggingFaceCandidates,
  buildSpeakerModelCandidates,
  type VoiceEngineModel,
} from "./voiceEngineAssets.js";
import {
  SHERPA_ONNX_NODE_VERSION,
  archiveRelativePath,
  buildNpmPackageCandidates,
  directorySize,
  downloadToFile,
  execFileAsync,
  extractArchiveCommand,
  isFileReady,
  pathExists,
  resolveSherpaPlatformPackage,
  sha256OfFile,
  type VoiceEngineProgress,
} from "./voiceEngineDownload.js";

/**
 * 本地语音引擎（sherpa-onnx + SenseVoice / Whisper-small）的管理器：
 * 状态检查、下载编排、本地识别与删除。
 *
 * 设计约束（2026-12-12 拍板，2026-12-14 按 huiyi 参考实现对齐）：
 * - **引擎与模型都不随安装包**：运行库取官方 npm 平台包；模型与 VAD 取 Hugging Face
 *   **散文件直链**（官方 → hf-mirror），逐个校验 SHA-256；
 * - 引擎根目录默认 `<数据目录>/voice-engine/`，模型落点、大小与哈希见 `voiceEngineAssets`；
 * - 本文件不 import electron，便于单测；IPC 与窗口校验由宿主传入。
 */

export {
  VOICE_ENGINE_MODELS,
  VOICE_ENGINE_SPEAKER_ASSET,
  VOICE_ENGINE_VAD_ASSET,
  buildHuggingFaceCandidates,
  buildSpeakerModelCandidates,
  type VoiceEngineModel,
  type VoiceEngineModelAsset,
  type VoiceEngineModelFile,
} from "./voiceEngineAssets.js";
export {
  SHERPA_ONNX_NODE_VERSION,
  archiveRelativePath,
  buildNpmPackageCandidates,
  extractArchiveCommand,
  resolveSherpaPlatformPackage,
  type VoiceEngineArch,
  type VoiceEnginePlatform,
  type VoiceEngineProgress,
} from "./voiceEngineDownload.js";

export interface VoiceEngineStatus {
  /** 运行库与所选模型的全部文件（含 VAD）都就绪才为 true。 */
  ready: boolean;
  /** 声纹模型（CAM++）是否就绪；与 ASR `ready` 相互独立（旧用户升级后 ASR 仍可用）。 */
  speakerReady: boolean;
  engineVersion: string;
  model: VoiceEngineModel;
  /** 引擎根目录（供高级用户手动放置时参考）。 */
  rootDir: string;
  /** 已占用字节数（引擎 + 模型），未安装为 0。 */
  sizeBytes: number;
  /** 最近一次下载实际使用的源；未下载为 undefined。 */
  source?: string;
}

export interface EngineManagerOptions {
  /** 引擎根目录，通常是 `<数据目录>/voice-engine`。 */
  rootDir: string;
}

/**
 * 下载 / 检查 / 删除本地语音引擎与模型。
 * `download()` 的顺序：node 薄包 → 平台原生库 → 模型文件 → VAD → 声纹模型；
 * 模型走 HF 散文件（官方 → hf-mirror），逐文件校验 SHA-256，任一失败即清理该文件并抛错。
 */
export class VoiceEngineManager {
  private readonly rootDir: string;

  constructor(options: EngineManagerOptions) {
    this.rootDir = options.rootDir;
  }

  async status(model: VoiceEngineModel = "sensevoice"): Promise<VoiceEngineStatus> {
    const hasPlatform = await pathExists(
      join(this.rootDir, "node_modules", "sherpa-onnx-node", "package.json"),
    );
    return {
      ready: hasPlatform && (await this.isModelReady(model)),
      speakerReady: await this.speakerReady(),
      engineVersion: SHERPA_ONNX_NODE_VERSION,
      model,
      rootDir: this.rootDir,
      sizeBytes: await directorySize(this.rootDir),
    };
  }

  /** 声纹模型是否就绪（与 ASR `ready` 相互独立：旧用户升级后 ASR 仍可用）。 */
  async speakerReady(): Promise<boolean> {
    return isFileReady(
      join(this.rootDir, VOICE_ENGINE_SPEAKER_ASSET.relativePath),
      VOICE_ENGINE_SPEAKER_ASSET,
    );
  }

  /** 抽取句级声纹（16 kHz 单声道 float32 → L2 归一化向量）；太短/未就绪/失败返回 null 由调用方降级。 */
  async embedSpeaker(samples: Float32Array, sampleRate = 16_000): Promise<Float32Array | null> {
    if (sampleRate !== 16_000) throw new Error(`声纹抽取只接受 16 kHz 音频（收到 ${sampleRate}）`);
    if (samples.length < 8_000) return null; // < 0.5 s 不足以认声音
    if (!(await this.speakerReady())) return null; // 模型未下载：静默降级（调用方负责提示一次）
    const clipped = samples.length > 320_000 ? samples.subarray(0, 320_000) : samples;
    const { createRequire } = await import("node:module");
    const requireFromRoot = createRequire(join(this.rootDir, "index.js"));
    const sherpa = requireFromRoot("sherpa-onnx-node") as SherpaModule;
    if (!this.speakerExtractor) {
      this.speakerExtractor = new sherpa.SpeakerEmbeddingExtractor({
        model: join(this.rootDir, VOICE_ENGINE_SPEAKER_ASSET.relativePath),
        numThreads: 2,
        provider: "cpu",
        debug: 0,
      });
    }
    const stream = this.speakerExtractor.createStream();
    stream.acceptWaveform({ sampleRate: 16_000, samples: clipped });
    stream.inputFinished();
    if (!this.speakerExtractor.isReady(stream)) return null;
    const raw = this.speakerExtractor.compute(stream);
    let norm = 0;
    for (const value of raw) norm += value * value;
    if (norm <= 0) return null;
    const scale = 1 / Math.sqrt(norm);
    const out = new Float32Array(raw.length);
    for (let index = 0; index < raw.length; index += 1) out[index] = raw[index]! * scale;
    return out;
  }

  /**
   * 只补下载声纹模型（CAM++）：老用户升级后 ASR 引擎已就绪、但缺声纹模型时使用。
   * 已就绪的文件由 downloadVerifiedFile 校验通过后直接跳过，不会重下引擎与 ASR 模型。
   */
  async ensureSpeakerModel(
    onProgress: (progress: VoiceEngineProgress) => void,
  ): Promise<VoiceEngineStatus> {
    await mkdir(this.rootDir, { recursive: true });
    const progress = (item: VoiceEngineProgress, source: string) =>
      onProgress({ ...item, source });
    await this.downloadVerifiedFile(
      buildSpeakerModelCandidates(VOICE_ENGINE_SPEAKER_ASSET.name),
      join(this.rootDir, VOICE_ENGINE_SPEAKER_ASSET.relativePath),
      VOICE_ENGINE_SPEAKER_ASSET,
      progress,
      "speaker",
      undefined,
    );
    return this.status();
  }

  /** 所选模型与 VAD 的每个文件都通过校验才算就绪。 */
  private async isModelReady(model: VoiceEngineModel): Promise<boolean> {
    const files = [...VOICE_ENGINE_MODELS[model].files, VOICE_ENGINE_VAD_ASSET];
    for (const file of files) {
      if (!(await isFileReady(join(this.rootDir, file.relativePath), file))) return false;
    }
    return true;
  }

  async remove(): Promise<void> {
    await rm(this.rootDir, { force: true, recursive: true });
    this.recognizer = undefined;
    this.recognizerKey = undefined;
    this.speakerExtractor = undefined;
  }

  private recognizer: SherpaRecognizer | undefined;
  private recognizerKey: string | undefined;
  private speakerExtractor: SherpaSpeakerExtractor | undefined;

  /**
   * 本地识别（SenseVoice 或 Whisper-small）。音频必须是 16 kHz 单声道 float32（-1..1）。
   * 引擎未下载时抛出明确错误，调用方据此回退 Provider 链路。
   */
  async transcribe(
    samples: Float32Array,
    sampleRate = 16_000,
    model: VoiceEngineModel = "sensevoice",
  ): Promise<string> {
    if (sampleRate !== 16_000) throw new Error(`本地转写只接受 16 kHz 音频（收到 ${sampleRate}）`);
    if (!(await this.isModelReady(model))) {
      throw new Error("本地语音引擎尚未下载或模型文件不完整，请重新下载");
    }
    const key = `${model}:${this.rootDir}`;
    if (!this.recognizer || this.recognizerKey !== key) {
      const { createRequire } = await import("node:module");
      const requireFromRoot = createRequire(join(this.rootDir, "index.js"));
      const sherpa = requireFromRoot("sherpa-onnx-node") as SherpaModule;
      this.recognizer = new sherpa.OfflineRecognizer(this.recognizerConfig(model));
      this.recognizerKey = key;
    }
    const stream = this.recognizer.createStream();
    stream.acceptWaveform({ sampleRate: 16_000, samples });
    this.recognizer.decode(stream);
    // Whisper 的中文输出常是繁体；统一在引擎出口转简体，下游不用各自处理。
    return toSimplifiedChinese(this.recognizer.getResult(stream).text.trim());
  }

  /** 按模型档位构建 sherpa-onnx 配置（与 huiyi `Recognizer` 的字段对齐）。 */
  private recognizerConfig(model: VoiceEngineModel): Record<string, unknown> {
    const asset = VOICE_ENGINE_MODELS[model];
    const pathOf = (suffix: string): string => {
      const file = asset.files.find((item) => item.name.endsWith(suffix));
      if (!file) throw new Error(`模型文件清单缺少 ${suffix}`);
      return join(this.rootDir, file.relativePath);
    };
    const isWhisper = model !== "sensevoice";
    const base = {
      featConfig: { sampleRate: 16_000, featureDim: 80 },
      modelConfig: {
        numThreads: 2,
        provider: "cpu",
        debug: 0,
        tokens: pathOf(isWhisper ? "-tokens.txt" : "tokens.txt"),
      },
    };
    if (isWhisper) {
      return {
        ...base,
        modelConfig: {
          ...base.modelConfig,
          whisper: {
            encoder: pathOf("-encoder.int8.onnx"),
            decoder: pathOf("-decoder.int8.onnx"),
            // 空串 = 自动判定语言（与参考实现一致）。
            language: "",
            task: "transcribe",
            tailPaddings: -1,
          },
        },
      };
    }
    return {
      ...base,
      modelConfig: {
        ...base.modelConfig,
        senseVoice: {
          model: pathOf("model.int8.onnx"),
          language: "auto",
          useInverseTextNormalization: 1,
        },
      },
    };
  }

  /**
   * 下载并解压运行库与模型。每个资产的候选源按「官方 → 镜像」顺序尝试；
   * 进度回调带上当前源，设置页据此显示「正在使用镜像」。
   */
  async download(
    model: VoiceEngineModel,
    onProgress: (progress: VoiceEngineProgress) => void,
    options: { platform?: string; arch?: string; signal?: AbortSignal } = {},
  ): Promise<VoiceEngineStatus> {
    const platform = options.platform ?? process.platform;
    const arch = options.arch ?? process.arch;
    const platformPackage = resolveSherpaPlatformPackage(platform, arch);
    if (!platformPackage) {
      throw new Error(`本地语音引擎不支持当前平台：${platform}-${arch}`);
    }
    await mkdir(this.rootDir, { recursive: true });
    const tempDir = join(this.rootDir, ".download");
    await mkdir(tempDir, { recursive: true });
    const progress = (item: VoiceEngineProgress, source: string) =>
      onProgress({ ...item, source });

    // 1) node 薄包（还包含 JS 入口与平台包解析逻辑）。
    const nodeTgz = join(tempDir, `sherpa-onnx-node-${SHERPA_ONNX_NODE_VERSION}.tgz`);
    await downloadToFile(
      buildNpmPackageCandidates("sherpa-onnx-node"),
      nodeTgz,
      progress,
      "engine",
      options.signal,
    );
    const nodeModulesRoot = join(this.rootDir, "node_modules");
    const nodePackageDir = join(nodeModulesRoot, "sherpa-onnx-node");
    // 旧版本没剥 package 前缀，解到了根目录；顺手清掉，避免占空间与混淆。
    await rm(join(this.rootDir, "package"), { force: true, recursive: true });
    await mkdir(nodePackageDir, { recursive: true });
    const nodeExtract = extractArchiveCommand(
      archiveRelativePath(this.rootDir, nodeTgz),
      archiveRelativePath(this.rootDir, nodePackageDir),
      { stripComponents: 1 },
    );
    await execFileAsync(nodeExtract.command, nodeExtract.args, { cwd: this.rootDir });
    // 2) 平台原生库。
    const platformTgz = join(tempDir, `${platformPackage}-${SHERPA_ONNX_NODE_VERSION}.tgz`);
    await downloadToFile(
      buildNpmPackageCandidates(platformPackage),
      platformTgz,
      progress,
      "engine",
      options.signal,
    );
    const nodeModulesDir = join(nodeModulesRoot, platformPackage);
    await rm(join(nodeModulesDir, "package"), { force: true, recursive: true });
    await mkdir(nodeModulesDir, { recursive: true });
    const platformExtract = extractArchiveCommand(
      archiveRelativePath(this.rootDir, platformTgz),
      archiveRelativePath(this.rootDir, nodeModulesDir),
      { stripComponents: 1 },
    );
    await execFileAsync(platformExtract.command, platformExtract.args, { cwd: this.rootDir });
    // 3) 模型文件（HF 散文件，逐个校验）。
    const asset = VOICE_ENGINE_MODELS[model];
    for (const file of asset.files) {
      await this.downloadVerifiedFile(
        buildHuggingFaceCandidates(asset.repo, file.name),
        join(this.rootDir, file.relativePath),
        file,
        progress,
        "model",
        options.signal,
      );
    }
    // 4) VAD（语音输入与会议分段共用）。
    await this.downloadVerifiedFile(
      buildHuggingFaceCandidates(VOICE_ENGINE_VAD_ASSET.repo, VOICE_ENGINE_VAD_ASSET.name),
      join(this.rootDir, VOICE_ENGINE_VAD_ASSET.relativePath),
      VOICE_ENGINE_VAD_ASSET,
      progress,
      "vad",
      options.signal,
    );
    // 5) 声纹模型（CAM++，会议说话人聚类用）。
    await this.downloadVerifiedFile(
      buildSpeakerModelCandidates(VOICE_ENGINE_SPEAKER_ASSET.name),
      join(this.rootDir, VOICE_ENGINE_SPEAKER_ASSET.relativePath),
      VOICE_ENGINE_SPEAKER_ASSET,
      progress,
      "speaker",
      options.signal,
    );

    await rm(tempDir, { force: true, recursive: true });
    return this.status(model);
  }

  /** 下载单个模型文件到 `.part`，校验通过后改名并写 `.ok`；已就绪的文件直接跳过。 */
  private async downloadVerifiedFile(
    urls: readonly string[],
    target: string,
    expected: { size: number; sha256: string },
    progress: (item: VoiceEngineProgress, source: string) => void,
    phase: VoiceEngineProgress["phase"],
    signal: AbortSignal | undefined,
  ): Promise<void> {
    if (await isFileReady(target, expected)) return;
    await mkdir(dirname(target), { recursive: true });
    const part = `${target}.part`;
    await rm(part, { force: true });
    await downloadToFile(urls, part, progress, phase, signal);
    const [size, hash] = await Promise.all([
      stat(part).then((info) => info.size),
      sha256OfFile(part),
    ]);
    if (size !== expected.size || hash !== expected.sha256) {
      await rm(part, { force: true });
      throw new Error(
        `模型文件校验失败：${basename(target)}（${size} 字节，期望 ${expected.size} 字节）`,
      );
    }
    await rename(part, target);
    await writeFile(`${target}.ok`, hash);
  }
}

interface SherpaRecognizer {
  createStream(): SherpaStream;
  decode(stream: SherpaStream): void;
  getResult(stream: SherpaStream): { text: string };
}

interface SherpaStream {
  acceptWaveform(input: { sampleRate: number; samples: Float32Array }): void;
}

interface SherpaSpeakerStream {
  acceptWaveform(input: { sampleRate: number; samples: Float32Array }): void;
  inputFinished(): void;
}

interface SherpaSpeakerExtractor {
  createStream(): SherpaSpeakerStream;
  isReady(stream: SherpaSpeakerStream): boolean;
  compute(stream: SherpaSpeakerStream): Float32Array;
}

interface SherpaModule {
  OfflineRecognizer: new (config: Record<string, unknown>) => SherpaRecognizer;
  SpeakerEmbeddingExtractor: new (config: Record<string, unknown>) => SherpaSpeakerExtractor;
}
