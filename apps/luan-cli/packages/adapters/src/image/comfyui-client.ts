import type { HttpClientPort, TraceContext } from "@luan/contracts";
import { createJsonEndpointClient, type JsonEndpointClient } from "../http/json-endpoint.js";
import {
  buildComfyUploadBody,
  injectComfyImages,
  parseComfyUploadResponse,
} from "./comfyui-image-edit.js";

/**
 * 本地图像/视频生成：ComfyUI 客户端（PRD-Luan-Work.md FR-15.2「图像支持本地」、FR-15.4「本地视频，实验性」）。
 *
 * 两者协议**完全相同**（提交 → 轮询历史 → `/view` 取文件），差别只在产物扩展名与 MIME，
 * 以及视频节点把结果放在 `gifs` / `videos` 这类输出键里——所以只有一个客户端，
 * 用 `outputKind` 区分用途，而不是复制一份"视频版"。
 *
 * 与云端客户端（`generation-client.ts`）**并列**放在这里，而不是放进 `@luan/services`：
 * 出网必须走宿主注入的 `HttpClientPort`（代理、超时、egress 策略、响应体上限都收敛在那一层），
 * 而那个端口定义在 `@luan/contracts`，`packages/services` 看不到它。最初写错位置、这一轮搬过来。
 *
 * ComfyUI 是**工作流**服务，不是 `/images/generations` 那种一次性接口，所以按它的三段式协议走：
 *
 *   1. `POST /prompt` 提交工作流，拿到 `prompt_id`；
 *   2. `GET /history/<prompt_id>` 轮询，直到该 prompt 出现在历史里（完成）或报错；
 *   3. `GET /view?filename=…` 逐张取回图片字节。
 *
 * 四条刻意的取舍：
 *
 * - **工作流由调用方给模板，我们只做注入**：SDXL 与 Flux 的节点图差别很大，硬编码一张图等于
 *   宣布只支持某一种模型；这里只替换文本节点的 `text`，其余原样透传。
 * - **执行报错与"没有图"必须分开**：ComfyUI 会把节点异常写进历史条目（`status_str=error`），
 *   静默当成"没有图"会让用户去怀疑自己的提示词。
 * - **轮询有总超时**：本地出图可能要几十秒，但"永远等下去"会让取消变成摆设；超时**报错**而不是
 *   返回空图。
 * - **不发送任何凭据**：本地服务通常不需要；需要时由装配处通过 `headers` 注入。
 */

/** 默认轮询间隔与总超时：本地出图通常 5–60 秒。 */
export const COMFYUI_POLL_INTERVAL_MS = 1_000;
export const COMFYUI_GENERATION_TIMEOUT_MS = 180_000;
/** 单次取图的响应体上限：一张 1024×1024 的 PNG 远小于它，但足以挡住"服务端返回了别的东西"。 */
export const COMFYUI_MAX_IMAGE_BYTES = 64 * 1024 * 1024;
/** 默认的提示词节点类型：ComfyUI 官方模板与绝大多数社区工作流都用它。 */
export const COMFYUI_TEXT_NODE_TYPE = "CLIPTextEncode";

export interface ComfyUiImageRequest {
  readonly batchSize?: number | undefined;
  /** 待编辑的底图（FR-15.8 图生图 / 局部重绘）；给出时会先上传再注入工作流。 */
  readonly initImage?: { readonly base64: string; readonly filename: string } | undefined;
  /** 蒙版（局部重绘）；必须与 `initImage` 一起给。 */
  readonly maskImage?: { readonly base64: string; readonly filename: string } | undefined;
  readonly negativePrompt?: string | undefined;
  readonly prompt: string;
  readonly seed?: number | undefined;
  readonly signal?: AbortSignal | undefined;
  readonly trace?: TraceContext | undefined;
}

export interface ComfyUiImage {
  /** base64 载荷（不含 `data:` 前缀），与云端客户端返回的形状保持一致。 */
  readonly base64: string;
  readonly mimeType: string;
}

export type ComfyUiFailureReason =
  /** 提交被拒（工作流非法、节点缺失、模型未安装）。 */
  | "submit-rejected"
  /** 执行期报错（节点异常，ComfyUI 会在历史里写 `status_str=error`）。 */
  | "execution-error"
  /** 轮询超时。 */
  | "timeout"
  /** 完成了但没有任何图片输出。 */
  | "no-images"
  /** 网络/HTTP 层失败，或用户取消。 */
  | "unreachable";

export type ComfyUiImageResult =
  | { readonly images: readonly ComfyUiImage[]; readonly ok: true; readonly promptId: string }
  | { readonly message: string; readonly ok: false; readonly reason: ComfyUiFailureReason };

export interface ComfyUiImageClientDeps {
  readonly httpClient: HttpClientPort;
  /** 额外请求头；**不用于凭据**（本地服务通常不需要）。 */
  readonly headers?: Readonly<Record<string, string>> | undefined;
  readonly now?: (() => number) | undefined;
  readonly pollIntervalMs?: number | undefined;
  readonly sleep?: ((ms: number, signal?: AbortSignal) => Promise<void>) | undefined;
  /** 单次 JSON 请求超时；缺省 120 秒（与云端客户端同量级）。 */
  readonly timeoutMs?: number | undefined;
  /** 等待出图的总超时；缺省 180 秒。 */
  readonly generationTimeoutMs?: number | undefined;
}

export type ComfyUiOutputKind = "image" | "video";

export interface ComfyUiGenerateInput extends ComfyUiImageRequest {
  /**
   * 产物类型（默认 `image`）。协议与取图流程完全相同——ComfyUI 的视频工作流（VHS 等）
   * 也是"提交 → 轮询 → /view 取文件"，差别只在**取回的文件扩展名与 MIME**，
   * 以及视频节点把结果放在 `gifs` / `videos` 这类输出键里。
   */
  readonly outputKind?: ComfyUiOutputKind | undefined;
  /** ComfyUI 根地址（来自被选中的 provider 配置）。 */
  readonly baseUrl: string;
  /**
   * 工作流模板（JSON 可序列化）。由装配处从用户配置/文件读入。
   * **不是**塞进工作流的魔法字段：模板里每一个键都会原样发给 ComfyUI，
   * 混进自己的参数会被它的校验直接拒掉。
   */
  readonly workflowTemplate: Readonly<Record<string, unknown>>;
}

export interface ComfyUiImageClient {
  generate(input: ComfyUiGenerateInput): Promise<ComfyUiImageResult>;
}

/** 去掉尾斜杠，并拒绝空值与非 http(s) 地址。 */
export function normalizeComfyBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/u, "");
  if (!/^https?:\/\/.+/iu.test(trimmed)) {
    throw new Error(`ComfyUI 地址必须是 http(s) 绝对地址：${baseUrl}`);
  }
  return trimmed;
}

interface WorkflowNode {
  readonly class_type?: unknown;
  readonly inputs?: Record<string, unknown>;
}

/**
 * 把提示词注入工作流模板。
 *
 * 规则（刻意写得窄，因为"猜节点"必然出错）：
 * - 只改 `class_type === COMFYUI_TEXT_NODE_TYPE` 的节点；
 * - 文本节点按出现顺序对应：**第一个是正向、第二个是负向**（ComfyUI 生成的模板就是这个顺序，
 *   反过来说"哪一个是负向"没有别的可靠信号）；
 * - `seed` / `batchSize` 只写进**确实存在**对应 `inputs` 字段的节点，缺省不动。
 *
 * 找不到文本节点时**抛**：那说明模板与模型不匹配，早失败比交一个不含提示词的任务好。
 */
export function buildComfyWorkflow(
  template: Readonly<Record<string, unknown>>,
  request: ComfyUiImageRequest,
): Record<string, unknown> {
  const workflow = JSON.parse(JSON.stringify(template)) as Record<string, unknown>;
  const textNodes: WorkflowNode[] = [];

  for (const node of Object.values(workflow)) {
    if (node === null || typeof node !== "object") continue;
    const candidate = node as WorkflowNode;
    if (candidate.class_type === COMFYUI_TEXT_NODE_TYPE) textNodes.push(candidate);
    if (request.seed !== undefined && candidate.inputs && "seed" in candidate.inputs) {
      candidate.inputs["seed"] = request.seed;
    }
    if (request.batchSize !== undefined && candidate.inputs && "batch_size" in candidate.inputs) {
      candidate.inputs["batch_size"] = request.batchSize;
    }
  }

  if (textNodes.length === 0) {
    throw new Error("工作流模板里没有文本节点：无法注入提示词（请检查模板与模型是否匹配）");
  }
  const [positive, negative] = textNodes;
  if (positive?.inputs) positive.inputs["text"] = request.prompt;
  if (request.negativePrompt !== undefined) {
    if (negative?.inputs) negative.inputs["text"] = request.negativePrompt;
    else {
      // 这里**抛**而不是静默忽略：用户明确要求了负面提示词，丢掉它等于悄悄改变生成结果，
      // 而"为什么负面词没生效"这种问题在本地服务上根本查不出来。
      throw new Error("工作流模板没有第二个文本节点：无法注入负面提示词");
    }
  }

  return workflow;
}

interface ComfyImageRef {
  readonly filename?: string;
  readonly subfolder?: string;
  readonly type?: string;
}

interface ComfyHistoryEntry {
  readonly outputs?: Record<string, { readonly images?: readonly ComfyImageRef[] }>;
  readonly status?: { readonly status_str?: string };
}

/** 从历史条目里抽出图片引用（遍历所有输出节点，不假设节点名）。 */
export function parseComfyHistoryEntry(
  entry: unknown,
): { readonly images: readonly ComfyImageRef[] } | { readonly reason: string } {
  if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
    return { reason: "历史条目不是对象" };
  }
  const candidate = entry as ComfyHistoryEntry;
  const status = candidate.status?.status_str;
  if (typeof status === "string" && status.toLowerCase() === "error") {
    return { reason: "ComfyUI 执行报错（status_str=error）" };
  }
  // 不按节点名或输出键名硬编码：图像节点放 `images`，VHS 之类的视频节点放 `gifs` / `videos`。
  // 统一按"任何形如 [{ filename }] 的数组"收集，这样接新节点类型不需要改这里。
  const images: ComfyImageRef[] = [];
  for (const output of Object.values(candidate.outputs ?? {})) {
    if (output === null || typeof output !== "object") continue;
    for (const value of Object.values(output as Record<string, unknown>)) {
      if (!Array.isArray(value)) continue;
      for (const entry of value) {
        if (entry !== null && typeof entry === "object" && typeof (entry as ComfyImageRef).filename === "string" && (entry as ComfyImageRef).filename !== "") {
          images.push(entry as ComfyImageRef);
        }
      }
    }
  }
  return { images };
}

/** `/view` 的查询串：`filename` 必有，`subfolder`/`type` 缺省不带。 */
export function buildComfyViewPath(image: ComfyImageRef): string {
  const parameters = new URLSearchParams({ filename: image.filename ?? "" });
  if (image.subfolder) parameters.set("subfolder", image.subfolder);
  if (image.type) parameters.set("type", image.type);
  return `/view?${parameters.toString()}`;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  mkv: "video/x-matroska",
  mov: "video/quicktime",
  mp4: "video/mp4",
  png: "image/png",
  webm: "video/webm",
  webp: "image/webp",
};

export function guessImageMimeType(filename: string): string {
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXTENSION[extension] ?? "application/octet-stream";
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(new Error("已取消"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function createComfyUiImageClient(deps: ComfyUiImageClientDeps): ComfyUiImageClient {
  const now = deps.now ?? Date.now;
  const pollIntervalMs = deps.pollIntervalMs ?? COMFYUI_POLL_INTERVAL_MS;
  const generationTimeoutMs = deps.generationTimeoutMs ?? COMFYUI_GENERATION_TIMEOUT_MS;
  const sleep = deps.sleep ?? defaultSleep;
  const json: JsonEndpointClient = createJsonEndpointClient({
    httpClient: deps.httpClient,
    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
  });

  const fetchImage = async (
    baseUrl: string,
    reference: ComfyImageRef,
    signal?: AbortSignal,
  ): Promise<ComfyUiImage | { readonly message: string }> => {
    try {
      const response = await deps.httpClient.request(
        {
          ...(deps.headers === undefined ? {} : { headers: { ...deps.headers } }),
          maxResponseBytes: COMFYUI_MAX_IMAGE_BYTES,
          method: "GET",
          url: `${baseUrl}${buildComfyViewPath(reference)}`,
        },
        signal ? { signal } : undefined,
      );
      if (response.status < 200 || response.status >= 300) {
        return { message: `取图失败（HTTP ${response.status}）` };
      }
      return {
        base64: Buffer.from(response.body).toString("base64"),
        mimeType: guessImageMimeType(reference.filename ?? ""),
      };
    } catch (error) {
      return { message: error instanceof Error ? error.message : String(error) };
    }
  };

  return {
    async generate(input) {
      let baseUrl: string;
      let workflow: Record<string, unknown>;
      try {
        baseUrl = normalizeComfyBaseUrl(input.baseUrl);
      } catch (error) {
        return { message: error instanceof Error ? error.message : String(error), ok: false, reason: "submit-rejected" };
      }
      try {
        workflow = buildComfyWorkflow(input.workflowTemplate, input);
      } catch (error) {
        // 模板与模型不匹配：这是**调用方**的配置问题，早失败并说清楚。
        return { message: error instanceof Error ? error.message : String(error), ok: false, reason: "submit-rejected" };
      }

      // 图生图 / 局部重绘（FR-15.8）：先把图片与蒙版上传到 ComfyUI 的 input 目录，
      // 再把返回的文件名注入工作流。**上传失败就整体失败**——没有底图的"重绘"出来的是一张新图。
      const uploads: { initImageName?: string; maskImageName?: string } = {};
      for (const [field, image] of [
        ["initImage", input.initImage],
        ["maskImage", input.maskImage],
      ] as const) {
        if (image === undefined) continue;
        let body: { body: Uint8Array; contentType: string };
        try {
          body = buildComfyUploadBody(image);
        } catch (error) {
          return { message: error instanceof Error ? error.message : String(error), ok: false, reason: "submit-rejected" };
        }
        try {
          const response = await deps.httpClient.request(
            {
              body: body.body,
              headers: { "content-type": body.contentType },
              method: "POST",
              timeoutMs: deps.timeoutMs ?? 120_000,
              url: `${baseUrl}/upload/image`,
            },
            input.signal ? { signal: input.signal } : undefined,
          );
          if (response.status < 200 || response.status >= 300) {
            return {
              message: `上传${field === "initImage" ? "底图" : "蒙版"}失败（HTTP ${response.status}）`,
              ok: false,
              reason: "unreachable",
            };
          }
          const parsed = parseComfyUploadResponse(
            JSON.parse(new TextDecoder().decode(response.body)) as unknown,
          );
          if ("reason" in parsed) {
            return { message: `上传响应异常：${parsed.reason}`, ok: false, reason: "submit-rejected" };
          }
          if (field === "initImage") uploads.initImageName = parsed.name;
          else uploads.maskImageName = parsed.name;
        } catch (error) {
          return { message: error instanceof Error ? error.message : String(error), ok: false, reason: "unreachable" };
        }
      }

      try {
        workflow = injectComfyImages(workflow, uploads);
      } catch (error) {
        // 模板里没有 LoadImage / LoadImageMask 节点：**必须报错**，静默忽略会让用户以为做了局部重绘。
        return { message: error instanceof Error ? error.message : String(error), ok: false, reason: "submit-rejected" };
      }

      const submit = await json.call({
        body: { prompt: workflow },
        ...(deps.headers === undefined ? {} : { headers: { ...deps.headers } }),
        method: "POST",
        ...(input.signal === undefined ? {} : { signal: input.signal }),
        ...(input.trace === undefined ? {} : { trace: input.trace }),
        url: `${baseUrl}/prompt`,
      });
      if (!submit.ok) {
        // 提交失败几乎总是"工作流/模型不对"（400 带节点错误），因此单独一类，
        // 便于 UI 提示用户去检查模型是否已下载。
        return { message: submit.message, ok: false, reason: "submit-rejected" };
      }
      const promptId = (submit.payload as { prompt_id?: unknown }).prompt_id;
      if (typeof promptId !== "string" || promptId === "") {
        return { message: "ComfyUI 未返回 prompt_id", ok: false, reason: "submit-rejected" };
      }

      const deadline = now() + generationTimeoutMs;
      for (;;) {
        if (input.signal?.aborted === true) return { message: "已取消", ok: false, reason: "unreachable" };
        if (now() > deadline) {
          return { message: `等待出图超过 ${Math.round(generationTimeoutMs / 1000)} 秒`, ok: false, reason: "timeout" };
        }

        const history = await json.call({
          ...(deps.headers === undefined ? {} : { headers: { ...deps.headers } }),
          method: "GET",
          ...(input.signal === undefined ? {} : { signal: input.signal }),
          ...(input.trace === undefined ? {} : { trace: input.trace }),
          url: `${baseUrl}/history/${encodeURIComponent(promptId)}`,
        });
        if (!history.ok) return { message: history.message, ok: false, reason: "unreachable" };

        const entry = (history.payload as Record<string, unknown>)[promptId];
        if (entry !== undefined) {
          const parsed = parseComfyHistoryEntry(entry);
          if ("reason" in parsed) return { message: parsed.reason, ok: false, reason: "execution-error" };
          if (parsed.images.length === 0) {
            return { message: "ComfyUI 执行完成但没有输出图片", ok: false, reason: "no-images" };
          }
          const images: ComfyUiImage[] = [];
          for (const reference of parsed.images) {
            const image = await fetchImage(baseUrl, reference, input.signal);
            if ("message" in image) return { message: image.message, ok: false, reason: "unreachable" };
            images.push(image);
          }
          return { images, ok: true, promptId };
        }

        try {
          await sleep(pollIntervalMs, input.signal);
        } catch {
          return { message: "已取消", ok: false, reason: "unreachable" };
        }
      }
    },
  };
}
