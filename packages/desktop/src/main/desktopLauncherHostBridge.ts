/**
 * 启动器 / 截图 → 主窗 Host 的请求桥。
 *
 * 启动器、截图与录屏窗口都不挂 Host 进程；需要写库或调用模型时经主窗的
 * Host 进程转发（`LauncherSubmitTask` / `LauncherTranscribeVoice` / `ScreenshotOcrRemote`），
 * 本模块维护按 requestId 关联的 Promise 并在 Host 退出时立即失败，避免请求悬挂。
 */
import type { UtilityProcess as ElectronUtilityProcess } from "electron";
import { randomUUID } from "node:crypto";
import {
  HostMessageTypes,
  HostResponseTypes,
  hostResponseMessageSchema,
  type LauncherListSlashCommandsPayload,
  type LauncherListSlashCommandsResult,
  type LauncherSubmitTaskPayload,
  type LauncherSubmitTaskResult,
  type LauncherTranscribeVoicePayload,
  type LauncherTranscribeVoiceResult,
  type LauncherTranscriptionReadyResult,
  type ScreenshotOcrRemoteRequest,
  type ScreenshotOcrResult,
} from "@quin/shared";

export interface LauncherHostBridgeOptions {
  resolveHost: () => Promise<ElectronUtilityProcess | null>;
  logger: {
    info: (message: string, ...args: unknown[]) => void;
    warn: (message: string, ...args: unknown[]) => void;
  };
  submitTimeoutMs?: number;
  transcribeTimeoutMs?: number;
  ocrTimeoutMs?: number;
}

export interface LauncherHostBridge {
  submitTask: (payload: LauncherSubmitTaskPayload) => Promise<LauncherSubmitTaskResult>;
  listSlashCommands: (
    payload: LauncherListSlashCommandsPayload,
  ) => Promise<LauncherListSlashCommandsResult>;
  transcribeVoice: (
    payload: LauncherTranscribeVoicePayload,
  ) => Promise<LauncherTranscribeVoiceResult>;
  /** 查询语音识别（ASR provider）是否已配置可用。 */
  transcriptionReady: () => Promise<LauncherTranscriptionReadyResult>;
  requestOcrRemote: (request: ScreenshotOcrRemoteRequest) => Promise<ScreenshotOcrResult>;
}

interface PendingEntry {
  resolve: (value: unknown) => void;
  timer: NodeJS.Timeout;
}

interface HostChannel {
  attached: boolean;
  pending: Map<string, PendingEntry>;
}

const DEFAULT_SUBMIT_TIMEOUT_MS = 120_000;
const DEFAULT_TRANSCRIBE_TIMEOUT_MS = 60_000;
const DEFAULT_OCR_TIMEOUT_MS = 60_000;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function createLauncherHostBridge(
  options: LauncherHostBridgeOptions,
): LauncherHostBridge {
  const channels = new WeakMap<ElectronUtilityProcess, HostChannel>();

  const attach = (host: ElectronUtilityProcess): HostChannel => {
    const existing = channels.get(host);
    if (existing) return existing;
    const channel: HostChannel = { attached: true, pending: new Map() };
    channels.set(host, channel);
    host.on("message", (message: unknown) => {
      const parsed = hostResponseMessageSchema.safeParse(message);
      if (!parsed.success) return;
      const data = parsed.data;
      if (
        data.type !== HostResponseTypes.LauncherSubmitTaskResult &&
        data.type !== HostResponseTypes.LauncherTranscribeVoiceResult &&
        data.type !== HostResponseTypes.LauncherTranscriptionReadyResult &&
        data.type !== HostResponseTypes.ScreenshotOcrRemoteResult &&
        data.type !== HostResponseTypes.LauncherListSlashCommandsResult
      ) {
        return;
      }
      const entry = channel.pending.get(data.requestId);
      if (!entry) return;
      channel.pending.delete(data.requestId);
      clearTimeout(entry.timer);
      const { type: _type, ...rest } = data;
      void _type;
      entry.resolve(rest);
    });
    host.once("exit", () => {
      for (const [requestId, entry] of channel.pending) {
        channel.pending.delete(requestId);
        clearTimeout(entry.timer);
        entry.resolve(null);
      }
    });
    return channel;
  };

  const send = async <T>(channelName: string, payload: Record<string, unknown>, timeoutMs: number, fallback: (error: string) => T): Promise<T> => {
    let host: ElectronUtilityProcess | null = null;
    try {
      host = await options.resolveHost();
    } catch (error) {
      return fallback(`主窗口 Host 不可用：${errorMessage(error)}`);
    }
    if (!host) return fallback("主窗口 Host 尚未就绪，请先打开 Quin Work 主窗口后重试。");
    const channel = attach(host);
    const requestId = String(payload.requestId ?? "");
    if (!requestId) return fallback("请求缺少 requestId");
    const promise = new Promise<unknown>((resolve) => {
      const timer = setTimeout(() => {
        channel.pending.delete(requestId);
        resolve(undefined);
      }, timeoutMs);
      channel.pending.set(requestId, { resolve, timer });
    });
    try {
      host.postMessage({ type: channelName, ...payload });
    } catch (error) {
      const entry = channel.pending.get(requestId);
      if (entry) {
        clearTimeout(entry.timer);
        channel.pending.delete(requestId);
      }
      return fallback(`请求 Host 失败：${errorMessage(error)}`);
    }
    const result = await promise;
    if (result === null) return fallback("主窗口 Host 已退出，请重试。");
    if (result === undefined) return fallback("请求 Host 超时，请稍后重试。");
    return result as T;
  };

  return {
    submitTask: (payload) =>
      send<LauncherSubmitTaskResult>(
        HostMessageTypes.LauncherSubmitTask,
        {
          requestId: payload.requestId || randomUUID(),
          prompt: payload.prompt,
          ...(payload.attachments && payload.attachments.length > 0
            ? { attachments: payload.attachments }
            : {}),
          workspacePath: payload.workspacePath,
          ...(payload.workspaceIdentity ? { workspaceIdentity: payload.workspaceIdentity } : {}),
          ...(payload.model ? { model: payload.model } : {}),
          ...(payload.mode ? { mode: payload.mode } : {}),
          ...(payload.thoughtLevel ? { thoughtLevel: payload.thoughtLevel } : {}),
        },
        options.submitTimeoutMs ?? DEFAULT_SUBMIT_TIMEOUT_MS,
        (error) => ({ requestId: payload.requestId, ok: false, error, errorCode: "host-unavailable" }),
      ),
    listSlashCommands: (payload) =>
      send<LauncherListSlashCommandsResult>(
        HostMessageTypes.LauncherListSlashCommands,
        {
          requestId: payload.requestId || randomUUID(),
          workspacePath: payload.workspacePath,
          ...(payload.workspaceIdentity ? { workspaceIdentity: payload.workspaceIdentity } : {}),
        },
        4_000,
        (error) => ({ requestId: payload.requestId, ok: false, error }),
      ),
    transcribeVoice: (payload) =>
      send<LauncherTranscribeVoiceResult>(
        HostMessageTypes.LauncherTranscribeVoice,
        {
          requestId: payload.requestId || randomUUID(),
          audioBase64: payload.audioBase64,
          byteLength: payload.byteLength,
          extension: payload.extension,
          ...(payload.language ? { language: payload.language } : {}),
          ...(payload.prompt ? { prompt: payload.prompt } : {}),
          ...(payload.providerId ? { providerId: payload.providerId } : {}),
          ...(payload.samplesBase64 ? { samplesBase64: payload.samplesBase64 } : {}),
          ...(payload.sampleRate ? { sampleRate: payload.sampleRate } : {}),
        },
        options.transcribeTimeoutMs ?? DEFAULT_TRANSCRIBE_TIMEOUT_MS,
        (error) => ({ requestId: payload.requestId, ok: false, error }),
      ),
    transcriptionReady: () =>
      send<LauncherTranscriptionReadyResult>(
        HostMessageTypes.LauncherTranscriptionReady,
        { requestId: randomUUID() },
        4_000,
        (error) => ({ requestId: "", ready: false, error }),
      ),
    requestOcrRemote: (request) =>
      send<ScreenshotOcrResult>(
        HostMessageTypes.ScreenshotOcrRemote,
        {
          requestId: request.requestId || randomUUID(),
          pngBase64: request.pngBase64,
          ...(request.language ? { language: request.language } : {}),
          ...(request.prompt ? { prompt: request.prompt } : {}),
          ...(request.providerId ? { providerId: request.providerId } : {}),
          ...(request.model ? { model: request.model } : {}),
        },
        options.ocrTimeoutMs ?? DEFAULT_OCR_TIMEOUT_MS,
        (error) => ({ ok: false, mode: "remote", error }),
      ),
  };
}
