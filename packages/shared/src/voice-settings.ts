/**
 * 语音设置（PRD-Quin-Work.md FR-14：「语音输入」与「语音设置」）。
 *
 * 两个字段解决两种情况，别混为一谈：
 * - `sttProviderId`：**谁来转写**。缺省走能力路由的默认 STT provider（设置里勾了「语音转写」的那些）；
 *   显式指定是为了"我同时有云端和自托管 whisper，麦克风就用后者"。
 * - `sttLanguage`：**我说的是什么语言**。缺省由 provider 自动判定——多数云端端点能自己认，
 *   但短句（"改成两列"）自动判定的错误率明显更高，所以给用户一个能钉死的开关。
 *
 * 放在 shared 而不是界面里：这两个值最终要进 `transcribeVoice` 命令的载荷
 * （`providerId` / `language`），协议侧已经是这两个名字，界面不该各翻译一套。
 */

import { resolveVoiceGlobalHotkeyAccelerator } from "./voice-global-hotkey.js";
import {
  resolveVoiceRemoteAsrPreset,
  resolveVoiceRemoteAsrProtocol,
  resolveVoiceRemoteAsrTimeout,
  VOICE_REMOTE_ASR_DEFAULT_PRESET,
  VOICE_REMOTE_ASR_DEFAULT_PROTOCOL,
  VOICE_REMOTE_ASR_TIMEOUT_DEFAULT,
  type VoiceRemoteAsrSettings,
} from "./voice-remote-asr.js";

export interface VoiceSettings {
  /** 指定转写 provider id；缺省由能力路由选默认。 */
  sttProviderId?: string;
  /** 语言提示（ISO-639-1，如 `zh`）；缺省由 provider 自动判断。 */
  sttLanguage?: string;
  /** 指定朗读 provider id；缺省由能力路由选默认。 */
  ttsProviderId?: string;
  /**
   * 朗读音色名。**自由字符串**：各家音色命名不同（`alloy` / `zh-CN-XiaoxiaoNeural` …），
   * 做白名单等于替 provider 决定它有哪些音色。
   */
  ttsVoice?: string;
  /** 朗读语速倍率；缺省由 provider 决定（协议边界 0.25–4）。 */
  ttsSpeed?: number;
  /** 转写完成后怎么处理（FR-14.17 / FR-14.28）；缺省 `confirm` = 仅插入待确认。 */
  autoSendMode?: VoiceAutoSendMode;
  /**
   * 撤销窗口秒数（仅 `auto-with-undo` 下有意义）。
   *
   * 存的是用户选择的窗口长度，而不是"现在还剩几秒"——剩余时间是界面状态，不进设置。
   */
  autoSendUndoSeconds?: number;
  /**
   * 全局热键总开关（FR-14.14 ③）。**缺省 = 关**（N9② 裁决）：没开的时候 main 里
   * 一个全局快捷键都不会被注册，这也是"应用未聚焦时是否接管按键"这个问题的默认答案。
   */
  globalHotkeyEnabled?: boolean;
  /**
   * 全局热键的 accelerator（缺省没有建议值，由用户录制）。
   *
   * 只有 `globalHotkeyEnabled` 为 true 且这里合法时才会真的注册；键位的解析与安全规则
   * 见 `voice-global-hotkey.ts`（非 Shift 修饰键是硬要求），本文件不重复判定。
   */
  globalHotkey?: string;
  /**
   * 本地引擎转写（语音输入与会议助手共用）。缺省不启用：只有用户下载并启用后才生效。
   * 启用后本地优先；本地失败（引擎缺失 / 模型损坏 / 推理错误）再回退到 Provider 链路。
   */
  localTranscription?: VoiceLocalTranscriptionSettings;
  /**
   * 远程 ASR（语音设置 › 远程 ASR）：接口协议、地址、模型、语言与超时。
   * **API Key 不在这里**——它由界面写入加密凭据服务，命令下发时再带上。
   */
  remoteAsr?: VoiceRemoteAsrSettings;
}

/** 本地引擎的模型档位：SenseVoice（中英日韩粤，推荐）、Whisper Base（轻量多语）或 Whisper Small（多语高精度）。 */
export type VoiceLocalTranscriptionModel = "sensevoice" | "whisper-base" | "whisper-small";

export interface VoiceLocalTranscriptionSettings {
  /** 是否启用本地优先。 */
  enabled: boolean;
  /** 模型档位；缺省按 `VOICE_LOCAL_TRANSCRIPTION_DEFAULT_MODEL`。 */
  model?: VoiceLocalTranscriptionModel;
  /**
   * 引擎可执行文件路径覆盖。缺省由 EngineManager 在数据目录下解析
   * （`<数据目录>/voice-engine/`）；这项只给「自己装了引擎」的高级用户。
   */
  enginePath?: string;
}

/** 本地转写默认模型：中文识别质量优先。 */
export const VOICE_LOCAL_TRANSCRIPTION_DEFAULT_MODEL: VoiceLocalTranscriptionModel = "sensevoice";

/** 本地模型档位（设置页与校验共用，避免界面各写一套）。顺序与参考实现的模型选择页一致。 */
export const VOICE_LOCAL_TRANSCRIPTION_MODELS: readonly VoiceLocalTranscriptionModel[] = [
  "sensevoice",
  "whisper-base",
  "whisper-small",
];

/**
 * 语音转写完成后的自动发送档位（PRD FR-14.17「自动发送策略」/ FR-14.28「自动发送」）。
 *
 * - `confirm`：只把文字插进输入框，用户自己按发送。**N9① 裁决的默认档**——
 *   语音识别会出错，默认替用户按发送等于把识别错误直接发给模型；
 * - `auto`：转写完成即发送（等价于点发送）。代价是**用户可能没看就发出去了**，
 *   所以设置页必须把这句话写在界面上（见 settings.voice.autoSendHint.*）；
 * - `auto-with-undo`：发送前留一个撤销窗口，窗口内可以取消；不取消就到点发送。
 *
 * 三档都用同一套「插入 → 发送」通路，差别只在**什么时候**发送、给不给后悔的机会。
 */
export type VoiceAutoSendMode = "confirm" | "auto" | "auto-with-undo";

/** 档位字面量词典：schema（`z.enum`）与界面下拉共用一份，避免两处各写一遍字符串。 */
export const VOICE_AUTO_SEND_MODES = ["confirm", "auto", "auto-with-undo"] as const;

export const VOICE_AUTO_SEND_MODE_DEFAULT: VoiceAutoSendMode = "confirm";

/**
 * 撤销窗口的边界与默认值。
 *
 * 上限 30 秒是**刻意的**：窗口越长，"发送"就越不像发送——用户已经在说下一件事，
 * 前面那句话却还没出去（本仓库没有"撤回已发送消息"的协议能力，撤销只能是延迟发送，
 * 见 `packages/ui/src/v4/composer/useVoiceAutoSend.ts`）。主流产品的撤销发送窗口也都在
 * 5–10 秒量级（邮件客户端 5–10 秒、IM 撤回 2 分钟但那是已送达后的撤回，不是延迟发送）。
 * 下限 1 秒：短于 1 秒的窗口用户根本来不及点。
 */
export const VOICE_AUTO_SEND_UNDO_SECONDS_MIN = 1;
export const VOICE_AUTO_SEND_UNDO_SECONDS_MAX = 30;

/** 默认 8 秒：够看清一句转写错的短句并点撤销，又不至于让消息明显迟到。 */
export const VOICE_AUTO_SEND_UNDO_SECONDS_DEFAULT = 8;

export function isVoiceAutoSendMode(value: unknown): value is VoiceAutoSendMode {
  return typeof value === "string" && (VOICE_AUTO_SEND_MODES as readonly string[]).includes(value);
}

/**
 * 任意输入 → 合法档位。**认不出来就是 `confirm`**。
 *
 * 这一层是设置的容错底线：`setting.json` 可能被手改、被旧版本写过别的字符串，
 * 而"自动发送"是个把内容发出去的动作——认不出的档位宁可退回"等用户确认"，
 * 也不能猜成 `auto`。
 */
export function resolveVoiceAutoSendMode(value: unknown): VoiceAutoSendMode {
  return isVoiceAutoSendMode(value) ? value : VOICE_AUTO_SEND_MODE_DEFAULT;
}

/** 任意输入 → 合法窗口秒数：非有限值取默认，越界夹到边界（不丢用户的意图）。 */
export function resolveVoiceAutoSendUndoSeconds(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return VOICE_AUTO_SEND_UNDO_SECONDS_DEFAULT;
  }
  return Math.min(
    Math.max(Math.round(value), VOICE_AUTO_SEND_UNDO_SECONDS_MIN),
    VOICE_AUTO_SEND_UNDO_SECONDS_MAX,
  );
}

/** 语速的边界与协议侧一致（`v4SpeakTextPayloadSchema`）。 */
export const VOICE_TTS_MIN_SPEED = 0.25;
export const VOICE_TTS_MAX_SPEED = 4;

/**
 * 语言下拉的候选项。`nativeLabel` 用该语言自己的写法（"中文"、"English"、"日本語"）——
 * 口述的人认自己的语言比认界面语言更可靠，也省掉十几条翻译键。
 */
export const VOICE_STT_LANGUAGE_OPTIONS: readonly {
  readonly code: string;
  readonly nativeLabel: string;
}[] = [
  { code: "zh", nativeLabel: "中文" },
  { code: "en", nativeLabel: "English" },
  { code: "ja", nativeLabel: "日本語" },
  { code: "ko", nativeLabel: "한국어" },
  { code: "es", nativeLabel: "Español" },
  { code: "fr", nativeLabel: "Français" },
  { code: "de", nativeLabel: "Deutsch" },
  { code: "pt", nativeLabel: "Português" },
  { code: "ru", nativeLabel: "Русский" },
  { code: "ar", nativeLabel: "العربية" },
];

/** 空串与纯空白视为"没配"（与 persona / 配置合并的口径一致）。 */
function normalized(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** 去掉空串；所有字段都没有时返回 `undefined`（"没配"与"配成空"是两件事）。 */
export function normalizeVoiceSettings(
  voice: VoiceSettings | undefined,
): VoiceSettings | undefined {
  if (!voice) return undefined;
  const sttProviderId = normalized(voice.sttProviderId);
  const sttLanguage = normalized(voice.sttLanguage);
  const ttsProviderId = normalized(voice.ttsProviderId);
  const ttsVoice = normalized(voice.ttsVoice);
  // 语速是数字：非有限值、超出协议边界、或恰好等于 1（等于默认）都不保留——
  // 存一个"和默认一样"的值只会在设置里显示成配置过，实际没有任何区别。
  const ttsSpeed =
    typeof voice.ttsSpeed === "number" && Number.isFinite(voice.ttsSpeed)
      ? voice.ttsSpeed
      : undefined;
  const speedInRange =
    ttsSpeed !== undefined &&
    ttsSpeed >= VOICE_TTS_MIN_SPEED &&
    ttsSpeed <= VOICE_TTS_MAX_SPEED &&
    ttsSpeed !== 1
      ? ttsSpeed
      : undefined;
  // 自动发送档位：认不出的值直接丢掉（= 回落默认档），并且**不保留等于默认档的值**——
  // 存一个 "confirm" 与不存完全等价，留着只会在 setting.json 里制造"配置过"的假象。
  const autoSendMode =
    isVoiceAutoSendMode(voice.autoSendMode) && voice.autoSendMode !== VOICE_AUTO_SEND_MODE_DEFAULT
      ? voice.autoSendMode
      : undefined;
  // 撤销窗口：越界夹到边界（比丢掉更接近用户意图），非数字才丢。
  const autoSendUndoSeconds =
    typeof voice.autoSendUndoSeconds === "number" &&
    Number.isFinite(voice.autoSendUndoSeconds) &&
    autoSendMode === "auto-with-undo"
      ? resolveVoiceAutoSendUndoSeconds(voice.autoSendUndoSeconds)
      : undefined;
  // 全局热键键位：只留规范形式（手改 setting.json 的大小写/顺序变体在这里归一），
  // 认不出的、缺修饰键的一律丢掉——留着只会让界面显示"配过"，而 main 那边注册不出来。
  const hotkey = resolveVoiceGlobalHotkeyAccelerator(voice.globalHotkey);
  const globalHotkey = hotkey.kind === "ok" ? hotkey.accelerator : undefined;
  // 开关只保留 true：存一个 false 与不存完全等价（缺省就是关，见 N9②）。
  const globalHotkeyEnabled = voice.globalHotkeyEnabled === true ? true : undefined;
  // 本地转写：只有显式启用才保留（缺省不启用）；模型只留在册档位，引擎路径去空白。
  const localModel = voice.localTranscription?.model;
  const localEnginePath = normalized(voice.localTranscription?.enginePath);
  const localTranscription =
    voice.localTranscription?.enabled === true
      ? {
          enabled: true as const,
          ...(localModel !== undefined &&
          (VOICE_LOCAL_TRANSCRIPTION_MODELS as readonly string[]).includes(localModel)
            ? { model: localModel }
            : {}),
          ...(localEnginePath ? { enginePath: localEnginePath } : {}),
        }
      : undefined;
  // 远程 ASR：没有地址就不成立（Key 从不进设置，由凭据服务单独保存）。
  const remoteBaseUrl = normalized(voice.remoteAsr?.baseUrl);
  const remotePreset = resolveVoiceRemoteAsrPreset(voice.remoteAsr?.providerId);
  // 显式选了非默认预设（如 providerId: "deepseek"）但没写 protocol 时跟随该预设协议；
  // 否则保持旧口径（无 protocol 默认 OpenAI 兼容），避免把旧的自建 baseUrl 配置改成 DeepSeek。
  const remoteProtocol =
    voice.remoteAsr?.protocol !== undefined
      ? resolveVoiceRemoteAsrProtocol(voice.remoteAsr.protocol)
      : voice.remoteAsr?.providerId !== undefined
        ? remotePreset.protocol
        : VOICE_REMOTE_ASR_DEFAULT_PROTOCOL;
  const remoteModel = normalized(voice.remoteAsr?.model);
  const remoteLanguage = normalized(voice.remoteAsr?.language);
  const remoteAsr: VoiceRemoteAsrSettings | undefined =
    remoteBaseUrl === undefined
      ? undefined
      : {
          // 默认服务商（DeepSeek ASR）、默认协议（openai）与默认超时都不落盘。
          ...(remotePreset.id === VOICE_REMOTE_ASR_DEFAULT_PRESET
            ? {}
            : { providerId: remotePreset.id }),
          ...(remoteProtocol === VOICE_REMOTE_ASR_DEFAULT_PROTOCOL &&
          !(voice.remoteAsr?.protocol === "openai" && voice.remoteAsr?.providerId === "deepseek")
            ? {}
            : { protocol: remoteProtocol }),
          baseUrl: remoteBaseUrl,
          ...(remoteModel ? { model: remoteModel } : {}),
          ...(remoteLanguage ? { language: remoteLanguage } : {}),
          ...(voice.remoteAsr?.timeoutSeconds === undefined ||
          voice.remoteAsr?.timeoutSeconds === VOICE_REMOTE_ASR_TIMEOUT_DEFAULT
            ? {}
            : { timeoutSeconds: resolveVoiceRemoteAsrTimeout(voice.remoteAsr?.timeoutSeconds) }),
          ...(voice.remoteAsr?.fallbackToLocal === false ? { fallbackToLocal: false } : {}),
        };
  if (
    !sttProviderId &&
    !sttLanguage &&
    !ttsProviderId &&
    !ttsVoice &&
    speedInRange === undefined &&
    autoSendMode === undefined &&
    globalHotkey === undefined &&
    globalHotkeyEnabled === undefined &&
    localTranscription === undefined &&
    remoteAsr === undefined
  ) {
    return undefined;
  }
  return {
    ...(sttProviderId ? { sttProviderId } : {}),
    ...(sttLanguage ? { sttLanguage } : {}),
    ...(ttsProviderId ? { ttsProviderId } : {}),
    ...(ttsVoice ? { ttsVoice } : {}),
    ...(speedInRange === undefined ? {} : { ttsSpeed: speedInRange }),
    ...(autoSendMode === undefined ? {} : { autoSendMode }),
    ...(autoSendUndoSeconds === undefined ? {} : { autoSendUndoSeconds }),
    ...(globalHotkeyEnabled === undefined ? {} : { globalHotkeyEnabled }),
    ...(globalHotkey === undefined ? {} : { globalHotkey }),
    ...(localTranscription === undefined ? {} : { localTranscription }),
    ...(remoteAsr === undefined ? {} : { remoteAsr }),
  };
}

/**
 * 语音设置 → `transcribeVoice` 载荷里的语言提示。
 *
 * 2026-12-17：不再把旧的 `sttProviderId` 映射成 `providerId`。远程识别统一由模型能力
 * 「语音识别（ASR）」的路由链决定；旧设置里残留的 providerId（如早期账号 provider）
 * 会把转写钉死在一个已不存在的 provider 上，报 `provider 不存在`。
 */
export function voiceTranscriptionOverrides(voice: VoiceSettings | undefined): {
  language?: string;
} {
  const settings = normalizeVoiceSettings(voice);
  if (!settings) return {};
  return settings.sttLanguage ? { language: settings.sttLanguage } : {};
}

/** 语音设置 → `speakText`（朗读）载荷里的可选字段；同样忽略旧的 `ttsProviderId`。 */
export function voiceSynthesisOverrides(voice: VoiceSettings | undefined): {
  speed?: number;
  voice?: string;
} {
  const settings = normalizeVoiceSettings(voice);
  if (!settings) return {};
  return {
    ...(settings.ttsSpeed === undefined ? {} : { speed: settings.ttsSpeed }),
    ...(settings.ttsVoice ? { voice: settings.ttsVoice } : {}),
  };
}
