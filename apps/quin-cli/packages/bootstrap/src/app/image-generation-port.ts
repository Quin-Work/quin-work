// ============================================================
// ImageGenerationPort 的宿主实现：Provider Registry + 出网客户端 + artifact store
// ============================================================
// 端口契约见 `contracts/src/interfaces/image-generation.port.ts`。存在的理由与 model-catalog-port
// 相同：工具层（core）看不见 provider 注册表、出网客户端和 artifact store，而这三样恰好是
// 「把一张图生成出来」的全部材料。本模块把它们缝在一起，工具侧只看到 `generate()`。
//
// 这里刻意**不**做重试、不排队、不缓存 provider 视图：一次工具调用一次出网，失败就如实回话。
// 失败要能区分"用户还没配图像 provider"（可执行引导）与"上游拒绝"（把上游的话带回去），
// 因为它们对用户的下一步动作完全不同。

import {
  createComfyUiImageClient,
  createImageGenerationClient,
  type ImageGenerationClient,
} from "@quin/adapters/image";
import { applyLocalImageSafety, type ImageSafetyClassifier } from "./local-image-safety.js";
import { isLocalProvider, type LocalImageWorkflowRead } from "./local-image-workflow.js";
import type {
  GeneratedImageRef,
  HttpClientPort,
  ImageGenerationOutcome,
  ImageGenerationPort,
  SessionId,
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
  buildImagesGenerationsBody,
  GENERATE_IMAGE_MAX_BYTES_PER_IMAGE,
  GENERATE_IMAGE_MAX_TOTAL_BYTES,
  GENERATE_IMAGE_TOOL_NAME,
  IMAGES_GENERATIONS_EMPTY_MESSAGE,
  parseImagesGenerationsPayload,
} from "@quin/shared/image-generation";
import type { ProviderRegistryModelSource } from "./provider-registry-model-runtime.js";
import { routingForPort } from "./capability-routing-for-port.js";

interface ImageGenerationPortDeps {
  artifactStore: Pick<ToolArtifactStorePort, "writeToolResultBinaryArtifact">;
  /**
   * 会话**当前**的模型选择。与 provider 视图同理是函数而不是值：用户可以在两次工具调用之间
   * 换模型，而"用哪个模型出图"应当跟着他的选择走。
   */
  currentSelection: () => ModelSelection | undefined;
  httpClient: HttpClientPort;
  /**
   * 单次生成的字节上限；缺省取工具契约里的默认值。
   * 之所以可注入：极限路径（provider 返回超大图）要能被测试真的走一遍，
   * 而"为了测上限去构造 8MB base64"会让测试比被测代码更慢。
   */
  limits?: { maxPerImageBytes?: number; maxTotalBytes?: number } | undefined;
  /** 进程的 Provider Registry。**整个对象**存下来，绝不在这里 `getView()` 一次存成快照。 */
  registry: ProviderRegistryModelSource;
  /**
   * 能力级实测延迟账本（FR-10.7 的 `fastest`）：本端口每次**成功**出图记一条，
   * 路由由此排序。缺省则 `fastest` 退化为用户顺序（没有观测就不猜）。
   */
  latency?: CapabilityLatencyLedger | undefined;
  /** 路由策略（FR-10.7）；缺省 local-first（FR-10.9）。 */
  routingStrategy?: (() => CapabilityRoutingStrategy) | undefined;
  /**
   * 本地（ComfyUI）工作流模板的读入口（FR-15.2）。装配层用它把存储根接进来；
   * 缺省时本地 provider 会得到一条**可执行引导**（告诉用户模板放哪、怎么导出），
   * 而不是一句"失败了"或者更糟——偷偷按云端端点去发一次注定失败的 POST。
   */
  resolveComfyWorkflow?: (() => LocalImageWorkflowRead) | undefined;
  /**
   * 本地生成内容过滤（FR-15.10）：**可选开关 + 可选分类器**。
   * 开着却拿不到分类器时端口会拒绝出图（fail-closed），理由见 `local-image-safety.ts`。
   */
  imageSafety?: { readonly classify?: ImageSafetyClassifier | undefined; readonly enabled: boolean } | undefined;
  /** 产物归属于哪个会话；端口在构造期就知道，工具层不必传。 */
  sessionId: SessionId;
}

/**
 * 一次成功尝试带回的材料：出图用的模型 + 解析后的载荷 + 实际 provider。
 * 字节上限检查与 artifact 落盘留在循环外——它们是**本地策略**，换 provider 也一样，
 * 不该被当成"这个 provider 不行"而触发降级。
 */
interface ProviderAttemptValue {
  model: ProviderModel | undefined;
  payloads: readonly { base64: string; mimeType: string }[];
  providerId: ProviderId;
}

/**
 * 该 provider 用来出图的模型。
 *
 * 两条规则，按优先级：**会话当前选择**（当它正好属于这个 provider 且该 provider 真有这个模型）
 * → 否则该 provider 的第一个启用模型。没有模型时返回 undefined：此时请求里不带 `model`
 * 字段，由 provider 自己决定，成本也就无从计算（记为 unknown 而不是 0）。
 *
 * 为什么不做"按模型声明挑图像模型"：模型级配置里没有图像能力这一项，凭空发明一个字段会让
 * 设置界面与实际行为对不上。provider 级的「图像生成」勾选（FR-3.15）就是唯一的准入判据。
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

export function createImageGenerationPort(deps: ImageGenerationPortDeps): ImageGenerationPort {
  // 客户端是无状态的：每次 `generate()` 现读 registry 与 selection。
  const client: ImageGenerationClient = createImageGenerationClient({
    httpClient: deps.httpClient,
  });
  const localClient = createComfyUiImageClient({ httpClient: deps.httpClient });

  return {
    async generate(request): Promise<ImageGenerationOutcome> {
      const { artifactStore, registry, sessionId } = deps;
      const maxPerImageBytes = deps.limits?.maxPerImageBytes ?? GENERATE_IMAGE_MAX_BYTES_PER_IMAGE;
      const maxTotalBytes = deps.limits?.maxTotalBytes ?? GENERATE_IMAGE_MAX_TOTAL_BYTES;
      const view = registry.getView();
      // 路由与 model-catalog-port 一样**每次现算**：provider 配置是内存对象，重算不是 I/O，
      // 而缓存一份路由会让"设置里刚勾上图像能力"在下一次工具调用里仍然不可见。
      const routing = routingForPort({
        latency: deps.latency,
        providers: view.providers,
        // 策略（FR-10.7）；缺省 local-first（FR-10.9）。
        strategy: deps.routingStrategy?.() ?? "local-first",
      });

      if (typeof artifactStore.writeToolResultBinaryArtifact !== "function") {
        return {
          message: "当前宿主没有提供二进制 artifact 写入能力，无法保存生成的图像。",
          ok: false,
        };
      }

      // 一个可用的都没有：把引导文案带回模型。这句在这里重写而不是直接用
      // `availability.reason`：路由那句是按能力 id 拼的（「image」），
      // 而模型与用户看到的是"图像生成"——能力 id 是内部词汇。
      if (!request.providerId && routing.chain("image").length === 0) {
        return {
          message:
            "没有可用于「图像生成」的 provider。请在设置里添加一个图像 provider，" +
            "并在它的能力里勾选「图像生成」。",
          ok: false,
        };
      }

      /**
       * 试一个 provider：把"这个 provider 不行"与"这次请求本身不行"分开。
       *
       * 前四类（不存在 / 没声明图像 / 没端点 / 上游拒绝）都属于"换一个也许能成"
       * ——这正是 FR-10.8 要的降级；而空响应也归到这一边：备用 provider 可能正常返回。
       * 真正不可换的是后面的字节上限（那是本地策略，换谁来都一样），所以它们在循环之外。
       */
      const attempt = async (
        providerId: ProviderId,
      ): Promise<CapabilityAttemptResult<ProviderAttemptValue>> => {
        const provider = view.providers.find((entry) => entry.providerId === providerId);
        if (!provider) {
          return { message: `provider 不存在：${providerId}`, ok: false, retryable: true };
        }
        if (!providerSupportsCapability(provider.config, "image")) {
          return {
            message: `provider「${providerId}」没有声明图像能力（设置里勾选「图像生成」后才会被图像任务使用）。`,
            ok: false,
            retryable: true,
          };
        }
        const baseUrl = provider.config.api?.baseUrl;
        if (!baseUrl) {
          return {
            message: `provider「${providerId}」没有配置 API 端点，无法出图。`,
            ok: false,
            retryable: true,
          };
        }

        const model = resolveModel(provider, deps.currentSelection());

        // 本地（ComfyUI）走工作流协议，与云端 `/images/generations` 完全不同协议。
        if (isLocalProvider(provider.config)) {
          const workflow = deps.resolveComfyWorkflow?.() ?? {
            message:
              "本地图像 provider 需要一份 ComfyUI 工作流模板；当前宿主没有提供模板位置（存储根不可用）。",
            ok: false as const,
          };
          if (!workflow.ok) {
            // retryable：云端备用 provider 也许能出图，降级是允许的（FR-10.8）。
            return { message: workflow.message, ok: false, retryable: true };
          }
          const local = await localClient.generate({
            baseUrl,
            // 张数在 ComfyUI 里是工作流的 `batch_size`（不是请求级参数），所以映射到 batchSize。
            ...(request.count === undefined ? {} : { batchSize: request.count }),
            // 图生图 / 局部重绘（FR-15.8）：底图与蒙版交给客户端先上传再注入。
            ...(request.initImage === undefined
              ? {}
              : { initImage: { base64: request.initImage.base64, filename: request.initImage.filename } }),
            ...(request.maskImage === undefined
              ? {}
              : { maskImage: { base64: request.maskImage.base64, filename: request.maskImage.filename } }),
            prompt: request.prompt,
            ...(request.signal === undefined ? {} : { signal: request.signal }),
            workflowTemplate: workflow.template,
          });
          if (!local.ok) return { message: local.message, ok: false, retryable: true };
          return { ok: true, value: { model, payloads: local.images, providerId } };
        }

        if (request.initImage !== undefined || request.maskImage !== undefined) {
          // 云端这一路走的是 `/images/generations`：它**收不到**底图与蒙版，
          // 若在这里继续发出去，用户会得到一张"内容相关但并非编辑结果"的新图——最难被发现的一类错。
          // 因此明确失败并标成可重试，让能力路由去找支持编辑的 provider（本地 ComfyUI）。
          return {
            message: `provider「${providerId}」不支持图生图 / 局部重绘（该能力目前只有本地 ComfyUI 提供）。`,
            ok: false,
            retryable: true,
          };
        }

        const outcome = await client.call({
          baseUrl,
          body: buildImagesGenerationsBody({
            count: request.count ?? 1,
            modelId: model?.modelId,
            prompt: request.prompt,
            size: request.size,
          }),
          headers: provider.config.api?.headers ?? undefined,
          signal: request.signal,
        });
        if (!outcome.ok) return { message: outcome.message, ok: false, retryable: true };

        const payloads = parseImagesGenerationsPayload(outcome.payload);
        if (payloads.length === 0) {
          return { message: IMAGES_GENERATIONS_EMPTY_MESSAGE, ok: false, retryable: true };
        }
        return { ok: true, value: { model, payloads, providerId } };
      };

      // 点名时不降级（点名就是点名）；没点名时按能力链依次尝试。
      // 每次都经 `recordCapabilityAttempt` 计时：成功才记（FR-10.7 的 `fastest` 靠它）。
      const outcome = await runWithCapabilityFallback({
        attempt: (providerId) =>
          recordCapabilityAttempt({
            attempt: () => attempt(providerId),
            capability: "image",
            ledger: deps.latency,
            providerId,
          }),
        capability: "image",
        routing,
        ...(request.providerId === undefined ? {} : { requestedProviderId: request.providerId }),
      });
      if (!outcome.ok) return { message: outcome.message, ok: false };

      const { model, payloads, providerId } = outcome.value;

      // 内容过滤（FR-15.10）：**写盘之前**判定，且整批一起——部分写入会让调用方拿着
      // "一半结果"继续走，而它并不知道漏掉的是哪一张、为什么。
      const safety = await applyLocalImageSafety({
        ...(deps.imageSafety?.classify === undefined ? {} : { classify: deps.imageSafety.classify }),
        enabled: deps.imageSafety?.enabled === true,
        images: payloads,
        ...(request.signal === undefined ? {} : { signal: request.signal }),
      });
      if (safety.kind === "blocked" || safety.kind === "unavailable") {
        return { message: safety.message, ok: false };
      }

      const images: GeneratedImageRef[] = [];
      let totalBytes = 0;
      for (const [index, payload] of payloads.entries()) {
        const bytes = new Uint8Array(Buffer.from(payload.base64, "base64"));
        if (bytes.byteLength > maxPerImageBytes) {
          return {
            message:
              `第 ${index + 1} 张图 ${bytes.byteLength} 字节，超过单张上限 ` +
              `${maxPerImageBytes} 字节；请降低尺寸或减少张数。`,
            ok: false,
          };
        }
        totalBytes += bytes.byteLength;
        if (totalBytes > maxTotalBytes) {
          return {
            message:
              `本次生成的图像合计超过上限 ${maxTotalBytes} 字节；` + "请减少张数或降低尺寸。",
            ok: false,
          };
        }
        const written = await artifactStore.writeToolResultBinaryArtifact(
          {
            content: bytes,
            contentType: payload.mimeType,
            sessionId,
            toolCallId: request.toolCallId ?? `${GENERATE_IMAGE_TOOL_NAME}-${index + 1}`,
            toolName: GENERATE_IMAGE_TOOL_NAME,
          },
          request.signal ? { signal: request.signal } : {},
        );
        images.push({
          artifactId: written.id,
          byteSize: written.bytes,
          mimeType: written.contentType,
          // modelId 只在真选了模型时回显；provider 自选时不编造一个 id。
          ...(model ? { modelId: model.modelId } : {}),
          providerId,
        });
      }

      const cost = computeCapabilityCost({
        capability: "image",
        pricing: model?.config.pricing,
        // 成本按**实际写出的张数**算：provider 少给一张时不该按请求张数收费。
        usage: { images: images.length },
      });
      // 本地生成的成本是 **0**，不是"未知"：它确实不花钱，而"未知"会让用量面板显示成
      // "这笔没算钱/算不出来"，用户会以为账本漏了。这里按 provider 类型判，而不是按有没有价格。
      const chosenProvider = view.providers.find((entry) => entry.providerId === providerId);
      const locallyGenerated = chosenProvider ? isLocalProvider(chosenProvider.config) : false;
      return {
        cost: locallyGenerated ? { amount: 0 } : cost.ok ? { amount: cost.cost } : { unknown: true },
        images,
        ok: true,
        // 降级要能被标注（FR-10.8）：用了备用 provider 是用户要知情的事。
        routing: {
          attempted: outcome.attempted,
          downgraded: outcome.downgraded,
          providerId,
        },
      };
    },
  };
}
