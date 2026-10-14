import type { Context, Hono } from "hono";
import type { DesktopAuthHandoffStore } from "./desktopAuthHandoff.js";

/**
 * 桌面端把交接码换成会话令牌的端点（FR-4.15）。
 *
 * **注册在闸门之前**，理由与 `/api/auth/login` 相同：到达这里时调用方没有凭据，
 * 而它本身就是用来换凭据的。凭据是那个码——随机 32 字节、一次性、120 秒寿命，
 * 且只在服务进程的内存里（见 `desktopAuthHandoff.ts`）。
 *
 * 三种失败必须分开报：缺码（400，调用方写错了）、未知码（400，可能是过期、重放，
 * 或根本不是这个实例发的）、账号已不可用（403）。把它们合成一个"登录失败"会让
 * 排障只能靠猜。
 */

export const DESKTOP_AUTH_TOKEN_PATH = "/api/auth/desktop/token";

export interface DesktopAuthRouteOptions {
  readonly handoff: DesktopAuthHandoffStore;
}

async function readCode(context: Context): Promise<string | undefined> {
  const body: unknown = await context.req.json().catch(() => undefined);
  if (body === null || typeof body !== "object" || Array.isArray(body)) return undefined;
  const raw = (body as Record<string, unknown>)["code"];
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function registerDesktopAuthRoutes(app: Hono, options: DesktopAuthRouteOptions): void {
  app.post(DESKTOP_AUTH_TOKEN_PATH, async (context) => {
    const code = await readCode(context);
    if (!code) {
      return context.json({ error: "code is required" }, 400);
    }

    const handoff = options.handoff.consume(code);
    if (!handoff) {
      // 过期、重放与伪造共用一条文案：区分它们需要保留额外的历史状态，而那份状态的用途只有一个。
      return context.json({ error: "Sign-in code is invalid or expired" }, 400);
    }

    return context.json({
      expiresAt: handoff.expiresAt,
      token: handoff.sessionToken,
      user: handoff.user,
    });
  });
}
