import type { DiscordHttpRequest } from "@luan/chatbot/discord/client";
import type { FeishuHttpRequest } from "@luan/chatbot/feishu/client";

import type { TelegramHttpPost } from "./bot-platform-types.js";

/** 这里只需要"可替换的出口"，不依赖上层那个更大的 deps 形状——避免与 bot-platforms 成环。 */
export interface BotHttpBoundaryDeps {
  post?: TelegramHttpPost;
}

/**
 * 各平台的 HTTP 边界（PRD-Luan-Work.md FR-16）。
 *
 * 单独成文件的原因与它的形状一致：这里是**唯一允许出现 `fetch` 的地方**，
 * 出站请求的归一化（状态码 + 文本 body）都在这一层完成，上层拿到的只有结构化结果。
 * `bot-platforms.ts` 与 `bot-command.ts` 都用它，但谁都不该自己再写一遍 fetch。
 */

/** `check` 用 Telegram 的 `getMe`：只读一次，问"我这个令牌是谁"。 */
export async function checkTelegramToken(
  token: string,
  deps: BotHttpBoundaryDeps,
): Promise<{ ok: true; result: Record<string, unknown> } | { ok: false; error: string }> {
  const post = deps.post ?? createFetchPost();
  try {
    const response = await post(`https://api.telegram.org/bot${token}/getMe`, JSON.stringify({}), {
      signal: AbortSignal.timeout(15_000),
    });
    const parsed = JSON.parse(response.body) as {
      ok?: boolean;
      result?: Record<string, unknown>;
      description?: string;
    };
    if (parsed.ok === true && parsed.result) return { ok: true, result: parsed.result };
    return { ok: false, error: parsed.description ?? `HTTP ${response.status}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/** HTTP 边界：Telegram 的 POST 只在这里出现，上层拿到的是归一化结果。 */
export function createFetchPost(): TelegramHttpPost {
  return async (url, body, init) => {
    const response = await fetch(url, {
      body,
      headers: { "content-type": "application/json" },
      method: "POST",
      ...(init?.signal ? { signal: init.signal } : {}),
    });
    return { body: await response.text(), ok: response.ok, status: response.status };
  };
}

export function createDiscordRequest(): DiscordHttpRequest {
  return async (url, init) => {
    const response = await fetch(url, {
      body: init.body,
      headers: init.headers,
      method: init.method,
      ...(init.signal ? { signal: init.signal } : {}),
    });
    return { body: await response.text(), ok: response.ok, status: response.status };
  };
}

/** 飞书 / Lark 的 HTTP 边界：与上面几处同形，fetch 只出现在适配器实现的边缘。 */
export function createFeishuRequest(): FeishuHttpRequest {
  return async (url, init) => {
    const response = await fetch(url, {
      body: init.body,
      headers: init.headers,
      method: init.method,
      ...(init.signal ? { signal: init.signal } : {}),
    });
    return { body: await response.text(), ok: response.ok, status: response.status };
  };
}
