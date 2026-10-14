import { Event as RpcEvent, type IDisposable } from "@quin/rpc";
import { IQuinTaskService, listAccessibleProjects, type TeamRepository } from "@quin/services";
import type { CoreCallerIdentity } from "./authGate.js";
import {
  DYNAMIC_TASK_ID_METHODS,
  GLOBAL_EMPTY_ARRAY_METHODS,
  RESTRICTED_DENIED_METHODS,
  SCOPED_EMPTY_ARRAY_METHODS,
  SCOPED_READ_METHODS,
  SCOPED_STRUCTURE_METHODS,
  SCOPED_WRITE_METHODS,
  TASK_ID_ONLY_METHODS,
  WORKSPACE_AND_TASK_METHODS,
} from "./wsWorkspaceScopeMethods.js";

/**
 * `/ws` 连接的工作区授权范围（FR-4.4）。
 *
 * 缺口背景：`/ws` 此前对**任何过了闸门**的连接暴露整个服务集合——认证与授权被压成
 * 同一件事，于是任何账号都能列出全部团队的工作区与会话。这里按调用者求出可见范围，
 * 再据此给出一个**按连接过滤过的** task service。
 *
 * 判定口径与 `/api/server-info` 的 `workspacesFor` 保持同一套：共享凭据是 root、
 * 账号走 ACL、其余为空——两处若各算一套就会出现「列表看不到、RPC 却拿得到」的裂缝。
 */

/** 工作区身份 key：AGENTS.md 的统一规则（identity 优先，回落路径）。 */
export function workspaceScopeKey(workspacePath: string, workspaceIdentity?: string): string {
  return workspaceIdentity?.trim() || workspacePath;
}

export type ConnectionWorkspaceScope =
  | { kind: "all" }
  | { kind: "restricted"; keys: ReadonlySet<string> };

export function resolveConnectionWorkspaceScope(params: {
  identity: CoreCallerIdentity;
  repository?: TeamRepository | undefined;
}): ConnectionWorkspaceScope {
  const { identity, repository } = params;

  // 共享凭据 = 服务器级破窗凭据，不受团队范围限制（与 server-info 同一口径）。
  if (identity.kind === "shared-root") return { kind: "all" };

  // 取不到身份、没接账号体系、或没有团队数据源，一律**失败关闭**：
  // 宁可让受限调用者看到空列表，也不能在缺数据时误判成「不受限」。
  if (identity.kind !== "account" || !repository) {
    return { kind: "restricted", keys: new Set() };
  }

  const keys = new Set<string>();
  for (const { project } of listAccessibleProjects(repository, identity.user.userId)) {
    if (project.workspacePath) {
      keys.add(workspaceScopeKey(project.workspacePath, project.workspaceIdentity));
    }
  }
  return { kind: "restricted", keys };
}

export const WORKSPACE_NOT_ACCESSIBLE_ERROR = "workspace_not_accessible";

/**
 * `taskId` 可能来自对象参数（大多数方法）或**裸字符串**（`onDynamic*` 订阅）。
 * 两种形态都要认；认不出一律不可访问（失败关闭）。
 *
 * `sourceTaskId` 是 `branchTaskFromPrompt` 的会话键：名字不同，语义就是「这个会话」。
 */
function readTaskId(params: unknown): string | undefined {
  if (typeof params === "string") return params.length > 0 ? params : undefined;
  if (typeof params === "object" && params !== null) {
    const { taskId, sourceTaskId } = params as { taskId?: unknown; sourceTaskId?: unknown };
    for (const candidate of [taskId, sourceTaskId]) {
      if (typeof candidate === "string" && candidate.length > 0) return candidate;
    }
  }
  return undefined;
}

async function isTaskAccessible(
  params: unknown,
  service: IQuinTaskService,
  scope: { keys: ReadonlySet<string> },
): Promise<boolean> {
  const taskId = readTaskId(params);
  if (taskId === undefined) return false;
  const resolved = await service.resolveTaskWorkspace({ taskId });
  // 解析不到 = 不可访问（不是上游故障）：失败关闭，避免"查不到就放行"。
  if (!resolved) return false;
  return scope.keys.has(workspaceScopeKey(resolved.workspacePath, resolved.workspaceIdentity));
}

function isAccessible(params: unknown, scope: { keys: ReadonlySet<string> }): boolean {
  if (typeof params !== "object" || params === null) return false;
  const { workspacePath, workspaceIdentity } = params as {
    workspacePath?: unknown;
    workspaceIdentity?: unknown;
  };
  if (typeof workspacePath !== "string" || workspacePath.length === 0) return false;
  return scope.keys.has(
    workspaceScopeKey(
      workspacePath,
      typeof workspaceIdentity === "string" ? workspaceIdentity : undefined,
    ),
  );
}

/**
 * 按连接过滤 `IQuinTaskService`。
 *
 * `kind: "all"` 时**原样返回**（共享凭据路径零开销，行为与改动前完全一致）。
 *
 * 接口的 68 个方法**逐个分好了类**（表在 `./wsWorkspaceScopeMethods.ts`）：按工作区过滤的
 * 枚举/读写、按 taskId 解析归属的、两个键都要过的、一律拒绝的，以及动态订阅。仍未覆盖的边界：
 * - 并发/后台链路不经此包装（它服务的是 `/ws` 连接）；
 * - `deliverSessionMessage` / `sendSessionMessageDeliveryResult` 在唯一实现里是
 *   `unsupported` 桩（抛 `QUIN_AGENT_UNSUPPORTED_LEGACY_TASK_METHOD`），没有可泄漏的面；
 * - 裸 `taskId` 的订阅**延迟订阅**：判定放行后才订底层 emitter（`gateTaskEvent`），
 *   代价是订阅到拿到第一个事件之间多一次 `resolveTaskWorkspace` 的往返，换的是
 *   「拒绝时不发也不订」与「放行时不丢事件」。
 */
export function createWorkspaceScopedTaskService(
  service: IQuinTaskService,
  scope: ConnectionWorkspaceScope,
): IQuinTaskService {
  if (scope.kind === "all") return service;
  const restricted = { keys: scope.keys };

  // 裸 taskId 的订阅只能**同步**返回事件（`listen` 立刻调用返回值来订阅），判定却要 `await`。
  // 解法：先返回事件，判定完成后再真正订阅底层 emitter——放行才订，拒绝就一个事件都不发，
  // 也不会去订阅别人的流。放行结果缓存（连接的工作区键在生命周期内不变），重复订阅不再解析。
  const allowedTaskIds = new Set<string>();

  const visibilityOf = (taskId: string): Promise<boolean> => {
    if (allowedTaskIds.has(taskId)) return Promise.resolve(true);
    return service.resolveTaskWorkspace({ taskId }).then(
      (resolved) => {
        if (!resolved) return false;
        const allowed = restricted.keys.has(
          workspaceScopeKey(resolved.workspacePath, resolved.workspaceIdentity),
        );
        if (allowed) allowedTaskIds.add(taskId);
        return allowed;
      },
      // 解析失败 = 不可访问（失败关闭），不要把它伪装成上游故障。
      () => false,
    );
  };

  const gateTaskEvent = (taskId: string, subscribe: () => RpcEvent<unknown>): RpcEvent<unknown> => {
    return (listener) => {
      let upstream: IDisposable | undefined;
      let disposed = false;
      void visibilityOf(taskId).then((allowed) => {
        if (!allowed || disposed) return;
        upstream = subscribe()(listener);
        // 判定期间调用方已经退订（或订阅回调里同步退订）：订上就立刻退，不留没人收的流。
        if (disposed) {
          upstream.dispose();
          upstream = undefined;
        }
      });
      return {
        dispose: () => {
          disposed = true;
          upstream?.dispose();
        },
      };
    };
  };

  return new Proxy(service, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver) as unknown;
      if (typeof property !== "string" || typeof value !== "function") return value;

      if (GLOBAL_EMPTY_ARRAY_METHODS.has(property)) {
        return () => Promise.resolve([]);
      }

      if (SCOPED_EMPTY_ARRAY_METHODS.has(property)) {
        const original = value as (params?: unknown) => Promise<unknown>;
        return (params?: unknown) =>
          isAccessible(params, restricted) ? original.call(target, params) : Promise.resolve([]);
      }

      if (RESTRICTED_DENIED_METHODS.has(property)) {
        return () => Promise.reject(new Error(WORKSPACE_NOT_ACCESSIBLE_ERROR));
      }

      if (TASK_ID_ONLY_METHODS.has(property)) {
        const original = value as (params?: unknown) => Promise<unknown>;
        return async (params?: unknown) =>
          (await isTaskAccessible(params, target, restricted))
            ? original.call(target, params)
            : Promise.reject(new Error(WORKSPACE_NOT_ACCESSIBLE_ERROR));
      }

      // 两个键都要过：先看路由键（`workspacePath`），再按 `taskId` 解析真实归属。
      if (WORKSPACE_AND_TASK_METHODS.has(property)) {
        const original = value as (params?: unknown) => Promise<unknown>;
        return async (params?: unknown) => {
          if (!isAccessible(params, restricted)) {
            return Promise.reject(new Error(WORKSPACE_NOT_ACCESSIBLE_ERROR));
          }
          return (await isTaskAccessible(params, target, restricted))
            ? original.call(target, params)
            : Promise.reject(new Error(WORKSPACE_NOT_ACCESSIBLE_ERROR));
        };
      }

      // 裸 taskId 的订阅：`listen` 是同步调用而判定要 `await`，所以只能**先给事件、
      // 判定完成后再订阅**（见 gateTaskEvent）；认不出 taskId 的一律空事件。
      if (DYNAMIC_TASK_ID_METHODS.has(property)) {
        const original = value as (taskId: string) => RpcEvent<unknown>;
        return (taskId: unknown) =>
          typeof taskId === "string"
            ? gateTaskEvent(taskId, () => original.call(target, taskId))
            : RpcEvent.None;
      }

      // `onDynamicTaskEvent({workspacePath, taskId})`：底层 emitter 与 agent 侧订阅都按
      // 「工作区三元组 + 会话」建键（adapter 的 getTaskEmitter / onDynamicSessionEvent），
      // 所以判定 `workspacePath` 这一项就够——错配的 taskId 在这个键下取不到任何流。
      if (property === "onDynamicTaskEvent") {
        const original = value as (params?: unknown) => RpcEvent<unknown>;
        return (params?: unknown) =>
          isAccessible(params, restricted) ? original.call(target, params) : RpcEvent.None;
      }

      if (SCOPED_READ_METHODS.has(property) || SCOPED_WRITE_METHODS.has(property)) {
        const original = value as (params?: unknown) => Promise<unknown>;
        return (params?: unknown) =>
          isAccessible(params, restricted)
            ? original.call(target, params)
            : Promise.reject(new Error(WORKSPACE_NOT_ACCESSIBLE_ERROR));
      }

      if (SCOPED_STRUCTURE_METHODS.has(property)) {
        const original = value as (query: {
          workspaceScopes: Array<{ workspacePath: string; workspaceIdentity?: string }>;
        }) => Promise<unknown>;
        return (query: {
          workspaceScopes: Array<{ workspacePath: string; workspaceIdentity?: string }>;
        }) => {
          const visible = (query?.workspaceScopes ?? []).filter((item) =>
            restricted.keys.has(workspaceScopeKey(item.workspacePath, item.workspaceIdentity)),
          );
          return original.call(target, { ...query, workspaceScopes: visible });
        };
      }

      // 解析结果本身也是信息：受限调用者不该拿它探测「某个 id 属于哪个工作区」。
      // 授权判定走的是原始 service（不是这个代理），所以过滤这里不会影响上面的判定。
      if (property === "resolveTaskWorkspace") {
        const original = value as (params: {
          taskId: string;
        }) => Promise<{ workspaceIdentity?: string; workspacePath: string } | undefined>;
        return async (params: { taskId: string }) => {
          const resolved = await original.call(target, params);
          if (!resolved) return undefined;
          return restricted.keys.has(
            workspaceScopeKey(resolved.workspacePath, resolved.workspaceIdentity),
          )
            ? resolved
            : undefined;
        };
      }

      // 工作区事件订阅：params 里带工作区身份，按同一套键判定。
      // 同步返回空事件而不是抛错——`ProxyChannel.listen` 立刻调用返回值来订阅，
      // 这里抛出的异常会直接冒到 channel server 的消息循环里，不是可用的拒绝信号。
      if (property === "onDynamicWorkspaceEvent") {
        const original = value as (workspace: unknown, ...rest: unknown[]) => RpcEvent<unknown>;
        return (workspace: unknown, ...rest: unknown[]) => {
          const candidate =
            typeof workspace === "string" ? { workspacePath: workspace } : workspace;
          return isAccessible(candidate, restricted)
            ? original.call(target, workspace, ...rest)
            : RpcEvent.None;
        };
      }

      if (property === "listTaskList") {
        const original = value as (query: {
          workspaceScopes: Array<{ workspacePath: string; workspaceIdentity?: string }>;
        }) => Promise<unknown>;
        return (query: {
          workspaceScopes: Array<{ workspacePath: string; workspaceIdentity?: string }>;
        }) => {
          const visible = (query?.workspaceScopes ?? []).filter((item) =>
            restricted.keys.has(workspaceScopeKey(item.workspacePath, item.workspaceIdentity)),
          );
          if (!visible.length) {
            return Promise.resolve({ hasMore: false, items: [], total: 0 });
          }
          return original.call(target, { ...query, workspaceScopes: visible });
        };
      }

      // 其余方法原样透传。
      return (value as (...args: unknown[]) => unknown).bind(target);
    },
  });
}
