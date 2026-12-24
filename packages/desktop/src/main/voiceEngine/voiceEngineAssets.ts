/**
 * 本地语音引擎的模型资产清单（下载源、落点、大小、SHA-256）。
 *
 * 与 huiyi 参考实现的 `ModelStore` 使用同一组 Hugging Face 仓库与校验值：
 * sherpa-onnx 官方发布的**散文件**（不是 GitHub release 的 tar.bz2）。
 * 拆成单独文件是为了让 `engineManager` 保持可读，也便于资产更新时只改这里。
 */

export type VoiceEngineModel = "sensevoice" | "whisper-base" | "whisper-small";

/** HF 仓库路径（`resolve/main` 之前的部分）。 */
const HF_SENSE_VOICE = "csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17/resolve/main";
const HF_WHISPER_BASE = "csukuangfj/sherpa-onnx-whisper-base/resolve/main";
const HF_WHISPER_SMALL = "csukuangfj/sherpa-onnx-whisper-small/resolve/main";
const HF_VAD = "csukuangfj/vad/resolve/main";

/** HF 仓库内文件的候选链：官方在前、国内镜像在后（与设置页「官方优先、镜像兜底」同口径）。 */
export function buildHuggingFaceCandidates(repo: string, file: string): string[] {
  return [`https://huggingface.co/${repo}/${file}`, `https://hf-mirror.com/${repo}/${file}`];
}

/** 一个模型文件：落点、HF 文件名、校验值。`size` / `sha256` 与参考实现一致。 */
export interface VoiceEngineModelFile {
  /** 相对引擎根目录的落点（含子目录）。 */
  relativePath: string;
  /** Hugging Face 仓库内文件名。 */
  name: string;
  size: number;
  sha256: string;
}

export interface VoiceEngineModelAsset {
  repo: string;
  files: readonly VoiceEngineModelFile[];
}

export const VOICE_ENGINE_MODELS: Record<VoiceEngineModel, VoiceEngineModelAsset> = {
  sensevoice: {
    repo: HF_SENSE_VOICE,
    files: [
      {
        relativePath: "models/sense-voice/model.int8.onnx",
        name: "model.int8.onnx",
        size: 239_233_841,
        sha256: "c71f0ce00bec95b07744e116345e33d8cbbe08cef896382cf907bf4b51a2cd51",
      },
      {
        relativePath: "models/sense-voice/tokens.txt",
        name: "tokens.txt",
        size: 315_894,
        sha256: "f449eb28dc567533d7fa59be34e2abca8784f771850c78a47fb731a31429a1dc",
      },
    ],
  },
  "whisper-base": {
    repo: HF_WHISPER_BASE,
    files: [
      {
        relativePath: "models/whisper-base/base-encoder.int8.onnx",
        name: "base-encoder.int8.onnx",
        size: 29_120_534,
        sha256: "0b8fb1304b6109976038efff5ace81720e00386f3ff6b54ee8c75291ca0a1e11",
      },
      {
        relativePath: "models/whisper-base/base-decoder.int8.onnx",
        name: "base-decoder.int8.onnx",
        size: 130_672_026,
        sha256: "9759d217388a01b3a4c7c15533201067b48ae819c4daafc8624e64b9409dc02d",
      },
      {
        relativePath: "models/whisper-base/base-tokens.txt",
        name: "base-tokens.txt",
        size: 816_730,
        sha256: "b34b360dbb493e781e479794586d661700670d65564001f23024971d1f2fa126",
      },
    ],
  },
  "whisper-small": {
    repo: HF_WHISPER_SMALL,
    files: [
      {
        relativePath: "models/whisper-small/small-encoder.int8.onnx",
        name: "small-encoder.int8.onnx",
        size: 112_442_483,
        sha256: "4cbe7b22fa9026b843b60a68640c747de05bafb1a11b57edc0e66c232d9f33a9",
      },
      {
        relativePath: "models/whisper-small/small-decoder.int8.onnx",
        name: "small-decoder.int8.onnx",
        size: 262_226_114,
        sha256: "acad50b5c782696e91b55914cc5ab4f756f1532f76e22aa6fc615f39fb69a8ee",
      },
      {
        relativePath: "models/whisper-small/small-tokens.txt",
        name: "small-tokens.txt",
        size: 816_730,
        sha256: "b34b360dbb493e781e479794586d661700670d65564001f23024971d1f2fa126",
      },
    ],
  },
};

/** Silero VAD：语音输入与会议分段共用；同样从 HF 取（镜像服务的是同一个文件）。 */
export const VOICE_ENGINE_VAD_ASSET: VoiceEngineModelFile & { repo: string } = {
  repo: HF_VAD,
  relativePath: "models/silero_vad.onnx",
  name: "silero_vad.onnx",
  size: 1_807_522,
  sha256: "a35ebf52fd3ce5f1469b2a36158dba761bc47b973ea3382b3186ca15b1f5af28",
};

const HF_SPEAKER_MIRROR = "csukuangfj/speaker-embedding-models/resolve/main";
const SPEAKER_GITHUB_RELEASE =
  "https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models";

/**
 * 3D-Speaker CAM++ 声纹模型（Apache-2.0，约 28 MB），会议远端说话人聚类用。
 * 官方源是 k2-fsa GitHub release（文件名牵涉登记时的笔误 recongition，不得「修正」），
 * 镜像用 hf-mirror 上的同文件；大小与 SHA-256 取自 huiyi ModelStore（2026-11 重导出后的当前文件）。
 */
export const VOICE_ENGINE_SPEAKER_ASSET: VoiceEngineModelFile = {
  relativePath: "models/speaker/campplus.onnx",
  name: "3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx",
  size: 28_281_139,
  sha256: "e6af4d4c444f3dab01d991bb9b7d5af98eb979e329f6c8880a19d5553561ed25",
};

export function buildSpeakerModelCandidates(file: string): string[] {
  return [`${SPEAKER_GITHUB_RELEASE}/${file}`, `https://hf-mirror.com/${HF_SPEAKER_MIRROR}/${file}`];
}
