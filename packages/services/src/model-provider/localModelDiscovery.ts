import type { ApiClient } from "@luan/shared";
import { readApiJson } from "../providers/api/apiJson.js";

/**
 * 本地模型的自动探测（PRD-Luan-Work.md FR-3.3）。
 *
 * 端点连通后**自动列出模型、一键导入**：用户不该为了接上本机在跑的 Ollama 去背模型名。
 *
 * 两种协议按顺序试：
 * 1. OpenAI 兼容 `GET {baseUrl}/models` → `{ data: [{ id }] }`（Ollama / vLLM / LM Studio /
 *    llama.cpp server 都提供，这是首选，因为模板里的 baseUrl 本来就指向 `/v1`）；
 * 2. Ollama 原生 `GET {origin}/api/tags` → `{ models: [{ name }] }`（用户把 baseUrl 写成
 *    `http://127.0.0.1:11434`（不带 `/v1`）时的兜底）。
 *
 * **探测失败不抛错**：它的调用方是"添加 provider"的表单，失败只意味着"列不出来，请手动填"，
 * 而不是一个需要中断流程的异常。所以返回值里带 `reason`，UI 据此显示对应的提示。
 */

export type LocalModelDiscoverySource = "ollama-native" | "openai-compatible";

export interface LocalModelDiscoverySuccess {
  models: readonly string[];
  ok: true;
  source: LocalModelDiscoverySource;
}

export interface LocalModelDiscoveryFailure {
  ok: false;
  /** 面向开发者的原因（UI 不该直接展示：里面有 URL 与状态码）。 */
  reason: string;
}

export type LocalModelDiscoveryResult = LocalModelDiscoveryFailure | LocalModelDiscoverySuccess;

export interface DiscoverLocalModelsInput {
  apiClient: ApiClient;
  /** 模板/表单里的端点；可以带 `/v1` 后缀，也可以不带。 */
  baseUrl: string;
  /** 额外的请求头（例如某些本地服务要求的自定义头）。 */
  headers?: Readonly<Record<string, string>>;
  signal?: AbortSignal;
}

/** 去掉尾部斜杠：拼接 `/models` 时多一个斜杠会让部分服务端 404。 */
function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/u, "");
}

/** OpenAI 兼容形状：`{ data: [{ id }] }`；id 必须是字符串，其余字段忽略。 */
function readOpenAiModelIds(payload: unknown): string[] {
  const data = (payload as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];
  return data
    .map((entry) => (entry as { id?: unknown } | null)?.id)
    .filter((id): id is string => typeof id === "string" && id.trim().length > 0);
}

/** Ollama 原生形状：`{ models: [{ name, model }] }`。 */
function readOllamaModelIds(payload: unknown): string[] {
  const models = (payload as { models?: unknown } | null)?.models;
  if (!Array.isArray(models)) return [];
  return models
    .map((entry) => {
      const record = entry as { model?: unknown; name?: unknown } | null;
      const candidate = record?.model ?? record?.name;
      return typeof candidate === "string" ? candidate : undefined;
    })
    .filter((name): name is string => typeof name === "string" && name.trim().length > 0);
}

/** `/api/tags` 挂在源站上，而不是 `{baseUrl}` 下：这是 Ollama 的路径约定。 */
function ollamaTagsUrl(baseUrl: string): string | undefined {
  try {
    const url = new URL(baseUrl);
    return `${url.origin}/api/tags`;
  } catch {
    // 非法 URL 交给上游的 schema 去拒；这里只需要"试不成"。
    return undefined;
  }
}

export async function discoverLocalModels(
  input: DiscoverLocalModelsInput,
): Promise<LocalModelDiscoveryResult> {
  const baseUrl = trimTrailingSlash(input.baseUrl.trim());
  if (!baseUrl) return { ok: false, reason: "empty-base-url" };
  const init = {
    method: "GET" as const,
    ...(input.headers ? { headers: { ...input.headers } } : {}),
    ...(input.signal ? { signal: input.signal } : {}),
  };

  let openAiReason = "openai-compatible: not attempted";
  try {
    const payload = await readApiJson<unknown>(input.apiClient, `${baseUrl}/models`, init);
    const models = readOpenAiModelIds(payload);
    if (models.length > 0) return { models, ok: true, source: "openai-compatible" };
    openAiReason = "openai-compatible: response contained no model ids";
  } catch (error) {
    openAiReason = `openai-compatible: ${error instanceof Error ? error.message : String(error)}`;
  }

  // 只有第一次失败才试 Ollama 原生路径：它多打一次请求，而成功的探测不该有第二次往返。
  const tagsUrl = ollamaTagsUrl(baseUrl);
  if (tagsUrl) {
    try {
      const payload = await readApiJson<unknown>(input.apiClient, tagsUrl, init);
      const models = readOllamaModelIds(payload);
      if (models.length > 0) return { models, ok: true, source: "ollama-native" };
      return { ok: false, reason: `${openAiReason}; ollama-native: response contained no models` };
    } catch (error) {
      return {
        ok: false,
        reason: `${openAiReason}; ollama-native: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }
  return { ok: false, reason: openAiReason };
}

export interface ImportDiscoveredModelsInput {
  /** 逐个导入的回调（通常是 `configService.addPersonalModel` + 一个最小 ModelConfig）。 */
  addModel: (modelId: string) => Promise<unknown> | unknown;
  apiClient: ApiClient;
  baseUrl: string;
  headers?: Readonly<Record<string, string>>;
  /** 只导入这些（UI 里的多选）；缺省导入探测到的全部。 */
  modelIds?: readonly string[];
  signal?: AbortSignal;
}

export interface ImportDiscoveredModelsResult {
  discovery: LocalModelDiscoveryResult;
  /** 没能导入的，带原因（已存在 / 被上游拒绝）。UI 据此显示"已跳过 N 个"。 */
  failures: Array<{ modelId: string; reason: string }>;
  imported: string[];
}

/**
 * 「探测 + 一键导入」的合成（FR-3.3）。
 *
 * 逐个导入而不是批量：`addPersonalModel` 每次都会落一次个人配置（幂等边界与审计都在那一层），
 * 批量接口会让"导入到一半失败"留下一个没有对应 API 的中间态。
 *
 * **单个失败不中断**：本地模型列表里常混着已存在的（用户手工加过）——那不该让剩下的都不导入。
 */
export async function importDiscoveredModels(
  input: ImportDiscoveredModelsInput,
): Promise<ImportDiscoveredModelsResult> {
  const discovery = await discoverLocalModels({
    apiClient: input.apiClient,
    baseUrl: input.baseUrl,
    ...(input.headers ? { headers: input.headers } : {}),
    ...(input.signal ? { signal: input.signal } : {}),
  });
  if (!discovery.ok) return { discovery, failures: [], imported: [] };

  const wanted = input.modelIds ? new Set(input.modelIds) : undefined;
  const imported: string[] = [];
  const failures: ImportDiscoveredModelsResult["failures"] = [];
  for (const modelId of discovery.models) {
    if (wanted && !wanted.has(modelId)) continue;
    try {
      await input.addModel(modelId);
      imported.push(modelId);
    } catch (error) {
      failures.push({
        modelId,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return { discovery, failures, imported };
}
