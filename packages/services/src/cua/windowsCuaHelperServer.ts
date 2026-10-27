import { createServer, type Server, type Socket } from "node:net";

import type { WindowsCuaCapabilities } from "./windowsCuaCapabilities.js";
import {
  cuaResultElementName,
  cuaResultMaskedRegions,
  cuaResultScreenshotSha256,
} from "../audit/cuaActionAudit.js";
import { parseCuaSelector } from "./cuaElementAddressing.js";
import { clickCuaElement, waitForCuaElement } from "./cuaElementActions.js";

/**
 * Windows Computer Use **Helper 服务端**（PRD FR-7）：宿主要求的那个"能应答"的子进程内核。
 *
 * 为什么需要它：宿主侧的 `windowsCuaHelperHostSupport` 一直在等一个 fork 出来的子进程，
 * 它必须先报 `transport_ready` / `ready`（带 socketPath 与 pid），然后**在命名管道上应答请求**。
 * 昨天之前这条链路根本没有实现（审计结论："整层 missing"），于是 Computer Use 只能是空壳。
 *
 * 协议（与 `@quin/cua/broker` 的 `okResponse` / `errorResponse` / `serializeResponse` 同一形状）：
 * - 请求：一行一个 JSON，`{ id?: string, method: string, params?: object }`；
 * - 响应：`{ ok: true, result }` 或 `{ ok: false, error: { message, code? } }`，一行一个；
 * - 行长度与连接数都有上限（这是个**本地**管道，但被模型驱动的调用方仍然不可信）。
 *
 * 四条刻意的取舍（这一层最容易出事，所以逐条写明）：
 * 1. **先问权限再做动作**：`isAllowed` 在任何能力调用之前执行；没给 `isAllowed` 就一律拒绝（fail-closed），
 *    不做"默认允许"的方便实现；
 * 2. **审计里不落敏感文本**：`type` / `write_clipboard` 的参数必须**脱敏**（只记长度与前 0 字符），
 *    否则用户输入的密码会进日志（FR-7.8）；
 * 3. **只读方法单独标注**：`isReadOnlyMethod` 供上层做"只读免确认"的策略，判断写在这里、不散落各处；
 * 4. **未知方法如实拒绝**：不静默当作成功，也不猜一个相近的方法。
 */

export const CUA_HELPER_CONTROL_PROTOCOL = "quin-cua-windows-dev/v1";

/** 请求行上限：截图结果会很大，但**请求**不该大；超过就是被塞了东西。 */
const MAX_REQUEST_LINE_BYTES = 256 * 1024;
/** 同时连接数上限：本地管道也不接受无限连接。 */
const MAX_CONNECTIONS = 4;

export interface CuaHelperRequest {
  readonly id?: string | undefined;
  readonly method: string;
  readonly params?: Record<string, unknown> | undefined;
}

export type CuaHelperResponse =
  | { readonly id?: string | undefined; readonly ok: true; readonly result: unknown }
  | {
      readonly id?: string | undefined;
      readonly ok: false;
      readonly error: { readonly code?: string | undefined; readonly message: string };
    };

/** 只读方法：`get_app_state` 这类"看一眼"的动作不该被当成写操作。 */
export const CUA_READ_ONLY_METHODS = [
  "health",
  "list_windows",
  "screenshot",
  "get_app_state",
  "read_clipboard",
  // 元素寻址（FR-7.5）：找与等都不改系统状态，只有 click_element 才是动作。
  "find_element",
  "wait_for_element",
] as const;

export function isReadOnlyCuaMethod(method: string): boolean {
  return (CUA_READ_ONLY_METHODS as readonly string[]).includes(method);
}

/** 审计记录的参数脱敏：文本类只留长度，坐标/键名照原样（排障要看它们）。 */
export function redactCuaParams(
  method: string,
  params: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (params === undefined) return {};
  if (method === "type" || method === "write_clipboard") {
    const text = typeof params.text === "string" ? params.text : "";
    return { textLength: text.length };
  }
  return { ...params };
}

export interface CuaHelperAuditEntry {
  readonly atMs: number;
  /** 决策结果：允许/拒绝/失败。 */
  readonly decision: "allowed" | "denied" | "failed";
  readonly detail?: string | undefined;
  readonly method: string;
  readonly params: Record<string, unknown>;
  /**
   * 这次动作的结果里若带截图，记它的 sha256（FR-7.9）。
   * **只记哈希**：图本身可能含用户屏幕上的任何东西，审计文件是长期留存、供人翻阅的。
   */
  readonly screenshotSha256?: string | undefined;
  /** 截图时涂黑的敏感区域数（FR-7.8）；老脚本不给这个字段就没有。 */
  readonly maskedRegions?: number | undefined;
  /** 拒绝来自哪条规则（FR-6.9 / FR-7.11 的规则号）：按规则聚合时才不用去猜 reason 文本。 */
  readonly ruleId?: string | undefined;
  /** 实际命中的元素名（FR-7.5）：元素寻址的动作要能回答"点到了谁"。 */
  readonly elementName?: string | undefined;
  /** 目标应用（由权限判定那一步解析出来；拿不到就没有）。 */
  readonly targetApp?: { readonly exePath: string; readonly name: string } | undefined;
}

export interface CuaHelperServerOptions {
  readonly capabilities: WindowsCuaCapabilities;
  /**
   * 权限判定：返回值决定这次调用能不能做。
   * **不提供就一律拒绝**（fail-closed）——Computer Use 是最不该"默认允许"的能力。
   *
   * 返回值里的 `targetApp` 是"判定时解析出来的目标应用"，只用于**审计归属**：
   * 判定逻辑在 Helper 那一侧（它才知道窗口归属），这里只是把它带回审计行。
   */
  readonly isAllowed?:
    | ((input: {
        readonly isReadOnly: boolean;
        readonly method: string;
        readonly params: Record<string, unknown>;
      }) => Promise<{
        readonly allowed: boolean;
        readonly reason?: string;
        readonly ruleId?: string | undefined;
        readonly targetApp?: { readonly exePath: string; readonly name: string } | undefined;
      }>)
    | undefined;
  readonly audit?: ((entry: CuaHelperAuditEntry) => void) | undefined;
  readonly logger?: { warn(message: string): void; info?(message: string): void } | undefined;
  readonly now?: (() => number) | undefined;
}

export interface CuaHelperServer {
  /** 监听并返回真实地址（Windows 命名管道 / posix socket 都由 Node 处理）。 */
  listen(socketPath: string): Promise<{ readonly socketPath: string }>;
  close(): Promise<void>;
}

/** 请求 → 能力调用。返回 `undefined` 表示方法未知（调用方据此回 `unknown_method`）。 */
async function dispatch(
  capabilities: WindowsCuaCapabilities,
  request: CuaHelperRequest,
  info: (message: string) => void,
): Promise<unknown | undefined> {
  const params = request.params ?? {};
  const numberParam = (key: string): number => {
    const value = params[key];
    return typeof value === "number" ? value : Number.NaN;
  };
  const stringParam = (key: string): string =>
    typeof params[key] === "string" ? (params[key] as string) : "";

  switch (request.method) {
    case "health":
      return { capabilities: CUA_READ_ONLY_METHODS, pid: process.pid };
    case "list_windows":
      return await capabilities.listWindows();
    case "screenshot":
      return await capabilities.screenshot();
    case "find_element": {
      const element = await capabilities.findElement(parseCuaSelector(stringParam("selector")));
      return element === undefined ? { element: null, found: false } : { element, found: true };
    }
    case "wait_for_element": {
      const timeoutMs = typeof params.timeoutMs === "number" ? params.timeoutMs : undefined;
      const element = await waitForCuaElement(capabilities, {
        selector: parseCuaSelector(stringParam("selector")),
        ...(timeoutMs === undefined ? {} : { timeoutMs }),
      });
      return element === undefined ? { element: null, found: false } : { element, found: true };
    }
    case "click_element": {
      // 元素优先（FR-7.5）：找不到就抛错，绝不退回"点一下屏幕中央"。
      const element = await clickCuaElement(capabilities, {
        ...(params.button === "right" ? { button: "right" as const } : {}),
        ...(params.double === true ? { double: true } : {}),
        selector: parseCuaSelector(stringParam("selector")),
      });
      return { clicked: true, element };
    }
    case "get_app_state": {
      // 一次调用同时给"看到了什么"：窗口列表 + 截图。模型据此决定下一步。
      // `include_screenshot:false` 是**唯一的省事开关**：树/窗口够用时不该额外抓一次全屏。
      const includeScreenshot = params.include_screenshot !== false;
      // 恢复最小化窗口要**显式**要像素（`include_screenshot: true`），不能靠缺省值：
      // 这是用户可见的桌面变化，而 `get_app_state` 在权限口径里是只读方法。
      const explicitScreenshot = params.include_screenshot === true;
      const windows = await capabilities.listWindows();
      const handle = typeof params.handle === "number" ? params.handle : undefined;
      if (explicitScreenshot && handle !== undefined) {
        const target = windows.find((window) => window.handle === handle);
        // 最小化窗口**物理上**产不出像素（采集只认可见非最小化窗口），而 UIA 树仍然完整。
        // 所以只在这一个条件下恢复：模型显式要了画面。这是用户可见的桌面变化，必须留痕。
        if (target?.iconic === true) {
          await capabilities.restoreWindow(handle);
          info(`[cua-captureapp-restore] 恢复了最小化窗口 handle=${String(handle)}（会改变前台）`);
        }
      }
      const screenshot = includeScreenshot ? await capabilities.screenshot() : null;
      return { screenshot, windows };
    }
    case "read_clipboard":
      return { text: await capabilities.readClipboard() };
    case "write_clipboard":
      await capabilities.writeClipboard(stringParam("text"));
      return { ok: true };
    case "move_mouse":
      await capabilities.moveMouse({ x: numberParam("x"), y: numberParam("y") });
      return { ok: true };
    case "click":
      await capabilities.click({
        ...(params.button === "right" ? { button: "right" as const } : {}),
        ...(params.double === true ? { double: true } : {}),
        x: numberParam("x"),
        y: numberParam("y"),
      });
      return { ok: true };
    case "scroll":
      await capabilities.scroll({
        amount: numberParam("amount"),
        x: numberParam("x"),
        y: numberParam("y"),
      });
      return { ok: true };
    case "type":
      await capabilities.typeText(stringParam("text"));
      return { ok: true };
    case "press_keys": {
      const keys = Array.isArray(params.keys)
        ? params.keys.filter((key): key is string => typeof key === "string")
        : [];
      await capabilities.pressKeys(keys);
      return { ok: true };
    }
    case "drag":
      await capabilities.drag({
        fromX: numberParam("fromX"),
        fromY: numberParam("fromY"),
        toX: numberParam("toX"),
        toY: numberParam("toY"),
      });
      return { ok: true };
    case "launch_app":
      // 拉起是"按身份"的（AUMID / .exe / 名字解析），结果里带策略与实测的前台变化事实。
      return await capabilities.launchApp({ target: stringParam("target") });
    default:
      return undefined;
  }
}

export function createWindowsCuaHelperServer(options: CuaHelperServerOptions): CuaHelperServer {
  const now = options.now ?? Date.now;
  let server: Server | null = null;
  const sockets = new Set<Socket>();
  /** 只用于"用户可见的桌面变化"（目前只有最小化窗口恢复）；没有 logger 时静默。 */
  const info = (message: string): void => {
    if (options.logger?.info !== undefined) options.logger.info(message);
  };

  const respond = (socket: Socket, response: CuaHelperResponse): void => {
    socket.write(`${JSON.stringify(response)}\n`);
  };

  const handleLine = async (socket: Socket, line: string): Promise<void> => {
    let request: CuaHelperRequest;
    try {
      const parsed = JSON.parse(line) as Record<string, unknown>;
      if (typeof parsed.method !== "string" || parsed.method === "") {
        respond(socket, {
          error: { code: "bad_request", message: "请求必须带非空 method" },
          ok: false,
        });
        return;
      }
      request = {
        ...(typeof parsed.id === "string" ? { id: parsed.id } : {}),
        method: parsed.method,
        ...(typeof parsed.params === "object" && parsed.params !== null
          ? { params: parsed.params as Record<string, unknown> }
          : {}),
      };
    } catch (error) {
      respond(socket, {
        error: { code: "bad_request", message: `不是合法 JSON：${String(error)}` },
        ok: false,
      });
      return;
    }

    const isReadOnly = isReadOnlyCuaMethod(request.method);
    const auditParams = redactCuaParams(request.method, request.params);
    const withId = <T extends CuaHelperResponse>(response: T): T => {
      if (request.id === undefined) return response;
      return { ...response, id: request.id };
    };

    // 1) 权限：先问再做。没配判定 = 一律拒绝（fail-closed）。
    const permission =
      options.isAllowed === undefined
        ? { allowed: false, reason: "Helper 没有配置权限判定（fail-closed）" }
        : await options.isAllowed({
            isReadOnly,
            method: request.method,
            params: request.params ?? {},
          });
    if (!permission.allowed) {
      options.audit?.({
        atMs: now(),
        decision: "denied",
        ...(permission.reason === undefined ? {} : { detail: permission.reason }),
        method: request.method,
        params: auditParams,
        ...(permission.targetApp === undefined ? {} : { targetApp: permission.targetApp }),
        ...(permission.ruleId === undefined ? {} : { ruleId: permission.ruleId }),
      });
      respond(
        socket,
        withId({
          error: { code: "denied", message: permission.reason ?? "这次调用没有被允许" },
          ok: false,
        }),
      );
      return;
    }

    // 2) 能力调用。
    try {
      const result = await dispatch(options.capabilities, request, info);
      if (result === undefined) {
        respond(
          socket,
          withId({
            error: { code: "unknown_method", message: `未知方法：${request.method}` },
            ok: false,
          }),
        );
        return;
      }
      const screenshotSha256 = cuaResultScreenshotSha256(result);
      const maskedRegions = cuaResultMaskedRegions(result);
      const elementName = cuaResultElementName(result);
      options.audit?.({
        atMs: now(),
        decision: "allowed",
        method: request.method,
        params: auditParams,
        ...(permission.targetApp === undefined ? {} : { targetApp: permission.targetApp }),
        ...(screenshotSha256 === undefined ? {} : { screenshotSha256 }),
        // 屏蔽数进审计（FR-7.8）："这一屏挡掉了几处密码框"是能被复核的事实。
        ...(maskedRegions === undefined ? {} : { maskedRegions }),
        ...(elementName === undefined ? {} : { elementName }),
      });
      respond(socket, withId({ ok: true, result }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      options.audit?.({
        atMs: now(),
        decision: "failed",
        detail: message,
        method: request.method,
        params: auditParams,
        ...(permission.targetApp === undefined ? {} : { targetApp: permission.targetApp }),
      });
      respond(socket, withId({ error: { code: "failed", message }, ok: false }));
    }
  };

  return {
    async listen(socketPath) {
      if (server !== null) return { socketPath };
      server = createServer((socket) => {
        if (sockets.size >= MAX_CONNECTIONS) {
          socket.destroy();
          options.logger?.warn("[cua-helper] 连接数超上限，已断开新连接");
          return;
        }
        sockets.add(socket);
        let buffer = "";
        socket.setEncoding("utf8");
        socket.on("data", (chunk: string) => {
          buffer += chunk;
          if (buffer.length > MAX_REQUEST_LINE_BYTES) {
            // 超长行：当成坏请求处理并断开，不无限缓冲。
            respond(socket, {
              error: { code: "bad_request", message: "请求行超过上限" },
              ok: false,
            });
            socket.destroy();
            return;
          }
          let newlineIndex = buffer.indexOf("\n");
          while (newlineIndex !== -1) {
            const line = buffer.slice(0, newlineIndex).trim();
            buffer = buffer.slice(newlineIndex + 1);
            if (line !== "") void handleLine(socket, line);
            newlineIndex = buffer.indexOf("\n");
          }
        });
        socket.on("close", () => {
          sockets.delete(socket);
        });
        socket.on("error", () => {
          sockets.delete(socket);
        });
      });
      await new Promise<void>((resolve, reject) => {
        server?.once("error", reject);
        server?.listen(socketPath, () => {
          server?.removeListener("error", reject);
          resolve();
        });
      });
      return { socketPath };
    },

    async close() {
      for (const socket of sockets) socket.destroy();
      sockets.clear();
      const current = server;
      server = null;
      if (current === null) return;
      await new Promise<void>((resolve) => current.close(() => resolve()));
    },
  };
}

/** 控制消息：宿主侧 `parseReadyMessage` 只认这三个形状（protocol/type/socketPath/pid）。 */
export type CuaHelperControlMessage =
  | {
      readonly pid: number;
      readonly protocol: typeof CUA_HELPER_CONTROL_PROTOCOL;
      readonly socketPath: string;
      readonly type: "ready" | "transport_ready";
    }
  | {
      readonly message: string;
      readonly protocol: typeof CUA_HELPER_CONTROL_PROTOCOL;
      readonly type: "error";
    };

export function buildReadyControlMessage(input: {
  readonly socketPath: string;
  readonly type?: "ready" | "transport_ready" | undefined;
}): CuaHelperControlMessage {
  return {
    pid: process.pid,
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    socketPath: input.socketPath,
    type: input.type ?? "ready",
  };
}

export function buildErrorControlMessage(message: string): CuaHelperControlMessage {
  return { message, protocol: CUA_HELPER_CONTROL_PROTOCOL, type: "error" };
}
