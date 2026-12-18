/**
 * 语音合成端口（PRD-Quin-Work.md FR-14.5 / FR-14.7）。
 *
 * 与图像/视频端口同构，区别只有回包形态：`/audio/speech` 回的是**原始音频字节**。
 * 字节不经过工具层——端口直接写 artifact，工具只拿到引用与元数据
 * （音频比图像更容易一口气吃掉上下文）。
 */

export interface SpeechSynthesisRequest {
  text: string;
  /** 音色名；缺省由端口按 `SPEECH_DEFAULT_VOICE` 决定。 */
  voice?: string;
  /** 输出格式（mp3/opus/…）；缺省 `mp3`。 */
  format?: string;
  /** 语速倍率；缺省由 provider 决定。 */
  speed?: number;
  /** 指定 provider；缺省走能力路由的默认 TTS provider。 */
  providerId?: string;
  /** 取消信号：用户按停止时不该还等 provider 合成完。 */
  signal?: AbortSignal;
  /** 产物落盘用的工具调用 id；由工具层给出。 */
  toolCallId?: string;
}

export interface SynthesizedAudioRef {
  artifactId: string;
  /**
   * 产物的 uri。**给"读回字节"的消费方用**：工具路径只要引用就够，但「朗读」（FR-14.8）
   * 要把音频内联回界面，那条路必须按 uri 读回——自己拿 artifactId 拼 uri 等于把调用方
   * 耦合到 store 的命名方案上。
   */
  artifactUri?: string;
  byteSize: number;
  /** 实际送进合成的字符数——成本的计费依据（按千字符）。 */
  chars: number;
  mimeType: string;
  modelId?: string;
  providerId: string;
  voice: string;
}

/** 成本要么算得出来，要么明确标记为未知——不允许悄悄写 0。 */
export type SpeechSynthesisCost = { amount: number } | { unknown: true };

export type SpeechSynthesisOutcome =
  | {
      audio: SynthesizedAudioRef;
      cost: SpeechSynthesisCost;
      ok: true;
      /** 实际合成的 provider 与降级事实（PRD-Quin-Work.md FR-10.8）；旧 host 不带这个字段。 */
      routing?: {
        readonly providerId: string;
        readonly downgraded: boolean;
        readonly attempted: readonly string[];
      };
    }
  | { message: string; ok: false };

export interface SpeechGenerationPort {
  synthesize(input: SpeechSynthesisRequest): Promise<SpeechSynthesisOutcome>;
}

/**
 * 语音转写（STT）端口（PRD-Quin-Work.md FR-14.1 / FR-14.3）。
 *
 * 与合成端口方向相反：**读本地音频文件 → 上网 → 出文字**。两点契约上的讲究：
 *
 * 1. 文件路径与工作目录都交给端口，**路径校验（必须落在工作区内）在端口里做**：
 *    工具层如果能自己读文件，权限与边界就散落成两处；
 * 2. 成本按分钟计，而**音频时长不在契约里**——端口不猜，算不出来就是 `unknown`
 *    （猜一个时长等于编一笔账）。
 */
export interface TranscriptionRequest {
  /** 音频文件路径；相对路径按 `workingDirectory` 解析。 */
  path: string;
  /** 当前工作目录；端口用它解析相对路径并做工作区边界判定。 */
  workingDirectory: string;
  /** 工作区根；解析后的路径必须落在它里面。 */
  workspaceRoot: string;
  /** 语言提示（ISO-639-1）；缺省由 provider 判断。 */
  language?: string;
  /** 提示词，帮助识别专有名词。 */
  prompt?: string;
  /** 指定 provider；缺省走能力路由的默认 STT provider。 */
  providerId?: string;
  /**
   * 远程 ASR 直连配置（语音设置 › 远程 ASR）：存在时端口直接请求该端点，
   * 不经过 provider 路由；用户不必为了语音转写先配置一个完整 provider。
   */
  remote?: {
    protocol?: "openai" | "deepseek";
    baseUrl: string;
    model?: string;
    apiKey?: string;
    language?: string;
    timeoutSeconds?: number;
  };
  signal?: AbortSignal;
}

export interface TranscriptionResult {
  /** 转写出的文字。 */
  text: string;
  /** 源文件字节数，便于用户核对转的是哪个文件。 */
  sourceBytes: number;
  modelId?: string;
  providerId: string;
}

export type TranscriptionCost = { amount: number } | { unknown: true };

export type TranscriptionOutcome =
  | {
      cost: TranscriptionCost;
      ok: true;
      transcription: TranscriptionResult;
      /** 实际转写的 provider 与降级事实（PRD-Quin-Work.md FR-10.8）；旧 host 不带这个字段。 */
      routing?: {
        readonly providerId: string;
        readonly downgraded: boolean;
        readonly attempted: readonly string[];
      };
    }
  | { message: string; ok: false };

export interface TranscriptionPort {
  transcribe(input: TranscriptionRequest): Promise<TranscriptionOutcome>;
}
