// prompt-polish 的前端流式客户端：端点解析（web 同源 / 桌面配对 server 降级）
// + SSE 解析（\r?\n\r?\n 切块、data: 行拼接、事件校验）。
// 认证契约：/api/* 只认 ?token= 与 cookie，不认 Authorization: Bearer。
import {
  PROMPT_POLISH_PATH,
  type PromptPolishErrorPayload,
  type PromptPolishRequest,
  type PromptPolishSseEvent,
} from "@quin/shared";
import type { MobilePairingStatus } from "@quin/shared";

const REQUEST_TIMEOUT_MS = 70_000;

/** 请求级错误：detail 存在时 UI 弹结构化文案，否则弹通用失败文案。 */
export class PromptPolishRequestError extends Error {
  constructor(message: string, readonly detail?: PromptPolishErrorPayload) {
    super(message);
    this.name = "PromptPolishRequestError";
  }
}

export interface PromptPolishEndpoint {
  url: string;
  credentialsMode: "same-origin" | "omit";
}

interface EndpointEnvInput {
  protocol: "http:" | "https:" | "file:" | (string & {});
  pairingGetStatus?: (() => Promise<MobilePairingStatus> | undefined) | undefined;
}

/**
 * 端点解析：
 * 1. http(s) 页面（web dev / 同源部署）→ 相对路径 + same-origin（cookie 通路）；
 * 2. file://（桌面 renderer）→ 配对 server 的 ready URL 拆 origin+token；
 * 3. 都不可用 → null。
 */
export async function resolvePromptPolishEndpoint(
  _unused?: undefined,
  env?: Partial<EndpointEnvInput>,
): Promise<PromptPolishEndpoint | null> {
  const protocol = env?.protocol ?? globalThis.location?.protocol ?? "file:";
  if (protocol === "http:" || protocol === "https:") {
    return { url: PROMPT_POLISH_PATH, credentialsMode: "same-origin" };
  }
  const getStatus = env?.pairingGetStatus;
  if (!getStatus) return null;
  // 签名允许返回 undefined（组件层可能拿到暂未就绪的能力句柄），故用可选链兜底。
  const status = (await getStatus()?.catch(() => undefined)) ?? undefined;
  if (!status || status.state !== "ready") return null;
  const url = new URL(status.url);
  const token = url.searchParams.get("token") ?? "";
  return {
    url: `${url.origin}${PROMPT_POLISH_PATH}${token ? `?token=${encodeURIComponent(token)}` : ""}`,
    credentialsMode: "omit",
  };
}

export async function streamPromptPolish(input: {
  request: PromptPolishRequest;
  signal: AbortSignal;
  fetchImpl?: typeof fetch;
  endpoint?: PromptPolishEndpoint | null | undefined;
  onDelta: (text: string) => void;
}): Promise<{ polishedPrompt: string; roleId: string }> {
  const endpoint =
    input.endpoint !== undefined
      ? input.endpoint
      : await resolvePromptPolishEndpoint();
  if (!endpoint) {
    throw new PromptPolishRequestError("prompt polish endpoint unavailable");
  }
  const fetchImpl = input.fetchImpl ?? fetch;
  // 外部取消（hook controller）+ 前端总超时 70s，二者其一触发即中止。
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const mergedSignal = AbortSignal.any([input.signal, timeoutSignal]);
  let response: Response;
  try {
    response = await fetchImpl(endpoint.url, {
      method: "POST",
      credentials: endpoint.credentialsMode,
      headers: {
        "content-type": "application/json",
        accept: "text/event-stream",
      },
      body: JSON.stringify(input.request),
      signal: mergedSignal,
    });
  } catch (error) {
    throw new PromptPolishRequestError(
      error instanceof Error ? error.message : "prompt polish request failed",
    );
  }
  if (!response.ok) {
    throw new PromptPolishRequestError(`prompt polish request failed: ${response.status}`);
  }
  if (!response.body) {
    throw new PromptPolishRequestError("prompt polish response has no body");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let terminal: Extract<PromptPolishSseEvent, { type: "complete" | "error" }> | undefined;
  try {
    for (;;) {
      if (terminal) break;
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/u);
      buffer = blocks.pop() ?? "";
      for (const block of blocks) {
        const dataText = block
          .split(/\r?\n/u)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trim())
          .join("");
        if (dataText.length === 0) continue; // 心跳注释行/空块。
        let event: PromptPolishSseEvent;
        try {
          event = JSON.parse(dataText) as PromptPolishSseEvent;
        } catch {
          throw new PromptPolishRequestError("stream contains malformed JSON");
        }
        switch (event.type) {
          case "start":
          case "delta":
            if (event.type === "delta") input.onDelta(event.text);
            break; // 中间事件不终止读取。
          case "complete":
          case "error":
            terminal = event;
            break;
          default:
            // 未知事件类型（如服务端新增的向前兼容事件）忽略不终止读取，
            // 与 SSE 规范对未识别事件的建议一致。
            break;
        }
        if (terminal) break;
      }
    }
  } catch (error) {
    if (error instanceof PromptPolishRequestError) throw error;
    throw new PromptPolishRequestError(
      error instanceof Error ? error.message : "prompt polish stream failed",
    );
  }

  if (!terminal) {
    throw new PromptPolishRequestError("stream ended before completion");
  }
  if (terminal.type === "error") {
    throw new PromptPolishRequestError(terminal.error.message, terminal.error);
  }
  return { polishedPrompt: terminal.polishedPrompt, roleId: terminal.roleId };
}
