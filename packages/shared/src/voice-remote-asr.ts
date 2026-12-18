/**
 * 远程 ASR（语音设置 › 远程 ASR）的共享契约与端点解析。
 *
 * 与 huiyi 的 `RemoteAsrSettings` / `RemoteAsrRecognizer.ResolveEndpoint` 对齐：
 * - `openai`：OpenAI 兼容的 `{baseUrl}/v1/audio/transcriptions`；
 * - `deepseek`：DeepSeek 官方语音识别接口 `POST {baseUrl}/v1/tools/asr`
 *   （multipart 只带 `file`，`Authorization: Bearer <DeepSeek API Key>`）。
 *
 * **DeepSeek ASR 的 Key**：按官方文档（`api-docs.deepseek.com/zh-cn/guides/asr`）使用
 * DeepSeek 开放平台的 API Key，没有单独的 ASR Key；在 Quin Work 中仍需填到下方
 * 「远程 ASR › API Key」里——它与其他凭据一样由加密凭据服务保存（键为
 * {@link VOICE_REMOTE_ASR_CREDENTIAL_KEY}），命令下发时才随载荷带给 CLI，不进 setting.json。
 */

/** DeepSeek ASR 仅接受 16-bit PCM WAV 或 Ogg Opus（扩展名白名单，内容由服务端判定）。 */
export const VOICE_DEEPSEEK_ASR_SUPPORTED_EXTENSIONS = ["wav", "ogg", "opus", "oga"] as const;

export function isDeepSeekAsrSupportedExtension(extension: string): boolean {
  return (VOICE_DEEPSEEK_ASR_SUPPORTED_EXTENSIONS as readonly string[]).includes(
    extension.toLowerCase(),
  );
}

export const VOICE_REMOTE_ASR_PROTOCOLS = ["openai", "deepseek"] as const;
export type VoiceRemoteAsrProtocol = (typeof VOICE_REMOTE_ASR_PROTOCOLS)[number];

export const VOICE_REMOTE_ASR_DEFAULT_PROTOCOL: VoiceRemoteAsrProtocol = "openai";

/**
 * 远程服务商预设（与 huiyi 的 `RemoteAsrPresets` 同一组）。
 *
 * 切换服务商时，协议、默认地址与默认模型一起切换；用户仍可手动改地址/模型。
 * 名称（DeepSeek ASR / 硅基流动 / Groq / OpenAI Transcribe / 自建服务）在界面按 i18n 键展示。
 */
export const VOICE_REMOTE_ASR_PRESET_IDS = [
  "deepseek",
  "siliconflow",
  "groq",
  "openai",
  "custom",
] as const;
export type VoiceRemoteAsrPresetId = (typeof VOICE_REMOTE_ASR_PRESET_IDS)[number];

export const VOICE_REMOTE_ASR_DEFAULT_PRESET: VoiceRemoteAsrPresetId = "deepseek";

export interface VoiceRemoteAsrPreset {
  id: VoiceRemoteAsrPresetId;
  protocol: VoiceRemoteAsrProtocol;
  baseUrl: string;
  /** 默认模型；DeepSeek ASR 没有模型名（空串）。 */
  model: string;
  /** 是否必须有 API Key（自建服务通常不需要）。 */
  requiresKey: boolean;
  /** 该预设提供的模型候选（可在界面里选，也可自定义）。 */
  models: readonly string[];
}

export const VOICE_REMOTE_ASR_PRESETS: readonly VoiceRemoteAsrPreset[] = [
  {
    id: "deepseek",
    protocol: "deepseek",
    baseUrl: "https://api.deepseek.com",
    model: "",
    requiresKey: true,
    models: [],
  },
  {
    id: "siliconflow",
    protocol: "openai",
    baseUrl: "https://api.siliconflow.cn/v1",
    model: "FunAudioLLM/SenseVoiceSmall",
    requiresKey: true,
    models: ["FunAudioLLM/SenseVoiceSmall", "TeleAI/TeleSpeechASR"],
  },
  {
    id: "groq",
    protocol: "openai",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "whisper-large-v3-turbo",
    requiresKey: true,
    models: ["whisper-large-v3-turbo", "whisper-large-v3"],
  },
  {
    id: "openai",
    protocol: "openai",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini-transcribe",
    requiresKey: true,
    models: ["gpt-4o-mini-transcribe", "gpt-4o-transcribe", "gpt-transcribe", "whisper-1"],
  },
  {
    id: "custom",
    protocol: "openai",
    baseUrl: "http://127.0.0.1:8000/v1",
    model: "whisper-1",
    requiresKey: false,
    models: [
      "whisper-1",
      "Systran/faster-whisper-large-v3",
      "FunAudioLLM/SenseVoiceSmall",
      "whisper-large-v3-turbo",
    ],
  },
];

export function isVoiceRemoteAsrPresetId(value: unknown): value is VoiceRemoteAsrPresetId {
  return (
    typeof value === "string" && (VOICE_REMOTE_ASR_PRESET_IDS as readonly string[]).includes(value)
  );
}

/** 任意输入 → 在册预设（认不出就是默认的 DeepSeek ASR）。 */
export function resolveVoiceRemoteAsrPreset(value: unknown): VoiceRemoteAsrPreset {
  const id = isVoiceRemoteAsrPresetId(value) ? value : VOICE_REMOTE_ASR_DEFAULT_PRESET;
  return VOICE_REMOTE_ASR_PRESETS.find((preset) => preset.id === id) ?? VOICE_REMOTE_ASR_PRESETS[0]!;
}

/** 超时边界与默认值（与参考实现一致：5–60 秒，默认 15）。 */
export const VOICE_REMOTE_ASR_TIMEOUT_MIN = 5;
export const VOICE_REMOTE_ASR_TIMEOUT_MAX = 60;
export const VOICE_REMOTE_ASR_TIMEOUT_DEFAULT = 15;

/** 加密凭据服务里的键名（API Key）。 */
export const VOICE_REMOTE_ASR_CREDENTIAL_KEY = "voice-remote-asr";

/** 转写结果里代表「使用远程 ASR 配置直连」的 providerId。 */
export const VOICE_REMOTE_ASR_PROVIDER_ID = "remote-asr";

export interface VoiceRemoteAsrSettings {
  /** 远程服务商预设；缺省 DeepSeek ASR。 */
  providerId?: VoiceRemoteAsrPresetId;
  /** 接口协议；缺省 OpenAI 兼容（DeepSeek ASR 预设为 deepseek）。 */
  protocol?: VoiceRemoteAsrProtocol;
  /** 接口地址；缺省时远程 ASR 不参与转写。 */
  baseUrl?: string;
  /** 模型名（如 `whisper-1` / `FunAudioLLM/SenseVoiceSmall`）。 */
  model?: string;
  /** 语言提示；缺省自动判定。 */
  language?: string;
  /** 单次请求超时（秒）。 */
  timeoutSeconds?: number;
  /** 失败时回退本机模型（缺省 true）。 */
  fallbackToLocal?: boolean;
}

export function isVoiceRemoteAsrProtocol(value: unknown): value is VoiceRemoteAsrProtocol {
  return (
    typeof value === "string" && (VOICE_REMOTE_ASR_PROTOCOLS as readonly string[]).includes(value)
  );
}

/** 任意输入 → 在册协议（认不出就是 OpenAI 兼容）。 */
export function resolveVoiceRemoteAsrProtocol(value: unknown): VoiceRemoteAsrProtocol {
  return isVoiceRemoteAsrProtocol(value) ? value : VOICE_REMOTE_ASR_DEFAULT_PROTOCOL;
}

/**
 * 解析设置里实际生效的远程协议：显式 protocol 优先；否则显式选择了非默认预设时
 * 跟随该预设的协议（例如 `providerId: "deepseek"` → `deepseek`）；都没有则回落默认。
 */
export function resolveVoiceRemoteAsrSettingsProtocol(
  settings: VoiceRemoteAsrSettings | undefined,
): VoiceRemoteAsrProtocol {
  if (!settings) return VOICE_REMOTE_ASR_DEFAULT_PROTOCOL;
  if (settings.protocol !== undefined) return resolveVoiceRemoteAsrProtocol(settings.protocol);
  if (settings.providerId !== undefined) {
    return resolveVoiceRemoteAsrPreset(settings.providerId).protocol;
  }
  // 旧配置可能只存了 baseUrl；DeepSeek 官方域名按 DeepSeek 协议处理。
  try {
    const host = new URL(settings.baseUrl ?? "").hostname.toLowerCase();
    if (host === "api.deepseek.com") return "deepseek";
  } catch {
    // 不是合法 URL 时维持默认协议，由后续保存/测试连接给出地址错误。
  }
  return VOICE_REMOTE_ASR_DEFAULT_PROTOCOL;
}

/** 超时夹到 5–60 秒；非数字取默认。 */
export function resolveVoiceRemoteAsrTimeout(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return VOICE_REMOTE_ASR_TIMEOUT_DEFAULT;
  }
  return Math.min(
    Math.max(Math.round(value), VOICE_REMOTE_ASR_TIMEOUT_MIN),
    VOICE_REMOTE_ASR_TIMEOUT_MAX,
  );
}

/**
 * 接口地址 + 协议 → 实际请求端点。
 *
 * 用户可能填源站（`https://api.openai.com`）、带版本（`…/v1`）或完整端点；
 * 三种写法都要落到同一个端点，否则「填了地址却 404」会变成支持成本。
 */
export function resolveVoiceRemoteAsrEndpoint(baseUrl: string, protocol?: string): string {
  const clean = baseUrl.trim().replace(/\/+$/u, "");
  if (clean.length === 0) return "";
  const lower = clean.toLowerCase();
  if (resolveVoiceRemoteAsrProtocol(protocol) === "deepseek") {
    if (lower.endsWith("/tools/asr")) return clean;
    if (lower.endsWith("/v1")) return `${clean}/tools/asr`;
    return `${clean}/v1/tools/asr`;
  }
  if (lower.endsWith("/audio/transcriptions")) return clean;
  if (lower.endsWith("/v1")) return `${clean}/audio/transcriptions`;
  return `${clean}/v1/audio/transcriptions`;
}

/** 「测试连接」的请求（main 侧用它发一段 0.6 秒探测音频）。 */
export interface VoiceRemoteAsrTestRequest {
  protocol?: VoiceRemoteAsrProtocol;
  baseUrl: string;
  model?: string;
  apiKey?: string;
  timeoutSeconds?: number;
}

export interface VoiceRemoteAsrTestResult {
  ok: boolean;
  /** 给人看的结果（成功带耗时，失败带可操作原因）。 */
  message: string;
  elapsedMs: number;
  status?: number;
}
