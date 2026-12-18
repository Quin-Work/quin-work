/**
 * Host 侧处理启动器提交任务、听写转写与远程 OCR：
 * - 任务提交复用 QuinTaskService.createTask + sendPrompt，附件映射到 QuinPromptAttachment；
 * - 听写转写走模型 provider 能力「语音识别（ASR）」（端点按厂商自动补齐）；
 * - 远程 OCR 走模型 provider 能力「OCR」（或设置 › OCR 的专用远程视觉模型配置）。
 */
import { randomUUID } from "node:crypto";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import type { IQuinTaskService } from "@quin/services";
import {
  OCR_REMOTE_CREDENTIAL_KEY,
  buildRemoteOcrChatBody,
  extractRemoteOcrText,
  isDeepSeekAsrBaseUrl,
  isDeepSeekAsrSupportedExtension,
  readTranscriptionText,
  resolveOcrSettings,
  resolveVendorMediaEndpoint,
  type AppSettings,
  type LauncherSubmitTaskResult,
  type LauncherTranscribeVoiceResult,
  type QuinPromptAttachment,
  type ScreenshotOcrRemoteResult,
} from "@quin/shared";

export type LauncherMediaCapability = "stt" | "tts" | "ocr";

export interface LauncherResolvedProvider {
  providerId?: string;
  baseUrl?: string;
  apiKey?: string;
  model?: string;
  apiType?: string;
}

export interface LauncherHostDeps {
  getSettings: () => Promise<AppSettings | undefined>;
  loadCredential: (key: string) => Promise<string | null>;
  /**
   * 按 providerId 解析用户在「模型提供方」中已配置的接口地址 / 模型 / 密钥。
   * 远程 OCR 设置未填专用地址时回退到这里的配置（密钥仍优先用 launcher-ocr-remote 凭据）。
   */
  resolveProvider?: (providerId: string) => Promise<LauncherResolvedProvider | null>;
  /**
   * 按能力（stt / ocr）解析第一个可用的模型 provider：要求已启用、声明了该能力、
   * 有 Base URL，API Key provider 还必须填了 Key。语音识别 / OCR 不再使用旧的
   * 「远程 ASR」独立设置，统一走这里。
   */
  resolveProviderByCapability?: (
    capability: LauncherMediaCapability,
  ) => Promise<LauncherResolvedProvider | null>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const MIME_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/markdown",
  json: "application/json",
  csv: "text/csv",
  webm: "video/webm",
  mp4: "video/mp4",
  mp3: "audio/mpeg",
  wav: "audio/wav",
};

function mimeFromName(name: string): string {
  const extension = name.toLowerCase().split(".").pop() ?? "";
  return MIME_BY_EXTENSION[extension] ?? "application/octet-stream";
}

const FORBIDDEN_FILENAME_CHARS = "/:*?\"<>|" + String.fromCharCode(92);

function sanitizeAttachmentName(name: string): string {
  const cleaned = Array.from(basename(name))
    .map((ch) => (ch.charCodeAt(0) < 32 || FORBIDDEN_FILENAME_CHARS.includes(ch) ? "_" : ch))
    .join("")
    .trim();
  return cleaned.length > 0 ? cleaned.slice(0, 120) : "attachment";
}

function attachmentTempDir(): string {
  return join(tmpdir(), "quin-launcher-attachments");
}

/** 把启动器附件映射为 QuinPromptAttachment（图片落临时文件引用，文件按真实路径引用）。 */
export async function mapLauncherAttachmentsToPrompt(
  attachments:
    | Array<
        | { kind: "file"; path: string; name?: string; mimeType?: string }
        | { kind: "image"; dataUrl: string; name: string; mimeType?: string }
      >
    | undefined,
): Promise<{ ok: true; attachments: QuinPromptAttachment[] } | { ok: false; error: string }> {
  if (!attachments || attachments.length === 0) return { ok: true, attachments: [] };
  const result: QuinPromptAttachment[] = [];
  for (const attachment of attachments) {
    if (attachment.kind === "file") {
      const path = attachment.path?.trim();
      if (!path) return { ok: false, error: "附件缺少文件路径" };
      try {
        const info = await stat(path);
        if (!info.isFile()) return { ok: false, error: `附件不是普通文件：${path}` };
        const filename = sanitizeAttachmentName(attachment.name || basename(path));
        result.push({
          kind: "file",
          filename,
          mimeType: attachment.mimeType || mimeFromName(filename),
          sizeBytes: info.size,
          localPath: path,
        });
      } catch {
        return { ok: false, error: `附件文件不存在或无法读取：${path}` };
      }
      continue;
    }
    const match = /^data:([^;,]+);base64,(.*)$/s.exec(attachment.dataUrl ?? "");
    if (!match) return { ok: false, error: "截图附件格式无效" };
    const mimeType = attachment.mimeType || match[1] || "image/png";
    const bytes = Buffer.from(match[2] ?? "", "base64");
    if (bytes.byteLength === 0) return { ok: false, error: "截图附件为空" };
    try {
      const dir = attachmentTempDir();
      await mkdir(dir, { recursive: true });
      const filename = sanitizeAttachmentName(attachment.name || `screenshot-${Date.now()}.png`);
      const path = join(dir, `${randomUUID()}-${filename}`);
      await writeFile(path, bytes);
      result.push({
        kind: "image",
        filename,
        mimeType,
        sizeBytes: bytes.byteLength,
        localPath: path,
      });
    } catch (error) {
      return { ok: false, error: `保存截图附件失败：${errorMessage(error)}` };
    }
  }
  return { ok: true, attachments: result };
}

export async function handleLauncherSubmitTask(
  msg: {
    prompt: string;
    attachments?: Array<
      | { kind: "file"; path: string; name?: string; mimeType?: string }
      | { kind: "image"; dataUrl: string; name: string; mimeType?: string }
    >;
    workspacePath: string;
    workspaceIdentity?: string;
    model?: string;
    mode?: string;
    thoughtLevel?: string;
  },
  deps: { taskService: IQuinTaskService | undefined },
): Promise<Omit<LauncherSubmitTaskResult, "requestId">> {
  if (!deps.taskService) {
    return { ok: false, error: "Quin 任务服务尚未初始化", errorCode: "task-service-unavailable" };
  }
  const mapped = await mapLauncherAttachmentsToPrompt(msg.attachments);
  if (!mapped.ok) return { ok: false, error: mapped.error, errorCode: "invalid-attachment" };
  try {
    const task = await deps.taskService.createTask({
      workspacePath: msg.workspacePath,
      ...(msg.workspaceIdentity ? { workspaceIdentity: msg.workspaceIdentity } : {}),
      ...(msg.model ? { model: msg.model } : {}),
      ...(msg.mode ? { mode: msg.mode as never } : {}),
      ...(msg.thoughtLevel ? { thoughtLevel: msg.thoughtLevel } : {}),
      // 启动器创建 task 后会立刻 sendPrompt 首条输入；session_input 有 session 外键，
      // 必须用 deferred 让首条输入 admission 先把 session 主记录持久化，
      // 否则会稳定报 FOREIGN KEY constraint failed。
      deferPersistenceUntilFirstPrompt: true,
    });
    await deps.taskService.sendPrompt({
      taskId: task.taskId,
      traceId: task.traceId,
      content: msg.prompt,
      ...(mapped.attachments.length > 0 ? { attachments: mapped.attachments } : {}),
      clientMode: "desktop-continuous",
    });
    return {
      ok: true,
      taskId: task.taskId,
      sessionId: (task as { sessionId?: string }).sessionId,
      workspacePath: msg.workspacePath,
      ...(msg.workspaceIdentity ? { workspaceIdentity: msg.workspaceIdentity } : {}),
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error), errorCode: "submit-failed" };
  }
}

function extractHttpError(rawBody: string): string {
  const trimmed = rawBody.trim();
  if (!trimmed) return "无响应正文";
  try {
    const parsed = JSON.parse(trimmed) as {
      error?: { message?: unknown } | string;
      message?: unknown;
    };
    const nested = typeof parsed.error === "string" ? parsed.error : parsed.error?.message;
    if (typeof nested === "string" && nested.trim()) return nested.trim().slice(0, 300);
    if (typeof parsed.message === "string" && parsed.message.trim()) return parsed.message.trim().slice(0, 300);
  } catch {
    // 非 JSON 错误体：截取片段。
  }
  return trimmed.slice(0, 300);
}

export async function handleLauncherTranscribeVoice(
  msg: {
    audioBase64: string;
    extension: string;
    language?: string;
    prompt?: string;
  },
  deps: LauncherHostDeps,
): Promise<Omit<LauncherTranscribeVoiceResult, "requestId">> {
  try {
    const provider = await resolveCapabilityProvider(deps, "stt");
    const baseUrl = provider?.baseUrl?.trim() ?? "";
    if (!provider || baseUrl.length === 0) {
      return { ok: false, error: VOICE_ASR_NOT_CONFIGURED_MESSAGE };
    }
    const endpoint = resolveVendorMediaEndpoint(baseUrl, "stt");
    if (!endpoint) {
      return { ok: false, error: "语音识别接口地址无效：请在设置 › 模型 检查该模型的 Base URL。" };
    }
    const deepseekVendor = isDeepSeekAsrBaseUrl(baseUrl);
    const extension = msg.extension.trim().toLowerCase() || "webm";
    if (deepseekVendor && !isDeepSeekAsrSupportedExtension(extension)) {
      return {
        ok: false,
        error:
          "DeepSeek 语音识别仅接受 16 位 PCM WAV 或 Ogg Opus 音频；当前录音格式不支持。" +
          "请改用其它声明了「语音识别（ASR）」能力的 provider，或开启本地转写。",
      };
    }
    const bytes = Buffer.from(msg.audioBase64, "base64");
    if (bytes.byteLength === 0) return { ok: false, error: "录音是空的。" };
    const form = new FormData();
    const mimeType = AUDIO_MIME_BY_EXTENSION[extension] ?? "application/octet-stream";
    form.append("file", new Blob([bytes], { type: mimeType }), `audio.${extension}`);
    if (!deepseekVendor) {
      const model = provider.model?.trim();
      if (model) form.append("model", model);
      if (msg.language) form.append("language", msg.language);
      form.append("response_format", "json");
    }
    const apiKey = provider.apiKey?.trim();
    const response = await fetch(endpoint, {
      method: "POST",
      body: form,
      ...(apiKey ? { headers: { authorization: `Bearer ${apiKey}` } } : {}),
      signal: AbortSignal.timeout(35_000),
    });
    const responseText = await response.text();
    if (!response.ok) {
      return {
        ok: false,
        error: `语音识别请求失败（HTTP ${response.status}）：${extractHttpError(responseText)}`,
      };
    }
    let payload: unknown = responseText;
    try {
      payload = JSON.parse(responseText) as unknown;
    } catch {
      // 有些端点直接返回纯文本。
    }
    const text = readTranscriptionText(payload) ?? "";
    return {
      ok: true,
      text,
      ...(provider.providerId ? { providerId: provider.providerId } : {}),
      ...(provider.model ? { modelId: provider.model } : {}),
    };
  } catch (error) {
    return { ok: false, error: `语音识别转写失败：${errorMessage(error)}` };
  }
}

const AUDIO_MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  webm: "audio/webm",
};

export const VOICE_ASR_NOT_CONFIGURED_MESSAGE =
  "未配置语音识别：请在设置 › 模型 为模型勾选「语音识别（ASR）」并填写 Base URL 与 API Key，或在设置 › 语音 开启本地转写。";

async function resolveCapabilityProvider(
  deps: LauncherHostDeps,
  capability: LauncherMediaCapability,
): Promise<LauncherResolvedProvider | null> {
  if (!deps.resolveProviderByCapability) return null;
  try {
    return await deps.resolveProviderByCapability(capability);
  } catch {
    return null;
  }
}

/** 会议助手 / 启动器判断语音识别（ASR provider）是否就绪。 */
export async function handleLauncherTranscriptionReady(
  deps: LauncherHostDeps,
): Promise<{ ready: boolean; providerId?: string; error?: string }> {
  const provider = await resolveCapabilityProvider(deps, "stt");
  if (provider?.baseUrl?.trim()) {
    return {
      ready: true,
      ...(provider.providerId ? { providerId: provider.providerId } : {}),
    };
  }
  return { ready: false, error: VOICE_ASR_NOT_CONFIGURED_MESSAGE };
}

function resolveChatCompletionsEndpoint(baseUrl: string): string {
  return resolveVendorMediaEndpoint(baseUrl, "ocr");
}

export async function handleScreenshotOcrRemote(
  msg: {
    pngBase64: string;
    language?: string;
    prompt?: string;
    providerId?: string;
    model?: string;
  },
  deps: LauncherHostDeps,
): Promise<Omit<ScreenshotOcrRemoteResult, "requestId">> {
  try {
    const settings = await deps.getSettings();
    const ocr = resolveOcrSettings(settings);
    let baseUrl = (ocr.remoteBaseUrl ?? "").trim();
    let model = (msg.model ?? ocr.remoteModel ?? "").trim();
    let apiKey = (await deps.loadCredential(OCR_REMOTE_CREDENTIAL_KEY))?.trim() || undefined;
    let providerId = msg.providerId ?? ocr.remoteProviderId;
    // 专用地址/模型未填时先看显式 providerId；连 providerId 都没有时按「OCR」能力
    // 自动挑选一个已配置的模型 provider（模型设置里勾选 OCR 即可）。
    if (!baseUrl && !providerId && deps.resolveProviderByCapability) {
      const capabilityProvider = await resolveCapabilityProvider(deps, "ocr");
      if (capabilityProvider) {
        providerId = capabilityProvider.providerId;
        if (capabilityProvider.baseUrl) baseUrl = capabilityProvider.baseUrl.trim();
        if (capabilityProvider.model) model = capabilityProvider.model.trim();
        if (!apiKey && capabilityProvider.apiKey) apiKey = capabilityProvider.apiKey.trim();
      }
    }
    if (providerId && deps.resolveProvider) {
      let resolved: LauncherResolvedProvider | null = null;
      try {
        resolved = await deps.resolveProvider(providerId);
      } catch {
        resolved = null;
      }
      if (resolved) {
        if (!baseUrl && resolved.baseUrl) baseUrl = resolved.baseUrl.trim();
        if (!model && resolved.model) model = resolved.model.trim();
        if (!apiKey && resolved.apiKey) apiKey = resolved.apiKey.trim();
      }
    }
    if (!baseUrl) {
      return {
        ok: false,
        mode: "remote",
        error: providerId
          ? "远程 OCR 未解析到接口地址：请在设置 › OCR 填写接口地址，或在模型提供方中完善该提供方的 Base URL。"
          : "尚未配置 OCR 接口地址：请在设置 › 模型 为模型勾选「OCR」能力并填写 Base URL，或在设置 › OCR 填写远程接口地址。",
      };
    }
    if (!model) {
      return {
        ok: false,
        mode: "remote",
        error: providerId
          ? "远程 OCR 未解析到模型名：请在设置 › OCR 填写模型名，或在模型提供方中为该提供方启用模型。"
          : "尚未配置远程 OCR 模型名：请在设置 › OCR 中填写，或在模型设置里为该 provider 启用模型。",
      };
    }
    const endpoint = resolveChatCompletionsEndpoint(baseUrl);
    const body = buildRemoteOcrChatBody({
      model,
      imageBase64: msg.pngBase64,
      ...(msg.language ?? ocr.language ? { language: msg.language ?? ocr.language } : {}),
      ...(msg.prompt ? { prompt: msg.prompt } : {}),
    });
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    });
    const responseText = await response.text();
    if (!response.ok) {
      return {
        ok: false,
        mode: "remote",
        error: `远程 OCR 请求失败（HTTP ${response.status}）：${extractHttpError(responseText)}`,
      };
    }
    let json: unknown;
    try {
      json = JSON.parse(responseText) as unknown;
    } catch {
      return { ok: false, mode: "remote", error: "远程 OCR 返回了无法解析的数据。" };
    }
    const text = extractRemoteOcrText(json);
    const resolvedProviderId = providerId;
    return {
      ok: true,
      mode: "remote",
      text,
      ...(resolvedProviderId ? { providerId: resolvedProviderId } : {}),
      modelId: model,
    };
  } catch (error) {
    return { ok: false, mode: "remote", error: `远程 OCR 请求失败：${errorMessage(error)}` };
  }
}
