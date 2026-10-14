import type { HttpClientPort, TraceContext } from "@luan/contracts";
import {
  buildVideoGenerationsUrl,
  buildVideoGenerationStatusUrl,
  readVideoJobFailureMessage,
  readVideoJobId,
  readVideoJobState,
  VIDEO_GENERATIONS_EMPTY_MESSAGE,
} from "@luan/shared/video-generation";
import { createJsonEndpointClient, type JsonEndpointClient } from "../http/json-endpoint.js";

/**
 * OpenAI 兼容视频端点的客户端（PRD-Luan-Work.md FR-15.3 / FR-15.6）。
 *
 * 与图像客户端的两点差别：
 * 1. **先提交、后轮询**：provider 常常先回一个任务 id，片子几分钟后才好；
 * 2. **轮询要能被取消**：用户按停止时立刻停，不该继续占着 provider 的额度。
 *
 * 这里只负责"提交 → 轮询到终态"的时序，成功/失败/还在跑的判定来自 `@luan/shared/video-generation`
 * 的纯函数（产物优先，见那边的注释）。选 provider、算成本、落盘都在上层。
 */

/** 轮询间隔与等待上限的默认值；与工具声明里的预算同源（`GENERATE_VIDEO_TOOL_LIMITS`）。 */
const DEFAULT_POLL_INTERVAL_MS = 5_000;
const DEFAULT_MAX_WAIT_MS = 540_000;

export interface VideoGenerationClientSubmitInput {
  baseUrl: string;
  body: Record<string, unknown>;
  headers?: Record<string, string> | null | undefined;
  signal?: AbortSignal | undefined;
  trace?: TraceContext | undefined;
}

export type VideoGenerationClientResult =
  | { ok: true; payload: unknown }
  | { message: string; ok: false };

export interface VideoGenerationClient {
  /** 提交并按需轮询，直到拿到产物、判定失败、超时或被取消。 */
  submit(input: VideoGenerationClientSubmitInput): Promise<VideoGenerationClientResult>;
}

export interface VideoGenerationClientDeps {
  httpClient: HttpClientPort;
  /** 单次 HTTP 请求的超时；缺省 120s。 */
  requestTimeoutMs?: number;
  /** 轮询间隔；缺省 5s（测试里压到 1ms，避免真等）。 */
  pollIntervalMs?: number;
  /** 总等待上限；缺省 9 分钟（比工具超时早一步收口）。 */
  maxWaitMs?: number;
  /** 注入的等待实现；缺省用定时器。测试用它把"等待"变成即时返回。 */
  wait?: (ms: number, signal?: AbortSignal) => Promise<void>;
}

function defaultWait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason instanceof Error ? signal.reason : new Error("aborted"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason instanceof Error ? signal.reason : new Error("aborted"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function createVideoGenerationClient(
  deps: VideoGenerationClientDeps,
): VideoGenerationClient {
  const endpoint: JsonEndpointClient = createJsonEndpointClient({
    httpClient: deps.httpClient,
    ...(deps.requestTimeoutMs === undefined ? {} : { timeoutMs: deps.requestTimeoutMs }),
  });
  const pollIntervalMs = deps.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const maxWaitMs = deps.maxWaitMs ?? DEFAULT_MAX_WAIT_MS;
  const wait = deps.wait ?? defaultWait;

  return {
    async submit(input: VideoGenerationClientSubmitInput): Promise<VideoGenerationClientResult> {
      const submitted = await endpoint.call({
        body: input.body,
        headers: input.headers,
        method: "POST",
        signal: input.signal,
        trace: input.trace,
        url: buildVideoGenerationsUrl(input.baseUrl),
      });
      if (!submitted.ok) return submitted;

      // 同步出片：提交回包里已经有产物。
      if (readVideoJobState(submitted.payload) === "succeeded") {
        return { ok: true, payload: submitted.payload };
      }
      const jobId = readVideoJobId(submitted.payload);
      if (jobId === undefined) {
        // 既没有产物也没有任务 id：provider 的语义超出了本客户端能理解的范围，
        // 如实说清"它回了什么形状"，而不是假装还在跑直到超时。
        return {
          message: `${VIDEO_GENERATIONS_EMPTY_MESSAGE}（提交回包里既没有 data[].b64_json，也没有任务 id）`,
          ok: false,
        };
      }

      const deadline = Date.now() + maxWaitMs;
      for (;;) {
        if (input.signal?.aborted) return { message: "已取消", ok: false };
        if (Date.now() >= deadline) {
          return {
            message:
              `视频任务 ${jobId} 在 ${Math.round(maxWaitMs / 1000)} 秒内没有完成；` +
              "任务可能仍在 provider 侧运行，稍后可用同一 provider 查询，或减小时长/分辨率后重试。",
            ok: false,
          };
        }
        await wait(pollIntervalMs, input.signal);

        const polled = await endpoint.call({
          headers: input.headers,
          method: "GET",
          signal: input.signal,
          trace: input.trace,
          url: buildVideoGenerationStatusUrl(input.baseUrl, jobId),
        });
        if (!polled.ok) return polled;

        const state = readVideoJobState(polled.payload);
        if (state === "succeeded") return { ok: true, payload: polled.payload };
        if (state === "failed") {
          return {
            message: readVideoJobFailureMessage(polled.payload) ?? `视频任务 ${jobId} 失败。`,
            ok: false,
          };
        }
      }
    },
  };
}
