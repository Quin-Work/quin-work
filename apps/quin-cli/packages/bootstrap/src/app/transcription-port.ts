// ============================================================
// TranscriptionPort 的宿主实现：Provider Registry + 文件系统 + 上传客户端
// ============================================================
// 四个端口里唯一**读本地文件**的那个，所以本文的重点不是"怎么调端点"，而是**边界**：
//   · 路径必须落在工作区内——否则"转写"就成了"读任意文件并把它发到网上"；
//   · 扩展名必须在白名单里——不猜格式，猜错就是把二进制当音频发给 provider；
//   · 体积上限由文件系统端口在执行前判（`too_large`），不是读完再检查。
//
// 成本按分钟计，而**音频时长我们无从得知**（除非解析具体容器格式）。所以成本记为 unknown，
// 不拿文件大小猜一个——猜错的账单比没有账单更糟。

import { createTranscriptionClient, type TranscriptionClient } from "@quin/adapters/audio";
import type {
  FileSystemPort,
  HttpClientPort,
  TranscriptionOutcome,
  TranscriptionPort,
} from "@quin/contracts";
import { basename, isAbsolute, relative, resolve } from "node:path";
import {
  computeCapabilityCost,
  providerSupportsCapability,
  recordCapabilityAttempt,
  runWithCapabilityFallback,
  type CapabilityAttemptResult,
  type CapabilityLatencyLedger,
  type CapabilityRoutingStrategy,
  type ModelSelection,
  type Provider,
  type ProviderId,
  type ProviderModel,
} from "@quin/provider";
import {
  isTranscribableExtension,
  TRANSCRIPTION_ALLOWED_EXTENSIONS,
  transcriptionMimeTypeFor,
  TRANSCRIPTION_MAX_BYTES,
} from "@quin/shared/transcription";
import {
  isDeepSeekAsrBaseUrl,
  isDeepSeekAsrSupportedExtension,
  resolveVoiceRemoteAsrEndpoint,
  resolveVoiceRemoteAsrProtocol,
  VOICE_REMOTE_ASR_PROVIDER_ID,
} from "@quin/shared";
import type { ProviderRegistryModelSource } from "./provider-registry-model-runtime.js";
import { routingForPort } from "./capability-routing-for-port.js";

/**
 * 一次成功尝试带回的材料：转写用哪个模型 + 文本 + 实际 provider。
 * 音频只读一次、格式与边界判定都在重试循环之外——它们与 provider 无关。
 */
interface TranscriptionAttemptValue {
  model: ProviderModel | undefined;
  providerId: ProviderId;
  text: string;
}

interface TranscriptionPortDeps {
  /** 会话**当前**的模型选择（函数而不是值，理由同 model-catalog-port）。 */
  currentSelection: () => ModelSelection | undefined;
  fileSystem: Pick<FileSystemPort, "readBinaryFile">;
  httpClient: HttpClientPort;
  /** 单次上传的体积上限；缺省取契约里的默认值（测试把它压小以便真的走一遍）。 */
  maxBytes?: number | undefined;
  registry: ProviderRegistryModelSource;
  /**
   * 能力级实测延迟账本（FR-10.7 的 `fastest`）：本端口每次**成功**转写记一条。
   * 缺省则 `fastest` 退化为用户顺序。
   */
  latency?: CapabilityLatencyLedger | undefined;
  /** 路由策略（FR-10.7）；缺省由路由层取 local-first。 */
  routingStrategy?: (() => CapabilityRoutingStrategy) | undefined;
}

/** 像语音识别模型的 modelId（whisper / transcribe / asr / sensevoice …）。 */
const ASR_MODEL_HINT = /whisper|transcri|asr|sensevoice|funasr|paraformer|speech|audio/i;

/**
 * 转写用哪个模型：优先该 provider 里 name 属于语音识别的模型（用户勾了 ASR 能力
 * 的 provider 往往同时挂着对话模型，直接拿会话当前对话模型去转写会 400），
 * 其次会话当前选择，再退回第一个启用模型。
 */
function resolveModel(
  provider: Provider,
  selection: ModelSelection | undefined,
): ProviderModel | undefined {
  const hinted = provider.models.find(
    (model) => model.config.enabled !== false && ASR_MODEL_HINT.test(model.modelId),
  );
  if (hinted) return hinted;
  if (selection && selection.providerId === provider.providerId) {
    const selected = provider.models.find((model) => model.modelId === selection.modelId);
    if (selected) return selected;
  }
  return provider.models.find((model) => model.config.enabled !== false) ?? provider.models[0];
}

/** 扩展名（小写，不含点）；没有扩展名时返回空串。 */
function extensionOf(path: string): string {
  const name = path.slice(path.lastIndexOf("/") + 1).slice(path.lastIndexOf("\\") + 1);
  const dot = name.lastIndexOf(".");
  return dot <= 0 ? "" : name.slice(dot + 1).toLowerCase();
}

/**
 * 解析路径并判定它是否落在工作区内。
 *
 * 判定用 `relative`：`..` 开头或解析成绝对路径都说明越界。这比字符串前缀比较可靠——
 * 前缀比较会漏掉 `workspace-evil/` 这种同前缀不同目录，也会在 Windows 的大小写与
 * 分隔符差异上翻车。
 */
function resolveInsideWorkspace(input: {
  path: string;
  workingDirectory: string;
  workspaceRoot: string;
}): { ok: true; path: string } | { message: string; ok: false } {
  const root = resolve(input.workspaceRoot);
  const target = isAbsolute(input.path)
    ? resolve(input.path)
    : resolve(input.workingDirectory, input.path);
  const rel = relative(root, target);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    return {
      message: `拒绝读取工作区之外的文件：${input.path}（工作区：${root}）。请把音频放进工作区再转写。`,
      ok: false,
    };
  }
  return { ok: true, path: target };
}

/**
 * 转写请求的鉴权头：provider 显式配置的 Authorization 优先；
 * 否则把 api-key 连接转换成 OpenAI 兼容端点要求的 `Authorization: Bearer`。
 * 之前只透传 `api.headers`，导致音频请求裸奔（上游回 401 missing key）。
 */
function transcriptionRequestHeaders(provider: Provider): Record<string, string> | undefined {
  const headers = provider.config.api?.headers ?? undefined;
  const hasAuthorization =
    headers !== undefined &&
    Object.keys(headers).some((key) => key.toLowerCase() === "authorization");
  const access = provider.config.access;
  if (hasAuthorization || access?.type !== "api-key" || !access.apiKey) return headers;
  return { ...(headers ?? {}), Authorization: `Bearer ${access.apiKey}` };
}

export function createTranscriptionPort(deps: TranscriptionPortDeps): TranscriptionPort {
  const client: TranscriptionClient = createTranscriptionClient({
    httpClient: deps.httpClient,
  });
  const maxBytes = deps.maxBytes ?? TRANSCRIPTION_MAX_BYTES;

  return {
    async transcribe(request): Promise<TranscriptionOutcome> {
      const { registry } = deps;
      const view = registry.getView();
      const routing = routingForPort({
        latency: deps.latency,
        providers: view.providers,
        strategy: deps.routingStrategy?.() ?? "local-first",
      });

      // 能力 id（`stt`）是内部词汇，对模型与用户说的是"语音转写"。
      // 远程 ASR 直连不需要 provider 路由，因此不检查 provider 链。
      if (
        request.remote === undefined &&
        !request.providerId &&
        routing.chain("stt").length === 0
      ) {
        return {
          message:
            "没有可用于「语音识别（ASR）」的 provider。请在设置 › 模型 为某个模型启用" +
            "「语音识别（ASR）」能力并填写接口地址与 API Key，" +
            "或在设置 › 语音 开启本地转写。",
          ok: false,
        };
      }

      // 先判路径与格式，再动文件系统：边界判定不该依赖"读得成功"。
      // 这些前置与 provider 无关——换一个 provider 也一样，所以都在重试循环之外。
      const located = resolveInsideWorkspace(request);
      if (!located.ok) return located;
      const extension = extensionOf(located.path);
      if (!isTranscribableExtension(extension)) {
        return {
          message:
            `不支持的音频扩展名：${extension === "" ? "（无扩展名）" : `.${extension}`}。` +
            `可用：${TRANSCRIPTION_ALLOWED_EXTENSIONS.map((item) => `.${item}`).join(" / ")}`,
          ok: false,
        };
      }
      const remoteProtocol =
        request.remote === undefined
          ? undefined
          : resolveVoiceRemoteAsrProtocol(request.remote.protocol);
      if (remoteProtocol === "deepseek" && !isDeepSeekAsrSupportedExtension(extension)) {
        return {
          message:
            `DeepSeek ASR 仅支持 16 位 PCM WAV 或 Ogg Opus 音频（当前文件：.${extension}）。` +
            "请转换成 WAV / Ogg Opus 后重试。",
          ok: false,
        };
      }

      let bytes: Uint8Array;
      let sizeBytes: number;
      try {
        const read = await deps.fileSystem.readBinaryFile(
          { maxBytes, path: located.path },
          request.signal ? { signal: request.signal } : {},
        );
        bytes = read.content;
        sizeBytes = read.sizeBytes;
      } catch (error) {
        return { message: error instanceof Error ? error.message : String(error), ok: false };
      }

      // `basename` 而不是手切分隔符：Windows 上是 `\`，手切会在真实路径上失效。
      const fileName = basename(located.path);
      const mimeType = transcriptionMimeTypeFor(extension);
      // 音频只读一次：重试换的是 provider，不是"再读一遍文件"。
      const audio = {
        bytes,
        fileName: fileName.length > 0 ? fileName : "audio",
        mimeType,
      };

      // 远程 ASR 直连（语音设置 › 远程 ASR）：用户填了协议/地址/模型/Key 就直接请求，
      // 不走 provider 路由——否则「为了语音转写先配置一个完整 provider」是多余的一步。
      if (request.remote !== undefined) {
        const endpoint = resolveVoiceRemoteAsrEndpoint(
          request.remote.baseUrl,
          remoteProtocol,
        );
        if (endpoint.length === 0) {
          return { message: "远程 ASR 接口地址为空，请到语音设置里填写。", ok: false };
        }
        const language = request.remote.language ?? request.language;
        const outcome = await client.transcribe({
          baseUrl: endpoint,
          // DeepSeek 官方 /v1/tools/asr 只接受 multipart 的 file 字段（语种自动识别），
          // 不能带 OpenAI 的 model / language / response_format。
          fields:
            remoteProtocol === "deepseek"
              ? {}
              : {
                  ...(request.remote.model ? { model: request.remote.model } : {}),
                  ...(language === undefined ? {} : { language }),
                  response_format: "json",
                },
          file: audio,
          headers: request.remote.apiKey
            ? { authorization: `Bearer ${request.remote.apiKey}` }
            : undefined,
          timeoutMs: (request.remote.timeoutSeconds ?? 15) * 1000,
          ...(request.signal === undefined ? {} : { signal: request.signal }),
        });
        if (!outcome.ok) {
          return { message: outcome.message, ok: false };
        }
        return {
          cost: { unknown: true },
          ok: true,
          routing: {
            attempted: [VOICE_REMOTE_ASR_PROVIDER_ID],
            downgraded: false,
            providerId: VOICE_REMOTE_ASR_PROVIDER_ID,
          },
          transcription: {
            text: outcome.text,
            sourceBytes: sizeBytes,
            providerId: VOICE_REMOTE_ASR_PROVIDER_ID,
          },
        };
      }

      /**
       * 试一个 provider（FR-10.8）：不存在 / 没声明能力 / 没端点 / 上游拒绝都算"换一个也许能成"。
       */
      const attempt = async (
        providerId: ProviderId,
      ): Promise<CapabilityAttemptResult<TranscriptionAttemptValue>> => {
        const provider = view.providers.find((entry) => entry.providerId === providerId);
        if (!provider) {
          return { message: `provider 不存在：${providerId}`, ok: false, retryable: true };
        }
        // 用户在语音设置里显式选了「使用当前模式 / 某个 provider」时，不再强制它声明 stt 能力：
        // 转写实际请求的是 OpenAI 兼容的 `/audio/transcriptions`，只要配了端点就尝试，
        // 真实失败（模型不支持等）由上游错误原样透出，而不是压成「没有 provider」。
        const explicitlyRequested =
          request.providerId !== undefined && providerId === request.providerId;
        if (!explicitlyRequested && !providerSupportsCapability(provider.config, "stt")) {
          return {
            message: `provider「${providerId}」没有声明语音识别能力（设置里勾选「语音识别（ASR）」后才会被转写任务使用）。`,
            ok: false,
            retryable: true,
          };
        }
        const baseUrl = provider.config.api?.baseUrl;
        if (!baseUrl) {
          return {
            message: `provider「${providerId}」没有配置 API 端点，无法转写。`,
            ok: false,
            retryable: true,
          };
        }

        const model = resolveModel(provider, deps.currentSelection());
        // 按厂商自动拼接端点：DeepSeek 官方 `/v1/tools/asr` 只接受 multipart 的 file 字段
        // （语种自动识别），不能带 OpenAI 的 model / language / response_format；其它厂商走
        // OpenAI 兼容的 `/audio/transcriptions`，由客户端从 baseUrl 自动补全。
        const deepseekVendor = isDeepSeekAsrBaseUrl(baseUrl);
        if (deepseekVendor && !isDeepSeekAsrSupportedExtension(extension)) {
          return {
            message:
              `DeepSeek ASR 仅支持 16 位 PCM WAV 或 Ogg Opus 音频（当前文件：.${extension}）。` +
              "请转换成 WAV / Ogg Opus 后重试。",
            ok: false,
            retryable: true,
          };
        }
        const outcome = await client.transcribe({
          baseUrl,
          fields: deepseekVendor
            ? {}
            : {
                ...(model ? { model: model.modelId } : {}),
                ...(request.language === undefined ? {} : { language: request.language }),
                ...(request.prompt === undefined ? {} : { prompt: request.prompt }),
                response_format: "json",
              },
          file: audio,
          headers: transcriptionRequestHeaders(provider),
          signal: request.signal,
        });
        if (!outcome.ok) return { message: outcome.message, ok: false, retryable: true };
        return { ok: true, value: { model, providerId, text: outcome.text } };
      };

      const outcome = await runWithCapabilityFallback({
        attempt: (providerId) =>
          recordCapabilityAttempt({
            attempt: () => attempt(providerId),
            capability: "stt",
            ledger: deps.latency,
            providerId,
          }),
        capability: "stt",
        routing,
        ...(request.providerId === undefined ? {} : { requestedProviderId: request.providerId }),
      });
      if (!outcome.ok) return { message: outcome.message, ok: false };

      const { model, providerId, text } = outcome.value;
      // 按分钟计费，但时长未知 → 交给 computeCapabilityCost 判成 unknown（不是 0）。
      const cost = computeCapabilityCost({
        capability: "stt",
        pricing: model?.config.pricing,
        usage: {},
      });
      return {
        cost: cost.ok ? { amount: cost.cost } : { unknown: true },
        ok: true,
        routing: { attempted: outcome.attempted, downgraded: outcome.downgraded, providerId },
        transcription: {
          text,
          sourceBytes: sizeBytes,
          ...(model ? { modelId: model.modelId } : {}),
          providerId,
        },
      };
    },
  };
}
