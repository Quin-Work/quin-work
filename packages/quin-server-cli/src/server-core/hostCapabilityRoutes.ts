import type { Context, Hono } from "hono";

/**
 * Host capability 的**申领与消费**（FR-4.4）。
 *
 * 拆出 `http.ts` 的原因同样是行数上限，但这块本身也自成一体：它管的是"谁能拿到派发权、
 * 谁能用它连上 `/ws/host`"，与网关装配（闸门、websocket 升级、服务集合）不是一回事。
 *
 * 两条刻意保持的语义：
 * - **申领要过授权**（`authorizeDispatch`）：capability 授予的是 trusted-host 角色，
 *   是本服务上最实际的一项特权；viewer 只有只读权限，不该能申请派发权（PRD 1258 行的验收项）。
 * - **消费是一次性的**：`capabilities.consume` 校验并作废，失败即 401——
 *   允许重复使用就等于把长期令牌换个名字。
 */

export interface HostCapabilityRoutesOptions {
  /** 头部名（与客户端共用同一常量，避免两端各写一份字面量）。 */
  readonly headerName: string;
  readonly capabilities: {
    consume(capability: string | undefined): boolean;
    issue(): unknown;
  };
  readonly authorizeDispatch: (context: Context) => boolean;
}

export function registerHostCapabilityRoutes(
  app: Hono,
  options: HostCapabilityRoutesOptions,
): void {
  app.use("/ws/host", async (context, next) => {
    const capability = context.req.header(options.headerName);
    if (!options.capabilities.consume(capability)) {
      return context.json({ error: "Invalid or expired host capability" }, 401);
    }
    await next();
  });
  app.post("/api/rpc-host-capability", (context) => {
    if (!options.authorizeDispatch(context)) {
      return context.json({ error: "Forbidden" }, 403);
    }
    return context.json(options.capabilities.issue());
  });
}
