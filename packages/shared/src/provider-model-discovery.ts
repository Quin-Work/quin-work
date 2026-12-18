/**
 * 端点模型探测（PRD-Quin-Work.md FR-3.3：端点连通后自动探测模型列表，一键导入）。
 *
 * 为什么先做**纯函数**：探测只有两件容易出错的事——**请求打到哪个 URL**、
 * **响应里哪些字段是模型名**。这两件事都是纯逻辑，而它们错了的症状是"探测不到模型"
 * 或"导入了一堆垃圾名字"，只有测试能钉住；真正出网的那一步反而简单。
 *
 * 两种协议：
 * - **openai-models**：`GET {baseUrl}/models` → `{ data: [{ id }] }`
 * - **ollama-tags**：`GET {baseUrl}/api/tags` → `{ models: [{ name }] }`
 *
 * 缺省按 baseUrl 判断：带 `/v1` 视为 OpenAI 兼容端点（llama.cpp / vLLM / LM Studio
 * 与 OpenAI 官方都是这个形状），否则按 Ollama 原生端点。
 */

export const MODEL_DISCOVERY_PROTOCOLS = ["openai-models", "ollama-tags"] as const;
export type ModelDiscoveryProtocol = (typeof MODEL_DISCOVERY_PROTOCOLS)[number];

/** 去掉尾部斜杠：拼接时多处一个 `/` 会让不少端点直接 404。 */
function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/u, "");
}

export function resolveModelDiscoveryTarget(input: {
  baseUrl: string;
  /** 显式指定时优先（界面可让用户切换）；缺省按 baseUrl 推断。 */
  protocol?: ModelDiscoveryProtocol | undefined;
}): { protocol: ModelDiscoveryProtocol; url: string } {
  const base = trimTrailingSlash(input.baseUrl.trim());
  const protocol =
    input.protocol ?? (/(^|\/)v\d+(\/|$)/u.test(base) ? "openai-models" : "ollama-tags");
  return {
    protocol,
    url: protocol === "openai-models" ? `${base}/models` : `${base}/api/tags`,
  };
}

export interface ModelDiscoveryCandidate {
  protocol: ModelDiscoveryProtocol;
  url: string;
}

/**
 * 已知的「Anthropic / 兼容协议子路径」后缀；按长度降序，最长优先匹配。
 * 例如 DeepSeek 的 provider 地址是 `https://api.deepseek.com/anthropic`，而模型列表
 * 藏在源站 `https://api.deepseek.com/models` / `/v1/models` 下。
 */
const MODEL_DISCOVERY_COMPAT_SUFFIXES: readonly string[] = [
  "/api/claudecode",
  "/api/anthropic",
  "/apps/anthropic",
  "/api/coding",
  "/claudecode",
  "/anthropic",
  "/step_plan",
  "/coding",
  "/claude",
];

function endsWithVersionSegment(path: string): boolean {
  const last = path.split("/").filter((part) => part.length > 0).pop() ?? "";
  return /^v\d+$/iu.test(last);
}

function stripModelDiscoveryCompatSuffix(base: string): string | undefined {
  const lower = base.toLowerCase();
  for (const suffix of MODEL_DISCOVERY_COMPAT_SUFFIXES) {
    if (lower.endsWith(suffix)) return base.slice(0, base.length - suffix.length);
  }
  return undefined;
}

function isLoopbackHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "localhost" || host === "::1" || host === "[::1]" || host.startsWith("127.");
}

function uniqueCandidates(candidates: readonly ModelDiscoveryCandidate[]): ModelDiscoveryCandidate[] {
  const seen = new Set<string>();
  const result: ModelDiscoveryCandidate[] = [];
  for (const candidate of candidates) {
    if (seen.has(candidate.url)) continue;
    seen.add(candidate.url);
    result.push(candidate);
  }
  return result;
}

/**
 * 模型列表探测的候选端点（按顺序尝试，参考 cc-switch 的候选策略）：
 * 1. 显式指定协议：只给一个端点（保持旧行为）；
 * 2. 只到源站：本地回环先试 Ollama 原生 `{origin}/api/tags`，再试 OpenAI `{origin}/v1/models`；
 * 3. 已带版本段（`/v1`、`/paas/v4`）：`{base}/models`；版本不是 `/v1` 时再试 `{base}/v1/models`；
 * 4. 其它路径：`{base}/v1/models`；
 * 5. 命中 `/anthropic` 等兼容子路径：剥离后缀，再试 `{root}/v1/models`、`{root}/models`。
 */
export function buildModelDiscoveryCandidates(input: {
  baseUrl: string;
  protocol?: ModelDiscoveryProtocol | undefined;
}): ModelDiscoveryCandidate[] {
  const base = trimTrailingSlash(input.baseUrl.trim());
  if (base.length === 0) return [];
  if (input.protocol !== undefined) return [resolveModelDiscoveryTarget(input)];
  let parsed: URL;
  try {
    parsed = new URL(base);
  } catch {
    return [resolveModelDiscoveryTarget(input)];
  }
  const candidates: ModelDiscoveryCandidate[] = [];
  const isHostOnly = parsed.pathname === "/" || parsed.pathname === "";
  if (isHostOnly) {
    if (isLoopbackHostname(parsed.hostname)) {
      candidates.push({ protocol: "ollama-tags", url: `${parsed.origin}/api/tags` });
    }
    candidates.push({ protocol: "openai-models", url: `${parsed.origin}/v1/models` });
    return uniqueCandidates(candidates);
  }
  if (endsWithVersionSegment(parsed.pathname)) {
    candidates.push({ protocol: "openai-models", url: `${base}/models` });
    if (!/\/v1$/iu.test(parsed.pathname)) {
      candidates.push({ protocol: "openai-models", url: `${base}/v1/models` });
    }
  } else {
    candidates.push({ protocol: "openai-models", url: `${base}/v1/models` });
  }
  const stripped = stripModelDiscoveryCompatSuffix(base);
  if (stripped !== undefined && stripped.length > 0) {
    const root = trimTrailingSlash(stripped);
    candidates.push({ protocol: "openai-models", url: `${root}/v1/models` });
    candidates.push({ protocol: "openai-models", url: `${root}/models` });
    if (base.toLowerCase().endsWith("/apps/anthropic")) {
      candidates.push({
        protocol: "openai-models",
        url: `${root}/compatible-mode/v1/models`,
      });
    }
  }
  return uniqueCandidates(candidates);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 名字必须是非空字符串；顺带去重并按字典序排（同一次探测给稳定的顺序）。 */
function collectNames(candidates: readonly unknown[]): string[] {
  const names = new Set<string>();
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const trimmed = candidate.trim();
    if (trimmed.length > 0) names.add(trimmed);
  }
  return [...names].sort((left, right) => left.localeCompare(right));
}

/**
 * 从响应体里取模型名。
 *
 * **形状不认识时返回空数组，不抛错**：探测一个还没装模型的本地端点是很常见的操作，
 * 那时端点会回 200 带空列表、或者回一个自有形状；这时要告诉用户"没探测到"，
 * 而不是抛一个 JSON 解析错误让他以为程序坏了。真正的失败（连不上、4xx/5xx）
 * 由调用方在拿到响应状态时处理。
 */
export function parseDiscoveredModels(input: {
  protocol: ModelDiscoveryProtocol;
  payload: unknown;
}): string[] {
  if (!isRecord(input.payload)) return [];
  if (input.protocol === "ollama-tags") {
    const models = input.payload["models"];
    if (!Array.isArray(models)) return [];
    return collectNames(
      models.map((entry) => (isRecord(entry) ? (entry["name"] ?? entry["model"]) : undefined)),
    );
  }

  const data = input.payload["data"];
  if (Array.isArray(data)) {
    return collectNames(data.map((entry) => (isRecord(entry) ? entry["id"] : undefined)));
  }
  // 部分供应商（如智谱 /api/v1 模型目录）用 `models: [{ slug | id | name }]`。
  const models = input.payload["models"];
  if (!Array.isArray(models)) return [];
  return collectNames(
    models.map((entry) => {
      if (!isRecord(entry)) return undefined;
      for (const key of ["slug", "id"] as const) {
        const value = entry[key];
        if (typeof value === "string" && value.trim().length > 0) return value;
      }
      const name = entry["name"];
      return typeof name === "string" ? name.replace(/^models\//u, "") : undefined;
    }),
  );
}

/**
 * Ollama 模型详情（FR-3.4 的本地模型能力标注）。
 *
 * 为什么只对 Ollama 做：`/api/show` 是**权威来源**——它描述的是本机这个权重文件真实支持的
 * 能力（`capabilities: ["completion","tools","vision"]`）与上下文长度
 * （`model_info.*.context_length`）。OpenAI 兼容端点没有等价接口，
 * 那些端点只能靠 `modelApiRules` 正则按名字猜（口径不同，不能混在一个函数里）。
 *
 * 解析纪律：**字段拿不到就不写**（返回 undefined），绝不填默认值——
 * 猜一个 8k 上下文会让长文档在真实 128k 的模型上被无谓截断，反之亦然。
 * 这个取舍与 FR-10.10 的"未知 ≠ 0"是同一条。
 */

export interface OllamaModelDetails {
  /** 真实上下文长度（token）。 */
  contextWindow?: number;
  /** 该权重是否支持工具/函数调用。 */
  supportsToolCall?: boolean;
  /** 是否支持图像输入。 */
  supportsImage?: boolean;
}

/** `POST /api/show`（Ollama 原生端点的模型详情）。 */
export function resolveOllamaShowTarget(input: { baseUrl: string }): { url: string } {
  return { url: `${trimTrailingSlash(input.baseUrl.trim())}/api/show` };
}

function readPositiveInt(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : undefined;
}

export function parseOllamaModelDetails(payload: unknown): OllamaModelDetails {
  if (!isRecord(payload)) return {};
  const details: { contextWindow?: number; supportsToolCall?: boolean; supportsImage?: boolean } =
    {};

  // capabilities 是字符串数组；不同版本可能没有这个字段（老 Ollama）→ 什么都不写。
  const capabilities = payload["capabilities"];
  if (Array.isArray(capabilities)) {
    const names = capabilities.filter((entry): entry is string => typeof entry === "string");
    if (names.length > 0) {
      details.supportsToolCall = names.includes("tools");
      details.supportsImage = names.includes("vision");
    }
  }

  // 上下文长度藏在 model_info 里，键名带架构前缀（`qwen2.context_length`、
  // `llama.context_length`…），所以按后缀找而不是写死某一个键。
  const modelInfo = payload["model_info"];
  if (isRecord(modelInfo)) {
    for (const [key, value] of Object.entries(modelInfo)) {
      if (!key.endsWith(".context_length")) continue;
      const contextWindow = readPositiveInt(value);
      if (contextWindow !== undefined) {
        details.contextWindow = contextWindow;
        break;
      }
    }
  }
  return details;
}
