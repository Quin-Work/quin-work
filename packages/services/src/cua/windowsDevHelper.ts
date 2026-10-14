import {
  buildErrorControlMessage,
  buildReadyControlMessage,
  createWindowsCuaHelperServer,
  isReadOnlyCuaMethod,
  type CuaHelperServer,
  type CuaHelperServerOptions,
} from "./windowsCuaHelperServer.js";
import { parseCuaSelector } from "./cuaElementAddressing.js";
import {
  createPowerShellCuaRunner,
  createWindowsCuaCapabilities,
  type WindowsCuaCapabilities,
} from "./windowsCuaCapabilities.js";

/**
 * Windows Computer Use **Helper 进程**（PRD FR-7）：宿主 fork 的那个子进程。
 *
 * 宿主侧（`windowsCuaDevHelperHost`）对它有四条硬要求，这里逐条对上：
 * 1. argv 是 `--socket <命名管道> --parent-pid <宿主 pid>`；
 * 2. 必须先发 `transport_ready`（管道已绑定）再发 `ready`（可以健康探测了），两者都带 `socketPath` 与**自己的 pid**；
 * 3. `health` 应答里的 pid 必须等于子进程 pid（宿主用它防"连到了别的世代"）；
 * 4. 起不来就发 `{type:"error", message}` 并以非零码退出——**不要静默失败**（宿主会把它当超时）。
 *
 * 权限判定的位置（这一条决定了整个设计）：**Helper 自己不判权限**。它只做"能不能"，"允不允许"要向宿主问
 * ——通过 IPC 发 `permission_request` 并等 `permission_response`。三条刻意的取舍：
 * - **等不到就拒绝**（fail-closed）：宿主没接（还没实现）或超时，一律拒绝；
 * - **唯一的例外写死在 argv 上**：`--allow-read-only` 时，"宿主没回答"才允许**只读**方法
 *   （看一眼不算动作）；这个开关**默认关**，且只影响"宿主沉默"这一种情况；
 * - **不做本地策略缓存**：缓存会让"用户在界面上撤回授权"失效——那条路径必须每次都问。
 */

export interface WindowsDevHelperOptions {
  readonly socketPath: string;
  /** 给宿主发控制消息（生产是 `process.send`）；返回是否真的发出去了。 */
  readonly sendToParent: (message: unknown) => boolean;
  /** 宿主沉默时是否允许只读方法（默认不允许）。 */
  readonly allowReadOnlyWhenUnanswered?: boolean | undefined;
  readonly capabilities?: WindowsCuaCapabilities | undefined;
  /** 等宿主回答权限询问的超时（毫秒，默认 10 秒）。 */
  readonly permissionTimeoutMs?: number | undefined;
  readonly now?: (() => number) | undefined;
  readonly logger?: { warn(message: string): void } | undefined;
  /** 注入服务端（测试用）。 */
  readonly serverFactory?: ((options: CuaHelperServerOptions) => CuaHelperServer) | undefined;
}

export interface WindowsDevHelperRuntime {
  /** 启动：绑定管道 → 发 transport_ready → 发 ready；失败时发 error 并抛出。 */
  start(): Promise<void>;
  /** 处理宿主来的一条消息（`shutdown` 会让它关掉服务端）。 */
  handleParentMessage(message: unknown): Promise<void>;
  stop(): Promise<void>;
  readonly socketPath: string;
}

/**
 * 这次动作会落到哪个应用：
 * - 带坐标的动作（点击/移动/滚动/拖拽）→ **坐标下的窗口**（点了哪就授权哪个）；
 * - 其它写动作（输入/按键/启动）→ **前台窗口**（键盘去的地方）。
 * 拿不到就返回 undefined（宿主据此拒绝写动作）。
 */
async function resolveTargetApp(
  capabilities: WindowsCuaCapabilities,
  method: string,
  params: Record<string, unknown>,
): Promise<{ exePath: string; name: string; processId: number } | undefined> {
  const x = typeof params.x === "number" ? params.x : undefined;
  const y = typeof params.y === "number" ? params.y : undefined;
  const fromX = typeof params.fromX === "number" ? params.fromX : undefined;
  const fromY = typeof params.fromY === "number" ? params.fromY : undefined;
  const usePoint =
    method === "move_mouse" || method === "click" || method === "scroll"
      ? x !== undefined && y !== undefined
      : method === "drag"
        ? fromX !== undefined && fromY !== undefined
        : false;
  try {
    // 元素寻址（FR-7.5）：坐标要先把元素解出来才有——授权问的是"这个元素所在的应用"，
    // 所以这里先查一次（UIA 只读），拿到中心点再走坐标那条路。
    if (method === "click_element") {
      // 元素寻址的动作：身份**只能**来自元素本身。解不出来就没有身份（宿主据此拒绝写动作），
      // 绝不退回"前台窗口"——那是键盘动作的口径，用在这里等于给一次不知道落点的点击背书。
      const selector = typeof params.selector === "string" ? params.selector : "";
      if (selector === "") return undefined;
      const element = await capabilities
        .findElement(parseCuaSelector(selector))
        .catch(() => undefined);
      if (element === undefined) return undefined;
      const identity = await capabilities.describeApp(element.center);
      return identity ?? undefined;
    }
    const identity = usePoint
      ? await capabilities.describeApp({ x: x ?? fromX ?? 0, y: y ?? fromY ?? 0 })
      : await capabilities.describeApp();
    return identity ?? undefined;
  } catch {
    // 取身份失败不该把"询问权限"这一步也弄失败：不带身份照样问，由宿主决定（默认拒写）。
    return undefined;
  }
}

/** argv → 配置；缺 `--socket` 直接抛（没有 socket 就没有 Helper 的意义）。 */
export function parseWindowsDevHelperArgs(argv: readonly string[]): {
  readonly parentPid: number | undefined;
  readonly socketPath: string;
  readonly allowReadOnly: boolean;
} {
  let socketPath = "";
  let parentPid: number | undefined;
  let allowReadOnly = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--socket") {
      const value = argv[index + 1]?.trim() ?? "";
      if (value === "") throw new Error("--socket 需要一个非空路径");
      socketPath = value;
      index += 1;
      continue;
    }
    if (arg === "--parent-pid") {
      const value = Number(argv[index + 1] ?? "");
      if (!Number.isInteger(value) || value <= 0) {
        throw new Error("--parent-pid 需要一个正整数");
      }
      parentPid = value;
      index += 1;
      continue;
    }
    if (arg === "--allow-read-only") {
      allowReadOnly = true;
    }
  }
  if (socketPath === "") {
    throw new Error("缺少 --socket（Helper 必须知道要绑定哪个命名管道）");
  }
  return { allowReadOnly, parentPid, socketPath };
}

export function createWindowsDevHelper(options: WindowsDevHelperOptions): WindowsDevHelperRuntime {
  const capabilities =
    options.capabilities ?? createWindowsCuaCapabilities({ runner: createPowerShellCuaRunner() });
  const permissionTimeoutMs = options.permissionTimeoutMs ?? 10_000;
  const now = options.now ?? Date.now;
  const pendingPermissions = new Map<
    string,
    (decision: {
      readonly allowed: boolean;
      readonly reason?: string;
      readonly ruleId?: string;
    }) => void
  >();
  let permissionCounter = 0;
  let server: CuaHelperServer | null = null;

  /** 向宿主问一次权限；宿主沉默 = 拒绝（只读例外见 `allowReadOnlyWhenUnanswered`）。 */
  const askParent = async (input: {
    readonly isReadOnly: boolean;
    readonly method: string;
    readonly params: Record<string, unknown>;
  }): Promise<{
    readonly allowed: boolean;
    readonly reason?: string;
    readonly ruleId?: string;
    readonly targetApp?: { readonly exePath: string; readonly name: string };
  }> => {
    permissionCounter += 1;
    const id = `perm-${permissionCounter}-${now()}`;
    // 写动作要带上"会落到哪个应用"：宿主按可执行文件路径授权（FR-7.6）。
    // 拿不到身份就**不带**——宿主那边会因此拒绝，而不是我们在这里猜一个。
    const targetApp = input.isReadOnly
      ? undefined
      : await resolveTargetApp(capabilities, input.method, input.params);
    const answered = new Promise<{ readonly allowed: boolean; readonly reason?: string }>(
      (resolve) => {
        pendingPermissions.set(id, resolve);
      },
    );
    const sent = options.sendToParent({
      id,
      isReadOnly: input.isReadOnly,
      method: input.method,
      params: input.params,
      protocol: "luan-cua-windows-dev/v1",
      ...(targetApp === undefined ? {} : { targetApp }),
      type: "permission_request",
    });
    if (!sent) {
      pendingPermissions.delete(id);
      return denyBecauseUnanswered(input, "没有与宿主建立 IPC 通道");
    }
    const timeout = new Promise<{ readonly allowed: boolean; readonly reason?: string }>(
      (resolve) => {
        const timer = setTimeout(() => {
          pendingPermissions.delete(id);
          resolve(denyBecauseUnanswered(input, `宿主 ${permissionTimeoutMs}ms 内没有回答权限询问`));
        }, permissionTimeoutMs);
        timer.unref?.();
      },
    );
    const decision = await Promise.race([answered, timeout]);
    // 目标应用一并交回服务端：它只用于**审计归属**（FR-7.9 要"每次动作落到哪个应用"），
    // 判定早就做完了，这里不参与放行逻辑。`ruleId` 同理——只为了让拒绝可聚合（FR-7.11）。
    return targetApp === undefined
      ? decision
      : { ...decision, targetApp: { exePath: targetApp.exePath, name: targetApp.name } };
  };

  const denyBecauseUnanswered = (
    input: { readonly isReadOnly: boolean; readonly method: string },
    reason: string,
  ): { readonly allowed: boolean; readonly reason?: string } => {
    if (input.isReadOnly && options.allowReadOnlyWhenUnanswered === true) {
      // 只看一眼的动作（窗口列表/截图/读剪贴板）不改变系统状态；宿主沉默时按 argv 开关放行。
      return { allowed: true };
    }
    return { allowed: false, reason };
  };

  const serverOptions: CuaHelperServerOptions = {
    capabilities,
    isAllowed: (input) => askParent(input),
    // 每次动作的结果摘要上报给宿主（FR-7.9）：结果与截图哈希只有这一侧知道，
    // 落盘（唯一写入路径）在宿主。坏消息不该把 Helper 判死，所以宿主那边解析失败只忽略。
    audit: (entry) => {
      options.sendToParent({
        ...entry,
        isReadOnly: isReadOnlyCuaMethod(entry.method),
        protocol: "luan-cua-windows-dev/v1",
        type: "action_audit",
      });
    },
    ...(options.logger === undefined ? {} : { logger: options.logger }),
    now,
  };

  return {
    socketPath: options.socketPath,

    async start() {
      server = (options.serverFactory ?? createWindowsCuaHelperServer)(serverOptions);
      try {
        await server.listen(options.socketPath);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        // 如实告诉宿主"我起不来"，而不是让它在超时后猜。
        options.sendToParent(buildErrorControlMessage(`绑定命名管道失败：${message}`));
        throw error;
      }
      options.sendToParent(
        buildReadyControlMessage({ socketPath: options.socketPath, type: "transport_ready" }),
      );
      options.sendToParent(
        buildReadyControlMessage({ socketPath: options.socketPath, type: "ready" }),
      );
    },

    async handleParentMessage(message) {
      if (typeof message !== "object" || message === null) return;
      const value = message as Record<string, unknown>;
      if (value.type === "permission_response") {
        const id = typeof value.id === "string" ? value.id : "";
        const resolve = pendingPermissions.get(id);
        if (resolve === undefined) return;
        pendingPermissions.delete(id);
        resolve({
          allowed: value.allowed === true,
          ...(typeof value.reason === "string" ? { reason: value.reason } : {}),
          // 规则号只透传：它进审计行（FR-7.11），不参与这里的判定。
          ...(typeof value.ruleId === "string" ? { ruleId: value.ruleId } : {}),
        });
        return;
      }
      if (value.type === "shutdown") {
        await this.stop();
      }
    },

    async stop() {
      for (const [id, resolve] of pendingPermissions) {
        pendingPermissions.delete(id);
        resolve({ allowed: false, reason: "Helper 正在关闭" });
      }
      const current = server;
      server = null;
      await current?.close().catch(() => {});
    },
  };
}
