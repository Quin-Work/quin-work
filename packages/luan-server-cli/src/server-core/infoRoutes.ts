import type { Context, Hono } from "hono";

/**
 * 服务信息与存活探针（FR-4.11 与既有的 `/api/server-info`）。
 *
 * 从 `http.ts` 拆出来的原因很实际：那个文件顶着 400 行上限，而这两条路由**自成一体**
 * （只依赖服务身份 `info` 与"能看到哪些工作区"这一件事），不需要 websocket、能力签发、
 * 闸门这些状态——放在一起只会让"宿主编排"和"这两条只读端点"互相挤行数。
 *
 * 两条刻意保持的边界：
 * - **`/healthz` 必须在闸门之外**：容器与 k8s 的探针无法携带凭据；它只回答"进程还活着"，
 *   刻意**不带版本号**（探针路径不该泄露多余信息，版本在受保护的 server-info 里）；
 * - **`/api/server-info` 里的工作区列表按调用者过滤**（`workspacesFor`），不是全量清单。
 */

export interface InfoRouteOptions {
  readonly info: Record<string, unknown>;
  readonly workspacesFor: (context: Context) => unknown;
}

export function registerInfoRoutes(app: Hono, options: InfoRouteOptions): void {
  app.get("/api/server-info", (context) =>
    context.json({ ...options.info, workspaces: options.workspacesFor(context) }),
  );
  app.get("/healthz", (context) => context.json({ service: "luan-work", status: "ok" }));
}
