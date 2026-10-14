// ============================================================
// VideoGenerationPort 的宿主实现：Provider Registry + 出网客户端 + artifact store
// ============================================================
// 与 image-generation-port.ts 同构，差别只在"等得久"：出网客户端会在端口背后
// 提交任务并轮询到终态，取消沿 request.signal 一路传下去。
//
// 失败要能区分"用户还没配视频 provider"（可执行引导）、"provider 没有视频能力"、
// "上游拒绝"与"等超时了"——它们对用户的下一步动作完全不同，不能都是"生成失败"。
//
// FR-15.6 之后这里还是**任务状态的所有者**：`startBackground` 交出句柄，进度 / 等待 / 取消
// 由 video-generation-background-tasks.ts 那张表承担（工具层只读快照，不持有任何状态）。

import { createVideoGenerationClient, type VideoGenerationClient } from "@luan/adapters/video";
import { createComfyUiImageClient } from "@luan/adapters/image";
import { isLocalProvider, type LocalImageWorkflowRead } from "./local-image-workflow.js";
import type {
  GeneratedVideoRef,
  HttpClientPort,
  SessionId,
  ToolArtifactStorePort,
  VideoGenerationBackgroundStart,
  VideoGenerationOutcome,
  VideoGenerationPort,
  VideoGenerationRequest,
  VideoGenerationTaskSnapshot,
} from "@luan/contracts";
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
} from "@luan/provider";
import {
  buildVideoGenerationsBody,
  GENERATE_VIDEO_MAX_BYTES,
  GENERATE_VIDEO_TOOL_LIMITS,
  GENERATE_VIDEO_TOOL_NAME,
  parseVideoGenerationsPayload,
  readVideoJobFailureMessage,
} from "@luan/shared/video-generation";
import type { ProviderRegistryModelSource } from "./provider-registry-model-runtime.js";
import { routingForPort } from "./capability-routing-for-port.js";
import { createVideoGenerationBackgroundTasks } from "./video-generation-background-tasks.js";

interface VideoGenerationPortDeps {
  artifactStore: Pick<ToolArtifactStorePort, "writeToolResultBinaryArtifact">;
  /** 会话**当前**的模型选择（函数而不是值，理由同 model-catalog-port）。 */
  currentSelection: () => ModelSelection | undefined;
  httpClient: HttpClientPort;
  /** 单次生成的体积上限；缺省取工具契约里的默认值（测试把上限压小以便真的走一遍）。 */
  maxBytes?: number | undefined;
  /** 总等待上限；缺省取工具契约里的预算。 */
  maxWaitMs?: number | undefined;
  /** 轮询间隔；缺省取工具契约里的预算。 */
  pollIntervalMs?: number | undefined;
  /** 注入时钟；测试用它在不真等的情况下检查「已等待 N 秒」那行进度。 */
  now?: (() => number) | undefined;
  registry: ProviderRegistryModelSource;
  sessionId: SessionId;
  /**
   * 能力级实测延迟账本（FR-10.7 的 `fastest`）：本端口每次**成功**出片记一条
   * （提交 + 轮询到终态的总时长）。缺省则 `fastest` 退化为用户顺序。
   */
  latency?: CapabilityLatencyLedger | undefined;
  /** 路由策略（FR-10.7）；缺省 local-first（FR-10.9）。 */
  routingStrategy?: (() => CapabilityRoutingStrategy) | undefined;
  /** 本地（ComfyUI）视频工作流读取（FR-15.4）；缺省时本地 provider 得到可执行引导。 */
  resolveComfyWorkflow?: (() => LocalImageWorkflowRead) | undefined;
}

/**
 * 一次成功尝试带回的材料：出片用的模型 + 解析后的载荷 + 实际 provider。
 * 字节上限检查与 artifact 落盘留在循环外——本地策略换 provider 也一样。
 */
interface VideoProviderAttemptValue {
  model: ProviderModel | undefined;
  payloads: readonly { base64: string; mimeType: string }[];
  providerId: ProviderId;
}

// 三条可执行引导：它们是**同一个判定**的两个调用点（生成过程与后台预检）共用的文案，
// 所以提成常量而不是各写一遍——两处说法一旦漂移，用户会收到两种"同一个原因"的解释。
const NO_VIDEO_PROVIDER_MESSAGE =
  "没有可用于「视频生成」的 provider。请在设置里添加一个视频 provider，" +
  "并在它的能力里勾选「视频生成」。";
const NO_ARTIFACT_STORE_MESSAGE = "当前宿主没有提供二进制 artifact 写入能力，无法保存生成的视频。";

/**
 * 出片用哪个模型：规则与图像端口一致（会话当前选择优先 → 该 provider 的第一个启用模型）。
 * 两条链路共用同一条规则，用户换模型时图像与视频一起跟着走。
 */
function resolveModel(
  provider: Provider,
  selection: ModelSelection | undefined,
): ProviderModel | undefined {
  if (selection && selection.providerId === provider.providerId) {
    const selected = provider.models.find((model) => model.modelId === selection.modelId);
    if (selected) return selected;
  }
  return provider.models.find((model) => model.config.enabled !== false) ?? provider.models[0];
}

/**
 * 不触网就能判定的"这个 provider 现在出不了片"。`attempt()`（每次尝试前）与后台预检
 * （点名 provider 时先拒，别落一个注定失败的任务）读同一份判定——两处说法一旦漂移，
 * 用户会收到对同一个原因的两种解释。
 */
type ProviderReadiness =
  | { baseUrl: string; ok: true; provider: Provider }
  | { message: string; ok: false };

function resolveReadyProvider(
  providers: readonly Provider[],
  providerId: ProviderId,
): ProviderReadiness {
  const provider = providers.find((entry) => entry.providerId === providerId);
  if (!provider) return { message: `provider 不存在：${providerId}`, ok: false };
  if (!providerSupportsCapability(provider.config, "video")) {
    return {
      message: `provider「${providerId}」没有声明视频能力（设置里勾选「视频生成」后才会被视频任务使用）。`,
      ok: false,
    };
  }
  const baseUrl = provider.config.api?.baseUrl;
  if (!baseUrl) {
    return { message: `provider「${providerId}」没有配置 API 端点，无法生成视频。`, ok: false };
  }
  return { baseUrl, ok: true, provider };
}

export function createVideoGenerationPort(deps: VideoGenerationPortDeps): VideoGenerationPort {
  const client: VideoGenerationClient = createVideoGenerationClient({
    httpClient: deps.httpClient,
    ...(deps.pollIntervalMs === undefined ? {} : { pollIntervalMs: deps.pollIntervalMs }),
    ...(deps.maxWaitMs === undefined ? {} : { maxWaitMs: deps.maxWaitMs }),
  });
  // 本地视频与本地图像共用同一个 ComfyUI 客户端（协议相同，产物不同）。
  const localClient = createComfyUiImageClient({ httpClient: deps.httpClient });
  const maxBytes = deps.maxBytes ?? GENERATE_VIDEO_MAX_BYTES;
  // 后台任务表（FR-15.6）：句柄、进度、等待、取消都归它，端口只负责开场与收场。
  const tasks = createVideoGenerationBackgroundTasks(deps.now ?? Date.now);

  /**
   * 一次生成的完整过程。**信号是参数而不是 `request.signal`**：同步形态传调用方的信号，
   * 后台形态传任务自己的控制器信号——取消 aborts 的就是后者。
   */
  async function runGeneration(
    request: VideoGenerationRequest,
    signal: AbortSignal,
  ): Promise<VideoGenerationOutcome> {
    const { artifactStore, registry, sessionId } = deps;
    const view = registry.getView();
    const routing = routingForPort({
      latency: deps.latency,
      providers: view.providers,
      // 策略（FR-10.7）；缺省 local-first（FR-10.9）。
      strategy: deps.routingStrategy?.() ?? "local-first",
    });

    // 能力 id（`video`）是内部词汇，对模型与用户说的是"视频生成"。
    if (!request.providerId && routing.chain("video").length === 0) {
      return { message: NO_VIDEO_PROVIDER_MESSAGE, ok: false };
    }

    if (typeof artifactStore.writeToolResultBinaryArtifact !== "function") {
      return { message: NO_ARTIFACT_STORE_MESSAGE, ok: false };
    }

    /**
     * 试一个 provider（FR-10.8）：前几类失败都算"换一个也许能成"，
     * 字节上限留在循环外——那是本地策略，换谁来都一样。
     */
    const attempt = async (
      providerId: ProviderId,
    ): Promise<CapabilityAttemptResult<VideoProviderAttemptValue>> => {
      const ready = resolveReadyProvider(view.providers, providerId);
      if (!ready.ok) return { message: ready.message, ok: false, retryable: true };
      const { baseUrl, provider } = ready;
      const model = resolveModel(provider, deps.currentSelection());

      // 本地（ComfyUI）视频：与图像同一个客户端（协议相同），只是产物是视频文件。
      // FR-15.4 明说这一条是**实验性**的：视频工作流的成功率强依赖用户装了什么节点，
      // 所以我们只保证协议正确、失败如实回报，不承诺"一定能出片"。
      if (isLocalProvider(provider.config)) {
        const workflow = deps.resolveComfyWorkflow?.() ?? {
          message:
            "本地视频 provider 需要一份 ComfyUI 视频工作流模板；当前宿主没有提供模板位置（存储根不可用）。",
          ok: false as const,
        };
        if (!workflow.ok) return { message: workflow.message, ok: false, retryable: true };
        const local = await localClient.generate({
          baseUrl,
          outputKind: "video",
          prompt: request.prompt,
          signal,
          workflowTemplate: workflow.template,
        });
        if (!local.ok) return { message: local.message, ok: false, retryable: true };
        return { ok: true, value: { model, payloads: local.images, providerId } };
      }

      const outcome = await client.submit({
        baseUrl,
        body: buildVideoGenerationsBody({
          modelId: model?.modelId,
          prompt: request.prompt,
          seconds: request.seconds,
          size: request.size,
        }),
        headers: provider.config.api?.headers ?? undefined,
        signal,
      });
      if (!outcome.ok) return { message: outcome.message, ok: false, retryable: true };

      const payloads = parseVideoGenerationsPayload(outcome.payload);
      if (payloads.length === 0) {
        return {
          message:
            readVideoJobFailureMessage(outcome.payload) ??
            "provider 返回里没有可用的视频数据（期望 data[].b64_json）。",
          ok: false,
          // 备用 provider 可能正常出片，所以这一条属于"换一个也许能成"。
          retryable: true,
        };
      }
      return { ok: true, value: { model, payloads, providerId } };
    };

    const outcome = await runWithCapabilityFallback({
      attempt: (providerId) =>
        recordCapabilityAttempt({
          attempt: () => attempt(providerId),
          capability: "video",
          ledger: deps.latency,
          providerId,
        }),
      capability: "video",
      routing,
      ...(request.providerId === undefined ? {} : { requestedProviderId: request.providerId }),
    });
    if (!outcome.ok) return { message: outcome.message, ok: false };

    const { model, payloads, providerId } = outcome.value;

    const videos: GeneratedVideoRef[] = [];
    let totalBytes = 0;
    for (const [index, payload] of payloads.entries()) {
      const bytes = new Uint8Array(Buffer.from(payload.base64, "base64"));
      if (bytes.byteLength > maxBytes) {
        return {
          message:
            `第 ${index + 1} 段视频 ${bytes.byteLength} 字节，超过上限 ${maxBytes} 字节；` +
            "请减小时长或分辨率。",
          ok: false,
        };
      }
      totalBytes += bytes.byteLength;
      if (totalBytes > maxBytes) {
        return {
          message: `本次生成的视频合计超过上限 ${maxBytes} 字节；请减少时长或分辨率。`,
          ok: false,
        };
      }
      const written = await artifactStore.writeToolResultBinaryArtifact(
        {
          content: bytes,
          contentType: payload.mimeType,
          sessionId,
          toolCallId: request.toolCallId ?? `${GENERATE_VIDEO_TOOL_NAME}-${index + 1}`,
          toolName: GENERATE_VIDEO_TOOL_NAME,
        },
        { signal },
      );
      videos.push({
        artifactId: written.id,
        byteSize: written.bytes,
        mimeType: written.contentType,
        ...(model ? { modelId: model.modelId } : {}),
        providerId,
        // 时长按**请求值**回显：provider 回包里没有可信的时长字段，
        // 与其编一个，不如把用户要的那个说清楚。
        ...(request.seconds === undefined ? {} : { seconds: request.seconds }),
      });
    }

    const cost = computeCapabilityCost({
      capability: "video",
      pricing: model?.config.pricing,
      // 按秒计费：用请求时长（provider 未回显时长时的唯一依据）。
      usage: { seconds: request.seconds },
    });
    return {
      cost: cost.ok ? { amount: cost.cost } : { unknown: true },
      ok: true,
      // 降级要能被标注（FR-10.8）。
      routing: {
        attempted: outcome.attempted,
        downgraded: outcome.downgraded,
        providerId,
      },
      videos,
    };
  }

  /**
   * 后台化的预检：**不触网**就能判定"这次一定成不了"的那几件事，在句柄返回前说清。
   *
   * 点名 provider 那一条只对**显式点名**成立：路由链上还有候选时，第一个不行不代表这一次失败
   * （降级链正是为此存在），那种情况留给后台的 `runWithCapabilityFallback`，失败落在任务终态上。
   */
  function backgroundStartBlockedReason(request: VideoGenerationRequest): string | undefined {
    const view = deps.registry.getView();
    const routing = routingForPort({
      latency: deps.latency,
      providers: view.providers,
      strategy: deps.routingStrategy?.() ?? "local-first",
    });
    if (!request.providerId && routing.chain("video").length === 0)
      return NO_VIDEO_PROVIDER_MESSAGE;
    if (typeof deps.artifactStore.writeToolResultBinaryArtifact !== "function") {
      return NO_ARTIFACT_STORE_MESSAGE;
    }
    if (request.providerId === undefined) return undefined;
    const ready = resolveReadyProvider(view.providers, request.providerId);
    return ready.ok ? undefined : ready.message;
  }

  return {
    /** 同步形态：一次等到出片。工具层只在宿主没接后台面时才走它（见 handler 的降级分支）。 */
    generate(request) {
      return runGeneration(request, request.signal ?? new AbortController().signal);
    },
    async startBackground(request): Promise<VideoGenerationBackgroundStart> {
      const blocked = backgroundStartBlockedReason(request);
      if (blocked) return { message: blocked, ok: false };
      // 只登记，不等出片：句柄立刻回去，轮询与落盘在后台继续。
      return { ok: true, taskId: tasks.start((signal) => runGeneration(request, signal)) };
    },
    getTask(taskId): Promise<VideoGenerationTaskSnapshot | undefined> {
      return Promise.resolve(tasks.get(taskId));
    },
    waitForTask(taskId, options): Promise<VideoGenerationTaskSnapshot | undefined> {
      return tasks.wait(taskId, options);
    },
    cancelTask(taskId): Promise<VideoGenerationTaskSnapshot | undefined> {
      return Promise.resolve(tasks.cancel(taskId));
    },
  };
}

/** 端口预算的对外引用点：让装配方能查默认值（例如写日志或做自检）。 */
export const VIDEO_GENERATION_PORT_BUDGET = {
  maxBytes: GENERATE_VIDEO_MAX_BYTES,
  maxWaitMs: GENERATE_VIDEO_TOOL_LIMITS.maxWaitMs,
  pollIntervalMs: GENERATE_VIDEO_TOOL_LIMITS.pollIntervalMs,
} as const;
