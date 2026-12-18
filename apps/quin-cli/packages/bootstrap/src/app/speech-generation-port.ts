// ============================================================
// SpeechGenerationPort 的宿主实现：Provider Registry + 合成客户端 + artifact store
// ============================================================
// 与图像/视频端口同构，差别在回包形态：`/audio/speech` 回的是**原始字节**，
// 所以这里不做任何解析——字节直接进 artifact store，工具层只拿到引用与元数据。
//
// 成本按**实际送进去的字符数**算（TTS 常见计费口径是按千字符）；provider 没配价格时是
// unknown 而不是 0（`computeCapabilityCost` 的既有口径）。

import { createSpeechSynthesisClient, type SpeechSynthesisClient } from "@quin/adapters/audio";
import type {
  HttpClientPort,
  SessionId,
  SpeechGenerationPort,
  SpeechSynthesisOutcome,
  SynthesizedAudioRef,
  ToolArtifactStorePort,
} from "@quin/contracts";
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
  buildSpeechBody,
  SPEAK_TEXT_MAX_BYTES,
  SPEAK_TEXT_TOOL_NAME,
  SPEECH_DEFAULT_FORMAT,
  SPEECH_DEFAULT_VOICE,
} from "@quin/shared/speech-generation";
import type { ProviderRegistryModelSource } from "./provider-registry-model-runtime.js";
import { routingForPort } from "./capability-routing-for-port.js";

/**
 * 一次成功尝试带回的材料：合成了什么字节 + 用哪个模型 + 实际 provider。
 * 字节上限与落盘留在重试循环之外——本地策略换 provider 也一样。
 */
interface SpeechAttemptValue {
  bytes: Uint8Array;
  mimeType: string;
  model: ProviderModel | undefined;
  providerId: ProviderId;
}

interface SpeechGenerationPortDeps {
  artifactStore: Pick<ToolArtifactStorePort, "writeToolResultBinaryArtifact">;
  /** 会话**当前**的模型选择（函数而不是值，理由同 model-catalog-port）。 */
  currentSelection: () => ModelSelection | undefined;
  httpClient: HttpClientPort;
  /** 单次合成的体积上限；缺省取契约里的默认值（测试把它压小以便真的走一遍）。 */
  maxBytes?: number | undefined;
  registry: ProviderRegistryModelSource;
  sessionId: SessionId;
  /**
   * 能力级实测延迟账本（FR-10.7 的 `fastest`）：本端口每次**成功**合成记一条。
   * 缺省则 `fastest` 退化为用户顺序。
   */
  latency?: CapabilityLatencyLedger | undefined;
  /** 路由策略（FR-10.7）；缺省 local-first（FR-10.9）。 */
  routingStrategy?: (() => CapabilityRoutingStrategy) | undefined;
}

/** 像语音合成模型的 modelId（tts / speech / audio / voice …）。 */
const TTS_MODEL_HINT = /tts|speech|audio|voice|cosyvoice|chattts/i;

/**
 * 合成用哪个模型：优先该 provider 里属于语音合成的模型（勾了 TTS 能力的 provider
 * 往往同时挂着对话模型），其次会话当前选择，再退回第一个启用模型。
 */
function resolveModel(
  provider: Provider,
  selection: ModelSelection | undefined,
): ProviderModel | undefined {
  const hinted = provider.models.find(
    (model) => model.config.enabled !== false && TTS_MODEL_HINT.test(model.modelId),
  );
  if (hinted) return hinted;
  if (selection && selection.providerId === provider.providerId) {
    const selected = provider.models.find((model) => model.modelId === selection.modelId);
    if (selected) return selected;
  }
  return provider.models.find((model) => model.config.enabled !== false) ?? provider.models[0];
}

export function createSpeechGenerationPort(deps: SpeechGenerationPortDeps): SpeechGenerationPort {
  const client: SpeechSynthesisClient = createSpeechSynthesisClient({
    httpClient: deps.httpClient,
  });
  const maxBytes = deps.maxBytes ?? SPEAK_TEXT_MAX_BYTES;

  return {
    async synthesize(request): Promise<SpeechSynthesisOutcome> {
      const { artifactStore, registry, sessionId } = deps;
      const view = registry.getView();
      const routing = routingForPort({
        latency: deps.latency,
        providers: view.providers,
        // 策略（FR-10.7）；缺省 local-first（FR-10.9）。
        strategy: deps.routingStrategy?.() ?? "local-first",
      });

      // 能力 id（`tts`）是内部词汇，对模型与用户说的是"语音合成"。
      if (!request.providerId && routing.chain("tts").length === 0) {
        return {
          message:
            "没有可用于「语音合成」的 provider。请在设置里添加一个 TTS provider，" +
            "并在它的能力里勾选「语音合成」。",
          ok: false,
        };
      }

      if (typeof artifactStore.writeToolResultBinaryArtifact !== "function") {
        return {
          message: "当前宿主没有提供二进制 artifact 写入能力，无法保存合成的音频。",
          ok: false,
        };
      }

      const format = request.format ?? SPEECH_DEFAULT_FORMAT;
      const voice = request.voice ?? SPEECH_DEFAULT_VOICE;

      /**
       * 试一个 provider（FR-10.8）：不存在 / 没声明能力 / 没端点 / 上游拒绝都算"换一个也许能成"。
       * 字节上限留在循环外——那是本地策略，换谁来都一样。
       */
      const attempt = async (
        providerId: ProviderId,
      ): Promise<CapabilityAttemptResult<SpeechAttemptValue>> => {
        const provider = view.providers.find((entry) => entry.providerId === providerId);
        if (!provider) {
          return { message: `provider 不存在：${providerId}`, ok: false, retryable: true };
        }
        if (!providerSupportsCapability(provider.config, "tts")) {
          return {
            message: `provider「${providerId}」没有声明语音合成能力（设置里勾选「语音合成」后才会被朗读任务使用）。`,
            ok: false,
            retryable: true,
          };
        }
        const baseUrl = provider.config.api?.baseUrl;
        if (!baseUrl) {
          return {
            message: `provider「${providerId}」没有配置 API 端点，无法合成语音。`,
            ok: false,
            retryable: true,
          };
        }

        const model = resolveModel(provider, deps.currentSelection());
        const outcome = await client.synthesize({
          baseUrl,
          body: buildSpeechBody({
            format,
            modelId: model?.modelId,
            speed: request.speed,
            text: request.text,
            voice,
          }),
          format,
          headers: provider.config.api?.headers ?? undefined,
          signal: request.signal,
        });
        if (!outcome.ok) return { message: outcome.message, ok: false, retryable: true };
        return {
          ok: true,
          value: { bytes: outcome.bytes, mimeType: outcome.mimeType, model, providerId },
        };
      };

      const outcome = await runWithCapabilityFallback({
        attempt: (providerId) =>
          recordCapabilityAttempt({
            attempt: () => attempt(providerId),
            capability: "tts",
            ledger: deps.latency,
            providerId,
          }),
        capability: "tts",
        routing,
        ...(request.providerId === undefined ? {} : { requestedProviderId: request.providerId }),
      });
      if (!outcome.ok) return { message: outcome.message, ok: false };

      const { bytes, mimeType, model, providerId } = outcome.value;
      if (bytes.byteLength > maxBytes) {
        return {
          message:
            `合成的音频 ${bytes.byteLength} 字节，超过上限 ${maxBytes} 字节；` +
            "请缩短文本或降低格式质量。",
          ok: false,
        };
      }

      const written = await artifactStore.writeToolResultBinaryArtifact(
        {
          content: bytes,
          contentType: mimeType,
          sessionId,
          toolCallId: request.toolCallId ?? SPEAK_TEXT_TOOL_NAME,
          toolName: SPEAK_TEXT_TOOL_NAME,
        },
        request.signal ? { signal: request.signal } : {},
      );

      const audio: SynthesizedAudioRef = {
        artifactId: written.id,
        artifactUri: written.uri,
        byteSize: written.bytes,
        // 计费依据是"实际送进去的字符数"，不是 provider 回包的字节数。
        chars: [...request.text].length,
        mimeType: written.contentType,
        ...(model ? { modelId: model.modelId } : {}),
        providerId,
        voice,
      };
      const cost = computeCapabilityCost({
        capability: "tts",
        pricing: model?.config.pricing,
        usage: { chars: audio.chars },
      });
      return {
        audio,
        cost: cost.ok ? { amount: cost.cost } : { unknown: true },
        ok: true,
        // 降级要能被标注（FR-10.8）。
        routing: { attempted: outcome.attempted, downgraded: outcome.downgraded, providerId },
      };
    },
  };
}
